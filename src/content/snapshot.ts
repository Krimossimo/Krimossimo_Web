/**
 * Dernière version connue des contenus publics (projets, logiciels, jeux, vidéos), gardée dans le
 * navigateur : à la visite suivante la page s'affiche tout de suite, puis se met à jour si la base
 * a changé. Uniquement des contenus déjà publiés sur le site, jamais de donnée personnelle.
 */
const PREFIX = 'krimossimo-content:v1:'
const MAX_AGE_MS = 30 * 24 * 3600 * 1000

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>

function browserStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

/** Relit une liste ; ignore tout ce qui est trop vieux, illisible ou d'une autre forme. */
export function readSnapshot(key: string, storage = browserStorage(), now = Date.now()): unknown[] | undefined {
  try {
    const saved: unknown = JSON.parse(storage?.getItem(PREFIX + key) ?? 'null')
    if (typeof saved !== 'object' || saved === null) return undefined
    const { at, items } = saved as { at?: unknown; items?: unknown }
    if (typeof at !== 'number' || at > now || now - at > MAX_AGE_MS || !Array.isArray(items)) return undefined
    return items
  } catch {
    return undefined
  }
}

export function writeSnapshot(key: string, items: unknown, storage = browserStorage(), now = Date.now()): void {
  if (!Array.isArray(items)) return
  try {
    storage?.setItem(PREFIX + key, JSON.stringify({ at: now, items }))
  } catch {
    /* stockage plein ou interdit : le site fonctionne sans copie */
  }
}
