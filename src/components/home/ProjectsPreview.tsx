import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { contentService, selectFeaturedProjects, splitProjectsByKind } from '../../content'
import { useContent } from '../../hooks/useContent'
import { pick, useLocale, yearOf } from '../../hooks/useLocale'
import type { Project } from '../../types/content'
import { ContentError, ContentLoading, DemoBadge } from '../ui/ContentStates'
import { CoverImage } from '../ui/CoverImage'
import { EmptyState } from '../ui/EmptyState'
import { ArrowUpRightIcon } from '../ui/Icons'
import { buttonClass } from '../ui/buttonStyles'
import { ButtonLink } from '../ui/ButtonLink'

/**
 * Accueil, scène 1 « le rideau » : le titre géant s'ouvre en deux et laisse apparaître les projets
 * dans une grande fenêtre. En défilant, chaque projet recouvre le précédent et son nom prend sa place.
 * Mobile et « réduire les animations » : les projets se suivent simplement (voir home-scenes.css).
 */
export function ProjectsPreview() {
  const { t } = useTranslation()
  const state = useContent(contentService.projects)
  const personal = state.status === 'ready' ? splitProjectsByKind(state.data).personal : []
  const list = selectFeaturedProjects(personal, 5)

  return (
    <section
      id="projets"
      aria-labelledby="projets-title"
      data-say="home.projets"
      className={`scene scene-projects ${list.length ? 'is-ready' : ''}`}
      style={{ '--n': list.length } as CSSProperties}
    >
      <div className="projects-stage">
        <h2 id="projets-title" className="scene-giant projects-title">
          <span className="projects-title-top">{t('projects.titleTop')}</span>{' '}
          <span className="projects-title-bottom">{t('projects.titleBottom')}</span>
        </h2>
        {state.status === 'loading' && <ContentLoading />}
        {state.status === 'error' && <ContentError onRetry={state.retry} />}
        {state.status === 'ready' && list.length === 0 && (
          <EmptyState seed="home-projects-empty" title={t('projectsPage.emptyAllTitle')} text={t('projectsPage.emptyAllText')} />
        )}
        {list.length > 0 && (
          <>
            <ul className="projects-list">
              {list.map((project, i) => (
                <FeaturedProject key={project.id} project={project} index={i} last={i === list.length - 1} />
              ))}
            </ul>
            <Link to="/projects" className={buttonClass('secondary', 'projects-all')}>
              {t('projects.all')}
              <span className="tabular-nums text-muted">{personal.length}</span>
            </Link>
          </>
        )}
      </div>
    </section>
  )
}

function FeaturedProject({ project, index, last }: { project: Project; index: number; last: boolean }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const to = `/projects/${project.id}`
  return (
    <li className="project-act" data-shared-scope="" data-first={index === 0 || undefined} data-last={last || undefined} style={{ '--i': index } as CSSProperties}>
      {/* Fenêtre fixe, image qui glisse dedans : tout se fait en déplacements, sans jamais redessiner l'image. */}
      <div className="project-window">
      <Link to={to} tabIndex={-1} aria-hidden="true" className="project-slide group">
        <CoverImage
          src={project.cover?.src}
          alt=""
          seed={project.id}
          shared={`project-${project.id}`}
          sizes="(min-width: 1024px) 75vw, 100vw"
          className="project-window-img"
          markClassName="size-28"
        />
      </Link>
      </div>
      <div className="project-caption">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-3 text-[1rem] font-medium text-muted">
            <span>{t(`categories.${project.category}`)}</span>
            <span className="tabular-nums">{yearOf(project.createdAt)}</span>
            {project.isDemo && <DemoBadge />}
          </p>
          <h3 className="project-name">{pick(project.title, locale)}</h3>
        </div>
        <div className="project-actions">
          {project.summary && <p className="project-summary">{pick(project.summary, locale)}</p>}
          <ButtonLink to={to}>
            {t('projects.open')}
            <span className="sr-only"> : {pick(project.title, locale)}</span>
            <ArrowUpRightIcon className="size-[18px]" />
          </ButtonLink>
        </div>
      </div>
    </li>
  )
}
