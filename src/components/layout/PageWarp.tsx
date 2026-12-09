import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { prefersReducedMotion } from '../../motion/effects'

const base = import.meta.env.BASE_URL.replace(/\/$/, '')
const COVER_MS = 380
const REVEAL_MS = 820

/** Chemin interne (sans le préfixe du site sur GitHub Pages). */
const inner = (path: string) => (base && path.startsWith(base) ? path.slice(base.length) : path) || '/'

/**
 * Transition entre les pages, façon « saut dans l'hyperespace » :
 * 1. au clic sur un lien interne, un portail bleu nuit s'ouvre depuis le point cliqué
 *    et recouvre l'écran, avec des traînées d'étoiles et le logo au centre ;
 * 2. la nouvelle page se charge derrière ;
 * 3. le portail se referme vers le centre et dévoile la page.
 * Le bouton « précédent » du navigateur joue la sortie du portail (étape 3).
 * « Réduire les animations » : navigation directe, sans portail.
 */
export function PageWarp() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [phase, setPhase] = useState<'idle' | 'cover' | 'reveal'>('idle')
  const [origin, setOrigin] = useState({ x: 50, y: 50 })
  const first = useRef(true)
  const timer = useRef(0)

  // Interception des clics sur les liens internes (avant React Router, en phase de capture).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href]')
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return
      const url = new URL(a.href, window.location.href)
      if (url.origin !== window.location.origin) return
      if (base && !url.pathname.startsWith(base)) return
      const to = inner(url.pathname)
      // Même page (ancre, logo sur l'accueil…) : comportement habituel.
      if (to === inner(window.location.pathname) || prefersReducedMotion()) return
      e.preventDefault()
      const x = e.detail === 0 ? 50 : (e.clientX / window.innerWidth) * 100
      const y = e.detail === 0 ? 50 : (e.clientY / window.innerHeight) * 100
      setOrigin({ x, y })
      setPhase('cover')
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => navigate(to + url.search + url.hash), COVER_MS)
    }
    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      window.clearTimeout(timer.current)
    }
  }, [navigate])

  // Nouvelle page affichée : le portail se referme et la dévoile.
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (prefersReducedMotion()) return
    setPhase('reveal')
    const id = window.setTimeout(() => setPhase('idle'), REVEAL_MS)
    return () => window.clearTimeout(id)
  }, [pathname])

  return (
    <div
      aria-hidden="true"
      className={`warp warp-${phase}`}
      style={{ '--wx': `${origin.x}%`, '--wy': `${origin.y}%` } as CSSProperties}
    >
      <img src={`${import.meta.env.BASE_URL}images/krimossimo-logo-128.webp`} alt="" width={128} height={128} className="warp-logo" />
    </div>
  )
}
