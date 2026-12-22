import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../../motion/effects'

/**
 * Fond animé en haut de chaque page (canvas 2D, sans dépendance).
 * Mode sombre : une galaxie lumineuse. Mode clair : la même galaxie tracée à l'encre bleue,
 * comme sur une carte du ciel (orbites en pointillés, constellations, repères).
 * Au changement de thème, l'une se fond dans l'autre et la carte du ciel apparaît ou s'efface.
 *
 * La galaxie :
 * - une galaxie spirale à trois bras qui tourne lentement (le cœur plus vite que les bras),
 *   faite d'étoiles lumineuses, de nuages de poussière colorés et de régions brillantes ;
 * - un champ d'étoiles en 3 profondeurs qui scintillent (les plus brillantes avec une aigrette) ;
 * - de temps en temps, une étoile filante.
 * Rendu par « sprites » lumineux pré-dessinés (points doux plutôt que carrés), en pause
 * dès que le haut de la page n'est plus à l'écran ou que l'onglet est masqué. « Réduire les animations » : une image fixe.
 */

type Star = { x: number; y: number; z: number; s: number; tw: number; sp: number; c: number; glint: boolean }
type Particle = { r: number; a: number; w: number; size: number; c: number; al: number; off: number }
type Comet = { x: number; y: number; vx: number; vy: number; life: number }

type Palette = {
  stars: string[]
  /** Étoiles des bras (du cœur vers l'extérieur). */
  arm: string[]
  /** Nuages de poussière. */
  dust: string[]
  /** Régions brillantes (pépinières d'étoiles). */
  hot: string[]
  core: [string, string, string]
  starAlpha: number
  armAlpha: number
  dustAlpha: number
  blend: GlobalCompositeOperation
  halo: string
}

// Galaxie bleue : cœur blanc bleuté, bras du bleu ciel au bleu profond, nuages bleus et cyan.
const DARK: Palette = {
  stars: ['#ffffff', '#d6e6ff', '#b8d4ff', '#c9f1ff'],
  arm: ['#f2f8ff', '#d4e8ff', '#a9cfff', '#82b4ff', '#5d95ff', '#4a7dff'],
  dust: ['#2f6bff', '#1f8fff', '#3a55e6', '#22b8ff'],
  hot: ['#9ee8ff', '#ffffff', '#7fb2ff'],
  core: ['rgba(235,245,255,0.8)', 'rgba(120,170,255,0.3)', 'rgba(60,110,255,0)'],
  starAlpha: 1,
  armAlpha: 1,
  dustAlpha: 1,
  blend: 'lighter',
  halo: '',
}
// Mode clair : galaxie « encre » indigo et violette sur un halo de crépuscule.
const LIGHT: Palette = {
  stars: ['#1f4fd0', '#2b3bb5', '#1a6fe0', '#3058c8'],
  arm: ['#1d4ed8', '#2563eb', '#1e5ae6', '#1f4fd0', '#2a5bd7', '#1e40af'],
  dust: ['#3b82f6', '#2563eb', '#60a5fa', '#0ea5e9'],
  hot: ['#0284c7', '#1d4ed8', '#38bdf8'],
  core: ['rgba(40,90,240,0.55)', 'rgba(60,120,240,0.22)', 'rgba(60,120,240,0)'],
  starAlpha: 0.85,
  armAlpha: 0.9,
  dustAlpha: 0.75,
  blend: 'source-over',
  halo: 'rgba(30,64,175,0.15)',
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)
const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2

/** Point lumineux doux d'une couleur, dessiné une fois puis réutilisé. */
function makeSprite(color: string, size = 32, core = 0.18): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  if (!g) return c
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(core, color)
  grad.addColorStop(0.45, color + '55')
  grad.addColorStop(1, color + '00')
  g.fillStyle = grad
  g.fillRect(0, 0, size, size)
  return c
}
function makeCloud(color: string, size = 64): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  if (!g) return c
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grad.addColorStop(0, color + 'aa')
  grad.addColorStop(0.5, color + '33')
  grad.addColorStop(1, color + '00')
  g.fillStyle = grad
  g.fillRect(0, 0, size, size)
  return c
}

