import { navItems } from '../config/site'

/**
 * Version recruteur du site : toutes les adresses sous /pro (ex. /pro, /pro/projects).
 * Le lien à mettre dans le CV est https://<site>/pro.
 *
 * Le mode est lu une fois au chargement, dans l'adresse : React Router utilise /pro comme
 * préfixe, donc tous les liens internes restent dans la version recruteur sans rien changer.
 * Rien n'est stocké dans le navigateur.
 *
 * Masqué en mode pro : la page Vidéos, l'écran vidéo de l'accueil et les domaines
 * « Création de contenu » et « Streaming ». Ajouté : le profil (formation, alternance,
 * compétences, CV, LinkedIn, GitHub).
 */
const siteBase = import.meta.env.BASE_URL.replace(/\/$/, '')
const proBase = `${siteBase}/pro`
const path = typeof window === 'undefined' ? '' : window.location.pathname

export const isProMode = path === proBase || path.startsWith(`${proBase}/`)

/** Préfixe des routes : celui du site, plus /pro en mode recruteur. */
export const routerBase = isProMode ? proBase : siteBase

/**
 * Adresse complète de la page Automatisation, la même depuis tout le site : le lien quitte /pro,
 * pour que l'adresse partagée soit toujours <site>/automatisation.
 */
export const automationHref = `${siteBase}/automatisation`

/** Mentions légales : une seule adresse, commune à tout le site. */
export const legalHref = `${siteBase}/mentions-legales`

/** Pages de la navigation (sans Vidéos en mode pro). */
export const visibleNavItems = isProMode ? navItems.filter((item) => item.key !== 'activities') : navItems

const proHiddenRoles = new Set<string>(['content', 'streaming'])

/** Domaines affichés (sans création de contenu ni streaming en mode pro). */
export function visibleRoles<T extends string>(roles: readonly T[]): T[] {
  return isProMode ? roles.filter((role) => !proHiddenRoles.has(role)) : [...roles]
}
