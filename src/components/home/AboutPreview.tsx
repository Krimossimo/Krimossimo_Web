import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { assetUrl } from '../../hooks/useLocale'
import { PixelMark } from '../ui/PixelMark'
import { HomeSection } from './HomeSection'
import { isProMode, visibleRoles } from '../../lib/proMode'

const roles = visibleRoles(['websites', 'apps', 'uiux', 'content', 'streaming', 'ai'] as const)

/** Accueil : nom et alias au centre, puis ce que je fais, en rectangles sur deux lignes. */
export function AboutPreview() {
  const { t } = useTranslation()
  return (
    <HomeSection id="a-propos" tone="surface" title={t('about.title')} more={{ to: '/about', label: t('home.aboutMore') }}>
      {/* Carte de membre : bandeau aux couleurs du logo, portrait, nom, alias et domaines. */}
      <div data-reveal className="member-card mx-auto max-w-4xl">
        <div aria-hidden="true" className="member-card-band" />
        <div className="flex flex-col items-center px-5 pb-8 text-center sm:px-10 sm:pb-10">
          <img
            src={assetUrl('images/krimossimo-logo-256.webp')}
            width={256}
            height={256}
            alt=""
            loading="lazy"
            className="member-card-avatar size-24 rounded-[var(--r-md)]"
          />
          <p className="mt-4 font-display text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-tight tracking-[-0.03em] text-ink">{t('about.name')}</p>
          <p className="mt-1 text-[1.05rem] text-muted">{t('about.alias')}</p>

          <ul className={`mt-8 grid w-full grid-cols-2 gap-3 ${isProMode ? 'lg:grid-cols-4' : 'sm:grid-cols-3'}`}>
            {roles.map((role, i) => (
              <li
                key={role}
                tabIndex={0}
                aria-describedby={`role-${role}-text`}
                style={{ '--i': i } as CSSProperties}
                className="role-chip group relative flex min-h-14 items-center justify-center gap-2.5 rounded-[var(--r-sm)] border border-line bg-bg/40 px-3 py-3 outline-none transition-colors hover:border-blue focus-visible:border-blue"
              >
                <PixelMark
                  seed={`role-${role}`}
                  className="size-5 shrink-0 text-blue transition-transform duration-300 ease-snap group-hover:rotate-90 group-focus-visible:rotate-90"
                />
                <span className="font-sans text-[0.98rem] font-semibold text-ink">{t(`about.roles.${role}.title`)}</span>
                {/* Court descriptif : apparaît sous le rectangle au survol. */}
                <span id={`role-${role}-text`} role="tooltip" className="role-tip">
                  {t(`about.roles.${role}.text`)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </HomeSection>
  )
}