type Sprites = { stars: HTMLCanvasElement[]; arm: HTMLCanvasElement[]; dust: HTMLCanvasElement[]; hot: HTMLCanvasElement[] }
function spritesFor(p: Palette): Sprites {
  return {
    stars: p.stars.map((c) => makeSprite(c, 24, 0.12)),
    arm: p.arm.map((c) => makeSprite(c, 24, 0.16)),
    dust: p.dust.map((c) => makeCloud(c)),
    hot: p.hot.map((c) => makeSprite(c, 32, 0.22)),
  }
}

export function GalaxyBackground() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduced = prefersReducedMotion()
    const isDark = () => document.documentElement.classList.contains('dark')
    // Performance : la spirale (des milliers de points) est dessinée sur un calque hors écran
    // à demi-résolution, rafraîchi 20 fois par seconde ; l'écran ne recompose qu'une image par trame.
    const gal = document.createElement('canvas')
    const gctx = gal.getContext('2d')
    if (!gctx) return
    const GAL_SCALE = 0.5
    const GAL_EVERY_MS = 50
    let lastGal = -Infinity
    const sprites = { dark: spritesFor(DARK), light: spritesFor(LIGHT) }
    let w = 0
    let h = 0
    let dpr = 1
    let stars: Star[] = []
    let arm: Particle[] = []
    let dust: Particle[] = []
    let hot: Particle[] = []
    let comet: Comet | null = null
    let links: [number, number][] = []
    // 0 = galaxie lumineuse (sombre), 1 = galaxie à l'encre (clair) ; « mix » glisse vers « target ».
    let mix = isDark() ? 0 : 1
    let target = mix
    let nextComet = performance.now() + rand(4000, 9000)
    let mx = 0
    let my = 0
    let px = 0
    let py = 0
    let scrollY = window.scrollY
    let spin = 0
    let last = performance.now()
    let raf = 0

    /** Position dans un bras spiral : t de 0 (cœur) à 1 (bord). */
    const inArm = (t: number, spread: number) => {
      const arms = 3
      const which = Math.floor(Math.random() * arms)
      return (which * Math.PI * 2) / arms + t * 3.6 + spread * gauss()
    }

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      // Le canvas occupe le haut de la page (premier écran) : il défile avec elle.
      const box = canvas.getBoundingClientRect()
      w = Math.max(1, box.width)
      h = Math.max(1, box.height)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      gal.width = Math.max(1, Math.round(w * dpr * GAL_SCALE))
      gal.height = Math.max(1, Math.round(h * dpr * GAL_SCALE))
      lastGal = -Infinity
      const small = w < 768
      const starCount = Math.round(Math.min(320, Math.max(120, (w * h) / 6000)))
      stars = Array.from({ length: starCount }, () => {
        const z = Math.random() < 0.6 ? 0.3 : Math.random() < 0.7 ? 0.6 : 1
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          z,
          s: z === 1 ? rand(2.2, 3.6) : rand(1.2, 2.4),
          tw: rand(0, Math.PI * 2),
          sp: rand(0.6, 2.2),
          c: Math.floor(Math.random() * 4),
          glint: z === 1 && Math.random() < 0.18,
        }
      })
      links = []
      const near = stars.map((st, i) => ({ st, i })).filter(({ st }) => st.z === 1)
      for (const { st, i } of near.slice(0, 22)) {
        let best = -1
        let bestD = Infinity
        for (const { st: o, i: j } of near) {
          if (j === i) continue
          const d = Math.hypot(o.x - st.x, o.y - st.y)
          if (d < bestD && d < Math.min(w, h) * 0.22) {
            bestD = d
            best = j
          }
        }
        if (best >= 0) links.push([i, best])
      }
      // Étoiles des bras : denses près du cœur, plus diffuses au bord.
      arm = Array.from({ length: small ? 900 : 1800 }, () => {
        const t = Math.random() ** 0.85
        const core = t < 0.12
        return {
          r: t + (core ? 0 : gauss() * 0.03),
          a: core ? Math.random() * Math.PI * 2 : inArm(t, 0.34 - t * 0.18),
          w: 0.05 / (0.22 + t),
          size: rand(1.4, 3.2) * (core ? 1.2 : 1),
          c: Math.min(5, Math.floor(t * 6 + Math.random() * 1.2)),
          al: (1 - t * 0.6) * rand(0.35, 1),
          off: 0,
        }
      })
      // Nuages de poussière colorés qui épousent les bras.
      dust = Array.from({ length: small ? 60 : 120 }, () => {
        const t = rand(0.12, 0.95)
        return { r: t, a: inArm(t, 0.22), w: 0.05 / (0.22 + t), size: rand(26, 70), c: Math.floor(Math.random() * 4), al: rand(0.05, 0.13), off: 0 }
      })
      // Régions brillantes, quelques-unes dans les bras.
      hot = Array.from({ length: small ? 18 : 40 }, () => {
        const t = rand(0.2, 0.85)
        return { r: t, a: inArm(t, 0.12), w: 0.05 / (0.22 + t), size: rand(5, 10), c: Math.floor(Math.random() * 3), al: rand(0.5, 0.9), off: rand(0, Math.PI * 2) }
      })
    }

    const draw = (now: number) => {
      const dt = Math.min(64, now - last) / 1000
      last = now
      // La souris décale doucement les plans ; le défilement fait tourner un peu plus vite.
      px += (mx - px) * 0.05
      py += (my - py) * 0.05
      const sy = window.scrollY
      const vel = Math.abs(sy - scrollY)
      scrollY = sy
      spin += dt * (1 + Math.min(vel, 60) * 0.06)
      mix = target > mix ? Math.min(target, mix + dt / 1.4) : Math.max(target, mix - dt / 1.4)
      const ease = mix < 0.5 ? 4 * mix ** 3 : 1 - (-2 * mix + 2) ** 3 / 2
      const fade = 1 - ease

      // Spirale : redessinée sur le calque hors écran seulement toutes les GAL_EVERY_MS.
      if (now - lastGal >= GAL_EVERY_MS) {
        lastGal = now
        gctx.setTransform(dpr * GAL_SCALE, 0, 0, dpr * GAL_SCALE, 0, 0)
        gctx.clearRect(0, 0, w, h)
        if (fade > 0.002) drawSpiral(gctx, now, true, DARK, sprites.dark, fade)
        if (ease > 0.002) drawSpiral(gctx, now, false, LIGHT, sprites.light, ease)
        gctx.globalAlpha = 1
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      if (fade > 0.002) drawStars(now, DARK, sprites.dark, fade)
      if (ease > 0.002) {
        drawChart(ease)
        drawStars(now, LIGHT, sprites.light, ease)
      }
      // Calque de la spirale : en lumière additive sur fond sombre, posé simplement sur fond clair.
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = fade >= 0.5 ? 'lighter' : 'source-over'
      ctx.drawImage(gal, 0, 0, w, h)
      ctx.globalCompositeOperation = 'source-over'
      drawComet(dt, fade >= 0.5, fade > 0.9 || ease > 0.9)
      ctx.globalAlpha = 1
    }

    /** Position et taille de la galaxie (communes aux deux rendus et à la carte du ciel). */
    const geometry = () => {
      const small = w < 768
      return {
        R: small ? Math.max(w, h) * 0.5 : Math.min(w, h) * 0.66,
        cx: (small ? w * 0.62 : w * 0.7) + px * 18,
        cy: h * 0.34 + py * 12,
        tilt: 0.42,
        rot: -0.38,
      }
    }

    /** Champ d'étoiles : 3 profondeurs, scintillement, parallaxe à la souris (écran principal, chaque trame). */
    const drawStars = (now: number, pal: Palette, sp: Sprites, fade: number) => {
      ctx.globalCompositeOperation = pal.blend
      for (const st of stars) {
        const y = (((st.y + py * st.z * 10) % h) + h) % h
        const x = (((st.x + px * st.z * 14) % w) + w) % w
        const tw = 0.5 + 0.5 * Math.sin(st.tw + now * 0.001 * st.sp)
        const a = tw * (0.35 + st.z * 0.65) * pal.starAlpha
        const s = st.s * (0.8 + tw * 0.4)
        ctx.globalAlpha = a * fade
        ctx.drawImage(sp.stars[st.c], x - s, y - s, s * 2, s * 2)
        if (st.glint && tw > 0.6) {
          // Aigrette des étoiles les plus brillantes.
          ctx.globalAlpha = (tw - 0.6) * 1.6 * pal.starAlpha * fade
          ctx.fillStyle = pal.stars[st.c]
          const l = 5 + tw * 6
          ctx.fillRect(x - l, y - 0.35, l * 2, 0.7)
          ctx.fillRect(x - 0.35, y - l, 0.7, l * 2)
        }
      }
      ctx.globalCompositeOperation = 'source-over'
    }

    /** Galaxie spirale inclinée (sur le calque hors écran `g`). */
    const drawSpiral = (g: CanvasRenderingContext2D, now: number, dark: boolean, pal: Palette, sp: Sprites, fade: number) => {
      g.globalCompositeOperation = pal.blend
      const { R, cx, cy, tilt, rot } = geometry()
      const cr = Math.cos(rot)
      const sr = Math.sin(rot)
      const place = (p: Particle) => {
        const ang = p.a + spin * p.w * 0.6
        const r = p.r * R
        const lx = Math.cos(ang) * r
        const ly = Math.sin(ang) * r * tilt
        return [cx + lx * cr - ly * sr, cy + lx * sr + ly * cr]
      }

      /** Lueur elliptique sans bord net : un dégradé circulaire écrasé dans le plan de la galaxie. */
      const glow = (radius: number, stops: [number, string][], squash = 0.6) => {
        g.save()
        g.translate(cx, cy)
        g.rotate(rot)
        g.scale(1, squash)
        const grad = g.createRadialGradient(0, 0, 0, 0, 0, radius)
        for (const [o, c] of stops) grad.addColorStop(o, c)
        g.globalAlpha = fade
        g.fillStyle = grad
        g.fillRect(-radius, -radius, radius * 2, radius * 2)
        g.restore()
      }

      if (pal.halo) {
        g.globalCompositeOperation = 'source-over'
        glow(R * 1.05, [
          [0, pal.halo],
          [1, 'rgba(30,64,175,0)'],
        ])
        g.globalCompositeOperation = pal.blend
      }

      // Nuages de poussière (sous les étoiles).
      for (const d of dust) {
        const [x, y] = place(d)
        const s = d.size * (R / 520)
        if (x < -s || y < -s || x > w + s || y > h + s) continue
        g.globalAlpha = d.al * pal.dustAlpha * fade
        g.drawImage(sp.dust[d.c], x - s, y - s * 0.7, s * 2, s * 1.4)
      }

      // Cœur : halo large puis noyau brillant.
      glow(R * 0.42, [
        [0, pal.core[0]],
        [0.3, pal.core[1]],
        [1, pal.core[2]],
      ])
      glow(
        R * 0.09,
        [
          [0, dark ? 'rgba(245,250,255,0.95)' : 'rgba(30,80,220,0.7)'],
          [1, dark ? 'rgba(210,230,255,0)' : 'rgba(30,80,220,0)'],
        ],
        0.75,
      )

      // Étoiles des bras.
      for (const p of arm) {
        const [x, y] = place(p)
        if (x < -4 || y < -4 || x > w + 4 || y > h + 4) continue
        g.globalAlpha = p.al * pal.armAlpha * fade
        g.drawImage(sp.arm[p.c], x - p.size, y - p.size, p.size * 2, p.size * 2)
      }
      // Régions brillantes qui pulsent doucement.
      for (const p of hot) {
        const [x, y] = place(p)
        const pulse = 0.75 + 0.25 * Math.sin(now * 0.0012 + p.off)
        const s = p.size * pulse
        g.globalAlpha = p.al * pulse * pal.armAlpha * fade
        g.drawImage(sp.hot[p.c], x - s, y - s, s * 2, s * 2)
      }
      g.globalCompositeOperation = 'source-over'
    }

    /** Étoile filante de temps en temps (écran principal). */
    const drawComet = (dt: number, dark: boolean, allowed: boolean) => {
      const now = performance.now()
      if (allowed && !comet && now > nextComet) {
        const fromLeft = Math.random() < 0.5
        comet = { x: fromLeft ? rand(0, w * 0.5) : rand(w * 0.5, w), y: rand(0, h * 0.35), vx: (fromLeft ? 1 : -1) * rand(700, 1000), vy: rand(250, 420), life: 0 }
      }
      if (!comet) return
      comet.life += dt
      comet.x += comet.vx * dt
      comet.y += comet.vy * dt
      const len = 0.1
      const grad = ctx.createLinearGradient(comet.x, comet.y, comet.x - comet.vx * len, comet.y - comet.vy * len)
      grad.addColorStop(0, dark ? 'rgba(255,255,255,0.95)' : 'rgba(60,70,200,0.65)')
      grad.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.globalAlpha = Math.max(0, 1 - comet.life / 0.9)
      ctx.strokeStyle = grad
      ctx.lineWidth = 1.6
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(comet.x, comet.y)
      ctx.lineTo(comet.x - comet.vx * len, comet.y - comet.vy * len)
      ctx.stroke()
      if (comet.life > 0.9) {
        comet = null
        nextComet = now + rand(6000, 12000)
      }
      ctx.globalAlpha = 1
    }

    /**
     * Carte du ciel du mode clair : orbites en pointillés dans le plan de la galaxie,
     * quelques constellations reliant des étoiles du fond, et des repères en croix.
     */
    const drawChart = (k: number) => {
      const { R, cx, cy, tilt, rot } = geometry()
      ctx.save()
      ctx.globalCompositeOperation = 'source-over'
      ctx.strokeStyle = '#2b4fd0'
      ctx.lineWidth = 1
      // Orbites
      ctx.setLineDash([3, 7])
      for (const f of [0.55, 0.85, 1.15]) {
        ctx.globalAlpha = k * 0.22
        ctx.beginPath()
        ctx.ellipse(cx, cy, R * f, R * f * tilt, rot, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.setLineDash([])
      // Constellations : des étoiles proches les unes des autres, reliées par de fins traits.
      ctx.globalAlpha = k * 0.3
      ctx.beginPath()
      for (const [a, b] of links) {
        const sa = stars[a]
        const sb = stars[b]
        if (!sa || !sb) continue
        ctx.moveTo(sa.x + px * sa.z * 14, sa.y + py * sa.z * 10)
        ctx.lineTo(sb.x + px * sb.z * 14, sb.y + py * sb.z * 10)
      }
      ctx.stroke()
      // Repères en croix sur les étoiles reliées.
      ctx.globalAlpha = k * 0.45
      for (const i of new Set(links.flat())) {
        const st = stars[i]
        if (!st) continue
        const x = st.x + px * st.z * 14
        const y = st.y + py * st.z * 10
        ctx.fillRect(x - 3, y - 0.5, 6, 1)
        ctx.fillRect(x - 0.5, y - 3, 1, 6)
      }
      ctx.restore()
    }

    const loop = (now: number) => {
      draw(now)
      raf = requestAnimationFrame(loop)
    }
    const start = () => {
      cancelAnimationFrame(raf)
      last = performance.now()
      if (reduced) draw(last)
      else raf = requestAnimationFrame(loop)
    }

    const onResize = () => {
      build()
      if (reduced) draw(performance.now())
    }
    const onMove = (e: PointerEvent) => {
      mx = e.clientX / window.innerWidth - 0.5
      my = e.clientY / window.innerHeight - 0.5
    }
    // Animation seulement quand le haut de la page est à l'écran et l'onglet visible : rien ne tourne ailleurs.
    let inView = true
    const onVisibility = () => (document.hidden || !inView ? cancelAnimationFrame(raf) : start())
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      onVisibility()
    })
    io.observe(canvas)
    // Changement de thème : la galaxie et le soleil s'échangent en douceur
    // (directement si les animations sont réduites ou si le haut de page n'est pas à l'écran).
    const themeObserver = new MutationObserver(() => {
      target = isDark() ? 0 : 1
      lastGal = -Infinity
      if (reduced || !inView) mix = target
      if (reduced) draw(performance.now())
    })

    build()
    start()
    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisibility)
      io.disconnect()
      themeObserver.disconnect()
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 size-full" />
}
