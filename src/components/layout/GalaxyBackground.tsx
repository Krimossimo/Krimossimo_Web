import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { prefersReducedMotion } from '../../motion/effects'
import { LEAVE_EVENT, type LeaveDetail } from '../../motion/pageEvents'
import { cameraFor } from './galaxy/cameras'
import type { Galaxy, GalaxyMessage, GalaxySetup } from './galaxy/engine'
import type { WorkerMessage } from './galaxy/galaxy.worker'

const isSmall = () => window.innerWidth < 768
const isDark = () => document.documentElement.classList.contains('dark')

/** Le navigateur sait-il dessiner en 2D dans un worker ? (Safari depuis la version 16.4.) */
function canUseWorker(): boolean {
  try {
    return (
      typeof Worker === 'function' &&
      'transferControlToOffscreen' in HTMLCanvasElement.prototype &&
      new OffscreenCanvas(1, 1).getContext('2d') !== null
    )
  } catch {
    return false
  }
}

/** Démarre la galaxie dans un worker si possible, sinon sur la page (moteur téléchargé à part). */
function startGalaxy(canvas: HTMLCanvasElement, setup: GalaxySetup, onReady: () => void): Galaxy {
  if (canUseWorker()) {
    const worker = new Worker(new URL('./galaxy/galaxy.worker.ts', import.meta.url), { type: 'module' })
    const post = (message: WorkerMessage, transfer: Transferable[] = []) => worker.postMessage(message, transfer)
    worker.onmessage = onReady
    const offscreen = canvas.transferControlToOffscreen()
    post({ type: 'start', canvas: offscreen, setup }, [offscreen])
    return { send: (message) => post(message), destroy: () => worker.terminate() }
  }
  let galaxy: Galaxy | null = null
  let stopped = false
  const waiting: GalaxyMessage[] = []
  void import('./galaxy/engine').then(({ createGalaxy }) => {
    if (stopped) return
    const make = (width: number, height: number) => Object.assign(document.createElement('canvas'), { width, height })
    galaxy = createGalaxy(canvas, make, setup, onReady)
    waiting.forEach((message) => galaxy?.send(message))
  })
  return {
    send: (message) => (galaxy ? galaxy.send(message) : waiting.push(message)),
    destroy: () => {
      stopped = true
      galaxy?.destroy()
    },
  }
}

/**
 * Fond animé en haut de chaque page : une galaxie lumineuse en mode sombre, une carte du ciel à
 * l'encre bleue en mode clair. Le dessin est dans galaxy/engine.ts ; ce composant lui transmet la
 * taille de l'écran, la souris, le thème et la page affichée (galaxy/cameras.ts).
 * En pause dès que le haut de la page n'est plus à l'écran ou que l'onglet est masqué.
 */
export function GalaxyBackground() {
  const hostRef = useRef<HTMLDivElement>(null)
  const galaxyRef = useRef<Galaxy | null>(null)
  const { pathname } = useLocation()
  const pathRef = useRef(pathname)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const canvas = document.createElement('canvas')
    canvas.className = 'galaxy-canvas absolute inset-0 size-full'
    host.append(canvas)

    const size = () => ({ width: host.clientWidth, height: host.clientHeight, dpr: window.devicePixelRatio || 1 })
    const galaxy = startGalaxy(
      canvas,
      { ...size(), dark: isDark(), reduced: prefersReducedMotion(), camera: cameraFor(pathRef.current, isSmall()) },
      () => canvas.classList.add('is-ready'),
    )
    galaxyRef.current = galaxy

    // Souris et défilement : au plus un message par image.
    let frame = 0
    let pointer: { x: number; y: number } | null = null
    let scrollY = window.scrollY
    const flush = () => {
      frame = 0
      if (pointer) galaxy.send({ type: 'pointer', ...pointer })
      pointer = null
      const distance = Math.abs(window.scrollY - scrollY)
      scrollY = window.scrollY
      if (distance > 1) galaxy.send({ type: 'scroll', distance })
    }
    let inView = true
    const schedule = () => {
      if (!frame && inView) frame = requestAnimationFrame(flush)
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      pointer = { x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5 }
      schedule()
    }

    const refresh = () => galaxy.send({ type: 'run', on: inView && !document.hidden })
    const inViewObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      refresh()
    })
    inViewObserver.observe(host)

    let { width, height } = size()
    const sizeObserver = new ResizeObserver(() => {
      const next = size()
      if (next.width === width && next.height === height) return
      ;({ width, height } = next)
      galaxy.send({ type: 'resize', ...next })
      galaxy.send({ type: 'camera', camera: cameraFor(pathRef.current, isSmall()), instant: true })
    })
    sizeObserver.observe(host)

    // Changement de thème : fondu de l'une à l'autre, pendant que le nouveau thème s'ouvre en cercle.
    let dark = isDark()
    const themeObserver = new MutationObserver(() => {
      if (isDark() === dark) return
      dark = !dark
      galaxy.send({ type: 'theme', dark, instant: !inView })
    })

    refresh()
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', schedule, { passive: true })
    document.addEventListener('visibilitychange', refresh)
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', schedule)
      document.removeEventListener('visibilitychange', refresh)
      inViewObserver.disconnect()
      sizeObserver.disconnect()
      themeObserver.disconnect()
      galaxy.destroy()
      galaxyRef.current = null
      canvas.remove()
    }
  }, [])

  // La caméra part dès le clic (LEAVE_EVENT), sans attendre que la nouvelle page soit affichée.
  useEffect(() => {
    const go = (path: string) => {
      if (path === pathRef.current) return
      pathRef.current = path
      galaxyRef.current?.send({ type: 'camera', camera: cameraFor(path, isSmall()) })
    }
    go(pathname)
    const onLeave = (e: Event) => go((e as CustomEvent<LeaveDetail>).detail.to)
    window.addEventListener(LEAVE_EVENT, onLeave)
    return () => window.removeEventListener(LEAVE_EVENT, onLeave)
  }, [pathname])

  return <div ref={hostRef} aria-hidden="true" className="absolute inset-0" />
}
