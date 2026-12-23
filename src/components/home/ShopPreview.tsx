import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { contentService } from '../../content'
import { useContent } from '../../hooks/useContent'
import { SoftwareDisc } from './SoftwareDisc'
import { ButtonLink } from '../ui/ButtonLink'
import { ContentError, ContentLoading } from '../ui/ContentStates'
import { EmptyState } from '../ui/EmptyState'

/**
 * Accueil, scène 2 « la planète » : un CD géant se lève comme une planète et tourne avec le défilement,
 * le mot « Logiciels » se lève derrière son horizon, et les disques sortent de leurs pochettes.
 */
export function ShopPreview() {
  const { t } = useTranslation()
  const state = useContent(contentService.offers)
  const offers =
    state.status === 'ready'
      ? [...state.data].sort((a, b) => Number(b.availability === 'available') - Number(a.availability === 'available')).slice(0, 6)
      : []

  return (
    <section id="boutique" aria-labelledby="boutique-title" data-say="home.boutique" className="scene scene-software">
      <h2 id="boutique-title" className="scene-giant software-title">
        {t('shop.title')}
      </h2>
      <div aria-hidden="true" className="planet">
        <div className="planet-ball">
          <div className="planet-disc" />
        </div>
      </div>
      <div className="software-ground">
        {state.status === 'loading' && <ContentLoading />}
        {state.status === 'error' && <ContentError onRetry={state.retry} />}
        {state.status === 'ready' && offers.length === 0 && (
          <EmptyState seed="home-shop-empty" title={t('shop.emptyTitle')} text={t('shop.emptyText')} />
        )}
        {offers.length > 0 && (
          <ul className="software-orbit" style={{ '--n': offers.length } as CSSProperties}>
            {offers.map((offer, i) => (
              <SoftwareDisc key={offer.id} offer={offer} index={i} />
            ))}
          </ul>
        )}
        <div className="mt-14 text-center sm:mt-20">
          <ButtonLink to="/shop" variant="secondary">
            {t('home.shopAll')}
          </ButtonLink>
        </div>
      </div>
    </section>
  )
}
