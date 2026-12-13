import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { hasFreePlan, hasPremiumPlan, type Offer } from '../../types/content'
import { pick, useLocale } from '../../hooks/useLocale'
import { NewBadge } from '../shop/OfferCard'
import { CdJacket } from '../shop/CdJacket'

/**
 * Logiciel présenté comme un CD rangé dans sa pochette : au survol, le disque sort
 * un peu sur le côté en tournant. Au clic, on part sur la page Logiciels, directement sur ce produit
 * (choix gratuit / abonnement, téléchargement…).
 */
export function SoftwareDisc({ offer, index }: { offer: Offer; index: number }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const title = pick(offer.title, locale)
  const free = hasFreePlan(offer)
  const premium = hasPremiumPlan(offer)

  return (
    <li className="cd-slot" style={{ '--i': index } as CSSProperties}>
      <Link to={`/shop#${offer.id}`} className="cd group block rounded-[var(--r-md)]" aria-label={t('home.discOpen', { title })}>
        <CdJacket offer={offer} />
        <span className="mt-4 flex flex-wrap items-center gap-1.5">
          {offer.isNew && <NewBadge />}
          {free && <span className="plan-badge-free">{t('shop.free')}</span>}
          {premium && <span className="plan-badge-premium">{t('shop.premium')}</span>}
        </span>
        <span className="mt-2 block font-display text-[1.1rem] font-semibold leading-snug tracking-[-0.02em] text-ink transition-colors group-hover:text-blue">
          {title}
        </span>
        {offer.version && <span className="mt-0.5 block font-nav text-sm text-muted">{t('shop.version', { version: offer.version })}</span>}
      </Link>
    </li>
  )
}

/** Bout du présentoir : un boîtier vide qui mène à tous les logiciels. */
export function SoftwareRackMore({ to, label, count, index }: { to: string; label: string; count: number; index: number }) {
  const { t } = useTranslation()
  return (
    <li className="cd-slot" style={{ '--i': index } as CSSProperties}>
      <Link to={to} className="cd group block rounded-[var(--r-md)]">
        <span className="cd-stage block">
          <span aria-hidden="true" className="cd-case cd-case-empty">
            <span className="cd-empty-plus">+</span>
          </span>
        </span>
        <span className="mt-4 block font-nav text-[0.8125rem] font-medium text-muted">{t('home.rackCount', { count })}</span>
        <span className="mt-1 block font-display text-[1.1rem] font-semibold leading-snug tracking-[-0.02em] text-ink transition-colors group-hover:text-blue">
          {label}
        </span>
      </Link>
    </li>
  )
}
