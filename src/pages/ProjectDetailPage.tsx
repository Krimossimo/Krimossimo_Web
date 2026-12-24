import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { contentService } from '../content'
import { sharedCover } from '../motion/sharedCover'
import type { Project } from '../types/content'
import { ButtonLink } from '../components/ui/ButtonLink'
import { ContentError, DemoNotice } from '../components/ui/ContentStates'
import { CoverImage } from '../components/ui/CoverImage'
import { EmptyState } from '../components/ui/EmptyState'
import { PageSection } from '../components/ui/PageHeader'
import { ArrowLeftIcon, ArrowUpRightIcon } from '../components/ui/Icons'
import { useContent, useDelayedFlag } from '../hooks/useContent'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { pick, useLocale, yearOf } from '../hooks/useLocale'
import { buttonClass } from '../components/ui/buttonStyles'

export default function ProjectDetailPage() {
  const { t } = useTranslation()
  const locale = useLocale()
  const { id = '' } = useParams()
  const load = useMemo(() => contentService.project(id), [id])
  const state = useContent(load)

  const project = state.status === 'ready' ? state.data : null
  useDocumentTitle(
    state.status === 'loading'
      ? undefined
      : project
        ? pick(project.title, locale)
        : state.status === 'error'
          ? t('content.errorTitle')
          : t('projectDetail.notFoundTitle'),
  )

  const backLink = (
    <Link
      to="/projects"
      className="inline-flex h-11 items-center gap-2 rounded-xl text-[0.95rem] font-medium text-muted transition-colors hover:text-ink"
    >
      <ArrowLeftIcon className="size-[18px]" />
      {t('projectDetail.back')}
    </Link>
  )

  return (
    <PageSection>
      {backLink}
      {state.status === 'loading' && <DetailLoading />}
      {state.status === 'error' && (
        <>
          <h1 id="page-title" className="sr-only">
            {t('content.errorTitle')}
          </h1>
          <div className="mt-6">
            <ContentError onRetry={state.retry} />
          </div>
        </>
      )}
      {state.status === 'ready' && !project && (
        <>
          <h1 id="page-title" className="sr-only">
            {t('projectDetail.notFoundTitle')}
          </h1>
          <div className="mt-6">
            <EmptyState
              seed={`missing-${id}`}
              title={t('projectDetail.notFoundTitle')}
              text={t('projectDetail.notFoundText')}
              actions={<ButtonLink to="/projects">{t('projectDetail.back')}</ButtonLink>}
            />
          </div>
        </>
      )}
      {project && <ProjectDetail project={project} />}
    </PageSection>
  )
}

function DetailLoading() {
  const { t } = useTranslation()
  const visible = useDelayedFlag(true)
  return (
    <div role="status" className="mt-6 min-h-svh">
      <span className="sr-only">{t('content.loading')}</span>
      {visible && (
        <div aria-hidden="true">
          <div className="h-14 w-2/3 rounded-2xl bg-surface sm:w-1/2" />
          <div className="mt-5 h-4 w-full max-w-xl rounded-full bg-surface" />
          <div className="mt-10 aspect-[16/10] rounded-[var(--r-lg)] bg-surface" />
        </div>
      )}
    </div>
  )
}

function ProjectDetail({ project }: { project: Project }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const [placeholder] = useState(() => sharedCover.src)
  const paragraphs = pick(project.description, locale).split(/\n\s*\n/)
  const facts = [
    ...(project.kind === 'client'
      ? [{ label: t('projectDetail.client'), value: project.clientName || t('projectDetail.clientUnnamed') }]
      : []),
    { label: t('projectDetail.category'), value: t(`categories.${project.category}`) },
    { label: t('projectDetail.year'), value: yearOf(project.createdAt) },
  ]
  if (project.progress) facts.push({ label: t('projectDetail.status'), value: t(`projectStatus.${project.progress}`) })

  return (
    <>
      {project.isDemo && (
        <div className="mt-6">
          <DemoNotice />
        </div>
      )}

      {/* « 4ᵉ de couverture » : le livre (la couverture du projet) à gauche, sa fiche à droite. */}
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center lg:gap-14">
        <div className="book">
          <span aria-hidden="true" className="book-spine" />
          <CoverImage
            src={project.cover?.src}
            alt={project.cover ? pick(project.cover.alt, locale) : ''}
            seed={project.id}
            shared={`project-${project.id}`}
            sharedMain
            placeholder={placeholder}
            className="book-cover aspect-[16/10]"
            markClassName="size-28 sm:size-40"
            sizes="(min-width: 1024px) 40rem, 100vw"
            eager
          />
          <span aria-hidden="true" className="book-pages" />
        </div>

        <div>
          <h1 id="page-title" className="over-sky text-[clamp(2.2rem,5vw,3.6rem)] font-semibold leading-[1.05] tracking-[-0.045em]">
            {pick(project.title, locale)}
          </h1>
          {project.summary && <p className="over-sky mt-4 max-w-[52ch] text-[1.15rem] text-ink-soft">{pick(project.summary, locale)}</p>}

          {/* Fiche du projet, comme le colophon d'un livre : intitulé, pointillés, valeur. */}
          <dl className="colophon over-sky mt-8">
            {facts.map((fact) => (
              <div key={fact.label} className="flex items-baseline gap-3 py-2">
                <dt className="font-nav text-[0.95rem] text-muted">{fact.label}</dt>
                <span aria-hidden="true" className="min-w-6 flex-1 translate-y-[-0.2em] border-b border-dotted border-line-strong" />
                <dd className="font-medium text-ink">{fact.value}</dd>
              </div>
            ))}
          </dl>

          {project.stack && project.stack.length > 0 && (
            <div className="mt-7">
              <h2 className="font-nav text-[0.95rem] font-medium text-muted">{t('projectDetail.stack')}</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {project.stack.map((tech) => (
                  <li key={tech} className="rounded-[var(--r-sm)] border border-line bg-raised/60 px-3 py-1.5 text-sm font-medium text-ink-soft">
                    {tech}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {project.externalUrl && (
            <a
              href={project.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-burst=""
              className={buttonClass('primary', 'mt-8')}
            >
              {t('projectDetail.visit')}
              <ArrowUpRightIcon className="size-4" />
              <span className="sr-only">{t('a11y.external')}</span>
            </a>
          )}
        </div>
      </div>

      {/* Le texte du projet, en colonne de lecture. */}
      <div className="reading mx-auto mt-16 max-w-[42rem] space-y-5 border-t border-line pt-12 text-[1.1rem] leading-[1.75] text-ink-soft">
        {paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
    </>
  )
}
