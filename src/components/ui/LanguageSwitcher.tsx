import { useTranslation } from 'react-i18next'
import { languages, switchLanguage, type Language } from '../../i18n'

/** Sélecteur FR/EN sous forme de commutateur segmenté. */
export function LanguageSwitcher({ className = 'inline-flex' }: { className?: string }) {
  const { t, i18n } = useTranslation()
  const current: Language = i18n.resolvedLanguage === 'en' ? 'en' : 'fr'

  return (
    <div
      role="group"
      aria-label={t('a11y.language')}
      className={`h-10 items-center gap-0.5 rounded-lg p-0.5 ${className}`}
    >
      {languages.map((lng) => {
        const active = lng === current
        return (
          <button
            key={lng}
            type="button"
            lang={lng}
            aria-pressed={active}
            onClick={() => void switchLanguage(lng)}
            className={`h-full min-w-9 rounded-md px-1.5 font-nav text-[0.85rem] font-semibold transition-colors duration-150 ${
              active ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {lng.toUpperCase()}
          </button>
        )
      })}
    </div>
  )
}
