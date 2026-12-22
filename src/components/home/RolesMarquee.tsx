import { useTranslation } from 'react-i18next'
import { visibleRoles } from '../../lib/proMode'

const roles = visibleRoles(['websites', 'apps', 'uiux', 'content', 'streaming', 'ai'] as const)

/**
 * Bandeau défilant des activités, discret : petits libellés gris séparés par des points.
 * La liste est doublée pour boucler sans à-coup ; la copie est ignorée des lecteurs d'écran.
 * Se met en pause au survol, et devient une liste fixe avec « réduire les animations ».
 */
export function RolesMarquee() {
  const { t } = useTranslation()

  const row = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} className={`flex shrink-0 items-center ${copy ? 'marquee-dup' : ''}`}>
      {roles.map((role) => (
        <li key={role} className="flex items-center">
          <span className="whitespace-nowrap px-6 text-[clamp(0.95rem,1.6vw,1.15rem)] font-medium leading-none tracking-[-0.01em] text-muted sm:px-9">
            {t(`about.roles.${role}.title`)}
          </span>
          <span aria-hidden="true" className="size-1 shrink-0 rounded-full bg-line-strong" />
        </li>
      ))}
    </ul>
  )

  return (
    <section aria-label={t('home.marqueeLabel')} className="marquee overflow-hidden border-y border-line py-[min(1.4rem,2.4svh)]">
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
    </section>
  )
}
