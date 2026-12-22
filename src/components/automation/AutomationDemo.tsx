import { useTranslation } from 'react-i18next'
import { automationVideo } from '../../config/site'
import { assetUrl } from '../../hooks/useLocale'
import { CheckIcon } from '../ui/Icons'

const lines = ['line1', 'line2', 'line3'] as const
const reminders = ['reminder1', 'reminder2'] as const

/**
 * Exemple fictif (plombier) : la demande reçue, le brouillon de devis à valider, les relances prévues.
 * Volontairement sans montant : aucun tarif n'est inventé.
 */
export function AutomationDemo() {
  const { t } = useTranslation()
  const d = (key: string) => t(`automation.demo.${key}`)
  return (
    <figure className="overflow-hidden rounded-[var(--r-lg)] border border-line-strong bg-raised">
      <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-blue-tint px-5 py-3 text-[0.95rem] sm:px-7">
        <strong className="font-semibold text-blue">{d('badge')}</strong>
        <span>{d('caption')}</span>
      </figcaption>
      <div className="grid lg:grid-cols-[1fr_1.35fr_1fr]">
        <div className="border-b border-line p-5 sm:p-7 lg:border-b-0 lg:border-r">
          <h3 className="text-[1.05rem]">{d('requestTitle')}</h3>
          <blockquote className="mt-4 rounded-2xl rounded-tl-sm bg-surface px-4 py-3.5 text-[0.98rem] text-ink">{d('request')}</blockquote>
          <p className="mt-2.5 text-sm text-muted">{d('requestFrom')}</p>
        </div>

        <div className="border-b border-line p-5 sm:p-7 lg:border-b-0 lg:border-r">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="text-[1.05rem]">{d('quoteTitle')}</h3>
            <span className="text-sm text-muted">{d('quoteState')}</span>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {lines.map((line) => (
              <li key={line} className="flex items-baseline justify-between gap-4 py-2.5 text-[0.98rem]">
                <span className="text-ink">{d(line)}</span>
                <span className="shrink-0 text-sm text-muted">{d('price')}</span>
              </li>
            ))}
          </ul>
          {/* Faux bouton : une illustration, pas une commande. */}
          <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-blue px-4 py-2 text-[0.95rem] font-medium text-blue">
            <CheckIcon className="size-4" />
            {d('approve')}
          </p>
        </div>

        <div className="p-5 sm:p-7">
          <h3 className="text-[1.05rem]">{d('remindersTitle')}</h3>
          <ol className="mt-4 space-y-4">
            {reminders.map((r) => (
              <li key={r} className="border-l-2 border-blue/40 pl-4">
                <p className="text-[0.98rem] font-medium text-ink">{d(`${r}When`)}</p>
                <p className="text-[0.95rem]">{d(r)}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-muted">{d('stop')}</p>
        </div>
      </div>
      {/* Vidéo : masquée tant qu'elle n'existe pas (automationVideo dans config/site.ts). */}
      {automationVideo && (
        <video
          controls
          playsInline
          preload="metadata"
          src={assetUrl(automationVideo.src)}
          poster={automationVideo.poster ? assetUrl(automationVideo.poster) : undefined}
          aria-label={d('video')}
          className="aspect-video w-full border-t border-line bg-black"
        />
      )}
    </figure>
  )
}
