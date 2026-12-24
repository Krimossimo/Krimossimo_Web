import i18n, { type BackendModule, type ResourceKey } from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { flushSync } from 'react-dom'
import { initReactI18next } from 'react-i18next'
import { withTransition } from '../motion/viewTransition'
import fr from './locales/fr.json'

export const languages = ['fr', 'en'] as const
export type Language = (typeof languages)[number]

// Le français est dans le premier fichier du site ; l'anglais (une cinquantaine de Ko) n'est téléchargé
// que par les visiteurs qui l'utilisent. i18next l'attend avant de changer de langue.
const otherLanguages: Record<string, () => Promise<{ default: ResourceKey }>> = {
  en: () => import('./locales/en.json'),
}
const lazyLocales: BackendModule = {
  type: 'backend',
  init: () => {},
  read: (language, _namespace, done) => {
    const load = otherLanguages[language]
    if (!load) return done(null, {})
    load().then(
      (file) => done(null, file.default),
      (error: Error) => done(error, false),
    )
  },
}

/** Prêt quand la langue du visiteur est chargée. */
export const i18nReady = i18n
  .use(lazyLocales)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { fr: { translation: fr } },
    partialBundledLanguages: true,
    fallbackLng: 'fr',
    supportedLngs: [...languages],
    nonExplicitSupportedLngs: true,
    load: 'languageOnly',
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      lookupLocalStorage: 'krimossimo-lang',
      caches: ['localStorage'],
    },
  })

/** Change de langue en fondu. La langue est d'abord téléchargée : la page n'est jamais figée en attendant. */
export async function switchLanguage(language: Language) {
  await i18n.loadLanguages(language)
  await withTransition('text', () => flushSync(() => void i18n.changeLanguage(language)))
}

function syncHtmlLang(lng: string) {
  document.documentElement.lang = lng.startsWith('en') ? 'en' : 'fr'
}
syncHtmlLang(i18n.resolvedLanguage ?? 'fr')
i18n.on('languageChanged', syncHtmlLang)

export default i18n
