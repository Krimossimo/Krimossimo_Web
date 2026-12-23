import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { assetUrl } from '../../hooks/useLocale'
import { isProMode, visibleRoles } from '../../lib/proMode'
import { ButtonLink } from '../ui/ButtonLink'

const roles = visibleRoles(['websites', 'apps', 'uiux', 'content', 'streaming', 'ai'] as const)

/** Les étoiles du K (en % du dessin), dans l'ordre des domaines : les quatre pointes, puis les bras. */
const stars = [
  { x: 20, y: 8, place: 'below' },
  { x: 68, y: 6, place: 'below' },
  { x: 24, y: 88, place: 'above' },
  { x: 70, y: 86, place: 'above' },
  { x: 47, y: 26, place: 'below' },
  { x: 46, y: 66, place: 'above' },
] as const
/** Le cœur du K, où les branches se rejoignent. */
const heart = { x: 22, y: 47 }
/** Poussière d'étoiles autour de la constellation. */
const dust = [[6, 22], [10, 66], [35, 14], [38, 80], [58, 47], [83, 38], [90, 58], [94, 14], [60, 95], [4, 92], [80, 70], [33, 55]]

const line = (a: { x: number; y: number }, b: { x: number; y: number }) => `M${a.x} ${a.y}L${b.x} ${b.y}`

/**
 * Accueil, scène 4 « la constellation » : au défilement, mes domaines s'allument comme des étoiles
 * et se relient pour dessiner le K de Krimossimo, avec le logo en son cœur.
 */
export function AboutPreview() {
  const { t } = useTranslation()
  const placed = roles.map((role, i) => ({ role, ...stars[i] }))
  return (
    <section id="a-propos" aria-labelledby="a-propos-title" data-say="home.a-propos" className="scene scene-about">
      <div className="about-grid">
        <div className="about-text">
          <h2 id="a-propos-title" className="scene-big">
            {t('about.title')}
          </h2>
          <p className="mt-6 max-w-[34rem] text-[1.15rem] leading-relaxed">{t(isProMode ? 'pro.aboutIntro' : 'about.intro')}</p>
          <ButtonLink to="/about" variant="secondary" className="mt-8">
            {t('home.aboutMore')}
          </ButtonLink>
        </div>

        <div className="constellation">
          <div aria-hidden="true" className="constellation-sky">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              {/* La barre du K, puis ses deux bras. */}
              <path pathLength={1} style={{ '--i': 0 } as CSSProperties} d={`${line(stars[0], heart)}L${stars[2].x} ${stars[2].y}`} />
              <path pathLength={1} style={{ '--i': 1 } as CSSProperties} d={`${line(heart, stars[4])}L${stars[1].x} ${stars[1].y}`} />
              <path pathLength={1} style={{ '--i': 2 } as CSSProperties} d={`${line(heart, stars[5])}L${stars[3].x} ${stars[3].y}`} />
            </svg>
            {dust.map(([x, y]) => (
              <i key={`${x}-${y}`} className="dust" style={{ left: `${x}%`, top: `${y}%` }} />
            ))}
            {placed.map(({ role, x, y }, i) => (
              <i key={role} className="star" style={{ left: `${x}%`, top: `${y}%`, '--i': i } as CSSProperties} />
            ))}
            <img
              src={assetUrl('images/krimossimo-logo-256.webp')}
              width={256}
              height={256}
              alt=""
              loading="lazy"
              className="constellation-heart"
              style={{ left: `${heart.x}%`, top: `${heart.y}%` }}
            />
          </div>
          <ul className="constellation-list">
            {placed.map(({ role, x, y, place }, i) => (
              <li key={role} data-place={place} style={{ '--x': `${x}%`, '--y': `${y}%`, '--i': i } as CSSProperties}>
                <h3 className="text-[1.1rem] font-semibold tracking-[-0.02em]">{t(`about.roles.${role}.title`)}</h3>
                <p className="mt-0.5 text-[0.95rem] leading-snug">{t(`about.roles.${role}.text`)}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
