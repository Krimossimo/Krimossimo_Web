import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { prefersReducedMotion } from '../../motion/effects'
import { announceLeave } from '../../motion/pageEvents'
import { sharedCover } from '../../motion/sharedCover'
import { canTransition, withTransition } from '../../motion/viewTransition'
import { preloadRoute } from '../../lib/routePreload'
import { routerBase } from '../../lib/proMode'

// Préfixe des routes (celui du site, plus /pro dans la version recruteur).
const base = routerBase
/** Durée de la sortie de page (doit rester égale à celle de `html[data-page='leaving']` dans index.css). */
const LEAVE_MS = 140
/** Départ de Kosmo (accueil → autre page) : doit rester égal à la durée de `k-buddy-depart` dans index.css. */
const KOSMO_DEPART_MS = 300

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

/**
 * Boutons « précédent » et « suivant » : il faut les entendre AVANT React Router, donc s'inscrire dès le
 * chargement de ce fichier (sur `window`, les écouteurs sont appelés dans leur ordre d'inscription).
 */
let onHistory: ((e: PopStateEvent) => void) | null = null
if (typeof window !== 'undefined') window.addEventListener('popstate', (e) => onHistory?.(e))

/** Chemin interne (sans le préfixe du site sur GitHub Pages). */
const inner = (path: string) => (base && path.startsWith(base) ? path.slice(base.length) : path) || '/'

function isOnScreen(el: Element | null): el is HTMLElement {
  if (!el) return false
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight
}

const findShared = (id: string | undefined) => (id ? document.querySelector<HTMLElement>(`#main [data-shared="${CSS.escape(id)}"]`) : null)

/** Couverture liée à un lien : dans le lien lui-même, ou dans le même bloc (bouton « Voir le projet »). */
const coverOf = (a: Element) =>
  a.querySelector<HTMLElement>('[data-shared]') ?? a.closest('[data-shared-scope]')?.querySelector<HTMLElement>('[data-shared]') ?? null

/**
 * Transition entre les pages, volontairement discrète : au clic sur un lien interne, la page s'estompe
 * (le fond galaxie reste visible et sa caméra part vers la page suivante), puis la nouvelle page
 * apparaît en fondu (animation `page-enter`). Rien ne recouvre l'écran.
 *
 * D'un projet à sa fiche, et retour : la couverture elle-même se déplace et change de taille.
 * « Réduire les animations » : navigation directe, sans effet.
 */
export function PageTransition() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const timer = useRef(0)
  /** Prévenu quand la nouvelle page est montée. */
  const arrived = useRef<(() => void) | null>(null)
  /** D'où est partie la dernière couverture : sur l'accueil, les images sont empilées, seule celle-là est visible au retour. */
  const departure = useRef({ path: '', id: '' })

  useEffect(() => {
    const root = document.documentElement
    /** Seul le dernier clic compte. */
    let clicks = 0

    /** La couverture `cover` se transforme en son équivalent sur la page suivante, s'il est à l'écran. */
    const morph = async (cover: HTMLElement, change: () => void, back = false) => {
      const id = cover.dataset.shared
      if (!back) departure.current = { path: inner(window.location.pathname), id: id ?? '' }
      let landing: HTMLElement | null = null
      sharedCover.src = cover.querySelector('img')?.currentSrc
      cover.style.viewTransitionName = 'k-cover'
      await withTransition('cover', async () => {
        const mounted = new Promise<void>((resolve) => (arrived.current = resolve))
        change()
        await Promise.race([mounted, wait(800)])
        cover.style.viewTransitionName = ''
        landing = findShared(id)
        const stacked = landing?.closest('.project-act')
        const wasHere = departure.current.path === inner(window.location.pathname) && departure.current.id === id
        if (isOnScreen(landing) && (!stacked || (back && wasHere))) landing.style.viewTransitionName = 'k-cover'
      })
      ;(landing as HTMLElement | null)?.style.removeProperty('view-transition-name')
      sharedCover.src = undefined
    }

    // Interception des clics sur les liens internes (avant React Router, en phase de capture).
    const onClick = async (e: MouseEvent) => {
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
      const go = to + url.search + url.hash
      announceLeave(to)

      // Kosmo est à l'écran (accueil, pas rangé) : il décolle avant que la page change.
      const kosmo = document.querySelector('.buddy:not([data-menu="1"]) .buddy-float')
      if (kosmo) root.dataset.kosmo = 'depart'
      // Fiche d'un projet : sa couverture fait le voyage. Retour vers la liste : pareil dans l'autre sens.
      const cover = coverOf(a) ?? document.querySelector<HTMLElement>('#main [data-shared-main]')
      const travels = canTransition() && isOnScreen(cover)
      if (!travels) root.dataset.page = 'leaving'

      // On change de page dès que la sortie est jouée ET que le code de la page est là
      // (en général déjà préchargé ; au plus 600 ms d'attente supplémentaire).
      const click = ++clicks
      await Promise.all([Promise.race([preloadRoute(to), wait(600)]), wait(kosmo ? KOSMO_DEPART_MS : travels ? 0 : LEAVE_MS)])
      if (click !== clicks) return
      if (travels) {
        void morph(cover, () => navigate(go))
      } else {
        navigate(go)
      }
      // Filet de sécurité : si la navigation n'a pas lieu, la page revient.
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        delete root.dataset.page
        delete root.dataset.kosmo
      }, 1200)
    }

    // Boutons « précédent » et « suivant » : la couverture repart vers sa place. On laisse d'abord le
    // navigateur photographier la page, puis on transmet l'événement à React Router.
    let replaying = false
    onHistory = (e) => {
      if (replaying) return
      clicks++
      const to = inner(window.location.pathname)
      announceLeave(to)
      // Certains téléphones animent déjà le geste « retour ».
      if (!canTransition() || (e as { hasUAVisualTransition?: boolean }).hasUAVisualTransition) return
      const id = to.match(/^\/projects\/([^/]+)/)?.[1]
      const cover = document.querySelector<HTMLElement>('#main [data-shared-main]') ?? findShared(id && `project-${id}`)
      if (!isOnScreen(cover)) return
      e.stopImmediatePropagation()
      void morph(cover, () => {
        replaying = true
        window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }))
        replaying = false
      }, true)
    }

    // Survol ou focus d'un lien interne : on précharge la page visée.
    const onIntent = (e: Event) => {
      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]')
      if (!a) return
      const url = new URL(a.href, window.location.href)
      if (url.origin !== window.location.origin || (base && !url.pathname.startsWith(base))) return
      void preloadRoute(inner(url.pathname))
    }
    document.addEventListener('click', onClick, true)
    document.addEventListener('pointerover', onIntent, { passive: true })
    document.addEventListener('pointerdown', onIntent, { passive: true })
    document.addEventListener('focusin', onIntent)
    return () => {
      clicks = -1
      document.removeEventListener('click', onClick, true)
      onHistory = null
      document.removeEventListener('pointerover', onIntent)
      document.removeEventListener('pointerdown', onIntent)
      document.removeEventListener('focusin', onIntent)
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
    arrived.current?.()
    arrived.current = null
  }, [pathname])

  return null
}
