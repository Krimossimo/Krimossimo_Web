import { useTranslation } from 'react-i18next'
import { prefersReducedMotion } from '../../motion/effects'

/**
 * Invitation à défiler, en bas du hero : une flèche qui descend doucement en boucle.
 * Au clic (ou Entrée), la page glisse jusqu'à la première section.
 */
export function ScrollCue({ target }: { target: string }) {
  const { t } = useTranslation()
  return (
    <a
      href={`#${target}`}
      onClick={(e) => {
        e.preventDefault()
        document.getElementById(target)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
      }}
      className="k-fade-later group mt-[min(2.5rem,3.5svh)] inline-flex flex-col items-center gap-1.5 rounded-xl px-3 py-1.5 font-nav text-[0.9rem] font-medium text-muted transition-colors hover:text-ink"
    >
      {t('home.scroll')}
      <span className="scroll-cue inline-flex size-11 items-center justify-center rounded-full border border-line-strong text-ink transition-colors group-hover:border-blue group-hover:text-blue">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 5v14M6 13l6 6 6-6" />
        </svg>
      </span>
    </a>
  )
}
