import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../../motion/effects'

/**
 * Galaxie animée derrière tout le site (canvas, sans dépendance) :
 * - une galaxie spirale qui tourne lentement (le cœur plus vite que les bras) ;
 * - un champ d'étoiles en 3 profondeurs qui scintillent et glissent au défilement ;
 * - de temps en temps, une étoile filante.
 * La souris décale légèrement les plans (parallaxe). Rendu en petits pixels carrés.
 * « Réduire les animations » : une image fixe.
 */

type Star = { x: number; y: number; z: number; s: number; tw: number; sp: number; c: number }
type Dust = { r: number; a: number; w: number; s: number; c: number; al: number }
type Comet = { x: number; y: number; vx: number; vy: number; life: number }

const DARK = {
  stars: ['#ffffff', '#cfe0ff', '#b9c6ff', '#e6d4ff'],
  dust: ['#fff4ea', '#e9d6ff', '#a9b9ff', '#7f9bff', '#c58bff', '#ff8fd8', '#6f86ff'],
  core: ['rgba(255,236,250,0.55)', 'rgba(170,140,255,0.22)', 'rgba(80,100,255,0)'],
  starAlpha: 1,
  dustAlpha: 1,
  blend: 'lighter' as GlobalCompositeOperation,
  halo: '',
  grow: 0,
}
// Mode clair : galaxie « encre » indigo et violette, plus dense, sur un halo de crépuscule.
const LIGHT = {
  stars: ['#2b3bb5', '#4b3fc4', '#1f5ad0', '#6a3fd0'],
  dust: ['#6d4aff', '#4a5df0', '#2f4bd8', '#3d63ff', '#8b47e6', '#c04ad0', '#2a45c8'],
  core: ['rgba(110,80,255,0.55)', 'rgba(90,100,240,0.24)', 'rgba(90,100,240,0)'],
  starAlpha: 0.85,
  dustAlpha: 0.95,
  blend: 'source-over' as GlobalCompositeOperation,
  halo: 'rgba(52,44,170,0.16)',
  grow: 1,
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5

export function GalaxyBackground() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduced = prefersReducedMotion()
    const isDark = () => document.documentElement.classList.contains('dark')
    let w = 0
    let h = 0
    let dpr = 1
    let stars: Star[] = []
    let dust: Dust[] = []
    let comet: Comet | null = null
    let nextComet = performance.now() + rand(4000, 9000)
    let mx = 0
    let my = 0
    let px = 0
    let py = 0
    let scrollY = window.scrollY
    let spin = 0
    let last = performance.now()
    let raf = 0

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      const small = w < 768
      const starCount = Math.round(Math.min(420, Math.max(140, (w * h) / 5200)))
      stars = Array.from({ length: starCount }, () => {
        const z = Math.random() < 0.6 ? 0.3 : Math.random() < 0.7 ? 0.6 : 1
        return { x: Math.random() * w, y: Math.random() * h, z, s: z === 1 && Math.random() < 0.4 ? 2 : 1, tw: rand(0, Math.PI * 2), sp: rand(0.6, 2.2), c: Math.floor(Math.random() * 4) }
      })
      const arms = 3
      const count = small ? 750 : 1700
      dust = Array.from({ length: count }, () => {
        const t = Math.random() ** 0.7
        const arm = Math.floor(Math.random() * arms)
        const spread = (0.42 - t * 0.22) * gauss()
        // Couleur : cœur chaud, bras bleus et violets, touches roses.
        const c = t < 0.1 ? (Math.random() < 0.6 ? 0 : 1) : t < 0.35 ? 1 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 5)
        return {
          r: t,
          a: (arm * Math.PI * 2) / arms + t * 3.4 + spread,
          w: 0.05 / (0.25 + t),
          s: Math.random() < 0.12 ? 2 : 1,
          c,
          al: (1 - t * 0.75) * rand(0.35, 1),
        }
      })
    }

    const draw = (now: number) => {
      const dt = Math.min(64, now - last) / 1000
      last = now
      const pal = isDark() ? DARK : LIGHT
      // La souris décale doucement les plans ; le défilement fait tourner un peu plus vite.
      px += (mx - px) * 0.05
      py += (my - py) * 0.05
      const sy = window.scrollY
      const vel = Math.abs(sy - scrollY)
      scrollY = sy
      spin += dt * (1 + Math.min(vel, 60) * 0.06)

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      // Étoiles : 3 profondeurs, scintillement, parallaxe au défilement et à la souris.
      for (const st of stars) {
        const y = (((st.y - sy * st.z * 0.12 + py * st.z * 10) % h) + h) % h
        const x = (((st.x + px * st.z * 14) % w) + w) % w
        const tw = 0.55 + 0.45 * Math.sin(st.tw + now * 0.001 * st.sp)
        ctx.globalAlpha = tw * (0.35 + st.z * 0.65) * pal.starAlpha
        ctx.fillStyle = pal.stars[st.c]
        ctx.fillRect(Math.round(x), Math.round(y), st.s + pal.grow * 0.5, st.s + pal.grow * 0.5)
      }

      // Galaxie spirale, inclinée, qui remonte doucement au fil de la page.
      const small = w < 768
      const R = small ? Math.max(w, h) * 0.5 : Math.min(w, h) * 0.62
      const cx = (small ? w * 0.62 : w * 0.7) + px * 18
      const cy = h * 0.34 - Math.min(sy * 0.06, h * 0.3) + py * 12
      const tilt = 0.42
      const rot = -0.38
      const cr = Math.cos(rot)
      const sr = Math.sin(rot)

      if (pal.halo) {
        const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.05)
        halo.addColorStop(0, pal.halo)
        halo.addColorStop(1, 'rgba(52,44,170,0)')
        ctx.fillStyle = halo
        ctx.beginPath()
        ctx.ellipse(cx, cy, R * 1.05, R * 1.05 * 0.6, rot, 0, Math.PI * 2)
        ctx.fill()
      }

      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.45)
      core.addColorStop(0, pal.core[0])
      core.addColorStop(0.35, pal.core[1])
      core.addColorStop(1, pal.core[2])
      ctx.globalAlpha = 1
      ctx.fillStyle = core
      ctx.beginPath()
      ctx.ellipse(cx, cy, R * 0.45, R * 0.45 * 0.62, rot, 0, Math.PI * 2)
      ctx.fill()

      ctx.globalCompositeOperation = pal.blend
      for (const d of dust) {
        const ang = d.a + spin * d.w * 0.6
        const r = d.r * R
        const lx = Math.cos(ang) * r
        const ly = Math.sin(ang) * r * tilt
        const x = cx + lx * cr - ly * sr
        const y = cy + lx * sr + ly * cr
        if (x < -4 || y < -4 || x > w + 4 || y > h + 4) continue
        ctx.globalAlpha = d.al * pal.dustAlpha
        ctx.fillStyle = pal.dust[d.c]
        const ds = d.s + (pal.grow && d.c % 2 ? 1 : 0)
        ctx.fillRect(Math.round(x), Math.round(y), ds, ds)
      }
      ctx.globalCompositeOperation = 'source-over'

      // Étoile filante de temps en temps.
      if (!comet && now > nextComet) {
        const fromLeft = Math.random() < 0.5
        comet = { x: fromLeft ? rand(0, w * 0.5) : rand(w * 0.5, w), y: rand(0, h * 0.35), vx: (fromLeft ? 1 : -1) * rand(700, 1000), vy: rand(250, 420), life: 0 }
      }
      if (comet) {
        comet.life += dt
        comet.x += comet.vx * dt
        comet.y += comet.vy * dt
        const len = 0.09
        const g = ctx.createLinearGradient(comet.x, comet.y, comet.x - comet.vx * len, comet.y - comet.vy * len)
        const head = isDark() ? 'rgba(255,255,255,0.9)' : 'rgba(60,70,200,0.6)'
        g.addColorStop(0, head)
        g.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.globalAlpha = Math.max(0, 1 - comet.life / 0.9)
        ctx.strokeStyle = g
        ctx.lineWidth = 1.5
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
    const onVisibility = () => (document.hidden ? cancelAnimationFrame(raf) : start())
    // Changement de thème : en mode réduit, il faut redessiner l'image fixe.
    const themeObserver = new MutationObserver(() => reduced && draw(performance.now()))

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
      themeObserver.disconnect()
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 size-full" />
}
