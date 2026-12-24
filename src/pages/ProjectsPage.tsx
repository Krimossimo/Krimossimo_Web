import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import {
  containsDemo,
  contentService,
  countProjectsByCategory,
  filterProjects,
  isProjectFilter,
  splitProjectsByKind,
  type ProjectFilter,
} from '../content'
import { projectCategories, type Project } from '../types/content'
import { ProjectLibrary } from '../components/projects/ProjectTile'
import { GameCard } from '../components/games/GameCard'
import { ProjectRow } from '../components/projects/ProjectRow'
import { ContentError, ContentLoading, DemoNotice } from '../components/ui/ContentStates'
import { EmptyState } from '../components/ui/EmptyState'
import { buttonClass } from '../components/ui/buttonStyles'
import { PageHeader, PageSection } from '../components/ui/PageHeader'
import { useContent } from '../hooks/useContent'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { withTransition } from '../motion/viewTransition'

export default function ProjectsPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('projectsPage.title'))
  const state = useContent(contentService.projects)

  return (
    <PageSection>
      <PageHeader title={t('projectsPage.title')} lead={t('projectsPage.lead')} />
      {state.status === 'loading' && <ContentLoading layout="shelf" className="mt-12" />}
      {state.status === 'error' && (
        <div className="mt-12">
          <ContentError onRetry={state.retry} />
        </div>
      )}
      {state.status === 'ready' && <ProjectGallery projects={state.data} games={<GamesSection />} />}
    </PageSection>
  )
}

