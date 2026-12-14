import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { prefersReducedMotion } from '../../motion/effects'
import { routerBase } from '../../lib/proMode'

// Préfixe des routes (celui du site, plus /pro dans la version recruteur).
const base = routerBase
/** Durée de la sortie de page (doit rester égale à celle de `html[data-page='leaving']` dans index.css). */
const LEAVE_MS = 220
/** Départ de Kosmo (accueil → autre page) : doit rester égal à la durée de `k-buddy-depart` dans index.css. */
const KOSMO_DEPART_MS = 460

/** Chemin interne (sans le préfixe du site sur GitHub Pages). */
const inner = (path: string) => (base && path.startsWith(base) ? path.slice(base.length) : path) || '/'

/**
 * Transition entre les pages, volontairement discrète et transparente :
 * au clic sur un lien interne, la page s'estompe doucement (le fond galaxie reste visible,
 * il s'illumine à peine), puis la nouvelle page apparaît en fondu (animation `page-enter`).
 * Rien ne recouvre l'écran. Le bouton « précédent » du navigateur ne joue que l'apparition.
 * « Réduire les animations » : navigation directe, sans effet.
 *
 * Rôle de ce composant : retarder la navigation le temps de la sortie et poser
 * `data-page="leaving"` sur <html> ; tout le rendu est en CSS.
 */
export function PageTransition() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const timer = useRef(0)

  // Interception des clics sur les liens internes (avant React Router, en phase de capture).
  useEffect(() => {
    const root = document.documentElement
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
      root.dataset.page = 'leaving'
      // Kosmo est à l'écran (accueil, pas rangé) : il décolle avant que la page change.
      const kosmo = document.querySelector('.buddy:not([data-menu="1"]) .buddy-float')
      if (kosmo) root.dataset.kosmo = 'depart'
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        navigate(to + url.search + url.hash)
        // Filet de sécurité : si la navigation n'a pas lieu, la page revient.
        timer.current = window.setTimeout(() => {
          delete root.dataset.page
          delete root.dataset.kosmo
        }, 1200)
      }, kosmo ? KOSMO_DEPART_MS : LEAVE_MS)
    }
    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      window.clearTimeout(timer.current)
      delete root.dataset.page
      delete root.dataset.kosmo
    }
  }, [navigate])

  // Nouvelle page montée : on retire l'état « sortie » avant l'affichage, la page entre en fondu.
  useLayoutEffect(() => {
    window.clearTimeout(timer.current)
    delete document.documentElement.dataset.page
    delete document.documentElement.dataset.kosmo
  }, [pathname])

  return null
}
