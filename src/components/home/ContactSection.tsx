import { useTranslation } from 'react-i18next'
import { socials } from '../../config/site'
import { ContactForm } from '../contact/ContactForm'
import { SocialIcon } from '../ui/Icons'

/** Fin du parcours de l'accueil : le formulaire de contact, comme sur la page Contact. */
export function ContactSection() {
  const { t } = useTranslation()
  return (
    <section
      id="contact"
      aria-labelledby="home-contact-title"
      data-glow="on-blue"
      data-say="home.contact"
      className="story-band contact-band isolate overflow-clip py-20 text-on-blue sm:py-28"
    >
      <div className="mx-auto grid max-w-[76rem] gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.35fr] lg:gap-14 lg:px-8">
        <div className="letter-slide">
          <h2 id="home-contact-title" className="text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-[1.05] tracking-[-0.04em] text-on-blue">
            {t('footer.ctaTitle')}
            <span
              aria-hidden="true"
              className="blink ml-2 inline-block h-[0.8em] w-[0.42em] translate-y-[0.08em] rounded-[2px] bg-on-blue"
            />
          </h2>
          <p className="mt-4 max-w-md text-[1.05rem] text-on-blue/80">{t('contact.lead')}</p>
          <ul aria-label={t('a11y.socials')} className="mt-8 flex flex-wrap gap-2">
            {socials.map((s) => (
              <li key={s.id}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={s.label}
                  className="inline-flex size-11 items-center justify-center rounded-xl border border-on-blue/25 text-on-blue/85 transition-[color,border-color,background-color,transform] duration-150 hover:-translate-y-0.5 hover:border-on-blue/60 hover:bg-on-blue/10 hover:text-on-blue"
                >
                  <SocialIcon id={s.icon} className="size-5" />
                  <span className="sr-only">
                    {s.label} {t('a11y.external')}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        {/* Le formulaire sort comme une lettre de son enveloppe (voir .letter-rise). */}
        <div className="letter-rise rounded-[var(--r-lg)] bg-raised p-5 text-ink-soft shadow-lift sm:p-8">
          <ContactForm />
        </div>
      </div>
    </section>
  )
}
