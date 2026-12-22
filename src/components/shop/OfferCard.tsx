import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { hasFreePlan, hasPremiumPlan, pricingOf, type Offer } from '../../types/content'
import { isPurchasable } from '../../cart/cart'
import { useCart } from '../../cart/cart-context'
import { formatPrice, pick, useLocale } from '../../hooks/useLocale'
import { buttonClass } from '../ui/buttonStyles'
import { ButtonLink } from '../ui/ButtonLink'
import { DemoBadge } from '../ui/ContentStates'
import { AlertIcon, CartIcon, CheckIcon, DownloadIcon, InfoIcon } from '../ui/Icons'
import { downloadHref } from '../../content/validation'
import { CdJacket } from './CdJacket'
import { ScreenshotGallery } from './ScreenshotGallery'

/**
 * Produit de la page Logiciels, en rangée : pochette de CD à gauche (le disque sort au survol),
 * titre, description et formule à droite.
 * - Prix fixe et disponible : « Ajouter au panier » (puis « Voir le panier »).
 * - Prix absent ou « à partir de » : « Demander un devis » (formulaire de contact).
 * - Rupture de stock : visible, non commandable, avec un lien pour poser une question.
 * - Indisponible : visible, sans action d'achat.
 * - Gratuit / Premium (abonnement) : voir PlanOfferCard (le Premium est mis en avant).
 * Le prix affiché est indicatif : il n'est jamais utilisé pour encaisser un paiement.
 */
export function OfferCard({ offer, catalog, headingLevel = 'h2' }: { offer: Offer; catalog: readonly Offer[]; headingLevel?: 'h2' | 'h3' }) {
  if (pricingOf(offer) !== 'one_time') return <PlanOfferCard offer={offer} headingLevel={headingLevel} />
  return <OneTimeOfferCard offer={offer} catalog={catalog} headingLevel={headingLevel} />
}

function OneTimeOfferCard({ offer, catalog, headingLevel }: { offer: Offer; catalog: readonly Offer[]; headingLevel: 'h2' | 'h3' }) {
  const Heading = headingLevel
  const { t } = useTranslation()
  const locale = useLocale()
  const cart = useCart()
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  const available = offer.availability === 'available'
  const outOfStock = offer.availability === 'out_of_stock'
  const purchasable = isPurchasable(offer)
  const inCart = cart.state.lines.some((line) => line.offerId === offer.id)
  const title = pick(offer.title, locale)

  const price =
    offer.price === null
      ? null
      : offer.priceFrom
        ? t('common.priceFrom', { price: formatPrice(offer.price, offer.currency, locale) })
        : formatPrice(offer.price, offer.currency, locale)

  const addToCart = () => {
    const result = cart.add(offer, catalog)
    setFeedback(
      result.ok
        ? { tone: 'ok', text: t('cart.announceAdded', { title }) }
        : { tone: 'error', text: t(`cart.errors.${result.reason}`) },
    )
  }

  return (
    <article
      id={offer.id}
      className={`offer-anchor offer-row cd rounded-[var(--r-lg)] border bg-raised ${
        available ? 'card-lift border-line' : 'border-dashed border-line-strong'
      }`}
    >
      <div className="offer-row-media">
        <CdJacket offer={offer} />
      </div>
      <div className="offer-row-main">
      <div>
        <div className="flex flex-wrap items-center gap-1.5">
          {offer.isDemo && <DemoBadge />}
          {offer.isNew && <NewBadge />}
        </div>
        <Heading className="mt-3 text-[clamp(1.35rem,2.4vw,1.7rem)] font-semibold leading-snug tracking-[-0.025em]">{title}</Heading>
        <VersionLine offer={offer} />
        <p className="mt-3 max-w-[62ch] text-muted">{pick(offer.description, locale)}</p>
        {offer.screenshots && <ScreenshotGallery shots={offer.screenshots} title={pick(offer.title, locale)} />}
      </div>

      <div className="offer-row-plans w-full max-w-md">
        {offer.download && available && <DownloadLink offer={offer} className="mb-5 w-full" />}
        <div className="border-t border-line pt-5">
          {!available && (
            <p className="mb-2 inline-flex rounded-full bg-surface px-3 py-1 text-sm font-medium text-ink-soft">
              {outOfStock ? t('shop.outOfStock') : t('shop.unavailable')}
            </p>
          )}
          <p
            className={
              price ? 'font-display text-[1.5rem] font-semibold tracking-[-0.03em] text-ink' : 'font-medium text-ink'
            }
          >
            {price ?? t('common.priceOnRequest')}
          </p>
          {offer.conditions && (
            <p className="mt-3 flex items-start gap-2 text-sm text-muted">
              <InfoIcon className="mt-0.5 size-4 shrink-0 text-blue" />
              {pick(offer.conditions, locale)}
            </p>
          )}
        </div>

        {!available && !outOfStock && (
          <p className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-line text-muted">
            {t('shop.unavailableCta')}
          </p>
        )}

        {outOfStock && (
          <div className="mt-6 space-y-3">
            <p className="text-sm text-muted">{t('shop.outOfStockText')}</p>
            <Link
              to={`/contact?subject=${offer.contactSubject}`}
              className="block text-center text-sm font-medium text-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
            >
              {t('cart.ask')}
            </Link>
          </div>
        )}

        {available && !purchasable && (
          <ButtonLink to={`/contact?subject=${offer.contactSubject}`} className="mt-6 w-full">
            {t('shop.cta')}
          </ButtonLink>
        )}

        {purchasable && (
          <div className="mt-6 space-y-3">
            {inCart ? (
              <>
                <p className="flex items-center gap-2 text-sm font-medium text-ink">
                  <CheckIcon className="size-4 text-blue" />
                  {t('cart.inCart')}
                </p>
                <ButtonLink to="/cart" className="w-full">
                  <CartIcon className="size-[18px]" />
                  {t('cart.view')}
                </ButtonLink>
              </>
            ) : (
              <button type="button" onClick={addToCart} data-burst="" className={buttonClass('primary', 'w-full')}>
                <CartIcon className="size-[18px]" />
                {t('cart.add')}
              </button>
            )}
            <Link
              to={`/contact?subject=${offer.contactSubject}`}
              className="block text-center text-sm font-medium text-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
            >
              {t('cart.ask')}
            </Link>
          </div>
        )}

        {/* Annonce de l'ajout pour les lecteurs d'écran (et message visible en cas d'échec). */}
        <p role="status" className={feedback?.tone === 'error' ? 'mt-3 flex items-start gap-2 text-sm text-danger' : 'sr-only'}>
          {feedback?.tone === 'error' && <AlertIcon className="mt-0.5 size-4 shrink-0" />}
          {feedback?.text}
        </p>
      </div>
      </div>
    </article>
  )
}

