import { useTranslation } from 'react-i18next'
import { contentService, selectFeaturedProjects, splitProjectsByKind } from '../../content'
import { useContent } from '../../hooks/useContent'
import { ContentError, ContentLoading } from '../ui/ContentStates'
import { EmptyState } from '../ui/EmptyState'
import { ProjectLibrary } from '../projects/ProjectTile'
import { HomeSection } from './HomeSection'

/**
 * Accueil : projets perso à la une, rangés en bibliothèque (tuiles carrées côte à côte).
 * Au défilement, chaque tuile pivote depuis sa tranche, comme un livre qu'on sort de l'étagère.
 */
export function ProjectsPreview() {
  const { t } = useTranslation()
  const state = useContent(contentService.projects)
  const personal = state.status === 'ready' ? splitProjectsByKind(state.data).personal : []
  const list = selectFeaturedProjects(personal, 7)

  return (
    <HomeSection
      id="projets"
      tone="surface"
      title={t('projects.title')}
    >
      {state.status === 'loading' && <ContentLoading />}
      {state.status === 'error' && <ContentError onRetry={state.retry} />}
      {state.status === 'ready' && list.length === 0 && (
        <EmptyState seed="home-projects-empty" title={t('projectsPage.emptyAllTitle')} text={t('projectsPage.emptyAllText')} />
      )}
      {list.length > 0 && <ProjectLibrary projects={list} more={{ to: '/projects', label: t('projects.all'), count: personal.length }} />}
    </HomeSection>
  )
}
