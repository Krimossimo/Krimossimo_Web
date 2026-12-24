/**
 * Pages publiques chargées à la demande (découpage du code) et préchargées à l'avance :
 * - au survol ou au focus d'un lien interne (voir PageTransition) ;
 * - pendant les temps morts du navigateur, peu après l'affichage de la première page.
 * Ainsi le premier chargement est léger, et changer de page reste instantané.
 */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

type Loader = () => Promise<{ default: ComponentType }>
type PreloadablePage = LazyExoticComponent<ComponentType> & { preload: () => Promise<unknown> }

function page(load: Loader): PreloadablePage {
  let promise: Promise<{ default: ComponentType }> | undefined
  const once = () => (promise ??= load())
  return Object.assign(lazy(once), { preload: once })
}

export const AboutPage = page(() => import('../pages/AboutPage'))
export const ProjectsPage = page(() => import('../pages/ProjectsPage'))
export const ProjectDetailPage = page(() => import('../pages/ProjectDetailPage'))
export const ShopPage = page(() => import('../pages/ShopPage'))
export const ServicesPage = page(() => import('../pages/ServicesPage'))
export const ActivitiesPage = page(() => import('../pages/ActivitiesPage'))
export const ContactPage = page(() => import('../pages/ContactPage'))
export const CartPage = page(() => import('../pages/CartPage'))
export const CheckoutPage = page(() => import('../pages/CheckoutPage'))
export const AutomationPage = page(() => import('../pages/AutomationPage'))
export const LegalPage = page(() => import('../pages/LegalPage'))
export const NotFoundPage = page(() => import('../pages/NotFoundPage'))

/** Page correspondant à un chemin interne (sans le préfixe du site). */
function pageFor(path: string): PreloadablePage | null {
  const [first, second] = path.split(/[?#]/)[0].split('/').filter(Boolean)
  switch (first) {
    case undefined:
    case 'admin':
      return null // accueil : déjà dans le premier chargement ; administration : chargée par App.tsx
    case 'about':
      return AboutPage
    case 'projects':
      return second ? ProjectDetailPage : ProjectsPage
    case 'shop':
      return ShopPage
    case 'services':
      return ServicesPage
    case 'activities':
      return ActivitiesPage
    case 'contact':
      return ContactPage
    case 'automatisation':
      return AutomationPage
    case 'mentions-legales':
      return LegalPage
    case 'cart':
      return CartPage
    case 'checkout':
      return CheckoutPage
    default:
      return NotFoundPage
  }
}

/** Précharge le code d'une page ; ne rejette jamais (un échec réseau sera retenté à la navigation). */
export function preloadRoute(path: string): Promise<void> {
  const target = pageFor(path)
  return target ? target.preload().then(() => undefined, () => undefined) : Promise.resolve()
}

/** Précharge les pages principales pendant les temps morts, une à une. */
export function preloadWhenIdle() {
  const queue = [ProjectsPage, ShopPage, ServicesPage, ActivitiesPage, AboutPage, ContactPage, ProjectDetailPage, CartPage, AutomationPage]
  const idle = (cb: () => void) => {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(cb, { timeout: 4000 })
    else setTimeout(cb, 1200)
  }
  const next = () => {
    const item = queue.shift()
    if (!item) return
    void item.preload().finally(() => idle(next))
  }
  // Laisse d'abord la première page s'afficher et s'animer.
  window.setTimeout(() => idle(next), 2500)
}