/** Petite couronne en pixels (dessin original) pour l'insigne Premium. */
function CrownIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true" shapeRendering="crispEdges">
      <path
        fill="currentColor"
        d="M1 4h2v1h1v1h1V4h1V3h1V2h2v1h1v1h1v2h1V5h1V4h2v9H1V4Zm1 7v1h12v-1H2Z"
      />
    </svg>
  )
}

/**
 * Logiciel gratuit, premium (abonnement), ou les deux.
 * - Gratuit : présentation sobre, lien de téléchargement (ou demande d'accès).
 * - Premium : panneau nuit aux couleurs du logo, cadre lumineux animé, couronne,
 *   prix par mois ou par an et liste des avantages : la version la plus mise en valeur.
 * Aucune de ces formules ne passe par le panier : l'abonnement se demande via le formulaire.
 */
function PlanOfferCard({ offer, headingLevel }: { offer: Offer; headingLevel: 'h2' | 'h3' }) {
  const Heading = headingLevel
  const { t } = useTranslation()
  const locale = useLocale()
  const free = hasFreePlan(offer)
  const premium = hasPremiumPlan(offer)
  const available = offer.availability === 'available'
  const outOfStock = offer.availability === 'out_of_stock'
  const contact = `/contact?subject=${offer.contactSubject}`
  const perks = offer.premiumPerks
    ? pick(offer.premiumPerks, locale)
        .split('\n')
        .map((line) => line.replace(/^[-•*]\s*/, '').trim())
        .filter(Boolean)
    : []
  const premiumPrice =
    typeof offer.premiumPrice === 'number' && offer.premiumPrice > 0 ? formatPrice(offer.premiumPrice, offer.currency, locale) : null

  return (
    <article
      id={offer.id}
      className={`offer-anchor offer-row cd rounded-[var(--r-lg)] border bg-raised ${
        premium && available ? 'premium-frame card-lift border-transparent' : available ? 'card-lift border-line' : 'border-dashed border-line-strong'
      }`}
    >
      <div className="offer-row-media">
        <CdJacket offer={offer} />
      </div>
      <div className="offer-row-main">
      <div>
        <div className="flex flex-wrap items-center gap-1.5">
          {offer.isDemo && <DemoBadge />}
          {offer.isNew && <NewBadge />}
          {free && <span className="plan-badge-free">{t('shop.free')}</span>}
          {premium && (
            <span className="plan-badge-premium">
              <CrownIcon className="size-3.5" />
              {t('shop.premium')}
            </span>
          )}
        </div>
        <Heading className="mt-3 text-[clamp(1.35rem,2.4vw,1.7rem)] font-semibold leading-snug tracking-[-0.025em]">{pick(offer.title, locale)}</Heading>
        <VersionLine offer={offer} />
        <p className="mt-3 max-w-[62ch] text-muted">{pick(offer.description, locale)}</p>
        {offer.screenshots && <ScreenshotGallery shots={offer.screenshots} title={pick(offer.title, locale)} />}
      </div>

      <div className="offer-row-plans space-y-4">
        {!available && (
          <p className="inline-flex rounded-full bg-surface px-3 py-1 text-sm font-medium text-ink-soft">
            {outOfStock ? t('shop.outOfStock') : t('shop.unavailable')}
          </p>
        )}

        <div className={free && premium ? 'grid gap-4 lg:grid-cols-[1fr_1.25fr] lg:items-start' : 'grid max-w-xl gap-4'}>
        {free && (
          <div className="rounded-[var(--r-md)] border border-line p-4">
            <p className="text-sm font-medium text-muted">{t('shop.freeVersion')}</p>
            <p className="mt-1 font-display text-[1.35rem] font-semibold tracking-[-0.03em] text-ink">{t('shop.free')}</p>
            {available &&
              (offer.download ? (
                <DownloadLink offer={offer} className="mt-4 w-full" primary />
              ) : offer.freeUrl ? (
                <a href={offer.freeUrl} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary', 'mt-4 w-full')}>
                  {t('shop.freeDownload')}
                  <span className="sr-only">{t('a11y.external')}</span>
                </a>
              ) : (
                <ButtonLink to={contact} variant="secondary" className="mt-4 w-full">
                  {t('shop.freeAsk')}
                </ButtonLink>
              ))}
          </div>
        )}

        {premium && (
          <div className="premium-panel">
            <div className="flex items-center justify-between gap-3">
              <p className="inline-flex items-center gap-1.5 font-nav text-[0.95rem] font-semibold">
                <CrownIcon className="size-4 text-[#b9b6ff]" />
                {t('shop.premium')}
              </p>
              <p className="text-[0.8rem] font-medium text-white/70">{t('shop.premiumSub')}</p>
            </div>
            <p className="mt-3 font-display text-[1.7rem] font-semibold leading-none tracking-[-0.03em] text-white">
              {premiumPrice ?? t('common.priceOnRequest')}
              {premiumPrice && (
                <span className="ml-1.5 font-sans text-[0.95rem] font-medium tracking-normal text-white/70">
                  {t(offer.premiumPeriod === 'year' ? 'shop.perYear' : 'shop.perMonth')}
                </span>
              )}
            </p>
            {perks.length > 0 && (
              <ul className="mt-4 space-y-2">
                {perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2 text-[0.95rem] text-white/90">
                    <CheckIcon className="mt-0.5 size-4 shrink-0 text-[#9d9aff]" />
                    {perk}
                  </li>
                ))}
              </ul>
            )}
            {available && (
              <ButtonLink to={contact} className="btn-premium mt-5 w-full text-[#141c46]!">
                <CrownIcon className="size-4" />
                {t('shop.premiumCta')}
              </ButtonLink>
            )}
          </div>
        )}

        </div>

        {!free && offer.download && available && <DownloadLink offer={offer} className="w-full max-w-xl" />}

        {offer.conditions && (
          <p className="flex items-start gap-2 text-sm text-muted">
            <InfoIcon className="mt-0.5 size-4 shrink-0 text-blue" />
            {pick(offer.conditions, locale)}
          </p>
        )}
        {outOfStock && (
          <Link to={contact} className="block text-center text-sm font-medium text-muted underline-offset-4 transition-colors hover:text-ink hover:underline">
            {t('cart.ask')}
          </Link>
        )}
      </div>
      </div>
    </article>
  )
}

