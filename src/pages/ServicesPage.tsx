import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ButtonLink } from '../components/ui/ButtonLink'
import { CheckIcon } from '../components/ui/Icons'
import { PageHeader, PageSection } from '../components/ui/PageHeader'
import { buttonClass } from '../components/ui/buttonStyles'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { automationHref } from '../lib/proMode'

/**
 * Un service : présentation, liste de ce qu'il comprend, bouton, et une illustration à droite.
 * Pour en ajouter un : un bloc <Service> de plus, et ses textes dans « services » des traductions.
 */
function Service({ id, title, text, items, action, children }: { id: string; title: string; text: string; items: string[]; action: ReactNode; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      data-reveal
      className="grid gap-10 border-t border-line py-12 sm:py-16 lg:grid-cols-2 lg:items-center lg:gap-16"
    >
      <div>
        <h2 id={`${id}-title`} className="text-[clamp(1.7rem,3.4vw,2.5rem)] leading-[1.1]">
          {title}
        </h2>
        <p className="mt-4 max-w-[34rem] text-[1.1rem] leading-relaxed">{text}</p>
        <ul className="mt-6 space-y-2.5">
          {items.map((item) => (
            <li key={item} className="flex items-start gap-3 text-ink">
              <CheckIcon className="mt-1 size-5 shrink-0 text-blue" />
              {item}
            </li>
          ))}
        </ul>
        <div className="mt-8">{action}</div>
      </div>
      {children}
    </section>
  )
}

/** Les étapes de l'automatisation, en résumé (le détail est sur la page Automatisation). */
function AutomationSteps() {
  const { t } = useTranslation()
  return (
    <ol className="rounded-[var(--r-lg)] border border-line bg-raised px-6 py-2 shadow-lift sm:px-8">
      {(['request', 'draft', 'approve', 'remind'] as const).map((step, i) => (
        <li key={step} className="flex items-center gap-4 border-b border-line py-4 last:border-b-0 sm:py-5">
          <span
            aria-hidden="true"
            className={`flex size-9 shrink-0 items-center justify-center rounded-full border font-semibold ${
              step === 'approve' ? 'border-transparent bg-blue-fill text-on-blue' : 'border-line-strong text-ink'
            }`}
          >
            {i + 1}
          </span>
          <span className="text-[1.1rem] font-medium leading-snug text-ink">{t(`automation.steps.${step}.title`)}</span>
        </li>
      ))}
    </ol>
  )
}

const bar = 'block rounded-full'

/** Illustration : un ancien site chargé, recouvert par sa nouvelle version, claire et aérée. */
function BeforeAfter() {
  const { t } = useTranslation()
  return (
    <div role="img" aria-label={t('services.redesign.picture')} className="relative aspect-[10/8] w-full max-w-[34rem] justify-self-center">
      <div className="absolute left-0 top-0 w-[68%] rounded-[var(--r-md)] border border-line-strong bg-surface p-3 sm:p-4">
        <span className="mb-3 block text-[0.9rem] font-medium text-muted">{t('services.redesign.before')}</span>
        <div className="grid grid-cols-[1fr_2fr_1fr] gap-2 opacity-70">
          <span className="col-span-3 block h-5 rounded-sm bg-muted/40" />
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className="contents">
              <span className="block h-7 rounded-sm bg-muted/25 sm:h-8" />
              <span className="space-y-1.5 py-0.5">
                <span className={`${bar} h-1.5 bg-muted/45`} />
                <span className={`${bar} h-1.5 bg-muted/45`} />
                <span className={`${bar} h-1.5 w-4/5 bg-muted/45`} />
              </span>
              <span className="block h-7 rounded-sm bg-muted/25 sm:h-8" />
            </span>
          ))}
        </div>
      </div>
      <div className="absolute bottom-0 right-0 w-[72%] rounded-[var(--r-md)] border border-line-strong bg-raised p-4 shadow-lift sm:p-5">
        <span className="block text-[0.9rem] font-medium text-blue">{t('services.redesign.after')}</span>
        <span className={`${bar} mt-5 h-4 w-11/12 bg-ink sm:h-5`} />
        <span className={`${bar} mt-2 h-4 w-3/5 bg-ink sm:h-5`} />
        <span className={`${bar} mt-4 h-2 w-3/4 bg-muted/50`} />
        <span className={`${bar} mt-5 h-7 w-24 bg-blue-fill sm:h-8`} />
        <span className="mt-6 grid grid-cols-3 gap-2.5">
          <span className="block h-10 rounded-lg bg-blue-fill/25 sm:h-14" />
          <span className="block h-10 rounded-lg bg-blue-fill/25 sm:h-14" />
          <span className="block h-10 rounded-lg bg-blue-fill/25 sm:h-14" />
        </span>
      </div>
    </div>
  )
}

export default function ServicesPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('services.title'))
  const redesign = (['design', 'content', 'mobile', 'launch'] as const).map((k) => t(`services.redesign.items.${k}`))
  const automation = (['quotes', 'reminders', 'inbox', 'faq'] as const).map((k) => t(`automation.tasks.${k}.title`))

  return (
    <PageSection>
      <PageHeader title={t('services.title')} lead={t('services.lead')} />
      <div className="mt-14 sm:mt-20">
        <Service
          id="automatisation"
          title={t('services.automation.title')}
          text={t('services.automation.text')}
          items={automation}
          action={
            <a href={automationHref} className={buttonClass('primary')}>
              {t('services.automation.cta')}
            </a>
          }
        >
          <AutomationSteps />
        </Service>
        <Service
          id="refonte"
          title={t('services.redesign.title')}
          text={t('services.redesign.text')}
          items={redesign}
          action={<ButtonLink to="/contact?subject=website">{t('services.redesign.cta')}</ButtonLink>}
        >
          <BeforeAfter />
        </Service>
      </div>
    </PageSection>
  )
}
