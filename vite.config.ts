import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { findExposedSecrets } from './src/lib/envGuard'

/**
 * Refuse de démarrer si une variable VITE_* ressemble à un secret : tout ce qui
 * commence par VITE_ est copié dans le JavaScript envoyé aux visiteurs.
 * Les secrets PayPal vont dans les secrets Firebase Functions (voir README).
 */
function forbidPublicSecrets(): Plugin {
  return {
    name: 'krimossimo:forbid-public-secrets',
    config(_config, { mode }) {
      const exposed = findExposedSecrets(loadEnv(mode, process.cwd(), 'VITE_'))
      if (exposed.length > 0) {
        throw new Error(
          `Variables secrètes exposées au navigateur : ${exposed.join(', ')}.\n` +
            'Retire-les de .env / .env.local et place-les dans les secrets Firebase Functions ' +
            '(firebase functions:secrets:set NOM).',
        )
      }
    },
  }
}

/**
 * Demande dès la lecture de la page ce que le navigateur ne découvrirait que plus tard :
 * - la police du site (sinon après toute la feuille de style) ;
 * - les textes anglais, seulement pour les visiteurs qui lisent le site en anglais
 *   (même choix de langue que src/i18n/index.ts).
 */
function preloadEarly(): Plugin {
  let base = '/'
  return {
    name: 'krimossimo:preload-early',
    apply: 'build',
    configResolved: (config) => {
      base = config.base
    },
    transformIndexHtml: {
      order: 'post',
      handler: (_html, { bundle }) => {
        const find = (pattern: RegExp) => Object.keys(bundle ?? {}).find((file) => pattern.test(file))
        const font = find(/geist-latin-wght-normal.*\.woff2$/)
        const english = Object.values(bundle ?? {}).find((file) => file.type === 'chunk' && file.facadeModuleId?.endsWith('/locales/en.json'))
        if (!font || !english) throw new Error('Police ou textes anglais introuvables dans le site produit (vite.config.ts, preloadEarly).')
        const script = `try{var l=localStorage.getItem('krimossimo-lang')||navigator.language;if(/^en/i.test(l)){var k=document.createElement('link');k.rel='modulepreload';k.href=${JSON.stringify(base + english.fileName)};document.head.append(k)}}catch(e){}`
        return [
          { tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: base + font, crossorigin: '' }, injectTo: 'head' },
          { tag: 'script', children: script, injectTo: 'head' },
        ]
      },
    },
  }
}

// BASE_PATH vaut "/" en local et pour un domaine personnalisé.
// Pour https://<utilisateur>.github.io/<depot>/, le workflow GitHub Actions
// passe BASE_PATH="/<depot>/".
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [forbidPublicSecrets(), react(), tailwindcss(), preloadEarly()],
  build: {
    target: 'es2022',
    sourcemap: false,
    // Liste des fichiers produits, lue par scripts/spa-fallback.mjs puis retirée.
    manifest: true,
    rollupOptions: {
      output: {
        // Bibliothèques stables dans des fichiers à part : le navigateur les garde en cache
        // d'une mise à jour du site à l'autre (seul le code du site est retéléchargé).
        manualChunks: (id) => {
          if (/node_modules\/(react|react-dom|react-router|scheduler)\//.test(id)) return 'react'
          if (/node_modules\/(i18next|react-i18next|i18next-browser-languagedetector)\//.test(id)) return 'i18n'
        },
      },
    },
  },
})
