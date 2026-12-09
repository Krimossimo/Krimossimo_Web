import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { contentService, selectFeaturedProjects, splitProjectsByKind } from '../../content'
import { useContent } from '../../hooks/useContent'
import { ContentError, ContentLoading } from '../ui/ContentStates'
import { EmptyState } from '../ui/EmptyState'
import { ProjectCard } from '../projects/ProjectCard'
import { HomeSection } from './HomeSection'

/**
 * Accueil : projets perso à la une, en pile de cartes.
 * Chaque carte reste collée en haut pendant le défilement ; la suivante vient
 * se poser dessus et les cartes du dessous reculent (plus petites, plus sombres).
 */
export function ProjectsPreview() {
  const { t } = useTranslation()
  const state = useContent(contentService.projects)
  const personal = state.status === 'ready' ? splitProjectsByKind(state.data).personal : []
  const list = selectFeaturedProjects(personal, 4)

  return (
    <HomeSection
      id="projets"
      tone="surface"
      title={t('projects.title')}
      lead={t('projects.lead')}
      more={{ to: '/projects', label: t('projects.all') }}
    >
      {state.status === 'loading' && <ContentLoading />}
      {state.status === 'error' && <ContentError onRetry={state.retry} />}
      {state.status === 'ready' && list.length === 0 && (
        <EmptyState seed="home-projects-empty" title={t('projectsPage.emptyAllTitle')} text={t('projectsPage.emptyAllText')} />
      )}
      {list.length > 0 && (
        <ul className="project-stack" style={{ '--n': list.length } as CSSProperties}>
          {list.map((p, i) => (
            <li key={p.id} className="project-stack-item" style={{ '--i': i + 1 } as CSSProperties}>
              <div className="project-stack-enter">
                <div className="project-stack-card">
                  <ProjectCard project={p} variant="wide" />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </HomeSection>
  )
}
