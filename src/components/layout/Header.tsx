import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { visibleNavItems } from '../../lib/proMode'
import { BrandLogo } from '../ui/BrandLogo'
import { ThemeToggle } from '../ui/ThemeToggle'
import { LanguageToggle } from '../ui/LanguageToggle'
import { CloseIcon, MailIcon, MenuIcon } from '../ui/Icons'
import { buttonClass } from '../ui/buttonStyles'
import { MobileMenu } from './MobileMenu'
import { NavRoll } from './NavRoll'
import { CartLink } from '../cart/CartLink'
import { useGame } from '../../game/game-context'
import { pixelBurst, prefersReducedMotion } from '../../motion/effects'

export function Header() {
  const { t } = useTranslation()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const [logoSpin, setLogoSpin] = useState(0)
  const unlock = useGame()?.unlock

  // Clic sur le logo : petite rotation du logo ; déjà sur l'accueil, remontée douce en haut de page.
  const onLogoClick = (e: MouseEvent<HTMLAnchorElement>) => {
    setLogoSpin((n) => n + 1)
    // Gerbe de pixels depuis le centre du logo.
    const r = e.currentTarget.querySelector('img')?.getBoundingClientRect()
    if (r) window.setTimeout(() => pixelBurst(r.left + r.width / 2, r.top + r.height / 2, 22, 62), 300)
    unlock?.('spawn')
    if (location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    }
  }

  const close = useCallback((restoreFocus = true) => {
    setOpen(false)
    if (restoreFocus) toggleRef.current?.focus()
  }, [])

  // Ferme le menu à chaque changement de page.
  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  // Capsule flottante seulement après un petit défilement.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Ferme le menu mobile si l'écran repasse en grand format.
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1280px)')
    const onChange = () => media.matches && setOpen(false)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  // Après défilement, la barre se resserre en capsule flottante au centre (pas quand le menu mobile est ouvert).
  const floating = scrolled && !open

  return (
    <header className="sticky top-0 z-40 h-[4.5rem]">
      <div className={`nav-shell isolate mx-auto ${floating ? 'is-floating' : ''} ${open ? 'is-open' : ''}`}>
        {/* Fond de la barre : transparent en haut de page, vitré en capsule. Calque séparé : un flou
            posé sur la barre elle-même deviendrait le repère des éléments fixes (menu mobile). */}
        <div aria-hidden="true" className="nav-shell-bg absolute inset-0 -z-10 rounded-[inherit]" />

        <div className="grid h-full w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
          {/* À gauche : appel à l'action Contact, langue, panier et thème. */}
          <div className="flex items-center gap-1 justify-self-start">
            <span className="mr-1 hidden md:inline-flex">
              <NavLink
                to="/contact"
                data-burst=""
                className={({ isActive }) =>
                  buttonClass(
                    'primary',
                    `px-4 font-nav text-[0.95rem] font-semibold ${isActive ? 'ring-2 ring-[#4a46e0] ring-offset-2 ring-offset-bg' : ''}`,
                  )
                }
              >
                <MailIcon className="size-[17px]" />
                {t('nav.contact')}
              </NavLink>
            </span>
            <span className="hidden sm:inline-flex">
              <LanguageToggle />
            </span>
            <CartLink />
            <ThemeToggle />
          </div>

          {/* Au centre : le logo. */}
          <Link to="/" aria-label={t('a11y.home')} onClick={onLogoClick} className="flex shrink-0 justify-self-center rounded-xl">
            <BrandLogo spin={logoSpin} compact />
          </Link>

          {/* À droite : les pages du site (menu sous 1280 px). */}
          <div className="flex items-center justify-self-end">
            <nav aria-label={t('a11y.mainNav')} className="hidden xl:block">
              <ul className="nav-links flex items-center gap-0.5">
                {visibleNavItems.map((item) =>
                  item.key === 'contact' ? null : (
                    <li key={item.key}>
                      <NavLink
                        to={item.path}
                        data-burst=""
                        className={({ isActive }) =>
                          `nav-link relative inline-flex h-11 items-center whitespace-nowrap rounded-lg px-3 font-nav text-[0.98rem] font-medium transition-colors duration-150 ${
                            isActive ? 'text-ink' : 'text-muted hover:text-ink'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <NavRoll label={t(`nav.${item.key}`)} />
                            {/* Barre de pixels : se dessine au survol, pleine sur la page en cours. */}
                            <span aria-hidden="true" className={`nav-bar ${isActive ? 'is-on' : ''}`} />
                          </>
                        )}
                      </NavLink>
                    </li>
                  ),
                )}
              </ul>
            </nav>

            <button
              ref={toggleRef}
              type="button"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-line text-ink transition-colors hover:border-line-strong xl:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? t('a11y.closeMenu') : t('a11y.openMenu')}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
      </div>

      <MobileMenu open={open} onClose={close} toggleRef={toggleRef} />
    </header>
  )
}
