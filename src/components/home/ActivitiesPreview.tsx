import { useEffect, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { contentService } from '../../content'
import { socials, youtubeChannels } from '../../config/site'
import { isYouTubeConfigured, loadYouTubeFeed } from '../../lib/youtube'
import type { Video } from '../../types/content'
import { VideoCard } from '../activities/VideoCard'
import { buttonClass } from '../ui/buttonStyles'
import { SocialIcon } from '../ui/Icons'
import { HomeSection } from './HomeSection'

/**
 * Accueil, niveau 3 : les trois dernières vidéos (toutes chaînes confondues) et les liens
 * YouTube / Twitch. Les vidéos YouTube passent par le même cache que la page Activités
 * (6 h dans le navigateur) : afficher l'accueil ne multiplie pas les appels à l'API.
 * Sans vidéo disponible (ou en cas d'erreur), seuls les liens vers les chaînes restent.
 */
export function ActivitiesPreview() {
  const { t } = useTranslation()
  const [videos, setVideos] = useState<Video[]>([])

  useEffect(() => {
    let active = true
    const load = isYouTubeConfigured
      ? loadYouTubeFeed(youtubeChannels).then((feed) =>
          feed.channels.flatMap((c) => (c.status === 'ok' ? c.videos : [])),
        )
      : contentService.videos()
    load.then(
      (list) => {
        if (!active) return
        const latest = [...list].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 3)
        setVideos(latest)
      },
      () => active && setVideos([]),
    )
    return () => {
      active = false
    }
  }, [])

  const youtube = socials.find((s) => s.id === 'youtube')
  const twitch = socials.find((s) => s.id === 'twitch')

  return (
    <HomeSection
      id="activites"
      tone="tint"
      title={t('activities.title')}
      more={{ to: '/activities', label: t('home.activitiesAll') }}
    >
      {videos.length > 0 && (
        <ul className="mb-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((video, i) => (
            // Chaque vidéo s'ouvre comme un lecteur qui s'agrandit, l'image se recadre (voir .reel-in).
            <li key={video.youtubeId} className="reel-in" style={{ '--i': i } as CSSProperties}>
              <VideoCard video={video} headingLevel="h3" />
            </li>
          ))}
        </ul>
      )}
      {videos.length === 0 && (
        // Pas encore de vidéo : un grand écran en veille, avec les chaînes à portée de clic.
        <div data-reveal className="video-standby mx-auto max-w-3xl">
          <div className="video-standby-screen">
            <p className="font-display text-[clamp(1.3rem,2.6vw,1.8rem)] font-semibold tracking-[-0.03em] text-white">{t('activities.emptyTitle')}</p>
            <p className="mt-2 max-w-md text-[0.98rem] text-white/75">{t('activities.emptyText')}</p>
          </div>
        </div>
      )}
      <div data-reveal className={`flex flex-col gap-3 sm:flex-row ${videos.length === 0 ? 'mt-8 justify-center' : ''}`}>
        {youtube && (
          <a href={youtube.url} target="_blank" rel="noopener noreferrer" data-burst="" className={buttonClass('primary')}>
            <SocialIcon id="youtube" className="size-[18px]" />
            {t('activities.youtube')}
            <span className="sr-only">{t('a11y.external')}</span>
          </a>
        )}
        {twitch && (
          <a href={twitch.url} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary')}>
            <SocialIcon id="twitch" className="size-[18px]" />
            {t('activities.twitch')}
            <span className="sr-only">{t('a11y.external')}</span>
          </a>
        )}
      </div>
    </HomeSection>
  )
}
