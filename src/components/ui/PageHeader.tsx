import type { ReactNode } from 'react'

type Props = {
  title: string
  lead?: string
  /** Contenu affiché à droite du titre sur grand écran (ex. compteur, actions). */
  aside?: ReactNode
  id?: string
}

/** En-tête commun des pages intérieures : grand titre + introduction. */
export function PageHeader({ title, lead, aside, id = 'page-title' }: Props) {
  return (
    <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        <h1 id={id} className="over-sky text-[clamp(2.5rem,6.5vw,4.75rem)] font-semibold leading-[1] tracking-[-0.05em]">
          <span className="rise-line">
            <span>{title}</span>
          </span>
        </h1>
        {lead && <p className="k-fade-late over-sky mt-6 max-w-2xl text-[1.1rem] leading-relaxed text-muted">{lead}</p>}
      </div>
      {aside && <div className="k-fade-later shrink-0">{aside}</div>}
    </header>
  )
}

/** Conteneur standard d'une page intérieure. */
export function PageSection({ children, labelledBy = 'page-title' }: { children: ReactNode; labelledBy?: string }) {
  return (
    <section aria-labelledby={labelledBy} className="mx-auto max-w-[76rem] px-4 pt-12 sm:px-6 sm:pt-20 lg:px-8">
      {children}
    </section>
  )
}
