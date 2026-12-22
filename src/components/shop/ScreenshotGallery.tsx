import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { responsiveImage } from '../../lib/responsiveImage'
import { ArrowLeftIcon, CloseIcon } from '../ui/Icons'

/**
 * Captures d'écran d'un logiciel : une rangée de vignettes ; un clic ouvre la capture en grand
 * (flèches ou touches ← → pour passer à la suivante, Échap pour fermer).
 */
export function ScreenshotGallery({ shots, title }: { shots: readonly string[]; title: string }) {
  const { t } = useTranslation()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState<number | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open !== null && !dialog.open) dialog.showModal()
    if (open === null && dialog.open) dialog.close()
  }, [open])

  if (shots.length === 0) return null
  const total = shots.length
  const go = (step: number) => setOpen((i) => (i === null ? i : (i + step + total) % total))
  const alt = (i: number) => t('shop.gallery.alt', { title, n: i + 1 })

  return (
    <div className="mt-5">
      <p className="sr-only">{t('shop.gallery.label', { count: total })}</p>
      <ul className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1">
        {shots.map((src, i) => (
          <li key={`${src}-${i}`} className="shrink-0">
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={t('shop.gallery.open', { n: i + 1, total })}
              className="shot-thumb group block w-36 overflow-hidden rounded-[var(--r-sm)] border border-line bg-surface sm:w-44"
            >
              <img {...responsiveImage(src)} sizes="(min-width: 768px) 20rem, 50vw" alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover transition-transform duration-300 ease-snap group-hover:scale-[1.04]" />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-label={t('shop.gallery.label', { count: total })}
        onClose={() => setOpen(null)}
        onClick={(e) => {
          // Clic sur le fond sombre (en dehors de l'image) : fermeture.
          if (e.target === e.currentTarget) setOpen(null)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(1)
          if (e.key === 'ArrowLeft') go(-1)
        }}
        className="shot-dialog"
      >
        {open !== null && (
          <figure className="flex flex-col items-center gap-3">
            <img {...responsiveImage(shots[open])} sizes="90vw" alt={alt(open)} className="max-h-[78vh] w-auto max-w-full rounded-[var(--r-md)] object-contain" />
            <figcaption className="flex items-center gap-3 font-nav text-[0.95rem] text-white/85">
              {total > 1 && (
                <button type="button" onClick={() => go(-1)} aria-label={t('shop.gallery.prev')} className="shot-nav">
                  <ArrowLeftIcon className="size-5" />
                </button>
              )}
              <span className="tabular-nums">{t('shop.gallery.position', { n: open + 1, total })}</span>
              {total > 1 && (
                <button type="button" onClick={() => go(1)} aria-label={t('shop.gallery.next')} className="shot-nav">
                  <ArrowLeftIcon className="size-5 rotate-180" />
                </button>
              )}
            </figcaption>
          </figure>
        )}
        <button type="button" onClick={() => setOpen(null)} aria-label={t('shop.gallery.close')} className="shot-nav shot-close">
          <CloseIcon className="size-5" />
        </button>
      </dialog>
    </div>
  )
}
