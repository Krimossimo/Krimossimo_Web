import { describe, expect, it } from 'vitest'
import { emptyAutomation, sendAutomationRequest, validateAutomation, validateAutomationField } from './automationRequest'

const values = { ...emptyAutomation, name: 'Ada', company: 'Exemple', trade: 'Plomberie', email: 'ada@example.com', task: 'Les devis' }

function fakeFetch(reply: { status?: number; body?: unknown } | Error) {
  const calls: Record<string, unknown>[] = []
  const impl = (async (_url: string, init?: RequestInit) => {
    calls.push(JSON.parse(String(init?.body)))
    if (reply instanceof Error) throw reply
    return new Response(JSON.stringify(reply.body ?? null), { status: reply.status ?? 200 })
  }) as unknown as typeof fetch
  return { impl, calls }
}

describe('demande d’automatisation : validation', () => {
  it('tout est obligatoire, sauf le téléphone', () => {
    expect(Object.keys(validateAutomation(emptyAutomation)).sort()).toEqual(['company', 'email', 'name', 'task', 'trade'])
    expect(validateAutomation(values)).toEqual({})
  })
  it('e-mail et téléphone plausibles', () => {
    expect(validateAutomationField('email', { ...values, email: 'ada' })).toEqual({ code: 'email' })
    expect(validateAutomationField('phone', { ...values, phone: 'abc' })).toEqual({ code: 'phone' })
    expect(validateAutomationField('phone', { ...values, phone: '+33 (0)1.00-00 00 00' })).toBeUndefined()
  })
})

describe('demande d’automatisation : envoi', () => {
  it('objet reconnaissable, et succès seulement si Web3Forms confirme', async () => {
    const ok = fakeFetch({ body: { success: true } })
    await expect(sendAutomationRequest(values, 'fr', 9000, { accessKey: 'k', fetch: ok.impl })).resolves.toBeUndefined()
    expect(ok.calls[0]).toMatchObject({ subject: '[Automatisation] Exemple (Plomberie)', replyto: 'ada@example.com', message: 'Les devis' })
    const send = (reply: Parameters<typeof fakeFetch>[0]) => sendAutomationRequest(values, 'fr', 9000, { accessKey: 'k', fetch: fakeFetch(reply).impl })
    await expect(send({ body: { success: false } })).rejects.toMatchObject({ code: 'server' })
    await expect(send({ body: null })).rejects.toMatchObject({ code: 'server' })
    await expect(send({ status: 429 })).rejects.toMatchObject({ code: 'rate-limited' })
    await expect(send(new TypeError('offline'))).rejects.toMatchObject({ code: 'network' })
  })
  it('sans clé, trop rapide ou robot : aucun appel', async () => {
    const f = fakeFetch({ body: { success: true } })
    await expect(sendAutomationRequest(values, 'fr', 9000, { accessKey: '', fetch: f.impl })).rejects.toMatchObject({ code: 'not-configured' })
    await expect(sendAutomationRequest(values, 'fr', 100, { accessKey: 'k', fetch: f.impl })).rejects.toMatchObject({ code: 'too-fast' })
    await expect(sendAutomationRequest({ ...values, website: 'x' }, 'fr', 9000, { accessKey: 'k', fetch: f.impl })).rejects.toMatchObject({ code: 'invalid' })
    expect(f.calls).toHaveLength(0)
  })
})
