import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { switchLanguage } from '../../i18n'
import { GlobeIcon } from './Icons'

/**
 * Bascule FR/EN en une seule icône (comme le thème) : un clic passe à l'autre langue.
 * Le libellé et l'infobulle indiquent la langue vers laquelle on passe.
 */
export function LanguageToggle({ className = '' }: { className?: string }) {
  const { t, i18n } = useTranslation()
  const [turns, setTurns] = useState(0)
  const next = i18n.resolvedLanguage === 'en' ? 'fr' : 'en'
  const label = next === 'en' ? 'Switch to English' : 'Passer en français'

  return (
    <button
      type="button"
      lang={next}
      onClick={() => {
        setTurns((n) => n + 1)
        void switchLanguage(next)
      }}
      aria-label={label}
      title={label}
      className={`relative inline-flex size-10 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-surface hover:text-ink ${className}`}
    >
      <GlobeIcon
        className="transition-transform duration-500 ease-snap"
        style={{ transform: `rotate(${turns * 180}deg)` }}
      />
      <span className="sr-only">{t('a11y.language')}</span>
    </button>
  )
}
