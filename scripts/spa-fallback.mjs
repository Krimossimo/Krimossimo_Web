// GitHub Pages ne connaît pas les routes de React Router.
// En copiant index.html vers 404.html, toute URL profonde (ex. /projects)
// charge l'application, qui affiche ensuite la bonne page.
import { copyFileSync, writeFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const dist = resolve(import.meta.dirname, '..', 'dist')
const index = resolve(dist, 'index.html')

if (!existsSync(index)) {
  console.error('spa-fallback: dist/index.html introuvable, lance d’abord vite build.')
  process.exit(1)
}

copyFileSync(index, resolve(dist, '404.html'))
// Version recruteur (lien du CV) : /pro/ répond directement, sans passer par la page 404.
mkdirSync(resolve(dist, 'pro'), { recursive: true })
copyFileSync(index, resolve(dist, 'pro', 'index.html'))
// Page Automatisation : même principe, avec son propre titre et sa description, car c'est ce que
// montrent les messageries et les moteurs de recherche quand le lien est partagé.
const title = 'Vos devis et vos relances, préparés automatiquement | Karim Saïd'
const description = 'Vous gardez la main : rien ne part sans votre accord. Automatisation pour les petites entreprises.'
const automation = readFileSync(index, 'utf8')
  .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
  .replace(
    /<meta name="description"[^>]*>/,
    `<meta name="description" content="${description}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />`,
  )
if (!automation.includes(`<title>${title}</title>`) || !automation.includes('og:title')) {
  console.error('spa-fallback: titre ou description introuvable dans index.html.')
  process.exit(1)
}
mkdirSync(resolve(dist, 'automatisation'), { recursive: true })
writeFileSync(resolve(dist, 'automatisation', 'index.html'), automation)
// Mentions légales : réponse directe, avec leur titre.
mkdirSync(resolve(dist, 'mentions-legales'), { recursive: true })
writeFileSync(
  resolve(dist, 'mentions-legales', 'index.html'),
  readFileSync(index, 'utf8').replace(/<title>.*?<\/title>/, '<title>Mentions légales | Karim Saïd</title>'),
)
// Empêche GitHub Pages d’appliquer Jekyll (qui ignore les fichiers commençant par "_").
writeFileSync(resolve(dist, '.nojekyll'), '')
console.log('spa-fallback: 404.html, pro/index.html, automatisation/index.html, mentions-legales/index.html et .nojekyll créés.')
