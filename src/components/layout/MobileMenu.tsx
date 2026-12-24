import { useEffect, useRef, type CSSProperties, type RefObject } from 'react'
import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'
import { socials } from '../../config/site'
import { visibleNavItems } from '../../lib/proMode'
import { LanguageSwitcher } from '../ui/LanguageSwitcher'
import { SocialIcon } from '../ui/Icons'

type Props = {
  open: boolean
  onClose: (restoreFocus?: boolean) => void
  toggleRef: RefObject<HTMLButtonElement | null>
}

/**
 * Menu plein écran pour mobile et tablette.
 * Accessibilité : focus placé sur le premier lien, piégé dans le menu (Tab),
 * fermeture avec Échap, défilement de la page bloqué pendant l'ouverture.
 */
export function MobileMenu({ open, onClose, toggleRef }: Props) {
  const { t } = useTranslation()
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel?.querySelector<HTMLElement>('a, button')?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key !== 'Tab' || !panel) return
      const focusables = [
        toggleRef.current,
        ...panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      ].filter((el): el is HTMLElement => Boolean(el))
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose, toggleRef])

  return (
    <div
      id="mobile-menu"
      ref={panelRef}
      hidden={!open}
      className="mobile-menu fixed inset-x-0 bottom-0 top-[4.5rem] z-40 overflow-y-auto overscroll-contain bg-bg xl:hidden"
    >
      <div className="flex min-h-full w-full flex-col px-4 pb-8 pt-4 sm:px-6 lg:px-8">
        <nav aria-label={t('a11y.mainNav')}>
          <ul className="divide-y divide-line border-b border-line">
            {visibleNavItems.map((item, i) => (
              <li key={item.key} className="menu-in" style={{ '--i': i } as CSSProperties}>
                <NavLink
                  to={item.path}
                  onClick={() => onClose(false)}
                  className={({ isActive }) =>
                    `menu-link group flex items-center justify-between py-4 font-nav text-[1.7rem] font-medium tracking-[-0.02em] transition-colors sm:text-[2.1rem] ${
                      isActive ? 'text-blue' : 'text-ink hover:text-blue'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="transition-transform duration-300 ease-out group-hover:translate-x-2">{t(`nav.${item.key}`)}</span>
                      <span
                        aria-hidden="true"
                        className={`size-2.5 rounded-[3px] bg-blue transition-[opacity,transform] duration-300 ${
                          isActive ? 'opacity-100' : 'scale-50 opacity-0 group-hover:scale-100 group-hover:opacity-100'
                        }`}
                      />
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-8">
          <LanguageSwitcher />
          <ul aria-label={t('a11y.socials')} className="flex flex-wrap items-center gap-1">
            {socials.map((s) => (
              <li key={s.id}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={s.label}
                  className="inline-flex size-11 items-center justify-center rounded-xl text-muted transition-colors hover:text-ink"
                >
                  <SocialIcon id={s.icon} />
                  <span className="sr-only">
                    {s.label} {t('a11y.external')}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
