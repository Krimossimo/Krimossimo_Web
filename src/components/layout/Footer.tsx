import { Link, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { socials } from '../../config/site'
import { automationHref, legalHref, visibleNavItems } from '../../lib/proMode'
import { BrandLogo } from '../ui/BrandLogo'
import { ButtonLink } from '../ui/ButtonLink'
import { MailIcon, SocialIcon } from '../ui/Icons'
import { AchievementChip } from '../game/AchievementChip'

/**
 * Pied de page compact :
 * - (hors accueil) une ligne d'appel au contact ;
 * - une rangée : logo, pages du site, réseaux sociaux en icônes ;
 * - une rangée basse : mentions et trophée des succès (le panneau s'ouvre vers le haut).
 */
export function Footer() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const year = new Date().getFullYear()

  return (
    <footer className={`pb-20 ${pathname === '/' ? 'border-t border-line' : 'mt-24 border-t border-line sm:mt-32'}`}>
      <div className="mx-auto max-w-[76rem] px-4 sm:px-6 lg:px-8">
        {/* Appel au contact (l'accueil a déjà le formulaire juste au-dessus) */}
        {pathname !== '/' && pathname !== '/contact' && (
          <div
            data-reveal
            className="flex flex-col gap-5 border-b border-line py-10 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <h2 className="text-[clamp(1.35rem,2.6vw,1.8rem)] font-semibold leading-[1.15] tracking-[-0.03em]">
                {t('footer.ctaTitle')}
              </h2>
              <p className="mt-1.5 text-[0.95rem] text-muted">{t('footer.ctaText')}</p>
            </div>
            <ButtonLink to="/contact" className="shrink-0 self-start sm:self-auto">
              <MailIcon className="size-[18px]" />
              {t('footer.ctaButton')}
            </ButtonLink>
          </div>
        )}

        <div className="flex flex-col gap-7 py-9 lg:flex-row lg:items-center lg:justify-between">
          <Link to="/" aria-label={t('a11y.home')} className="inline-flex shrink-0 self-start rounded-xl lg:self-auto">
            <BrandLogo />
          </Link>

          <nav aria-label={t('footer.explore')}>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {visibleNavItems.map((item) => (
                <li key={item.key}>
                  <Link to={item.path} className="text-[0.92rem] font-medium text-muted transition-colors hover:text-ink">
                    {t(`nav.${item.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <ul aria-label={t('a11y.socials')} className="-ml-2 flex flex-wrap items-center gap-0.5 lg:ml-0 lg:-mr-2">
            {socials.map((s) => (
              <li key={s.id}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={s.label}
                  className="inline-flex size-10 items-center justify-center rounded-full text-muted transition-colors duration-200 hover:bg-surface hover:text-ink"
                >
                  <SocialIcon id={s.icon} className="size-[18px]" />
                  <span className="sr-only">
                    {s.label} {t('a11y.external')}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-line py-4 text-sm text-muted">
          <p>
            © {year} Krimossimo. {t('footer.rights')}{' '}
            <a href={automationHref} className="ml-2 inline-block underline-offset-4 transition-colors hover:text-ink hover:underline">
              {t('automation.link')}
            </a>{' '}
            <a href={legalHref} className="ml-2 inline-block underline-offset-4 transition-colors hover:text-ink hover:underline">
              {t('legal.link')}
            </a>
          </p>
          <AchievementChip />
        </div>
      </div>
    </footer>
  )
}