/** `games` : section des jeux vidéo, affichée entre les projets perso et les projets pour des tiers. */
function ProjectGallery({ projects, games }: { projects: Project[]; games: ReactNode }) {
  const { t } = useTranslation()

  // Le filtre actif vit dans l'URL (?category=website) : lien partageable, bouton Précédent fonctionnel.
  const [params, setParams] = useSearchParams()
  const raw = params.get('category')
  // Une catégorie sans projet n'a pas d'onglet (elle apparaît dès qu'un projet y est ajouté dans l'admin) ;
  // un ancien lien vers une catégorie vide affiche donc tous les projets.
  const counts = countProjectsByCategory(projects)
  const active: ProjectFilter = isProjectFilter(raw) && (raw === 'all' || counts[raw] > 0) ? raw : 'all'
  // Les tuiles qui restent glissent à leur nouvelle place (voir `data-vt='shelf'` dans index.css).
  const sorted = useRef<(() => void) | null>(null)
  useLayoutEffect(() => {
    sorted.current?.()
    sorted.current = null
  }, [active])
  const setFilter = (filter: ProjectFilter) => {
    if (filter === active) return
    void withTransition(
      'shelf',
      () =>
        new Promise((resolve) => {
          sorted.current = resolve
          setParams(filter === 'all' ? {} : { category: filter }, { replace: true, preventScrollReset: true })
          window.setTimeout(resolve, 500)
        }),
    )
  }

  if (projects.length === 0) {
    return (
      <>
        <div className="mt-12">
          <EmptyState seed="projects-empty" title={t('projectsPage.emptyAllTitle')} text={t('projectsPage.emptyAllText')} />
        </div>
        {games}
      </>
    )
  }

  const visible = filterProjects(projects, active)
  const { personal, client } = splitProjectsByKind(visible)
  const filters: ProjectFilter[] = ['all', ...projectCategories.filter((category) => counts[category] > 0)]

  return (
    <>
      {containsDemo(projects) && (
        <div className="mt-10">
          <DemoNotice />
        </div>
      )}

      {/* Filtres : onglets posés sur le bord de l'étagère. */}
      <div className="shelf-tabs mt-10 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div
          role="group"
          aria-label={t('projectsPage.filterLabel')}
          className="-mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          {filters.map((filter) => {
            const selected = filter === active
            return (
              <button
                key={filter}
                type="button"
                aria-pressed={selected}
                onClick={() => setFilter(filter)}
                className={`shelf-tab inline-flex h-11 shrink-0 items-center gap-2 px-4 font-nav text-[0.95rem] font-medium transition-colors duration-150 ${
                  selected ? 'is-on text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                {filter === 'all' ? t('projectsPage.all') : t(`categories.${filter}`)}
                <span aria-hidden="true" className={`shelf-tab-count tabular-nums ${selected ? 'text-blue' : 'text-muted'}`}>
                  {counts[filter]}
                </span>
              </button>
            )
          })}
        </div>
        <p aria-live="polite" className="font-nav text-sm text-muted lg:pb-2">
          {t('projectsPage.count', { count: visible.length })}
        </p>
      </div>

      {visible.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            seed={`projects-${active}`}
            title={t('projectsPage.emptyFilteredTitle')}
            text={t('projectsPage.emptyFilteredText')}
            actions={
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={buttonClass('secondary')}
              >
                {t('projectsPage.showAll')}
              </button>
            }
          />
        </div>
      ) : (
        <>
          {personal.length > 0 && <PersonalProjects projects={personal} />}
          {/* Les jeux n'ont pas de catégorie : ils s'affichent avec « Tous ». */}
          {active === 'all' && games}
          {client.length > 0 && <ClientProjects projects={client} separated={personal.length > 0} />}
        </>
      )}
    </>
  )
}

/** Projets perso : rangés en bibliothèque, tuiles carrées côte à côte. */
function PersonalProjects({ projects }: { projects: Project[] }) {
  const { t } = useTranslation()
  return (
    <section aria-labelledby="personal-projects-title" data-say="projects.personal" className="mt-12">
      <div data-reveal>
        <h2 id="personal-projects-title" className="text-[clamp(1.6rem,3vw,2.2rem)] font-semibold tracking-[-0.035em]">
          {t('projectsPage.personalTitle')}
        </h2>
        <p className="mt-2 max-w-2xl text-muted">{t('projectsPage.personalLead')}</p>
      </div>
      <div className="mt-8">
        <ProjectLibrary projects={projects} />
      </div>
    </section>
  )
}

/** Projets réalisés pour des tiers : liste compacte, plus discrète. */
function ClientProjects({ projects, separated }: { projects: Project[]; separated: boolean }) {
  const { t } = useTranslation()
  return (
    <section
      aria-labelledby="client-projects-title"
      data-say="projects.client"
      className={`client-aisle ${separated ? 'mt-20' : 'mt-12'}`}
    >
      <div data-reveal className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="client-projects-title" className="font-sans text-[1.3rem] font-semibold tracking-[-0.02em]">
            {t('projectsPage.clientTitle')}
          </h2>
          <p className="mt-1.5 max-w-2xl text-[0.98rem] text-muted">{t('projectsPage.clientLead')}</p>
        </div>
        <p className="text-sm text-muted">{t('projectsPage.count', { count: projects.length })}</p>
      </div>
      <ul className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-2">
        {projects.map((project, i) => (
          <li key={project.id} data-reveal="fade" style={{ '--i': i } as CSSProperties} className="min-w-0">
            <ProjectRow project={project} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Jeux vidéo : créations perso, présentées comme une section de la page Projets (ancre #games). */
function GamesSection() {
  const { t } = useTranslation()
  const state = useContent(contentService.games)
  const { hash } = useLocation()
  const ref = useRef<HTMLElement>(null)
  const ready = state.status === 'ready' && state.data.length > 0

  // Arrivée par /games ou un lien #games : on descend jusqu'à la section une fois chargée.
  useEffect(() => {
    if (ready && hash === '#games') ref.current?.scrollIntoView({ block: 'start' })
  }, [ready, hash])

  if (state.status !== 'ready' || state.data.length === 0) return null

  return (
    <section ref={ref} id="games" aria-labelledby="games-title" data-say="projects.games" className="mt-20">
      <div data-reveal>
        <h2 id="games-title" className="text-[clamp(1.6rem,3vw,2.2rem)] font-semibold tracking-[-0.035em]">
          {t('projectsPage.gamesTitle')}
        </h2>
        <p className="mt-2 max-w-2xl text-muted">{t('games.lead')}</p>
      </div>
      <ul className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {state.data.map((game, i) => (
          <li key={game.id} data-reveal style={{ '--i': i } as CSSProperties}>
            <GameCard game={game} headingLevel="h3" />
          </li>
        ))}
      </ul>
    </section>
  )
}
