import { describe, expect, it } from 'vitest'
import { parseOffer } from '../content/validation'
import { isPurchasable } from '../cart/cart'
import { emptyOfferForm, offerFormFromDoc, offerInput, validateOfferForm, type OfferForm } from './forms'

const base = (patch: Partial<OfferForm> = {}): OfferForm => ({
  ...emptyOfferForm(),
  id: 'mon-logiciel',
  title: { fr: 'Mon logiciel', en: 'My software' },
  description: { fr: 'Description', en: 'Description' },
  ...patch,
})

describe('logiciels gratuits et premium', () => {
  it('gratuit + premium : formule enregistrée, aucun prix unique', () => {
    const doc = offerInput(
      base({
        saleMode: 'plans',
        planFree: true,
        planPremium: true,
        premiumPrice: '4,99',
        premiumPeriod: 'month',
        premiumPerks: { fr: 'Export illimité\nSans filigrane', en: '' },
        freeUrl: 'https://exemple.fr/telecharger',
      }),
    )
    expect(doc.pricing).toBe('free_premium')
    expect(doc.price).toBeNull()
    expect(doc.premiumPrice).toBe(4.99)
    expect(doc.premiumPeriod).toBe('month')
    expect(doc.freeUrl).toBe('https://exemple.fr/telecharger')
    expect(doc.priceFrom).toBeUndefined()
    expect(doc.maxQuantity).toBeUndefined()
  })

  it('premium seul sans prix : « sur demande », pas de lien gratuit', () => {
    const doc = offerInput(base({ saleMode: 'plans', planPremium: true, freeUrl: 'https://exemple.fr' }))
    expect(doc.pricing).toBe('premium')
    expect(doc.premiumPrice).toBeNull()
    expect(doc.freeUrl).toBeUndefined()
  })

  it('exige au moins une version, un montant valide et une adresse valide', () => {
    expect(validateOfferForm(base({ saleMode: 'plans' })).plans).toEqual({ code: 'plans' })
    expect(validateOfferForm(base({ saleMode: 'plans', planPremium: true, premiumPrice: 'abc' })).premiumPrice).toEqual({ code: 'price' })
    expect(validateOfferForm(base({ saleMode: 'plans', planFree: true, freeUrl: 'javascript:alert(1)' })).freeUrl).toEqual({ code: 'url' })
    expect(validateOfferForm(base({ saleMode: 'plans', planFree: true }))).toEqual({})
  })

  it('prix unique : comportement inchangé, sans champ pricing', () => {
    const doc = offerInput(base({ priceMode: 'fixed', price: '149' }))
    expect(doc.price).toBe(149)
    expect(doc.pricing).toBeUndefined()
  })

  it('relecture du document dans le formulaire', () => {
    const form = offerFormFromDoc('x', { pricing: 'free_premium', premiumPrice: 49, premiumPeriod: 'year', price: null })
    expect(form.saleMode).toBe('plans')
    expect(form.planFree).toBe(true)
    expect(form.planPremium).toBe(true)
    expect(form.premiumPrice).toBe('49')
    expect(form.premiumPeriod).toBe('year')
  })

  it('jamais commandable en ligne, même si un prix traîne dans le document', () => {
    const parsed = parseOffer({
      id: 'logiciel',
      title: { fr: 'Logiciel', en: 'Software' },
      description: { fr: 'D', en: 'D' },
      price: 10,
      currency: 'EUR',
      availability: 'available',
      contactSubject: 'software',
      createdAt: '2026-12-10',
      publication: 'published',
      pricing: 'premium',
      premiumPrice: 5,
      premiumPeriod: 'month',
    })
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.value.price).toBeNull()
    expect(isPurchasable(parsed.value)).toBe(false)
  })
})
