import { useTranslation } from 'react-i18next'
import { contentService } from '../../content'
import { useContent } from '../../hooks/useContent'
import { SoftwareDisc, SoftwareRackMore } from './SoftwareDisc'
import { ContentError, ContentLoading } from '../ui/ContentStates'
import { EmptyState } from '../ui/EmptyState'
import { HomeSection } from './HomeSection'

/**
 * Accueil : les logiciels, rangés comme des CD (six au plus, disponibles d'abord).
 * Chaque CD mène à la page Logiciels, sur le produit choisi.
 */
export function ShopPreview() {
  const { t } = useTranslation()
  const state = useContent(contentService.offers)
  const offers =
    state.status === 'ready'
      ? [...state.data].sort((a, b) => Number(b.availability === 'available') - Number(a.availability === 'available')).slice(0, 5)
      : []

  return (
    <HomeSection id="boutique" tone="bg" title={t('shop.title')}>
      {state.status === 'loading' && <ContentLoading />}
      {state.status === 'error' && <ContentError onRetry={state.retry} />}
      {state.status === 'ready' && offers.length === 0 && (
        <EmptyState seed="home-shop-empty" title={t('shop.emptyTitle')} text={t('shop.emptyText')} />
      )}
      {offers.length > 0 && (
        <ul className="cd-rack grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
          {offers.map((offer, i) => (
            <SoftwareDisc key={offer.id} offer={offer} index={i} />
          ))}
          <SoftwareRackMore to="/shop" label={t('home.shopAll')} count={state.status === 'ready' ? state.data.length : offers.length} index={offers.length} />
        </ul>
      )}
    </HomeSection>
  )
}
