/**
 * Transitions natives du navigateur (View Transitions) : il photographie l'écran avant et après un
 * changement, puis anime le passage de l'un à l'autre sur la carte graphique.
 *
 * `data-vt` sur <html> dit laquelle est en cours ; toute la mise en scène est dans index.css :
 * - cover : la couverture d'un projet devient l'image de sa fiche (et inversement) ;
 * - theme : le nouveau thème s'ouvre en cercle depuis le bouton ;
 * - shelf : les tuiles glissent à leur nouvelle place quand on filtre les projets ;
 * - text : fondu bref (changement de langue).
 * Navigateur sans cette fonction ou « réduire les animations » : le changement est immédiat.
 */
import { prefersReducedMotion } from './effects'

export type TransitionKind = 'cover' | 'theme' | 'shelf' | 'text'

export const canTransition = () => typeof document.startViewTransition === 'function' && !prefersReducedMotion()

let current: ViewTransition | null = null

/** Joue `update` dans une transition. Renvoie une promesse tenue quand tout est terminé. */
export async function withTransition(kind: TransitionKind, update: () => void | Promise<void>): Promise<void> {
  if (!canTransition()) {
    await update()
    return
  }
  const root = document.documentElement
  root.dataset.vt = kind
  const transition = document.startViewTransition(update)
  current = transition
  // Onglet masqué ou nouvelle transition : le navigateur saute l'animation, le changement a bien lieu.
  transition.ready.catch(() => {})
  try {
    await transition.finished
  } catch {
    /* même cas */
  } finally {
    if (current === transition) {
      current = null
      delete root.dataset.vt
    }
  }
}
