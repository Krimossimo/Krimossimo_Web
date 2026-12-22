import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cvFile, linkedinUrl, socials } from '../../config/site'
import { assetUrl } from '../../hooks/useLocale'
import { automationHref } from '../../lib/proMode'
import { buttonClass } from '../ui/buttonStyles'
import { DownloadIcon, SocialIcon } from '../ui/Icons'

/** Compétences, par groupe (noms de technologies identiques en français et en anglais). */
const skillGroups = [
  { key: 'fullstack', items: ['React', 'TypeScript', 'Next.js', 'Node.js', 'Python', 'Java', 'PostgreSQL', 'Firebase'] },
  { key: 'devops', items: ['Docker', 'CI/CD'] },
  { key: 'security', items: ['pro.skills.networkAudit', 'pro.skills.internalPentest', 'Active Directory'] },
] as const

const github = socials.find((s) => s.id === 'github')

/** Une ligne de la fiche : intitulé à gauche, contenu à droite. */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5 border-t border-line py-5 first:border-t-0 first:pt-0 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-6">
      <dt className="font-nav text-[0.95rem] text-muted">{label}</dt>
      <dd className="min-w-0 text-ink">{children}</dd>
    </div>
  )
}

/**
 * Version recruteur : la fiche du profil, façon fiche de catalogue de la médiathèque.
 * Seules les informations fournies par Karim y figurent (formation, alternance, expérience, compétences).
 */
export function ProProfile() {
  const { t } = useTranslation()
  return (
    <article data-reveal className="catalog-card rounded-[var(--r-lg)] border border-line bg-raised">
      <div className="grid lg:grid-cols-[19rem_minmax(0,1fr)]">
        {/* Identité et liens */}
        <div className="flex flex-col items-start gap-5 border-b border-line p-6 sm:p-8 lg:border-b-0 lg:border-r">
          <img
            src={assetUrl('images/krimossimo-logo-256.webp')}
            width={256}
            height={256}
            alt=""
            loading="lazy"
            className="size-16 rounded-[var(--r-md)] dark:ring-1 dark:ring-line-strong"
          />
          <div>
            <p className="font-display text-[1.75rem] font-semibold leading-tight tracking-[-0.03em] text-ink">{t('pro.name')}</p>
            <p className="mt-1.5 text-[1.02rem] text-ink-soft">{t('pro.headline')}</p>
          </div>
          <div className="flex w-full flex-col gap-2.5">
            {cvFile && (
              <a href={assetUrl(cvFile)} download className={buttonClass('primary', 'w-full')}>
                <DownloadIcon className="size-[18px]" />
                {t('pro.cv')}
              </a>
            )}
            <a href={linkedinUrl} target="_blank" rel="noopener noreferrer" className={buttonClass(cvFile ? 'secondary' : 'primary', 'w-full')}>
              <SocialIcon id="linkedin" className="size-[18px]" />
              LinkedIn
              <span className="sr-only">{t('a11y.external')}</span>
            </a>
            {github && (
              <a href={github.url} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary', 'w-full')}>
                <SocialIcon id="github" className="size-[18px]" />
                GitHub
                <span className="sr-only">{t('a11y.external')}</span>
              </a>
            )}
          </div>
          <a href={automationHref} className="text-[0.95rem] text-muted underline underline-offset-4 transition-colors hover:text-ink">
            {t('automation.proLink')}
          </a>
        </div>

        {/* Parcours et compétences */}
        <dl className="p-6 sm:p-8">
          <Row label={t('pro.fields.education')}>
            <p className="font-semibold">{t('pro.education')}</p>
            <p className="mt-0.5 text-muted">{t('pro.educationDetail')}</p>
          </Row>
          <Row label={t('pro.fields.situation')}>
            <p className="font-semibold">{t('pro.situation')}</p>
            <p className="mt-0.5 text-muted">{t('pro.situationDetail')}</p>
          </Row>
          <Row label={t('pro.fields.experience')}>
            <p className="font-semibold">{t('pro.experience')}</p>
            <p className="mt-0.5 text-muted">{t('pro.experienceDetail')}</p>
          </Row>
          <Row label={t('pro.fields.skills')}>
            <div className="space-y-4">
              {skillGroups.map((group) => (
                <div key={group.key}>
                  <p className="text-[0.95rem] font-semibold">{t(`pro.skillGroups.${group.key}`)}</p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {group.items.map((item) => (
                      <li key={item} className="skill-chip">
                        {item.startsWith('pro.') ? t(item) : item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Row>
        </dl>
      </div>
    </article>
  )
}
