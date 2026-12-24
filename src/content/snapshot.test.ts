import { describe, expect, it } from 'vitest'
import { demoGames, demoOffers, demoProjects } from '../data/demo'
import { readSnapshot, writeSnapshot } from './snapshot'
import { parseGame, parseList, parseOffer, parseProject } from './validation'

function memory(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial))
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) }
}
const DAY = 24 * 3600 * 1000

describe('copie locale des contenus', () => {
  it('relit ce qui a été écrit', () => {
    const storage = memory()
    writeSnapshot('projects', [{ id: 'cut' }], storage, 1000)
    expect(readSnapshot('projects', storage, 2000)).toEqual([{ id: 'cut' }])
    expect(readSnapshot('offers', storage, 2000)).toBeUndefined()
  })

  it('ignore une copie trop vieille, datée du futur, abîmée ou absente', () => {
    const storage = memory({ 'krimossimo-content:v1:games': '{oups', 'krimossimo-content:v1:offers': '{"at":1,"items":"non"}' })
    writeSnapshot('projects', [], storage, 10 * DAY)
    expect(readSnapshot('projects', storage, 50 * DAY)).toBeUndefined()
    expect(readSnapshot('projects', storage, 9 * DAY)).toBeUndefined()
    expect(readSnapshot('games', storage, 2)).toBeUndefined()
    expect(readSnapshot('offers', storage, 2)).toBeUndefined()
    expect(readSnapshot('projects', null)).toBeUndefined()
  })

  it('un contenu relu et revalidé est identique à celui qui a été enregistré', () => {
    const storage = memory()
    const roundTrip = (key: string, items: unknown[]) => {
      writeSnapshot(key, items, storage, 1)
      return readSnapshot(key, storage, 2) ?? []
    }
    const projects = parseList(demoProjects, parseProject, 'projet', (p) => p.id)
    const offers = parseList(demoOffers, parseOffer, 'offre', (o) => o.id)
    const games = parseList(demoGames, parseGame, 'jeu', (g) => g.id)
    expect(projects.length * offers.length * games.length).toBeGreaterThan(0)
    expect(parseList(roundTrip('projects', projects), parseProject, 'projet', (p) => p.id)).toEqual(projects)
    expect(parseList(roundTrip('offers', offers), parseOffer, 'offre', (o) => o.id)).toEqual(offers)
    expect(parseList(roundTrip('games', games), parseGame, 'jeu', (g) => g.id)).toEqual(games)
  })

  it('un stockage plein ne casse rien', () => {
    const full = { ...memory(), setItem: () => { throw new Error('QuotaExceededError') } }
    expect(() => writeSnapshot('projects', [1], full)).not.toThrow()
  })
})
