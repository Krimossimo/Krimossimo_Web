/**
 * Moteur de la galaxie (canvas 2D, sans dépendance). Il ne touche jamais à la page : il reçoit un
 * canvas et des consignes. Il peut donc tourner dans un worker (galaxy.worker.ts), hors du fil
 * principal : défiler, cliquer ou changer de page n'est jamais ralenti par le fond animé.
 *
 * - une galaxie spirale à trois bras qui tourne lentement (le cœur plus vite que les bras),
 *   faite d'étoiles lumineuses, de nuages de poussière colorés et de régions brillantes ;
 * - un champ d'étoiles en 3 profondeurs qui scintillent (les plus brillantes avec une aigrette) ;
 * - de temps en temps, une étoile filante ;
 * - une caméra (cameras.ts) qui glisse d'un point de vue à l'autre quand on change de page.
 * Mode clair : la même galaxie tracée à l'encre bleue, comme sur une carte du ciel.
 */
import { mixCameras, type Camera } from './cameras'

export type GalaxyCanvas = HTMLCanvasElement | OffscreenCanvas
export type MakeCanvas = (width: number, height: number) => GalaxyCanvas
type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

export type GalaxyMessage =
  | { type: 'resize'; width: number; height: number; dpr: number }
  | { type: 'pointer'; x: number; y: number }
  /** Le visiteur défile : la galaxie tourne un peu plus vite (pixels parcourus). */
  | { type: 'scroll'; distance: number }
  | { type: 'theme'; dark: boolean; instant?: boolean }
  | { type: 'camera'; camera: Camera; instant?: boolean }
  /** Haut de page à l'écran et onglet visible : sinon, rien ne tourne. */
  | { type: 'run'; on: boolean }

export type GalaxySetup = { width: number; height: number; dpr: number; dark: boolean; reduced: boolean; camera: Camera }
export type Galaxy = { send: (message: GalaxyMessage) => void; destroy: () => void }

const context = (canvas: GalaxyCanvas) => canvas.getContext('2d') as Context | null

