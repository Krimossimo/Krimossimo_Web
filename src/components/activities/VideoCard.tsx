import { useTranslation } from 'react-i18next'
import type { Video } from '../../types/content'
import { formatDate, useLocale } from '../../hooks/useLocale'
import { buttonClass } from '../ui/buttonStyles'
import { CoverImage } from '../ui/CoverImage'
import { PlayIcon } from '../ui/Icons'

/** Vidéo : un écran (la miniature dans son cadre), puis la date, le titre et le bouton qui ouvre la vidéo sur YouTube. */
export function VideoCard({ video, headingLevel = 'h2' }: { video: Video; headingLevel?: 'h2' | 'h3' }) {
  const Heading = headingLevel
  const { t } = useTranslation()
  const locale = useLocale()
  const url = `https://www.youtube.com/watch?v=${encodeURIComponent(video.youtubeId)}`
  const thumbnail = video.thumbnail ?? `https://i.ytimg.com/vi/${encodeURIComponent(video.youtubeId)}/hqdefault.jpg`
  const date = formatDate(video.publishedAt, locale)

  return (
    <article className="group flex h-full flex-col">
      {/* L'écran : la miniature dans un cadre sombre, avec un reflet et des lignes de balayage au survol. */}
      <a href={url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true" className="screen block">
        <CoverImage src={thumbnail} alt="" seed={video.youtubeId} className="aspect-video rounded-[0.6rem]" sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw" />
      </a>
      <div className="flex flex-1 flex-col px-1 pt-4">
        {date && (
          <p className="text-sm text-muted">
            <time dateTime={video.publishedAt}>{date}</time>
          </p>
        )}
        <Heading className="mt-1.5 line-clamp-2 text-[1.15rem] font-semibold leading-snug tracking-[-0.02em]">{video.title}</Heading>
        <div className="mt-auto pt-4">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass('secondary', 'hover:border-blue! hover:text-blue')}
          >
            <PlayIcon className="size-4" />
            {t('activities.watch')}
            <span className="sr-only">
              : {video.title} {t('a11y.external')}
            </span>
          </a>
        </div>
      </div>
    </article>
  )
}
