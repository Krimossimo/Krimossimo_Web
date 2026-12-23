import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { legalInfo } from '../../config/site'
import { legalHref } from '../../lib/proMode'
import { LanguageToggle } from '../ui/LanguageToggle'
import { ThemeToggle } from '../ui/ThemeToggle'

/** Cadre sobre des pages autonomes (Automatisation, mentions légales) : signé Karim Saïd, sans élément de jeu. */
export function SimpleLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const container = 'mx-auto w-full max-w-[72rem] px-4 sm:px-6 lg:px-8'
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-blue-fill px-4 py-2 text-on-blue focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        {t('a11y.skipToContent')}
      </a>
      <header className={`${container} flex h-[4.5rem] items-center justify-between gap-4`}>
        <span className="text-[1.1rem] font-semibold tracking-[-0.02em] text-ink">{legalInfo.name}</span>
        <div className="flex items-center gap-1">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <footer className="border-t border-line bg-surface">
        <div className={`${container} flex flex-wrap gap-x-6 gap-y-2 py-6 text-sm text-muted`}>
          <p>
            © {new Date().getFullYear()} {legalInfo.name}
          </p>
          <a href={legalHref} className="underline-offset-4 transition-colors hover:text-ink hover:underline">
            {t('legal.link')}
          </a>
        </div>
      </footer>
    </div>
  )
}
