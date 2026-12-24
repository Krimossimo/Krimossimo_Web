import { useCallback, useState } from 'react'
import { responsiveImage } from '../../lib/responsiveImage'
import { PixelMark } from './PixelMark'

type Props = {
  src?: string
  alt: string
  /** Graine du pixel-mark affiché si l'image manque ou ne se charge pas. */
  seed: string
  className?: string
  markClassName?: string
  /** Largeur d'affichage, pour choisir la bonne version de l'image (attribut sizes). */
  sizes?: string
  /** Image visible dès l'arrivée (haut de page) : chargée tout de suite, en priorité. */
  eager?: boolean
  /** Nom commun à la même couverture sur deux pages : elle se déplace de l'une à l'autre (PageTransition). */
  shared?: string
  /** Couverture principale de la page (fiche projet) : c'est elle qui repart quand on quitte la page. */
  sharedMain?: boolean
  /** Image déjà téléchargée, affichée le temps que la bonne taille arrive. */
  placeholder?: string
}

/**
 * Image de carte (projet, jeu, vidéo) recadrée dans son conteneur.
 * Sans image ou en cas d'erreur de chargement, le pixel-mark du contenu prend le relais.
 */
export function CoverImage({ src, alt, seed, className = '', markClassName = 'size-20', sizes = '(min-width: 1024px) 18rem, (min-width: 640px) 33vw, 50vw', eager = false, shared, sharedMain, placeholder }: Props) {
  const [failed, setFailed] = useState(false)
  // L'image apparaît en fondu, sauf si elle est déjà en mémoire (retour sur une page).
  const [loaded, setLoaded] = useState(false)
  const checkLoaded = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth > 0) setLoaded(true)
  }, [])

  return (
    <div
      data-shared={shared}
      data-shared-main={sharedMain || undefined}
      className={`relative flex items-center justify-center overflow-hidden bg-surface bg-cover bg-center ${className}`}
      style={placeholder ? { backgroundImage: `url("${placeholder}")` } : undefined}
    >
      {src && !failed ? (
        <>
          <img
            ref={checkLoaded}
            {...responsiveImage(src)}
            sizes={sizes}
            alt={alt}
            loading={eager ? 'eager' : 'lazy'}
            fetchPriority={eager ? 'high' : 'auto'}
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`cover-img absolute inset-0 size-full object-cover ${loaded ? 'is-loaded' : ''}`}
          />
          {/* Liseré intérieur : détache une image claire d'une carte claire (et inversement). */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-line"
          />
        </>
      ) : (
        <PixelMark
          seed={seed}
          className={`text-blue transition-transform duration-500 ease-snap group-hover:scale-105 ${markClassName}`}
        />
      )}
    </div>
  )
}
