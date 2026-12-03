import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { navItems } from '../../config/site'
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

  // Bordure du header seulement après défilement.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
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

  return (
    <header
      className={`sticky top-0 z-40 isolate transition-[border-color] duration-200 ${
        scrolled || open ? 'border-b border-line' : 'border-b border-transparent'
      }`}
    >
      {/* Fond vitré après défilement. Calque séparé : un flou posé sur le header lui-même
          deviendrait le repère des éléments fixes (menu mobile). */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 -z-10 transition-colors duration-300 ${
          scrolled && !open ? 'bg-bg/75 backdrop-blur-xl backdrop-saturate-150' : 'bg-bg'
        }`}
      />
      <div className="flex h-[4.5rem] w-full items-center gap-1.5 px-4 sm:gap-2 sm:px-6 lg:px-8">
        {/* À gauche : logo, appel à l'action Contact, succès, langue, panier et thème. */}
        <Link to="/" aria-label={t('a11y.home')} onClick={onLogoClick} className="flex shrink-0 rounded-xl">
          <BrandLogo spin={logoSpin} />
        </Link>

        <span aria-hidden="true" className="mx-1.5 hidden h-6 w-px bg-line md:block" />

        <div className="flex items-center gap-1">
          <span className="mr-1.5 hidden md:inline-flex">
            <NavLink
              to="/contact"
              data-burst=""
              className={({ isActive }) =>
                buttonClass(
                  'primary',
                  `px-4 font-nav text-[0.95rem] font-semibold ${isActive ? 'ring-2 ring-blue ring-offset-2 ring-offset-bg' : ''}`,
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

        {/* À droite : les pages du site. */}
        <nav aria-label={t('a11y.mainNav')} className="ml-auto hidden xl:block">
          <ul className="-mr-3 flex items-center gap-0.5">
            {navItems.map((item) =>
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
          className="ml-auto inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-line text-ink transition-colors hover:border-line-strong xl:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? t('a11y.closeMenu') : t('a11y.openMenu')}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>

      <MobileMenu open={open} onClose={close} toggleRef={toggleRef} />
    </header>
  )
}
