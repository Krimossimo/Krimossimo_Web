import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { withTransition } from '../motion/viewTransition'
import { ThemeContext, type Theme } from './theme-context'

const STORAGE_KEY = 'krimossimo-theme'

// Le site s'ouvre en mode sombre (fond galaxie) ; le choix du visiteur est ensuite retenu.

function readStored(): Theme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'dark' || value === 'light' ? value : null
  } catch {
    return null
  }
}

function apply(theme: Theme) {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => readStored() ?? 'dark')

  useEffect(() => {
    apply(theme)
  }, [theme])

  // Le nouveau thème s'ouvre en cercle depuis le bouton cliqué (voir `data-vt='theme'` dans index.css).
  const toggleTheme = useCallback(
    (origin?: Element) => {
      const next = theme === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(STORAGE_KEY, next)
      } catch {
        /* stockage indisponible : le choix vaut pour la session */
      }
      const box = origin?.getBoundingClientRect()
      const x = box ? box.left + box.width / 2 : window.innerWidth / 2
      const y = box ? box.top + box.height / 2 : 0
      const root = document.documentElement
      root.style.setProperty('--vt-x', `${x}px`)
      root.style.setProperty('--vt-y', `${y}px`)
      root.style.setProperty('--vt-r', `${Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))}px`)
      void withTransition('theme', () => {
        flushSync(() => setTheme(next))
        apply(next)
      })
    },
    [theme],
  )

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
