import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { ButtonLink } from '../ui/ButtonLink'
import { PixelField } from './PixelField'
import { ScrollCue } from './ScrollCue'
import { RolesMarquee } from './RolesMarquee'
import { isProMode } from '../../lib/proMode'

export function Hero() {
  const { t } = useTranslation()
  const areaRef = useRef<HTMLDivElement>(null)

  // Tant que « Créons ensemble » occupe l'écran, les taches de couleur (nébuleuses) du fond
  // s'effacent : seule la galaxie reste. Elles reviennent pour le reste de la page.
  useEffect(() => {
    const area = areaRef.current
    const root = document.documentElement
    if (!area || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio > 0.45) root.dataset.hero = 'on'
      else delete root.dataset.hero
    }, { threshold: [0, 0.45, 1] })
    io.observe(area)
    return () => {
      io.disconnect()
      delete root.dataset.hero
    }
  }, [])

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
          <p className="k-fade-late mb-[min(1.75rem,3svh)] inline-flex items-center gap-2.5 rounded-full border border-line bg-bg/40 py-1.5 pl-3 pr-4 text-[0.85rem] font-medium text-ink-soft backdrop-blur-md">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-blue shadow-[0_0_10px_var(--k-blue)]" />
            {t('hero.eyebrow')}
          </p>
          <h1
            id="hero-title"
            className="hero-title over-sky text-[clamp(2.75rem,min(8.5vw,11svh),7rem)] font-semibold leading-[0.95] tracking-[-0.055em]"
          >
            <span className="rise-line">
              <span>{t('hero.title')}</span>
            </span>
          </h1>

          <div className="hero-rest flex flex-col items-center">
          <div className="k-fade-later mt-[min(2.75rem,4svh)] flex flex-wrap justify-center gap-3">
            <ButtonLink to="/projects">{t('hero.primaryCta')}</ButtonLink>
            <ButtonLink to="/contact" variant="secondary">
              {t('hero.secondaryCta')}
            </ButtonLink>
          </div>
          <ScrollCue target={isProMode ? 'profil' : 'projets'} />
          </div>
        </div>
      </section>

      <RolesMarquee />
    </div>
  )
}
