import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../../motion/effects'

/**
 * Fond animé en haut de chaque page (canvas 2D, sans dépendance).
 * Mode sombre : une galaxie. Mode clair : un soleil, à gauche.
 * Au changement de thème, la galaxie s'éloigne et s'efface pendant que le soleil se lève
 * (et l'inverse : le soleil se couche, la galaxie revient).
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
type Mote = { x: number; y: number; z: number; s: number; ph: number }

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
    const sprites = { dark: spritesFor(DARK), light: spritesFor(LIGHT) }
    let w = 0
    let h = 0
    let dpr = 1
    let stars: Star[] = []
    let arm: Particle[] = []
    let dust: Particle[] = []
    let hot: Particle[] = []
    let comet: Comet | null = null
    let motes: Mote[] = []
    // 0 = galaxie, 1 = soleil ; « target » suit le thème, « mix » y glisse en douceur.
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
      const small = w < 768
      const starCount = Math.round(Math.min(520, Math.max(160, (w * h) / 4200)))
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
      motes = Array.from({ length: small ? 28 : 60 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        z: rand(0.3, 1),
        s: rand(1, 2.6),
        ph: rand(0, Math.PI * 2),
      }))
      // Étoiles des bras : denses près du cœur, plus diffuses au bord.
      arm = Array.from({ length: small ? 1400 : 3200 }, () => {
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
      dust = Array.from({ length: small ? 90 : 200 }, () => {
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
      const dark = isDark()
      const pal = dark ? DARK : LIGHT
      const sp = dark ? sprites.dark : sprites.light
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

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      if (fade > 0.002) drawGalaxy(now, dt, dark, pal, sp, fade, ease)
      if (ease > 0.002) drawSun(now, ease)
      ctx.globalAlpha = 1
    }

    const drawGalaxy = (now: number, dt: number, dark: boolean, pal: Palette, sp: Sprites, fade: number, ease: number) => {
      ctx.globalCompositeOperation = pal.blend

      // Champ d'étoiles : 3 profondeurs, scintillement, parallaxe au défilement et à la souris.
      for (const st of stars) {
        const y = (((st.y + py * st.z * 10) % h) + h) % h
        const x = (((st.x + px * st.z * 14) % w) + w) % w
        const tw = 0.5 + 0.5 * Math.sin(st.tw + now * 0.001 * st.sp)
        const a = tw * (0.35 + st.z * 0.65) * pal.starAlpha
        const s = st.s * (0.8 + tw * 0.4)
        ctx.globalAlpha = (a) * fade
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

      // Galaxie spirale, inclinée, qui remonte doucement au fil de la page.
      const small = w < 768
      const R = (small ? Math.max(w, h) * 0.5 : Math.min(w, h) * 0.66) * (1 - ease * 0.4)
      const cx = (small ? w * 0.62 : w * 0.7) + px * 18 + ease * w * 0.22
      const cy = h * 0.34 + py * 12
      const tilt = 0.42
      const rot = -0.38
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
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(rot)
        ctx.scale(1, squash)
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radius)
        for (const [o, c] of stops) g.addColorStop(o, c)
        ctx.globalAlpha = fade
        ctx.fillStyle = g
        ctx.fillRect(-radius, -radius, radius * 2, radius * 2)
        ctx.restore()
      }

      if (pal.halo) {
        ctx.globalCompositeOperation = 'source-over'
        glow(R * 1.05, [
          [0, pal.halo],
          [1, 'rgba(30,64,175,0)'],
        ])
        ctx.globalCompositeOperation = pal.blend
      }

      // Nuages de poussière (sous les étoiles).
      for (const d of dust) {
        const [x, y] = place(d)
        const s = d.size * (R / 520)
        if (x < -s || y < -s || x > w + s || y > h + s) continue
        ctx.globalAlpha = (d.al * pal.dustAlpha) * fade
        ctx.drawImage(sp.dust[d.c], x - s, y - s * 0.7, s * 2, s * 1.4)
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
        ctx.globalAlpha = (p.al * pal.armAlpha) * fade
        ctx.drawImage(sp.arm[p.c], x - p.size, y - p.size, p.size * 2, p.size * 2)
      }
      // Régions brillantes qui pulsent doucement.
      for (const p of hot) {
        const [x, y] = place(p)
        const pulse = 0.75 + 0.25 * Math.sin(now * 0.0012 + p.off)
        const s = p.size * pulse
        ctx.globalAlpha = (p.al * pulse * pal.armAlpha) * fade
        ctx.drawImage(sp.hot[p.c], x - s, y - s, s * 2, s * 2)
      }
      ctx.globalCompositeOperation = 'source-over'

      // Étoile filante de temps en temps.
      if (!comet && now > nextComet && fade > 0.9) {
        const fromLeft = Math.random() < 0.5
        comet = { x: fromLeft ? rand(0, w * 0.5) : rand(w * 0.5, w), y: rand(0, h * 0.35), vx: (fromLeft ? 1 : -1) * rand(700, 1000), vy: rand(250, 420), life: 0 }
      }
      if (comet) {
        comet.life += dt
        comet.x += comet.vx * dt
        comet.y += comet.vy * dt
        const len = 0.1
        const g = ctx.createLinearGradient(comet.x, comet.y, comet.x - comet.vx * len, comet.y - comet.vy * len)
        g.addColorStop(0, dark ? 'rgba(255,255,255,0.95)' : 'rgba(60,70,200,0.65)')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.globalAlpha = Math.max(0, 1 - comet.life / 0.9) * fade
        ctx.strokeStyle = g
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
      }
      ctx.globalAlpha = 1
    }

    /**
     * Soleil du mode clair, à gauche : halo chaud, rayons qui tournent lentement, couronne,
     * disque, reflets d'objectif et poussières dorées. « k » (0 → 1) le fait se lever.
     */
    const drawSun = (now: number, k: number) => {
      const small = w < 768
      const R = Math.min(w, h) * (small ? 0.15 : 0.11)
      const sx = w * (small ? 0.2 : 0.13) + px * 16
      const sy = h * (small ? 0.22 : 0.26) + py * 10 + (1 - k) * h * 0.6
      const radial = (x: number, y: number, r0: number, r1: number, stops: [number, string][]) => {
        const g = ctx.createRadialGradient(x, y, r0, x, y, r1)
        for (const [o, c] of stops) g.addColorStop(o, c)
        return g
      }
      ctx.globalCompositeOperation = 'source-over'

      // Ciel réchauffé autour du soleil.
      ctx.globalAlpha = k
      ctx.fillStyle = radial(sx, sy, 0, R * 7.5, [
        [0, 'rgba(255,212,140,0.55)'],
        [0.35, 'rgba(255,226,180,0.22)'],
        [1, 'rgba(255,240,220,0)'],
      ])
      ctx.fillRect(0, 0, w, h)

      // Rayons.
      const rays = 18
      const turn = now * 0.00004
      for (let i = 0; i < rays; i++) {
        const a = turn + (i / rays) * Math.PI * 2
        const len = R * (3.1 + 1.3 * Math.sin(i * 1.7 + now * 0.0004))
        const half = 0.05 + (i % 2) * 0.03
        ctx.globalAlpha = k * 0.85
        ctx.fillStyle = radial(sx, sy, R * 0.9, len, [
          [0, 'rgba(255,190,90,0.34)'],
          [1, 'rgba(255,190,90,0)'],
        ])
        ctx.beginPath()
        ctx.moveTo(sx, sy)
        ctx.arc(sx, sy, len, a - half, a + half)
        ctx.closePath()
        ctx.fill()
      }

      // Couronne et disque.
      ctx.globalAlpha = k
      ctx.fillStyle = radial(sx, sy, R * 0.8, R * 2.5, [
        [0, 'rgba(255,180,70,0.55)'],
        [1, 'rgba(255,180,70,0)'],
      ])
      ctx.beginPath()
      ctx.arc(sx, sy, R * 2.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = radial(sx - R * 0.25, sy - R * 0.25, R * 0.1, R * 1.05, [
        [0, '#fffdf3'],
        [0.55, '#ffe08a'],
        [1, '#ffa94d'],
      ])
      ctx.beginPath()
      ctx.arc(sx, sy, R, 0, Math.PI * 2)
      ctx.fill()

      // Reflets d'objectif, alignés entre le soleil et le centre de l'écran.
      const flares = [
        { t: 0.35, r: 0.4, a: 0.16, c: '255,190,110' },
        { t: 0.62, r: 0.2, a: 0.22, c: '120,170,255' },
        { t: 0.86, r: 0.6, a: 0.1, c: '255,170,90' },
        { t: 1.08, r: 0.28, a: 0.16, c: '140,190,255' },
      ]
      const dx = w * 0.62 - sx
      const dy = h * 0.62 - sy
      for (const f of flares) {
        const fx = sx + dx * f.t
        const fy = sy + dy * f.t
        ctx.globalAlpha = k * f.a
        ctx.fillStyle = radial(fx, fy, 0, R * f.r, [
          [0, `rgba(${f.c},0.9)`],
          [0.7, `rgba(${f.c},0.35)`],
          [1, `rgba(${f.c},0)`],
        ])
        ctx.beginPath()
        ctx.arc(fx, fy, R * f.r, 0, Math.PI * 2)
        ctx.fill()
      }

      // Poussières dorées qui flottent dans la lumière.
      ctx.fillStyle = '#f5a524'
      for (const m of motes) {
        const y = (((m.y - now * 0.012 * m.z + py * m.z * 10) % h) + h) % h
        const x = (((m.x + Math.sin(now * 0.0005 + m.ph) * 12 + px * m.z * 14) % w) + w) % w
        ctx.globalAlpha = k * (0.25 + 0.35 * m.z) * (0.6 + 0.4 * Math.sin(now * 0.002 + m.ph))
        ctx.beginPath()
        ctx.arc(x, y, m.s * m.z, 0, Math.PI * 2)
        ctx.fill()
      }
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
