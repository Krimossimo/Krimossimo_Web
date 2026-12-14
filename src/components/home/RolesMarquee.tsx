import { useTranslation } from 'react-i18next'
import { PixelMark } from '../ui/PixelMark'
import { visibleRoles } from '../../lib/proMode'

const roles = visibleRoles(['websites', 'apps', 'uiux', 'content', 'streaming', 'ai'] as const)

/**
 * Bandeau défilant des activités, façon écran d'attente de borne d'arcade.
 * La liste est doublée pour boucler sans à-coup ; la copie est ignorée des lecteurs d'écran.
 * Se met en pause au survol, et devient une liste fixe avec « réduire les animations ».
 */
export function RolesMarquee() {
  const { t } = useTranslation()

  const row = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} className={`flex shrink-0 items-center ${copy ? 'marquee-dup' : ''}`}>
      {roles.map((role, i) => (
        <li key={role} className="flex items-center">
          <span
            className={`whitespace-nowrap px-7 font-sans text-[clamp(1.3rem,min(3vw,4.2svh),2.35rem)] font-semibold leading-none tracking-[-0.04em] sm:px-10 ${
              i % 2 ? 'text-muted' : 'text-ink'
            }`}
          >
            {t(`about.roles.${role}.title`)}
          </span>
          <PixelMark seed={`role-${role}`} className="size-5 shrink-0 text-blue sm:size-6" />
        </li>
      ))}
    </ul>
  )

  return (
    <section aria-label={t('home.marqueeLabel')} className="marquee overflow-hidden border-y border-line bg-bg/70 py-[min(2rem,2.8svh)]">
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
    </section>
  )
}
