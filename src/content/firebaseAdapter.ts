/**
 * Lecture publique de Firestore par son API REST, avec un simple `fetch`.
 *
 * Les pages publiques n'ont besoin que de lire : télécharger le SDK Firebase pour cela coûtait
 * une cinquantaine de Ko et plusieurs allers-retours avant la première requête. Ici, la demande
 * part dès le démarrage du site. Les règles (firestore.rules) s'appliquent exactement pareil.
 * L'administration et les commandes gardent le SDK (voir src/lib/firebase.ts).
 */
import type { DocumentStore, StoredDocument } from './firestoreRepository'

type RestValue = {
  nullValue?: null
  booleanValue?: boolean
  integerValue?: string
  doubleValue?: number
  stringValue?: string
  timestampValue?: string
  mapValue?: { fields?: RestFields }
  arrayValue?: { values?: RestValue[] }
}
type RestFields = Record<string, RestValue>
type RestDocument = { name: string; fields?: RestFields }

export type RestConfig = {
  projectId: string
  apiKey: string
  /** Adresse de l'émulateur local ; par défaut, le service Google. */
  origin?: string
  fetch?: typeof fetch
}

/** Convertit une valeur typée de l'API REST en valeur JavaScript (les dates restent des chaînes ISO). */
export function decodeValue(value: RestValue): unknown {
  if ('stringValue' in value) return value.stringValue
  if ('booleanValue' in value) return value.booleanValue
  if ('integerValue' in value) return Number(value.integerValue)
  if ('doubleValue' in value) return Number(value.doubleValue)
  if ('timestampValue' in value) return value.timestampValue
  if (value.mapValue) return decodeFields(value.mapValue.fields)
  if (value.arrayValue) return (value.arrayValue.values ?? []).map(decodeValue)
  return null
}

function decodeFields(fields: RestFields = {}): Record<string, unknown> {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decodeValue(value)]))
}

const toStored = (doc: RestDocument): StoredDocument => ({
  id: doc.name.slice(doc.name.lastIndexOf('/') + 1),
  data: decodeFields(doc.fields),
})

export function createRestDocumentStore({ projectId, apiKey, origin = 'https://firestore.googleapis.com', fetch: request = fetch }: RestConfig): DocumentStore {
  const root = `${origin}/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`
  const key = `key=${encodeURIComponent(apiKey)}`

  async function run(structuredQuery: object): Promise<StoredDocument[]> {
    // Sans en-tête particulier : le navigateur n'a pas à demander d'autorisation préalable (CORS).
    const response = await request(`${root}:runQuery?${key}`, { method: 'POST', body: JSON.stringify({ structuredQuery }) })
    if (!response.ok) throw new Error(`Firestore a répondu ${response.status}`)
    const rows = (await response.json()) as { document?: RestDocument }[]
    return rows.flatMap((row) => (row.document ? [toStored(row.document)] : []))
  }

  return {
    listPublished: (name) =>
      run({
        from: [{ collectionId: name }],
        where: { fieldFilter: { field: { fieldPath: 'publication' }, op: 'EQUAL', value: { stringValue: 'published' } } },
      }),

    async get(name, id) {
      const response = await request(`${root}/${name}/${encodeURIComponent(id)}?${key}`)
      // Les règles refusent la lecture d'un brouillon ou d'un document absent : introuvable.
      if (response.status === 404 || response.status === 403) return null
      if (!response.ok) throw new Error(`Firestore a répondu ${response.status}`)
      return toStored((await response.json()) as RestDocument)
    },

    listRecent: (name, field, max) =>
      run({ from: [{ collectionId: name }], orderBy: [{ field: { fieldPath: field }, direction: 'DESCENDING' }], limit: max }),
  }
}