/** La spirale (des milliers de points) est dessinée sur un calque à demi-résolution, rafraîchi moins souvent. */
const LAYER_SCALE = 0.5
const LAYER_EVERY_MS = 50
/** Marge du calque : la souris le décale un peu, son bord ne doit jamais se voir. */
const EDGE = 24
/** Au-delà, des pixels en plus ne se voient pas (tout est flou et lumineux) mais coûtent cher. */
const MAX_PIXELS = 3_000_000
const CAMERA_MS = 1500
/** La galaxie s'efface à partir de cette hauteur (fraction de l'écran). */
const FADE_FROM = 0.65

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
function makeSprite(make: MakeCanvas, color: string, size = 32, core = 0.18): GalaxyCanvas {
  const c = make(size, size)
  const g = context(c)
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
function makeCloud(make: MakeCanvas, color: string, size = 64): GalaxyCanvas {
  const c = make(size, size)
  const g = context(c)
  if (!g) return c
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grad.addColorStop(0, color + 'aa')
  grad.addColorStop(0.5, color + '33')
  grad.addColorStop(1, color + '00')
  g.fillStyle = grad
  g.fillRect(0, 0, size, size)
  return c
}

type Sprites = { stars: GalaxyCanvas[]; arm: GalaxyCanvas[]; dust: GalaxyCanvas[]; hot: GalaxyCanvas[] }
function spritesFor(make: MakeCanvas, p: Palette): Sprites {
  return {
    stars: p.stars.map((c) => makeSprite(make, c, 24, 0.12)),
    arm: p.arm.map((c) => makeSprite(make, c, 24, 0.16)),
    dust: p.dust.map((c) => makeCloud(make, c)),
    hot: p.hot.map((c) => makeSprite(make, c, 32, 0.22)),
  }
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const wrap = (value: number, max: number) => ((value % max) + max) % max

export function createGalaxy(canvas: GalaxyCanvas, make: MakeCanvas, setup: GalaxySetup, onFirstFrame?: () => void): Galaxy | null {
  const ctx = context(canvas)
  const layer = make(1, 1)
  const gctx = context(layer)
  if (!ctx || !gctx) return null

  const { reduced } = setup
  const sprites = { dark: spritesFor(make, DARK), light: spritesFor(make, LIGHT) }
  let w = 0
  let h = 0
  let dpr = 1
  let stars: Star[] = []
  let arm: Particle[] = []
  let dust: Particle[] = []
  let hot: Particle[] = []
  let links: [number, number][] = []
  let builtFor = ''
  let fade: CanvasGradient | string = 'transparent'
  let comet: Comet | null = null
  // 0 = galaxie lumineuse (sombre), 1 = galaxie à l'encre (clair) ; « mix » glisse vers « target ».
  let mix = setup.dark ? 0 : 1
  let target = mix
  let camera = setup.camera
  let from = camera
  let to = camera
  let travel = 1
  let nextComet = performance.now() + rand(4000, 9000)
  let mx = 0
  let my = 0
  let px = 0
  let py = 0
  let scrolled = 0
  let spin = 0
  let last = performance.now()
  let lastLayer = -Infinity
  let frame = 0
  let running = false
  let started = false
  // Appareil lent : une image sur deux. Mesuré sur le temps réel de dessin, jamais supposé.
  let cost = 0
  let half = false

  /** Position dans un bras spiral : t de 0 (cœur) à 1 (bord). */
  const inArm = (t: number, spread: number) => (Math.floor(Math.random() * 3) * Math.PI * 2) / 3 + t * 3.6 + spread * gauss()

  const resize = (width: number, height: number, ratio: number) => {
    w = Math.max(1, width)
    h = Math.max(1, height)
    dpr = Math.min(ratio || 1, 2, Math.sqrt(MAX_PIXELS / (w * h)))
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    layer.width = Math.max(1, Math.round((w + EDGE * 2) * dpr * LAYER_SCALE))
    layer.height = Math.max(1, Math.round((h + EDGE * 2) * dpr * LAYER_SCALE))
    fade = ctx.createLinearGradient(0, h * FADE_FROM, 0, h)
    fade.addColorStop(0, 'rgba(0,0,0,0)')
    fade.addColorStop(1, '#000')
    lastLayer = -Infinity
    populate()
  }

  /** Crée les étoiles. Un simple redimensionnement garde le même ciel (positions en fraction de l'écran). */
  const populate = () => {
    const small = w < 768
    const count = Math.round(Math.min(320, Math.max(120, (w * h) / 6000)))
    const key = `${small} ${Math.round(count / 40)}`
    if (key === builtFor) return
    builtFor = key
    stars = Array.from({ length: count }, () => {
      const z = Math.random() < 0.6 ? 0.3 : Math.random() < 0.7 ? 0.6 : 1
      return {
        x: Math.random(),
        y: Math.random(),
        z,
        s: z === 1 ? rand(2.2, 3.6) : rand(1.2, 2.4),
        tw: rand(0, Math.PI * 2),
        sp: rand(0.6, 2.2),
        c: Math.floor(Math.random() * 4),
        glint: z === 1 && Math.random() < 0.18,
      }
    })
    // Constellations du mode clair : chaque étoile proche est reliée à sa plus proche voisine.
    links = []
    const near = stars.map((star, i) => ({ star, i })).filter(({ star }) => star.z === 1)
    for (const { star, i } of near.slice(0, 22)) {
      let best = -1
      let bestDistance = Math.min(w, h) * 0.22
      for (const { star: other, i: j } of near) {
        const distance = Math.hypot((other.x - star.x) * w, (other.y - star.y) * h)
        if (j !== i && distance < bestDistance) {
          bestDistance = distance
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

  /** Place d'une étoile du fond : décalée par la souris et par la caméra, plus ou moins selon sa profondeur. */
  const starAt = (star: Star): [number, number] => {
    const shift = star.z * 0.3
    return [
      wrap(star.x * w + px * star.z * 14 + (camera.x - 0.7) * w * shift, w),
      wrap(star.y * h + py * star.z * 10 + (camera.y - 0.34) * h * shift, h),
    ]
  }

  const draw = (now: number) => {
    const dt = Math.min(64, Math.max(0, now - last)) / 1000
    last = now
    // La souris décale doucement les plans.
    const follow = 1 - Math.exp(-dt * 3.2)
    px += (mx - px) * follow
    py += (my - py) * follow
    // Défiler ou changer de page fait tourner la galaxie plus vite, le temps du mouvement.
    if (travel < 1) {
      travel = Math.min(1, travel + (dt * 1000) / CAMERA_MS)
      camera = mixCameras(from, to, easeInOut(travel))
    }
    const rush = Math.sin(Math.PI * travel) * 7
    spin += dt * (1 + Math.min(scrolled, 60) * 0.06 + rush)
    scrolled *= Math.exp(-dt * 9)
    mix = target > mix ? Math.min(target, mix + dt / 1.4) : Math.max(target, mix - dt / 1.4)
    const light = easeInOut(mix)
    const dark = 1 - light

    // Spirale : redessinée de temps en temps ; à chaque image seulement quand la caméra bouge.
    if (now - lastLayer >= LAYER_EVERY_MS || travel < 1) {
      lastLayer = now
      const scale = dpr * LAYER_SCALE
      gctx.setTransform(scale, 0, 0, scale, 0, 0)
      gctx.clearRect(0, 0, w + EDGE * 2, h + EDGE * 2)
      gctx.setTransform(scale, 0, 0, scale, EDGE * scale, EDGE * scale)
      if (dark > 0.002) drawSpiral(gctx, now, true, DARK, sprites.dark, dark)
      if (light > 0.002) drawSpiral(gctx, now, false, LIGHT, sprites.light, light)
      gctx.globalAlpha = 1
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    if (dark > 0.002) drawStars(now, DARK, sprites.dark, dark)
    if (light > 0.002) {
      drawChart(light)
      drawStars(now, LIGHT, sprites.light, light)
    }
    // Calque de la spirale : en lumière additive sur fond sombre, posé simplement sur fond clair.
    ctx.globalAlpha = camera.light
    ctx.globalCompositeOperation = dark >= 0.5 ? 'lighter' : 'source-over'
    ctx.drawImage(layer, px * 18 - EDGE, py * 12 - EDGE, w + EDGE * 2, h + EDGE * 2)
    ctx.globalCompositeOperation = 'source-over'
    drawComet(now, dt, dark >= 0.5, dark > 0.9 || light > 0.9)
    ctx.globalAlpha = 1
    // Fondu vers le bas de l'écran, dessiné ici plutôt qu'avec un masque sur la page (bien plus lourd).
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = fade
    ctx.fillRect(0, h * FADE_FROM, w, h * (1 - FADE_FROM) + 1)
    ctx.globalCompositeOperation = 'source-over'
    if (!started) {
      started = true
      onFirstFrame?.()
    }
  }

  /** Position et taille de la galaxie, selon la caméra (communes à la spirale et à la carte du ciel). */
  const geometry = () => ({
    R: (w < 768 ? Math.max(w, h) * 0.5 : Math.min(w, h) * 0.66) * camera.scale,
    cx: w * camera.x,
    cy: h * camera.y,
    tilt: camera.tilt,
    rot: camera.rot,
  })

  /** Champ d'étoiles : 3 profondeurs, scintillement, parallaxe (écran principal, chaque image). */
  const drawStars = (now: number, pal: Palette, sp: Sprites, fade: number) => {
    ctx.globalCompositeOperation = pal.blend
    for (const star of stars) {
      const [x, y] = starAt(star)
      const tw = 0.5 + 0.5 * Math.sin(star.tw + now * 0.001 * star.sp)
      const s = star.s * (0.8 + tw * 0.4)
      ctx.globalAlpha = tw * (0.35 + star.z * 0.65) * pal.starAlpha * fade
      ctx.drawImage(sp.stars[star.c], x - s, y - s, s * 2, s * 2)
      if (star.glint && tw > 0.6) {
        // Aigrette des étoiles les plus brillantes.
        ctx.globalAlpha = (tw - 0.6) * 1.6 * pal.starAlpha * fade
        ctx.fillStyle = pal.stars[star.c]
        const l = 5 + tw * 6
        ctx.fillRect(x - l, y - 0.35, l * 2, 0.7)
        ctx.fillRect(x - 0.35, y - l, 0.7, l * 2)
      }
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  /** Galaxie spirale inclinée (sur le calque hors écran `g`). */
  const drawSpiral = (g: Context, now: number, dark: boolean, pal: Palette, sp: Sprites, fade: number) => {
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
      if (x < -s - EDGE || y < -s - EDGE || x > w + s + EDGE || y > h + s + EDGE) continue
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
      if (x < -EDGE || y < -EDGE || x > w + EDGE || y > h + EDGE) continue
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
  const drawComet = (now: number, dt: number, dark: boolean, allowed: boolean) => {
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
    ctx.strokeStyle = ctx.fillStyle = '#2b4fd0'
    ctx.lineWidth = 1
    // Orbites
    ctx.setLineDash([3, 7])
    ctx.globalAlpha = k * 0.22 * camera.light
    for (const f of [0.55, 0.85, 1.15]) {
      ctx.beginPath()
      ctx.ellipse(cx + px * 18, cy + py * 12, R * f, R * f * tilt, rot, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.setLineDash([])
    // Constellations : de fins traits entre étoiles voisines (pas à travers tout l'écran quand l'une en sort).
    const reach = Math.min(w, h) * 0.3
    const marked = new Map<number, [number, number]>()
    ctx.globalAlpha = k * 0.3
    ctx.beginPath()
    for (const [a, b] of links) {
      const [ax, ay] = starAt(stars[a])
      const [bx, by] = starAt(stars[b])
      if (Math.hypot(bx - ax, by - ay) > reach) continue
      ctx.moveTo(ax, ay)
      ctx.lineTo(bx, by)
      marked.set(a, [ax, ay]).set(b, [bx, by])
    }
    ctx.stroke()
    // Repères en croix sur les étoiles reliées.
    ctx.globalAlpha = k * 0.45
    for (const [x, y] of marked.values()) {
      ctx.fillRect(x - 3, y - 0.5, 6, 1)
      ctx.fillRect(x - 0.5, y - 3, 1, 6)
    }
    ctx.restore()
  }

  const nextFrame = (callback: (now: number) => void) =>
    typeof requestAnimationFrame === 'function' ? requestAnimationFrame(callback) : (setTimeout(() => callback(performance.now()), 16) as unknown as number)
  const cancelFrame = (id: number) => (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(id) : clearTimeout(id))

  let odd = false
  const loop = (now: number) => {
    frame = nextFrame(loop)
    odd = !odd
    if (half && odd && travel >= 1) return
    const start = performance.now()
    draw(now)
    if (travel >= 1) {
      cost += (performance.now() - start - cost) * 0.05
      if (cost > 9) half = true
      else if (cost < 5) half = false
    }
  }
  /** « Réduire les animations » : une image fixe, redessinée seulement quand quelque chose change. */
  const still = () => {
    travel = 1
    camera = to
    mix = target
    lastLayer = -Infinity
    draw(performance.now())
  }
  const run = (on: boolean) => {
    if (reduced || on === running) return
    running = on
    cancelFrame(frame)
    last = performance.now()
    if (on) frame = nextFrame(loop)
  }

  const send = (message: GalaxyMessage) => {
    switch (message.type) {
      case 'resize':
        resize(message.width, message.height, message.dpr)
        break
      case 'pointer':
        mx = message.x
        my = message.y
        return
      case 'scroll':
        scrolled = Math.max(scrolled, message.distance)
        return
      case 'theme':
        target = message.dark ? 0 : 1
        lastLayer = -Infinity
        if (message.instant) mix = target
        break
      case 'camera':
        // Galaxie hors de l'écran : on fait l'essentiel du chemin tout de suite, elle finit de se poser à l'arrivée.
        from = running ? camera : mixCameras(camera, message.camera, 0.75)
        to = message.camera
        travel = message.instant ? 1 : 0
        if (message.instant) camera = to
        lastLayer = -Infinity
        break
      case 'run':
        run(message.on)
        return
    }
    if (reduced) still()
    // En pause (haut de page hors écran) : on retient la consigne et on garde une image à jour.
    else if (!running && message.type !== 'camera') draw(performance.now())
  }

  resize(setup.width, setup.height, setup.dpr)
  draw(performance.now())
  return { send, destroy: () => run(false) }
}
