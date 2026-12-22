import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { AutomationDemo } from '../components/automation/AutomationDemo'
import { AutomationForm } from '../components/automation/AutomationForm'
import { CheckIcon } from '../components/ui/Icons'
import { LanguageToggle } from '../components/ui/LanguageToggle'
import { ThemeToggle } from '../components/ui/ThemeToggle'
import { buttonClass } from '../components/ui/buttonStyles'
import { linkedinUrl } from '../config/site'

const NAME = 'Karim Saïd'
const steps = ['request', 'draft', 'approve', 'remind'] as const
const tasks = ['quotes', 'reminders', 'inbox', 'faq'] as const
const commitments = ['human', 'data', 'ownership'] as const

const container = 'mx-auto max-w-[72rem] px-4 sm:px-6 lg:px-8'

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`${id}-title`} className={`${container} py-12 sm:py-16`}>
      <h2 id={`${id}-title`} className="text-[clamp(1.7rem,3.4vw,2.4rem)] leading-[1.12]">
        {title}
      </h2>
      <div className="mt-7 sm:mt-9">{children}</div>
    </section>
  )
}

/**
 * Offre d'automatisation pour les petites entreprises. Page envoyée directement à des patrons :
 * autonome (son propre en-tête), signée « Karim Saïd », sans aucun élément de jeu du site.
 */
export default function AutomationPage() {
  const { t } = useTranslation()

  useEffect(() => {
    document.title = `${t('automation.link')} | ${NAME}`
  }, [t])

  // Arrivée en haut de page, ou directement sur le formulaire avec #contact.
  useEffect(() => {
    const target = window.location.hash === '#contact' ? document.getElementById('contact') : null
    if (target) target.scrollIntoView({ behavior: 'instant' })
    else window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [])

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-blue-fill px-4 py-2 text-on-blue focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        {t('a11y.skipToContent')}
      </a>
      <header className={`${container} flex h-[4.5rem] w-full items-center justify-between gap-4`}>
        <span className="text-[1.1rem] font-semibold tracking-[-0.02em] text-ink">{NAME}</span>
        <div className="flex items-center gap-1">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>

      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <section aria-labelledby="page-title" className={`${container} k-fade-late pb-14 pt-10 sm:pb-20 sm:pt-20`}>
          <h1 id="page-title" className="max-w-[17ch] text-[clamp(2.3rem,6.4vw,4.6rem)] leading-[1.04] tracking-[-0.045em]">
            {t('automation.title')}
          </h1>
          <p className="mt-6 max-w-[36rem] text-[clamp(1.15rem,2vw,1.4rem)] leading-snug text-ink-soft">{t('automation.subtitle')}</p>
          <a href="#contact" className={buttonClass('primary', 'mt-8')}>
            {t('automation.cta')}
          </a>
        </section>

        <Section id="steps" title={t('automation.steps.title')}>
          <ol className="grid lg:grid-cols-4 lg:gap-6">
            {steps.map((step, i) => (
              <li key={step} className="relative flex gap-4 pb-7 last:pb-0 lg:block lg:pb-0">
                {/* Trait qui relie les étapes : vertical sur mobile, horizontal sur grand écran. */}
                {i < steps.length - 1 && (
                  <span aria-hidden="true" className="absolute bottom-0 left-[1.2rem] top-10 w-px bg-line-strong lg:bottom-auto lg:left-10 lg:right-[-1.5rem] lg:top-5 lg:h-px lg:w-auto" />
                )}
                <span
                  aria-hidden="true"
                  className={`relative flex size-10 shrink-0 items-center justify-center rounded-full border font-semibold ${
                    step === 'approve' ? 'border-transparent bg-blue-fill text-on-blue' : 'border-line-strong bg-bg text-ink'
                  }`}
                >
                  {i + 1}
                </span>
                <div className="lg:mt-5 lg:pr-4">
                  <h3 className="text-[1.15rem] leading-snug">{t(`automation.steps.${step}.title`)}</h3>
                  <p className="mt-1.5 text-[1rem]">{t(`automation.steps.${step}.text`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="demo" title={t('automation.demo.title')}>
          <AutomationDemo />
        </Section>

        <Section id="tasks" title={t('automation.tasks.title')}>
          <dl className="border-t border-line-strong">
            {tasks.map((task) => (
              <div key={task} className="grid gap-1 border-b border-line py-5 sm:grid-cols-[18rem_minmax(0,1fr)] sm:gap-8">
                <dt className="text-[1.15rem] font-semibold tracking-[-0.02em] text-ink">{t(`automation.tasks.${task}.title`)}</dt>
                <dd>{t(`automation.tasks.${task}.text`)}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="commitments" title={t('automation.commitments.title')}>
          <ul className="grid gap-7 md:grid-cols-3 md:gap-10">
            {commitments.map((c) => (
              <li key={c}>
                <CheckIcon className="size-6 text-blue" />
                <h3 className="mt-3 text-[1.15rem] leading-snug">{t(`automation.commitments.${c}.title`)}</h3>
                <p className="mt-1.5 text-[1rem]">{t(`automation.commitments.${c}.text`)}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="about" title={t('automation.about.title')}>
          <p className="max-w-[44rem] text-[1.15rem] leading-relaxed">{t('automation.about.text')}</p>
          <a
            href={linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block font-medium text-blue underline underline-offset-4"
          >
            {t('automation.about.linkedin')} <span className="sr-only">{t('a11y.external')}</span>
          </a>
        </Section>

        <section id="contact" aria-labelledby="contact-title" className="mt-8 scroll-mt-0 border-t border-line bg-surface">
          <div className={`${container} grid gap-8 py-14 sm:py-20 lg:grid-cols-[1fr_1.5fr] lg:gap-16`}>
            <div>
              <h2 id="contact-title" className="text-[clamp(1.7rem,3.4vw,2.4rem)] leading-[1.12]">
                {t('automation.form.title')}
              </h2>
              <p className="mt-4 max-w-md">{t('automation.form.lead')}</p>
            </div>
            <AutomationForm />
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-surface">
        <p className={`${container} py-6 text-sm text-muted`}>
          © {new Date().getFullYear()} {NAME}
        </p>
      </footer>
    </div>
  )
}
