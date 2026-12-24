import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import type { Project } from '../../types/content'
import { pick, useLocale, yearOf } from '../../hooks/useLocale'
import { DemoBadge } from '../ui/ContentStates'
import { CoverImage } from '../ui/CoverImage'

/**
 * Projet en tuile carrée, rangé comme un livre dans une bibliothèque :
 * la couverture occupe tout le carré, le titre s'affiche en bas.
 * Au survol, la tuile sort légèrement de l'étagère. Mène à /projects/<id>.
 */
export function ProjectTile({ project, index, headingLevel = 'h3' }: { project: Project; index: number; headingLevel?: 'h2' | 'h3' }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const Heading = headingLevel
  const meta = [t(`categories.${project.category}`), yearOf(project.createdAt)].join(' · ')

  return (
    <li className="shelf-slot" style={{ '--i': index, '--col': index % 4, '--vt': `tile-${project.id}` } as CSSProperties}>
      <div className="shelf-book">
        <Link
          to={`/projects/${project.id}`}
          className="tile group relative block aspect-square overflow-hidden rounded-[var(--r-md)] border border-line bg-raised"
        >
          <CoverImage
            src={project.cover?.src}
            alt={project.cover ? pick(project.cover.alt, locale) : ''}
            seed={project.id}
            shared={`project-${project.id}`}
            className="absolute inset-0 size-full"
            markClassName="size-20 sm:size-24"
            eager={index < 4}
          />
          <span aria-hidden="true" className="tile-shade pointer-events-none absolute inset-0" />
          {project.isDemo && <DemoBadge className="absolute right-2.5 top-2.5" />}
          <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-3.5 sm:p-4">
            <span className="font-nav text-[0.8125rem] font-medium text-white/75">{meta}</span>
            <Heading className="font-display text-[1.02rem] font-semibold leading-tight tracking-[-0.02em] text-white sm:text-[1.15rem]">
              {pick(project.title, locale)}
            </Heading>
          </span>
        </Link>
      </div>
    </li>
  )
}

/** Bibliothèque de projets : tuiles carrées côte à côte, posées sur des étagères. */
export function ProjectLibrary({ projects, headingLevel = 'h3' }: { projects: Project[]; headingLevel?: 'h2' | 'h3' }) {
  return (
    <ul className="library grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
      {projects.map((project, i) => (
        <ProjectTile key={project.id} project={project} index={i} headingLevel={headingLevel} />
      ))}
    </ul>
  )
}
