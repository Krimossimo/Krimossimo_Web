import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { ButtonLink } from '../ui/ButtonLink'
import { PixelField } from './PixelField'
import { ScrollCue } from './ScrollCue'
import { RolesMarquee } from './RolesMarquee'

export function Hero() {
  const { t } = useTranslation()
  const areaRef = useRef<HTMLDivElement>(null)

  return (
    // Le premier écran contient le titre ET le bandeau défilant, visible dès l'arrivée.
    <div ref={areaRef} data-say="home.hero" className="story-hero relative isolate flex min-h-[calc(100svh-4.5rem)] flex-col overflow-clip">
      <PixelField areaRef={areaRef} />

      <section
        aria-labelledby="hero-title"
        className="mx-auto flex w-full max-w-[76rem] flex-1 flex-col items-center justify-center px-4 py-[min(3rem,4svh)] text-center sm:px-6"
      >
        {/* Au défilement, chaque couche du héros part à sa vitesse (voir .story-hero dans index.css). */}
        <div className="flex flex-col items-center">
          <p className="hero-pill inline-flex items-center gap-2.5 rounded-full border border-line bg-bg/80 px-3.5 py-1.5 text-sm text-ink-soft backdrop-blur-sm">
            <span aria-hidden="true" className="blink size-2 rounded-[2px] bg-blue" />
            {t('hero.status')}
          </p>

          <h1
            id="hero-title"
            className="hero-title mt-[min(2rem,3svh)] text-[clamp(2.4rem,min(7vw,9.5svh),5.6rem)] font-semibold leading-[1.0] tracking-[-0.045em]"
          >
            <span className="rise-line">
              <span>{t('hero.title')}</span>
            </span>
          </h1>

          <div className="hero-rest flex flex-col items-center">
          <p className="k-fade-late mt-[min(1.75rem,2.6svh)] max-w-[38rem] text-[1.02rem] leading-relaxed text-ink-soft sm:text-[1.15rem]">
            {t('hero.intro')}
          </p>

          <div className="k-fade-later mt-[min(2.5rem,3.6svh)] flex flex-wrap justify-center gap-3">
            <ButtonLink to="/projects">{t('hero.primaryCta')}</ButtonLink>
            <ButtonLink to="/contact" variant="secondary">
              {t('hero.secondaryCta')}
            </ButtonLink>
          </div>
          <ScrollCue target="projets" />
          </div>
        </div>
      </section>

      <RolesMarquee />
    </div>
  )
}
