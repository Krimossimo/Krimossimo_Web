import { describe, expect, it, vi } from 'vitest'
import { createRestDocumentStore, decodeValue } from './firebaseAdapter'

const base = 'projects/demo/databases/(default)/documents'
const reply = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }))
const store = (fetch: ReturnType<typeof reply>) =>
  createRestDocumentStore({ projectId: 'demo', apiKey: 'cle publique', fetch: fetch as unknown as typeof globalThis.fetch })

describe('decodeValue', () => {
  it('décode chaque type, y compris imbriqué', () => {
    expect(
      decodeValue({
        mapValue: {
          fields: {
            texte: { stringValue: '' },
            faux: { booleanValue: false },
            entier: { integerValue: '1500' },
            decimal: { doubleValue: 4.5 },
            vide: { nullValue: null },
            date: { timestampValue: '2026-12-24T10:00:00Z' },
            liste: { arrayValue: { values: [{ stringValue: 'a' }, { mapValue: { fields: { b: { integerValue: '0' } } } }] } },
            listeVide: { arrayValue: {} },
            objetVide: { mapValue: {} },
          },
        },
      }),
    ).toEqual({
      texte: '',
      faux: false,
      entier: 1500,
      decimal: 4.5,
      vide: null,
      date: '2026-12-24T10:00:00Z',
      liste: ['a', { b: 0 }],
      listeVide: [],
      objetVide: {},
    })
  })
})

describe('createRestDocumentStore', () => {
  it('ne demande que les documents publiés et lit leur identifiant', async () => {
    const fetch = reply([{ document: { name: `${base}/projects/cut`, fields: { title: { stringValue: 'Cut' } } } }, { readTime: 'x' }])
    await expect(store(fetch).listPublished('projects')).resolves.toEqual([{ id: 'cut', data: { title: 'Cut' } }])
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe(`https://firestore.googleapis.com/v1/${base}:runQuery?key=cle%20publique`)
    expect(JSON.parse(String(init.body)).structuredQuery).toMatchObject({
      from: [{ collectionId: 'projects' }],
      where: { fieldFilter: { field: { fieldPath: 'publication' }, op: 'EQUAL', value: { stringValue: 'published' } } },
    })
  })

  it('collection vide : liste vide', async () => {
    await expect(store(reply([{ readTime: 'x' }])).listPublished('games')).resolves.toEqual([])
  })

  it('un document refusé par les règles ou absent est introuvable', async () => {
    await expect(store(reply({}, 403)).get('projects', 'brouillon')).resolves.toBeNull()
    await expect(store(reply({}, 404)).get('projects', 'absent')).resolves.toBeNull()
  })

  it('signale une vraie panne', async () => {
    await expect(store(reply({}, 500)).get('projects', 'cut')).rejects.toThrow('500')
    await expect(store(reply({}, 429)).listPublished('offers')).rejects.toThrow('429')
  })
})
