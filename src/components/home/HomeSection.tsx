import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowUpRightIcon } from '../ui/Icons'

/** Couleur de fond de la bande : chaque section de l'accueil a la sienne. */
export type SectionTone = 'bg' | 'surface' | 'tint'

const tones: Record<SectionTone, string> = {
  bg: 'bg-transparent',
  surface: 'bg-surface/40',
  tint: 'bg-blue-tint/40',
}

type Props = {
  id: string
  tone: SectionTone
  title: string
  lead?: string
  /** Lien vers la page complète. */
  more?: { to: string; label: string }
  children: ReactNode
}

/** Section de l'accueil : bande de couleur pleine largeur, titre, introduction, lien vers la page complète. */
export function HomeSection({ id, tone, title, lead, more, children }: Props) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} data-glow data-say={`home.${id}`} className={`story-band isolate overflow-clip ${tones[tone]} py-20 sm:py-28`}>
      <div className="mx-auto max-w-[76rem] px-4 sm:px-6 lg:px-8">
        <div data-reveal className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id={`${id}-title`} className="text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-[1.05] tracking-[-0.04em]">
              {title}
            </h2>
            {lead && <p className="mt-3 max-w-xl text-[1.05rem] text-muted">{lead}</p>}
          </div>
          {more && (
            <Link
              to={more.to}
              className="group inline-flex h-11 shrink-0 items-center gap-1.5 self-start rounded-xl px-1 font-nav text-[0.98rem] font-medium text-ink transition-colors hover:text-blue sm:self-auto"
            >
              {more.label}
              <ArrowUpRightIcon className="size-4 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  )
}
