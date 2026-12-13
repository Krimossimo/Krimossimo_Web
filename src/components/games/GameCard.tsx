import { useTranslation } from 'react-i18next'
import type { Game } from '../../types/content'
import { formatMoney, pick, useLocale } from '../../hooks/useLocale'
import { buttonClass } from '../ui/buttonStyles'
import { DemoBadge } from '../ui/ContentStates'
import { CoverImage } from '../ui/CoverImage'
import { ArrowUpRightIcon, DownloadIcon } from '../ui/Icons'

/**
 * Jeu présenté comme une cartouche : coque avec stries de prise en haut, étiquette illustrée
 * (la couverture du jeu), contacts dorés en bas. Sous la cartouche : prix et lien
 * (téléchargement ou boutique officielle). Au survol, la cartouche se soulève.
 */
export function GameCard({ game, headingLevel = 'h2' }: { game: Game; headingLevel?: 'h2' | 'h3' }) {
  const Heading = headingLevel
  const { t } = useTranslation()
  const locale = useLocale()
  const title = pick(game.title, locale)

  const priceLabel =
    game.pricing.type === 'free'
      ? t('common.free')
      : game.pricing.price
        ? formatMoney(game.pricing.price, locale)
        : t('games.paid')
  const linkLabel =
    game.link.kind === 'download'
      ? t('games.download')
      : game.link.storeName
        ? t('games.storeNamed', { store: game.link.storeName })
        : t('games.store')

  return (
    <article className="group flex h-full flex-col">
      <a
        href={game.link.url}
        target="_blank"
        rel="noopener noreferrer"
        className="cartridge block outline-none"
        aria-label={`${title} : ${linkLabel} ${t('a11y.external')}`}
      >
        <span aria-hidden="true" className="cartridge-grip" />
        <span className="cartridge-label">
          <CoverImage src={game.cover.src} alt={pick(game.cover.alt, locale)} seed={game.id} className="absolute inset-0 size-full" />
          <span aria-hidden="true" className="cartridge-label-shade" />
          <span className="cartridge-title font-display">{title}</span>
          {game.isDemo && <DemoBadge className="absolute right-2 top-2" />}
        </span>
        <span aria-hidden="true" className="cartridge-pins" />
      </a>

      <div className="flex flex-1 flex-col px-1 pt-5">
        <div className="flex items-center justify-between gap-3">
          <Heading className="text-[1.2rem] font-semibold tracking-[-0.025em]">{title}</Heading>
          <span className={game.pricing.type === 'free' ? 'plan-badge-free' : 'plan-badge-premium'}>{priceLabel}</span>
        </div>
        <p className="mt-2 line-clamp-3 text-[0.97rem] text-muted">{pick(game.description, locale)}</p>
        <div className="mt-auto pt-5">
          <a
            href={game.link.url}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={-1}
            className={buttonClass('secondary', 'w-full hover:border-blue! hover:text-blue')}
          >
            {game.link.kind === 'download' ? (
              <DownloadIcon className="size-[18px]" />
            ) : (
              <ArrowUpRightIcon className="size-[18px]" />
            )}
            {linkLabel}
            <span className="sr-only">
              {title} {t('a11y.external')}
            </span>
          </a>
        </div>
      </div>
    </article>
  )
}
