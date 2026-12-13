import { useTranslation } from 'react-i18next'

/** Pas encore de vidéo : un grand écran en veille (lignes de balayage, léger reflet). */
export function VideoStandby({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <div className={`video-standby mx-auto max-w-3xl ${className}`}>
      <div className="video-standby-screen">
        <p className="font-display text-[clamp(1.3rem,2.6vw,1.8rem)] font-semibold tracking-[-0.03em] text-white">{t('activities.emptyTitle')}</p>
        <p className="mt-2 max-w-md text-[0.98rem] text-white/75">{t('activities.emptyText')}</p>
      </div>
    </div>
  )
}
