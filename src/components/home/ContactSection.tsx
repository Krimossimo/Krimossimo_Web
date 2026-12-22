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
      className="story-band contact-band isolate overflow-clip border-t border-white/10 py-24 text-on-blue sm:py-32"
    >
      <div className="mx-auto grid max-w-[76rem] gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.35fr] lg:gap-14 lg:px-8">
        <div className="letter-slide">
          <h2 id="home-contact-title" className="text-[clamp(2rem,4.4vw,3.4rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-on-blue">
            {t('footer.ctaTitle')}
          </h2>
          <p className="mt-5 max-w-md text-[1.05rem] leading-relaxed text-on-blue/70">{t('contact.lead')}</p>
          <ul aria-label={t('a11y.socials')} className="mt-8 flex flex-wrap gap-2">
            {socials.map((s) => (
              <li key={s.id}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={s.label}
                  className="inline-flex size-11 items-center justify-center rounded-full border border-on-blue/15 text-on-blue/75 transition-colors duration-200 hover:border-on-blue/40 hover:bg-on-blue/5 hover:text-on-blue"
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
        <div className="letter-rise rounded-[var(--r-lg)] border border-line bg-raised p-5 text-ink-soft shadow-[0_40px_80px_-40px_rgb(0_0_0/0.8)] sm:p-8">
          <ContactForm />
        </div>
      </div>
    </section>
  )
}
