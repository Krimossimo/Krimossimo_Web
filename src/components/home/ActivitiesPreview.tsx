import { useEffect, useRef, useState, type CSSProperties, type FocusEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { contentService } from '../../content'
import { socials, youtubeChannels } from '../../config/site'
import { formatDate, useLocale } from '../../hooks/useLocale'
import { isYouTubeConfigured, loadYouTubeFeed } from '../../lib/youtube'
import { shortUrl } from '../../lib/shortUrl'
import type { Video } from '../../types/content'
import { ButtonLink } from '../ui/ButtonLink'
import { CoverImage } from '../ui/CoverImage'
import { SocialIcon } from '../ui/Icons'

const channels = socials.filter((s) => s.id === 'youtube' || s.id === 'twitch')

/**
 * Accueil, scène 3 « la pellicule » : les dernières vidéos sont les images d'un film qui traverse l'écran
 * quand on défile, et le titre part dans l'autre sens. Le film se termine par les chaînes.
 * Sur mobile, on fait glisser le film au doigt.
 * Les vidéos YouTube passent par le même cache que la page Vidéos (6 h dans le navigateur).
 */
export function ActivitiesPreview() {
  const { t } = useTranslation()
  const locale = useLocale()
  const [videos, setVideos] = useState<Video[]>([])
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    let active = true
    const load = isYouTubeConfigured
      ? loadYouTubeFeed(youtubeChannels).then((feed) => feed.channels.flatMap((c) => (c.status === 'ok' ? c.videos : [])))
      : contentService.videos()
    load.then(
      (list) => active && setVideos([...list].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 4)),
      () => active && setVideos([]),
    )
    return () => {
      active = false
    }
  }, [])

  const frames = Math.max(videos.length, 1) + channels.length

  // Au clavier : on fait défiler la page jusqu'à ce que l'image du film qui reçoit le focus soit à l'écran.
  const onFocus = (e: FocusEvent<HTMLUListElement>) => {
    const section = sectionRef.current
    const frame = e.target.closest('li')
    if (!section || !frame || !e.target.matches(':focus-visible')) return
    const travel = section.offsetHeight - window.innerHeight
    if (travel < 200) return // version simple : le navigateur s'en charge
    const position = [...e.currentTarget.children].indexOf(frame) / (frames - 1)
    window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY + travel * position, behavior: 'instant' })
  }

  return (
    <section
      id="activites"
      ref={sectionRef}
      aria-labelledby="activites-title"
      data-say="home.activites"
      className="scene scene-videos"
      style={{ '--frames': frames } as CSSProperties}
    >
      <div className="videos-stage">
        <h2 id="activites-title" className="scene-giant videos-title">
          {t('nav.activities')}
        </h2>
        {/* La pellicule reste sombre dans les deux thèmes, comme un vrai film. */}
        <div className="film dark">
          <ul className="film-strip" onFocus={onFocus}>
            {videos.map((video) => {
              const date = formatDate(video.publishedAt, locale)
              return (
                <li key={video.youtubeId} className="film-frame">
                  <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.youtubeId)}`} target="_blank" rel="noopener noreferrer" className="group film-link">
                    <CoverImage
                      src={video.thumbnail ?? `https://i.ytimg.com/vi/${encodeURIComponent(video.youtubeId)}/hqdefault.jpg`}
                      alt=""
                      seed={video.youtubeId}
                      sizes="(min-width: 1024px) 44vw, 80vw"
                      className="film-picture"
                    />
                    <span className="film-text">
                      <span className="line-clamp-2 text-[1.15rem] font-semibold leading-snug tracking-[-0.02em] text-ink">{video.title}</span>
                      {date && <span className="text-[0.95rem] text-muted">{date}</span>}
                    </span>
                    <span className="sr-only">{t('a11y.external')}</span>
                  </a>
                </li>
              )
            })}
            {videos.length === 0 && (
              <li className="film-frame">
                <div className="film-picture film-blank">
                  <p className="text-[1.4rem] font-semibold tracking-[-0.03em] text-ink">{t('activities.emptyTitle')}</p>
                  <p className="mt-2 max-w-sm text-[1rem]">{t('activities.emptyText')}</p>
                </div>
              </li>
            )}
            {channels.map((channel) => (
              <li key={channel.id} className="film-frame">
                <a href={channel.url} target="_blank" rel="noopener noreferrer" className="group film-link">
                  <span className="film-picture film-blank">
                    <SocialIcon id={channel.icon} className="size-14 text-blue transition-transform duration-300 ease-snap group-hover:scale-110" />
                  </span>
                  <span className="film-text">
                    <span className="text-[1.15rem] font-semibold leading-snug tracking-[-0.02em] text-ink">{t(`activities.${channel.id}`)}</span>
                    <span className="text-[0.95rem] text-muted">{shortUrl(channel.url)}</span>
                  </span>
                  <span className="sr-only">{t('a11y.external')}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="videos-more">
          <ButtonLink to="/activities" variant="secondary">
            {t('home.activitiesAll')}
          </ButtonLink>
        </div>
      </div>
    </section>
  )
}
