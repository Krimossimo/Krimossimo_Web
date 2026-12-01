import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { assetUrl } from '../../hooks/useLocale'
import { PixelMark } from '../ui/PixelMark'
import { HomeSection } from './HomeSection'

const roles = ['websites', 'apps', 'uiux', 'content', 'streaming', 'ai'] as const

/** Accueil, niveau 4 : présentation courte et ce que je fais. */
export function AboutPreview() {
  const { t } = useTranslation()
  return (
    <HomeSection id="a-propos" tone="surface" title={t('about.title')} more={{ to: '/about', label: t('home.aboutMore') }}>
      <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-14">
        <div data-reveal className="flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <img
              src={assetUrl('images/krimossimo-logo-256.webp')}
              width={256}
              height={256}
              alt=""
              loading="lazy"
              className="size-16 shrink-0 rounded-2xl dark:ring-1 dark:ring-line-strong"
            />
            <div>
              <p className="font-display text-[1.4rem] font-semibold leading-tight tracking-[-0.03em] text-ink">{t('about.name')}</p>
              <p className="text-muted">{t('about.alias')}</p>
            </div>
          </div>
          <p className="max-w-xl text-[1.1rem] leading-relaxed text-ink-soft">{t('about.intro')}</p>
        </div>

        <ul className="grid gap-x-8 sm:grid-cols-2">
          {roles.map((role, i) => (
            <li key={role} data-reveal style={{ '--i': i } as CSSProperties} className="group border-t border-line py-4">
              <h3 className="flex items-center gap-3 font-sans text-[1.05rem] font-semibold text-ink">
                <PixelMark
                  seed={`role-${role}`}
                  className="size-5 shrink-0 text-blue transition-transform duration-300 ease-snap group-hover:rotate-90"
                />
                {t(`about.roles.${role}.title`)}
              </h3>
              <p className="mt-1.5 text-[0.95rem] text-muted">{t(`about.roles.${role}.text`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </HomeSection>
  )
}
