import { lazy, Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Header } from './Header'
import { Footer } from './Footer'
import { BackToTop } from './BackToTop'
import { GalaxyBackground } from './GalaxyBackground'
import { PageTransition } from './PageTransition'
import { GameProvider } from '../../game/GameProvider'
import { AchievementToasts } from '../game/AchievementToasts'
import { useMotionEffects } from '../../motion/useMotionEffects'
import { preloadWhenIdle } from '../../lib/routePreload'

// Kosmo arrive après le reste de la page : son code ne retarde pas le premier affichage.
const SpaceBuddy = lazy(() => import('./SpaceBuddy').then((m) => ({ default: m.SpaceBuddy })))

export function Layout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  useMotionEffects()

  // Les autres pages se téléchargent en arrière-plan une fois la première affichée.
  useEffect(() => {
    preloadWhenIdle()
  }, [])

  return (
    <GameProvider>
      {/* Fond : nébuleuses floues sur toute la page… */}
      <div aria-hidden="true" className="k-ambient">
        <div className="k-ambient-inner" />
      </div>
      <div className="relative flex min-h-dvh flex-col">
        {/* …et la galaxie animée, uniquement en haut de la page. */}
        <div aria-hidden="true" className="galaxy-top">
          <GalaxyBackground />
        </div>
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-blue-fill px-4 py-2 text-on-blue focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          {t('a11y.skipToContent')}
        </a>
        <Header />
        <main id="main" tabIndex={-1} data-glow className="flex-1 outline-none">
          {/* La clé rejoue l'entrée de page à chaque navigation. */}
          {/* L'attente occupe un écran entier : le bas de page ne saute pas quand la page arrive. */}
          <Suspense fallback={<div className="min-h-svh" />}>
            <div key={pathname} className="page-enter">
              <Outlet />
            </div>
          </Suspense>
        </main>
        <Footer />
      </div>
      {/* Kosmo n'accompagne que l'accueil (celui du site et celui de la version /pro). */}
      {pathname === '/' && (
        <Suspense fallback={null}>
          <SpaceBuddy />
        </Suspense>
      )}
      <BackToTop />
      <AchievementToasts />
      <PageTransition />
    </GameProvider>
  )
}
