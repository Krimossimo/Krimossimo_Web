import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import './index.css'
import { i18nReady } from './i18n'
import { preloadContent } from './content'
import { routerBase } from './lib/proMode'
import { preloadRoute } from './lib/routePreload'
import { ThemeProvider } from './theme/ThemeProvider'
import { CartProvider } from './cart/CartProvider'
import App from './App'

// Tout ce dont la première page a besoin part en même temps : ses contenus, son code et sa langue.
const path = window.location.pathname.slice(routerBase.length) || '/'
preloadContent(path)

void Promise.allSettled([i18nReady, preloadRoute(path)]).then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ThemeProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </ThemeProvider>
    </StrictMode>,
  )
})
