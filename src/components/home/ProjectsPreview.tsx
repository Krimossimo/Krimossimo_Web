import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { contentService, selectFeaturedProjects, splitProjectsByKind } from '../../content'
import { useContent } from '../../hooks/useContent'
import { ContentError, ContentLoading } from '../ui/ContentStates'
import { EmptyState } from '../ui/EmptyState'
import { ProjectCard } from '../projects/ProjectCard'
import { HomeSection } from './HomeSection'

/**
 * Accueil, niveau 1 : projets perso à la une.
 * La mise en page suit le nombre réel de projets : un seul (grande carte horizontale),
 * ou plusieurs (grille asymétrique). Les projets pour des tiers restent sur la page Projets.
 */
export function ProjectsPreview() {
  const { t } = useTranslation()
  const state = useContent(contentService.projects)
  const personal = state.status === 'ready' ? splitProjectsByKind(state.data).personal : []
  const [first, ...others] = selectFeaturedProjects(personal, 3)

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
      {state.status === 'ready' && !first && (
        <EmptyState seed="home-projects-empty" title={t('projectsPage.emptyAllTitle')} text={t('projectsPage.emptyAllText')} />
      )}
      {first && others.length === 0 && (
        <div data-reveal>
          <ProjectCard project={first} variant="wide" />
        </div>
      )}
      {first && others.length > 0 && (
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:grid-rows-2">
          <li data-reveal className="md:col-span-2 lg:col-span-2 lg:row-span-2">
            <ProjectCard project={first} variant="featured" />
          </li>
          {others.map((p, i) => (
            <li key={p.id} data-reveal style={{ '--i': i + 1 } as CSSProperties}>
              <ProjectCard project={p} />
            </li>
          ))}
        </ul>
      )}
    </HomeSection>
  )
}
