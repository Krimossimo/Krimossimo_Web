// GitHub Pages ne connaît pas les routes de React Router : il ne sert que des fichiers.
// Ce script crée donc un fichier par page (projects.html répond à /projects, sans redirection).
// Chacun porte le titre et la description de sa page (moteurs de recherche, aperçus de liens) et
// demande d'avance le code de cette page. Les autres adresses (ex. /projects/cut) passent par
// 404.html, qui charge le site ; il affiche ensuite la bonne page.
import { copyFileSync, writeFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const dist = resolve(root, 'dist')
const index = resolve(dist, 'index.html')
const manifestFile = resolve(dist, '.vite', 'manifest.json')

const fail = (message) => {
  console.error(`spa-fallback: ${message}`)
  process.exit(1)
}
if (!existsSync(index) || !existsSync(manifestFile)) fail('dist/ incomplet, lance d’abord vite build.')

const html = readFileSync(index, 'utf8')
const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'))
const fr = JSON.parse(readFileSync(resolve(root, 'src/i18n/locales/fr.json'), 'utf8'))
const base = html.match(/src="([^"]*)assets\//)?.[1] ?? fail('adresse du site introuvable dans index.html.')

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')

/** Fichiers JavaScript d'une page (avec ses dépendances), sauf ceux que index.html charge déjà. */
function scriptsOf(source) {
  const files = new Set()
  const visit = (key) => {
    const chunk = manifest[key]
    if (!chunk || files.has(chunk.file)) return
    if (!html.includes(chunk.file)) files.add(chunk.file)
    chunk.imports?.forEach(visit)
  }
  if (!manifest[source]) fail(`${source} absent du manifeste.`)
  visit(source)
  return [...files]
}

function writePage(file, { title, description, source, social = false }) {
  let page = html.replace(/<title>.*?<\/title>/, `<title>${escape(title)}</title>`)
  if (description) {
    const tags = [`<meta name="description" content="${escape(description)}" />`]
    if (social) {
      tags.push(
        '<meta property="og:type" content="website" />',
        `<meta property="og:title" content="${escape(title)}" />`,
        `<meta property="og:description" content="${escape(description)}" />`,
      )
    }
    page = page.replace(/<meta name="description"[^>]*>/, tags.join('\n    '))
  }
  const preloads = source ? scriptsOf(source).map((src) => `<link rel="modulepreload" crossorigin href="${base}${src}">`) : []
  page = page.replace('</head>', `${preloads.map((tag) => `  ${tag}\n  `).join('')}</head>`)
  if (!page.includes(`<title>${escape(title)}</title>`) || (description && !page.includes(escape(description)))) {
    fail(`titre ou description introuvable dans index.html (${file}).`)
  }
  const target = resolve(dist, file)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, page)
}

copyFileSync(index, resolve(dist, '404.html'))

const pages = {
  projects: { ...pick(fr.projectsPage), source: 'src/pages/ProjectsPage.tsx' },
  shop: { ...pick(fr.shop), source: 'src/pages/ShopPage.tsx' },
  services: { ...pick(fr.services), source: 'src/pages/ServicesPage.tsx' },
  activities: { ...pick(fr.activities), source: 'src/pages/ActivitiesPage.tsx' },
  about: { ...pick(fr.about), source: 'src/pages/AboutPage.tsx' },
  contact: { ...pick(fr.contact), source: 'src/pages/ContactPage.tsx' },
}
function pick({ title, lead, intro }) {
  return { title: `${title} | Krimossimo`, description: lead ?? intro }
}
for (const [name, page] of Object.entries(pages)) {
  writePage(`${name}.html`, { ...page, social: true })
  // Version recruteur (lien du CV) : mêmes pages sous /pro, sans les vidéos.
  if (name !== 'activities') writePage(`pro/${name}.html`, page)
}
mkdirSync(resolve(dist, 'pro'), { recursive: true })
copyFileSync(index, resolve(dist, 'pro', 'index.html'))

// Pages autonomes, signées Karim Saïd.
writePage('automatisation/index.html', {
  title: 'Vos devis et vos relances, préparés automatiquement | Karim Saïd',
  description: 'Vous gardez la main : rien ne part sans votre accord. Automatisation pour les petites entreprises.',
  source: 'src/pages/AutomationPage.tsx',
  social: true,
})
writePage('mentions-legales/index.html', { title: 'Mentions légales | Karim Saïd', source: 'src/pages/LegalPage.tsx' })

rmSync(resolve(dist, '.vite'), { recursive: true, force: true })
// Empêche GitHub Pages d’appliquer Jekyll (qui ignore les fichiers commençant par "_").
writeFileSync(resolve(dist, '.nojekyll'), '')
console.log(`spa-fallback: ${Object.keys(pages).length} pages, leur version /pro, Automatisation, mentions légales et 404.html créées.`)
