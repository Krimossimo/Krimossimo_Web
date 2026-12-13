import { useTranslation } from 'react-i18next'
import { socials } from '../../config/site'
import { ArrowUpRightIcon, SocialIcon } from '../ui/Icons'

/** Adresse courte d'une chaîne, tirée de son lien (ex. « youtube.com/@krimossimo »). */
function shortUrl(url: string) {
  try {
    const u = new URL(url)
    return (u.host.replace(/^www\./, '') + u.pathname).replace(/\/$/, '')
  } catch {
    return url
  }
}

/** Les chaînes (YouTube, Twitch) en haut de la page Vidéos : deux grandes vignettes cliquables. */
export function ChannelStrip() {
  const { t } = useTranslation()
  const channels = [
    { social: socials.find((s) => s.id === 'youtube'), label: t('activities.youtube'), tone: 'yt' },
    { social: socials.find((s) => s.id === 'twitch'), label: t('activities.twitch'), tone: 'tw' },
  ].filter((c) => c.social)

  if (channels.length === 0) return null
  return (
    <ul className="mt-10 grid gap-3 sm:grid-cols-2">
      {channels.map(({ social, label, tone }) => (
        <li key={social!.id}>
          <a
            href={social!.url}
            target="_blank"
            rel="noopener noreferrer"
            data-burst=""
            className="channel-tile group flex items-center gap-4 rounded-[var(--r-md)] channel-tile-glass border border-line bg-raised/90 p-3.5 pr-5 transition-colors hover:border-blue"
          >
            <span className={`channel-icon channel-icon-${tone}`}>
              <SocialIcon id={social!.icon} className="size-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[1.05rem] font-semibold tracking-[-0.02em] text-ink">{label}</span>
              <span className="block truncate font-nav text-sm text-muted">{shortUrl(social!.url)}</span>
            </span>
            <ArrowUpRightIcon className="size-5 shrink-0 text-muted transition-[color,transform] duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue" />
            <span className="sr-only">{t('a11y.external')}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
