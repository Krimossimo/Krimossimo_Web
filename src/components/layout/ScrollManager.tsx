import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'

const STORAGE_KEY = 'krimossimo-scroll'
const MAX_ENTRIES = 40

function readSaved(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, number>
  } catch {
    return {}
  }
}

const wasReloaded = () => {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  return entry?.type === 'reload' || entry?.type === 'back_forward'
}

const jump = (top: number) => window.scrollTo({ top, left: 0, behavior: 'instant' })

/** Revient à `top` ; si la page n'est pas encore assez haute (contenu en chargement), attend un peu. */
function restore(top: number): () => void {
  jump(top)
  const done = () => Math.abs(window.scrollY - top) < 2
  if (done()) return () => {}
  const grow = new ResizeObserver(() => {
    jump(top)
    if (done()) stop()
  })
  const stop = () => {
    grow.disconnect()
    window.clearTimeout(limit)
    for (const name of ['wheel', 'touchstart', 'keydown'] as const) window.removeEventListener(name, stop)
  }
  const limit = window.setTimeout(stop, 3000)
  // Le visiteur a la priorité : dès qu'il touche à la page, on n'insiste plus.
  for (const name of ['wheel', 'touchstart', 'keydown'] as const) window.addEventListener(name, stop, { passive: true })
  grow.observe(document.body)
  return stop
}

/**
 * Position de défilement : une nouvelle page s'ouvre en haut ; « précédent », « suivant » et
 * l'actualisation ramènent exactement où l'on était, avant même que la page s'affiche (pas de saut).
 */
export function ScrollManager() {
  const location = useLocation()
  const type = useNavigationType()
  const positions = useRef<Record<string, number>>(null)
  const entry = useRef('')
  const lastPath = useRef<string | null>(null)

  useLayoutEffect(() => {
    positions.current ??= readSaved()
    const first = lastPath.current === null
    const samePage = lastPath.current === location.pathname
    lastPath.current = location.pathname
    entry.current = `${location.key} ${location.pathname}`
    if (first ? wasReloaded() : type === 'POP') return restore(positions.current[entry.current] ?? 0)
    if (!first && !samePage) jump(0)
  }, [location, type])

  useEffect(() => {
    const previous = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    const remember = () => {
      if (positions.current) positions.current[entry.current] = Math.round(window.scrollY)
    }
    const save = () => {
      try {
        const entries = Object.entries(positions.current ?? {}).slice(-MAX_ENTRIES)
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)))
      } catch {
        /* stockage indisponible : seule l'actualisation repart du haut */
      }
    }
    window.addEventListener('scroll', remember, { passive: true })
    window.addEventListener('pagehide', save)
    return () => {
      window.history.scrollRestoration = previous
      window.removeEventListener('scroll', remember)
      window.removeEventListener('pagehide', save)
    }
  }, [])

  return null
}
