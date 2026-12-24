/**
 * Service de contenu : point d'entrée unique utilisé par les pages.
 *
 * Choix de la source :
 * - Firebase configuré (variables VITE_FIREBASE_*)  → Firestore ;
 * - sinon                                            → source locale (src/data/).
 * VITE_CONTENT_SOURCE=local force la source locale même si Firebase est configuré.
 *
 * Données de démonstration (src/data/demo/) : ajoutées à la source locale
 * - par défaut en développement (npm run dev) ;
 * - jamais dans un build de production, sauf VITE_DEMO_CONTENT=true ;
 * - VITE_DEMO_CONTENT=false les désactive aussi en développement.
 *
 * Les résultats sont mis en cache pour la session, avec une copie dans le navigateur pour la visite
 * suivante (snapshot.ts) ; une erreur n'est jamais mise en cache, et « Réessayer » force un nouvel appel.
 */
import { games } from '../data/games'
import { offers } from '../data/offers'
import { projects } from '../data/projects'
import { videos } from '../data/videos'
import { firestoreRestConfig, isFirebaseConfigured } from '../lib/firebase'
import type { Game, Offer, Project, Video } from '../types/content'
import { createFirestoreRepository } from './firestoreRepository'
import { createRestDocumentStore } from './firebaseAdapter'
import { createLocalRepository } from './localRepository'
import type { ContentRepository, ContentSourceName } from './repository'
import { readSnapshot, writeSnapshot } from './snapshot'
import { parseGame, parseList, parseOffer, parseProject, parseVideo } from './validation'

const env = import.meta.env

export const contentSource: ContentSourceName =
  env.VITE_CONTENT_SOURCE !== 'local' && isFirebaseConfigured ? 'firestore' : 'local'

export const demoContentEnabled =
  contentSource === 'local' &&
  (env.VITE_DEMO_CONTENT === 'true' || (env.VITE_DEMO_CONTENT !== 'false' && Boolean(env.DEV)))

let repositoryPromise: Promise<ContentRepository> | undefined

function getRepository(): Promise<ContentRepository> {
  if (!repositoryPromise) {
    repositoryPromise =
      contentSource === 'firestore'
        ? Promise.resolve(createFirestoreRepository(createRestDocumentStore(firestoreRestConfig)))
        : (demoContentEnabled ? import('../data/demo') : Promise.resolve(undefined)).then((demo) =>
            createLocalRepository({
              real: { projects, offers, games, videos },
              demo: demo && { projects: demo.demoProjects, offers: demo.demoOffers, games: demo.demoGames },
              includeDemo: demoContentEnabled,
            }),
          )
    // Un échec de chargement du module ne doit pas bloquer les essais suivants.
    repositoryPromise.catch(() => {
      repositoryPromise = undefined
    })
  }
  return repositoryPromise
}

const cache = new Map<string, Promise<unknown>>()
/** Contenus déjà connus (reçus, ou relus de la copie locale) : disponibles sans attendre. */
const known = new Map<string, unknown>()
/** Ceux qui viennent vraiment du serveur pendant cette visite. */
const received = new Set<string>()
const keepsSnapshot = contentSource === 'firestore'

function cached<T>(key: string, fresh: boolean, run: (repository: ContentRepository) => Promise<T>): Promise<T> {
  if (fresh) cache.delete(key)
  const existing = cache.get(key) as Promise<T> | undefined
  if (existing) return existing
  const promise = getRepository().then(run)
  cache.set(key, promise)
  promise.then(
    (value) => {
      known.set(key, value)
      received.add(key)
      if (keepsSnapshot) writeSnapshot(key, value)
    },
    () => cache.delete(key),
  )
  return promise
}

/** Chargeur d'un contenu ; `peek` donne tout de suite la dernière version connue, s'il y en a une. */
export type ContentLoader<T> = ((fresh?: boolean) => Promise<T>) & { peek: () => T | undefined }

/** `check` revalide la copie locale : après une mise à jour du site, un ancien format est écarté sans rien casser. */
function listLoader<T>(key: string, check: (items: unknown[]) => T[], run: (repository: ContentRepository) => Promise<T[]>): ContentLoader<T[]> {
  const load = (fresh = false) => cached(key, fresh, run)
  const peek = () => {
    if (!known.has(key) && keepsSnapshot) {
      const saved = readSnapshot(key)
      if (saved) known.set(key, check(saved))
    }
    return known.get(key) as T[] | undefined
  }
  return Object.assign(load, { peek })
}

const projectList = listLoader<Project>('projects', (l) => parseList(l, parseProject, 'projet', (p) => p.id), (r) => r.listProjects())
const offerList = listLoader<Offer>('offers', (l) => parseList(l, parseOffer, 'offre', (o) => o.id), (r) => r.listOffers())

/** Chargeurs utilisés par les pages (via le hook useContent). `fresh` ignore le cache. */
export const contentService = {
  projects: projectList,
  offers: offerList,
  /** Logiciels pour le panier et la commande : jamais la copie locale, le prix affiché doit être à jour. */
  liveOffers: Object.assign((fresh = false) => offerList(fresh), {
    peek: () => (received.has('offers') ? offerList.peek() : undefined),
  }) as ContentLoader<Offer[]>,
  games: listLoader<Game>('games', (l) => parseList(l, parseGame, 'jeu', (g) => g.id), (r) => r.listGames()),
  videos: listLoader<Video>('videos', (l) => parseList(l, parseVideo, 'vidéo', (v) => v.youtubeId), (r) => r.listVideos()),
  /** Un projet : pris dans la liste si elle est déjà là, sinon demandé seul. */
  project: (id: string): ContentLoader<Project | null> => {
    const find = (list?: Project[]) => list?.find((p) => p.id === id)
    const load = async (fresh = false) => {
      const listed = !fresh && cache.has('projects') ? find(await projectList().catch(() => [])) : undefined
      return listed ?? cached(`project:${id}`, fresh, (r) => r.getProject(id))
    }
    return Object.assign(load, { peek: () => find(projectList.peek()) })
  },
}

/** Demande les contenus d'une page dès le démarrage, sans attendre l'affichage. Les erreurs sont gérées par la page. */
export function preloadContent(path: string): void {
  const [page = ''] = path.split('/').filter(Boolean)
  const wanted: Record<string, ContentLoader<unknown>[]> = {
    '': [contentService.projects, contentService.offers],
    projects: [contentService.projects],
    shop: [contentService.offers],
  }
  for (const load of wanted[page] ?? []) load().catch(() => {})
}

export { ContentLoadError } from './repository'
export * from './queries'
