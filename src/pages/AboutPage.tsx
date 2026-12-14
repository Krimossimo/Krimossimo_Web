import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { PixelMark } from '../components/ui/PixelMark'
import { Link } from 'react-router'
import { ArrowLeftIcon } from '../components/ui/Icons'
import { PageSection } from '../components/ui/PageHeader'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { assetUrl } from '../hooks/useLocale'
import { ProProfile } from '../components/pro/ProProfile'
import { isProMode, visibleRoles } from '../lib/proMode'

const allRoles = ['content', 'websites', 'apps', 'uiux', 'streaming', 'ai'] as const
const roles = visibleRoles(allRoles)

/** Rayon du site où l'on retrouve chaque domaine. */
const shelves: Record<(typeof allRoles)[number], { to: string; label: string }> = {
  content: { to: '/activities', label: 'nav.activities' },
  websites: { to: '/projects', label: 'nav.projects' },
  apps: { to: '/shop', label: 'nav.shop' },
  uiux: { to: '/projects', label: 'nav.projects' },
  streaming: { to: '/activities', label: 'nav.activities' },
  ai: { to: '/contact', label: 'nav.contact' },
}

export default function AboutPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('about.title'))

  return (
    <PageSection>
      {/* Présentation */}
      <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr] lg:items-center">
        <div>
          <h1
            id="page-title"
            className="text-[clamp(2.3rem,6vw,4.2rem)] font-semibold leading-[1.04] tracking-[-0.045em]"
          >
            <span className="rise-line">
              <span>{t('about.title')}</span>
            </span>
          </h1>
          <p className="k-fade-late over-sky mt-7 max-w-[38rem] text-[clamp(1.15rem,1.9vw,1.4rem)] leading-relaxed text-ink-soft">
            {t(isProMode ? 'pro.aboutIntro' : 'about.intro')}
          </p>
        </div>

        {/* Carte de membre de la médiathèque : bandeau aux couleurs du logo, portrait, nom, alias, code-barres. */}
        <div className="flex justify-center lg:justify-end">
          <div className="library-card-tilt">
            <figure data-tilt-max="8" className="tilt k-pop-in library-card">
              <div aria-hidden="true" className="member-card-band" />
              <div className="flex flex-col items-center px-7 pb-7 text-center">
                <img
                  src={assetUrl('images/krimossimo-logo-256.webp')}
                  width={256}
                  height={256}
                  alt=""
                  className="member-card-avatar size-24 rounded-[var(--r-md)]"
                />
                <figcaption className="mt-4">
                  <p className="font-display text-[1.9rem] font-semibold leading-tight tracking-[-0.03em] text-ink">{t('about.name')}</p>
                  <p className="mt-1 text-muted">{t('about.alias')}</p>
                </figcaption>
                <ul aria-hidden="true" className="mt-6 flex gap-2.5">
                  {roles.map((role) => (
                    <li key={role}>
                      <PixelMark seed={`role-${role}`} className="size-5 text-blue" />
                    </li>
                  ))}
                </ul>
                <div aria-hidden="true" className="library-card-barcode mt-6" />
              </div>
            </figure>
          </div>
        </div>
      </div>

      {/* Version recruteur : le profil complet avant les domaines. */}
      {isProMode && (
        <section aria-labelledby="profile-title" data-say="about.profile" className="mt-20 sm:mt-28">
          <h2 id="profile-title" data-reveal className="text-[clamp(1.6rem,3.2vw,2.3rem)] font-semibold tracking-[-0.035em]">
            {t('pro.profileTitle')}
          </h2>
          <div className="mt-8">
            <ProProfile />
          </div>
        </section>
      )}

      {/* Ce que je fais */}
      <section aria-labelledby="roles-title" data-say="about.roles" className="mt-20 sm:mt-28">
        <h2 id="roles-title" data-reveal className="text-[clamp(1.6rem,3.2vw,2.3rem)] font-semibold tracking-[-0.035em]">
          {t('about.rolesTitle')}
        </h2>
        <ul className={`mt-8 grid gap-4 sm:grid-cols-2 ${isProMode ? '' : 'lg:grid-cols-3'}`}>
          {roles.map((role, i) => (
            <li key={role} data-reveal style={{ '--i': i } as CSSProperties}>
              <Link
                to={shelves[role].to}
                className="shelf-card group flex h-full flex-col rounded-[var(--r-md)] border border-line bg-raised/80 p-6 transition-colors duration-200 hover:border-blue focus-visible:border-blue"
              >
                <h3 className="flex items-center gap-3 text-[1.15rem] font-semibold tracking-[-0.02em] text-ink">
                  <PixelMark
                    seed={`role-${role}`}
                    className="size-6 shrink-0 text-blue transition-transform duration-300 ease-snap group-hover:rotate-90 group-hover:scale-110"
                  />
                  {t(`about.roles.${role}.title`)}
                </h3>
                <p className="mt-2 text-muted">{t(`about.roles.${role}.text`)}</p>
                <span className="mt-auto flex items-center gap-1.5 pt-5 font-nav text-[0.95rem] font-medium text-blue">
                  {t(shelves[role].label)}
                  <ArrowLeftIcon className="size-4 rotate-180 transition-transform duration-200 group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

    </PageSection>
  )
}
