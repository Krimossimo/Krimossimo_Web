/**
 * Images allégées : pour les grosses images de public/images, des versions WebP de 640 px
 * et ~1280 px de large sont générées à côté de l'original (liste : data/responsiveImages.json).
 * Le navigateur choisit la plus petite qui suffit (attribut srcset) ; l'original reste la
 * solution de repli. Une image absente de la liste est simplement servie telle quelle.
 */
import manifest from '../data/responsiveImages.json'
import { assetUrl } from '../hooks/useLocale'

const variants = manifest as unknown as Record<string, [string, number][]>

export function responsiveImage(path: string): { src: string; srcSet?: string } {
  const list = variants[path.replace(/^\//, '')]
  if (!list) return { src: assetUrl(path) }
  return { src: assetUrl(path), srcSet: list.map(([file, width]) => `${assetUrl(file)} ${width}w`).join(', ') }
}
