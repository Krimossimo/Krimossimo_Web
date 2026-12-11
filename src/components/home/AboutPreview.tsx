import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { assetUrl } from '../../hooks/useLocale'
import { PixelMark } from '../ui/PixelMark'
import { HomeSection } from './HomeSection'

const roles = ['websites', 'apps', 'uiux', 'content', 'streaming', 'ai'] as const

/** Accueil : nom et alias au centre, puis ce que je fais, en rectangles sur deux lignes. */
export function AboutPreview() {
  const { t } = useTranslation()
  return (
    <HomeSection id="a-propos" tone="surface" title={t('about.title')} more={{ to: '/about', label: t('home.aboutMore') }}>
      <div className="flex flex-col items-center text-center">
        <div data-reveal className="flex flex-col items-center gap-3">
          <img
            src={assetUrl('images/krimossimo-logo-256.webp')}
            width={256}
            height={256}
            alt=""
            loading="lazy"
            className="size-20 rounded-[1.4rem] dark:ring-1 dark:ring-line-strong"
          />
          <div>
            <p className="font-display text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-tight tracking-[-0.03em] text-ink">{t('about.name')}</p>
            <p className="mt-1 text-[1.05rem] text-muted">{t('about.alias')}</p>
          </div>
        </div>

        <ul className="mt-10 grid w-full max-w-4xl grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {roles.map((role, i) => (
            <li
              key={role}
              data-reveal
              tabIndex={0}
              aria-describedby={`role-${role}-text`}
              style={{ '--i': i } as CSSProperties}
              className="role-chip group relative flex min-h-16 items-center justify-center gap-2.5 rounded-xl border border-line bg-raised/70 px-4 py-3.5 outline-none transition-colors hover:border-blue focus-visible:border-blue"
            >
              <PixelMark
                seed={`role-${role}`}
                className="size-5 shrink-0 text-blue transition-transform duration-300 ease-snap group-hover:rotate-90 group-focus-visible:rotate-90"
              />
              <span className="font-sans text-[1rem] font-semibold text-ink">{t(`about.roles.${role}.title`)}</span>
              {/* Court descriptif : apparaît sous le rectangle au survol. */}
              <span id={`role-${role}-text`} role="tooltip" className="role-tip">
                {t(`about.roles.${role}.text`)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </HomeSection>
  )
}
