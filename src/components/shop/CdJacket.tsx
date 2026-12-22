import type { CSSProperties } from 'react'
import type { Offer } from '../../types/content'
import { PixelMark } from '../ui/PixelMark'
import { responsiveImage } from '../../lib/responsiveImage'

/** Teinte du disque, dérivée de l'identifiant (stable d'une visite à l'autre), dans les bleus. */
function hueOf(id: string) {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 360
  return 200 + (h % 45)
}

/**
 * Pochette de CD d'un logiciel : le disque est rangé dedans. Quand on survole l'élément
 * parent marqué `.cd`, le disque sort un peu sur le côté en tournant.
 * Décoratif : masqué aux lecteurs d'écran (le titre est donné à côté).
 */
export function CdJacket({ offer }: { offer: Offer }) {
  return (
    <span aria-hidden="true" className="cd-stage block" style={{ '--hue': hueOf(offer.id) } as CSSProperties}>
      <span className="cd-roll">
        <span className="cd-disc">
          <span className="cd-label">
            <PixelMark seed={`offer-${offer.id}`} className="size-[38%] text-white" />
          </span>
        </span>
      </span>
      <span className="cd-case">
        <span className="cd-spine" />
        <span className="cd-cover">
          {/* Image du logiciel (choisie dans l'admin) ; sinon, le motif en pixels. */}
          {offer.cover ? (
            <img {...responsiveImage(offer.cover.src)} sizes="14rem" alt="" loading="lazy" decoding="async" className="cd-cover-img" />
          ) : (
            <PixelMark seed={`offer-${offer.id}`} className="cd-cover-art" />
          )}
          {offer.version && <span className="cd-cover-version">v{offer.version}</span>}
        </span>
      </span>
    </span>
  )
}
