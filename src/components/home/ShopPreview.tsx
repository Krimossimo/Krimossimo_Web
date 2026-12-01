import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { contentService } from '../../content'
import { useContent } from '../../hooks/useContent'
import { OfferCard } from '../shop/OfferCard'
import { ContentError, ContentLoading } from '../ui/ContentStates'
import { EmptyState } from '../ui/EmptyState'
import { HomeSection } from './HomeSection'

/** Accueil, niveau 2 : les offres de la boutique (trois au plus, disponibles d'abord). */
export function ShopPreview() {
  const { t } = useTranslation()
  const state = useContent(contentService.offers)
  const offers =
    state.status === 'ready'
      ? [...state.data].sort((a, b) => Number(b.availability === 'available') - Number(a.availability === 'available')).slice(0, 3)
      : []

  return (
    <HomeSection id="boutique" tone="bg" title={t('shop.title')} lead={t('shop.lead')} more={{ to: '/shop', label: t('home.shopAll') }}>
      {state.status === 'loading' && <ContentLoading />}
      {state.status === 'error' && <ContentError onRetry={state.retry} />}
      {state.status === 'ready' && offers.length === 0 && (
        <EmptyState seed="home-shop-empty" title={t('shop.emptyTitle')} text={t('shop.emptyText')} />
      )}
      {offers.length > 0 && (
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer, i) => (
            <li key={offer.id} data-reveal style={{ '--i': i } as CSSProperties}>
              <OfferCard offer={offer} catalog={state.status === 'ready' ? state.data : []} headingLevel="h3" />
            </li>
          ))}
        </ul>
      )}
    </HomeSection>
  )
}
