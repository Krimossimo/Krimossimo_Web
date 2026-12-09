import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { pixelBurst, prefersReducedMotion } from '../../motion/effects'

/**
 * Remonte la page avec une accélération douce (lente au départ et à l'arrivée).
 * La molette ou le doigt reprennent la main à tout moment.
 */
function scrollToTop() {
  const start = window.scrollY
  if (start <= 0) return
  if (prefersReducedMotion()) {
    window.scrollTo(0, 0)
    return
  }
  const duration = Math.min(1500, Math.max(700, start / 3))
  const t0 = performance.now()
  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)
  let stopped = false
  const stop = () => {
    stopped = true
  }
  window.addEventListener('wheel', stop, { passive: true, once: true })
  window.addEventListener('touchstart', stop, { passive: true, once: true })
  const step = (now: number) => {
    if (stopped) return
    const p = Math.min(1, (now - t0) / duration)
    window.scrollTo(0, start * (1 - ease(p)))
    if (p < 1) requestAnimationFrame(step)
    else {
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
    }
  }
  requestAnimationFrame(step)
}

/**
 * « Retour en haut » : apparaît en bas de l'écran quand on atteint la fin de la page.
 * Au clic, le bouton décolle comme une fusée (gerbe de pixels) et la page remonte.
 */
export function BackToTop() {
  const { t } = useTranslation()
  const [show, setShow] = useState(false)
  const [launch, setLaunch] = useState(0)
  const timer = useRef(0)

  useEffect(() => {
    let raf = 0
    const check = () => {
      raf = 0
      const doc = document.documentElement
      const scrollable = doc.scrollHeight - window.innerHeight > 400
      const atEnd = window.innerHeight + window.scrollY >= doc.scrollHeight - 160
      setShow(scrollable && atEnd)
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(check)
    }
    check()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    // Le contenu chargé plus tard (projets, vidéos) change la hauteur de la page.
    const ro = new ResizeObserver(schedule)
    ro.observe(document.body)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      ro.disconnect()
      cancelAnimationFrame(raf)
      window.clearTimeout(timer.current)
    }
  }, [])

  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    pixelBurst(r.left + r.width / 2, r.bottom - 6, 20, 56)
    setLaunch((n) => n + 1)
    // Kosmo (la mascotte) annonce le décollage.
    window.dispatchEvent(new Event('krimossimo:launch'))
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(scrollToTop, prefersReducedMotion() ? 0 : 180)
    // Clavier : le focus revient au début du contenu.
    document.getElementById('main')?.focus({ preventScroll: true })
  }

  return (
    <div
      className={`back-top pointer-events-none fixed inset-x-0 bottom-5 z-[45] flex justify-center sm:bottom-6 ${show ? 'is-shown' : ''}`}
    >
      <button
        type="button"
        onClick={onClick}
        tabIndex={show ? 0 : -1}
        aria-hidden={!show}
        className="back-top-btn group pointer-events-auto inline-flex items-center gap-2.5 rounded-full border border-line bg-raised/85 py-1.5 pl-1.5 pr-4 font-nav text-[0.95rem] font-medium text-ink shadow-lift backdrop-blur-md transition-colors hover:border-blue"
      >
        <span key={launch} className={`relative inline-flex size-9 items-center justify-center rounded-full bg-blue-fill text-on-blue ${launch ? 'back-top-launch' : ''}`}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="back-top-arrow">
            <path d="M12 19V5M6 11l6-6 6 6" />
          </svg>
        </span>
        {t('footer.backToTop')}
      </button>
    </div>
  )
}
