import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { contentService } from '../content'
import { VideoCard } from '../components/activities/VideoCard'
import { YouTubeChannels } from '../components/activities/YouTubeChannels'
import { ChannelStrip } from '../components/activities/ChannelStrip'
import { VideoStandby } from '../components/activities/VideoStandby'
import { ContentError, ContentLoading } from '../components/ui/ContentStates'
import { PageHeader, PageSection } from '../components/ui/PageHeader'
import { useContent } from '../hooks/useContent'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { isYouTubeConfigured } from '../lib/youtube'
import type { Video } from '../types/content'

// Avec l'API YouTube, la liste manuelle n'est pas chargée.
const noVideos = (): Promise<Video[]> => Promise.resolve([])

export default function ActivitiesPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('activities.title'))

  const state = useContent(isYouTubeConfigured ? noVideos : contentService.videos)
  // Clé YouTube configurée : dernières vidéos des trois chaînes, lues sur l'API YouTube.
  if (isYouTubeConfigured) {
    return (
      <PageSection>
        <PageHeader title={t('activities.title')} lead={t('activities.lead')} />
        <ChannelStrip />
        <YouTubeChannels />
      </PageSection>
    )
  }

  // Sans clé : vidéos saisies manuellement (src/data/videos.ts ou Firestore), comportement d'origine.
  return (
    <PageSection>
      <PageHeader title={t('activities.title')} lead={t('activities.lead')} />
      <ChannelStrip />

      {state.status === 'loading' && <ContentLoading className="mt-12" />}
      {state.status === 'error' && (
        <div className="mt-12">
          <ContentError onRetry={state.retry} />
        </div>
      )}
      {state.status === 'ready' &&
        (state.data.length === 0 ? (
          <VideoStandby className="mt-12" />
        ) : (
          <>
            <ul className="mt-12 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {state.data.map((video, i) => (
                <li key={video.youtubeId} data-reveal style={{ '--i': i } as CSSProperties}>
                  <VideoCard video={video} />
                </li>
              ))}
            </ul>
          </>
        ))}
    </PageSection>
  )
}