/** Badge « Nouveau ! » (choisi dans l'admin), avec une petite étincelle. */
export function NewBadge() {
  const { t } = useTranslation()
  return (
    <span className="new-badge">
      <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true" shapeRendering="crispEdges">
        <path fill="currentColor" d="M5 0h2v4h-2zM5 8h2v4h-2zM0 5h4v2h-4zM8 5h4v2h-4zM4 4h4v4h-4z" />
      </svg>
      {t('shop.new')}
    </span>
  )
}

/** « Version 1.2.0 » sous le titre, si elle est renseignée. */
function VersionLine({ offer }: { offer: Offer }) {
  const { t } = useTranslation()
  if (!offer.version) return null
  return <p className="mt-1.5 font-nav text-sm font-medium text-muted">{t('shop.version', { version: offer.version })}</p>
}

/**
 * Téléchargement direct du logiciel : fichier .zip du site (attribut download)
 * ou adresse https (nouvel onglet, ex. une release GitHub).
 */
function DownloadLink({ offer, className = '', primary = false }: { offer: Offer; className?: string; primary?: boolean }) {
  const { t } = useTranslation()
  if (!offer.download) return null
  const external = /^https:\/\//i.test(offer.download)
  const label = offer.version ? t('shop.downloadVersion', { version: offer.version }) : t('shop.download')
  return (
    <a
      href={downloadHref(offer.download)}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : { download: '' })}
      data-burst=""
      className={buttonClass(primary ? 'primary' : 'secondary', className)}
    >
      <DownloadIcon className="size-[18px]" />
      {label}
      {external && <span className="sr-only">{t('a11y.external')}</span>}
    </a>
  )
}
