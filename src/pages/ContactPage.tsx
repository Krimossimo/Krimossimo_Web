import { useTranslation } from 'react-i18next'
import { socials } from '../config/site'
import { shortUrl } from '../lib/shortUrl'
import { ContactForm } from '../components/contact/ContactForm'
import { ArrowUpRightIcon, SocialIcon } from '../components/ui/Icons'
import { PageHeader, PageSection } from '../components/ui/PageHeader'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export default function ContactPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('contact.title'))

  return (
    <PageSection>
      <PageHeader title={t('contact.title')} lead={t('contact.lead')} />

      <div className="mt-12 grid gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-14">
        {/* Le formulaire : une fiche de demande, avec le bandeau aux couleurs du logo. */}
        <div className="request-slip rounded-[var(--r-lg)] border border-line bg-raised p-5 pt-7 shadow-lift sm:p-8 sm:pt-10">
          <ContactForm />
        </div>

        <aside
          aria-labelledby="elsewhere-title"
          className="channel-tile-glass self-start rounded-[var(--r-lg)] border border-line bg-raised/90 p-5 sm:p-6 lg:sticky lg:top-28"
        >
          <h2 id="elsewhere-title" className="font-display text-[1.25rem] font-semibold tracking-[-0.02em] text-ink">
            {t('contact.elsewhere')}
          </h2>
          <ul className="mt-4 grid gap-1.5">
            {socials.map((s) => (
              <li key={s.id}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group -mx-2 flex min-h-14 items-center gap-3 rounded-[var(--r-sm)] px-2 py-2 transition-colors hover:bg-bg/50"
                >
                  <span className="channel-icon channel-icon-sm channel-icon-yt">
                    <SocialIcon id={s.icon} className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-ink">{s.label}</span>
                    <span className="block truncate text-sm text-muted">{shortUrl(s.url)}</span>
                  </span>
                  <ArrowUpRightIcon className="size-4 shrink-0 text-muted transition-[color,transform] duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue" />
                  <span className="sr-only">{t('a11y.external')}</span>
                </a>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </PageSection>
  )
}
