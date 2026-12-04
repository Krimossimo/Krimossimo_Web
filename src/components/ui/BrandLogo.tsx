/**
 * Logo officiel Krimossimo (image d'origine, non retouchée) associé au nom.
 * - L'image est affichée dans ses proportions carrées d'origine ; seuls les coins
 *   sont légèrement arrondis à l'affichage, comme une icône d'application.
 * - En mode sombre, un liseré discret détache le coin noir du logo du fond noir.
 * - Le nom est masqué sous 360 px de large pour garder le header sur une ligne.
 */
import type { CSSProperties } from 'react'

const base = import.meta.env.BASE_URL
const name = 'Krimossimo'

type Props = {
  /** Taille du logo : header (sm) ou footer (md). */
  size?: 'sm' | 'md'
  className?: string
  /** Incrémenté à chaque clic : rejoue l'animation de réapparition du logo (0 = aucune). */
  spin?: number
  /** Header : masque le nom sous 380 px pour laisser la place aux boutons de chaque côté. */
  compact?: boolean
}

export function BrandLogo({ size = 'sm', className = '', spin = 0, compact = false }: Props) {
  const box = size === 'md' ? 'size-11 rounded-[11px]' : 'size-9 rounded-[9px] sm:size-10 sm:rounded-[10px]'
  const text = size === 'md' ? 'text-[1.3rem]' : 'text-[1.15rem] sm:text-[1.25rem]'

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span key={`img-${spin}`} className={`relative shrink-0 ${box}`}>
        <img
          src={`${base}images/krimossimo-logo-128.webp`}
          srcSet={`${base}images/krimossimo-logo-128.webp 128w, ${base}images/krimossimo-logo-256.webp 256w`}
          sizes={size === 'md' ? '44px' : '40px'}
          width={128}
          height={128}
          alt=""
          decoding="async"
          className={`${box} object-contain dark:ring-1 dark:ring-line-strong ${spin ? 'logo-respawn' : ''}`}
        />
        {spin > 0 && (
          <>
            <span aria-hidden="true" className="logo-wave" />
            <span aria-hidden="true" className="logo-wave" />
          </>
        )}
      </span>
      <span
        key={`word-${spin}`}
        className={`font-display font-semibold leading-none tracking-[-0.03em] text-ink ${compact ? 'max-[379px]:hidden' : 'max-[359px]:hidden'} ${text}`}
      >
        {spin > 0
          ? // Chaque lettre rebondit à son tour (la vague).
            [...name].map((letter, i) => (
              <span key={i} className="logo-letter" style={{ '--i': i } as CSSProperties}>
                {letter}
              </span>
            ))
          : name}
      </span>
    </span>
  )
}
