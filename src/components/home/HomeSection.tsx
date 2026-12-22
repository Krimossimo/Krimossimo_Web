import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowUpRightIcon } from '../ui/Icons'

/** Couleur de fond de la bande : chaque section de l'accueil a la sienne. */
export type SectionTone = 'bg' | 'surface' | 'tint'

// Fond uniforme (la galaxie reste visible partout) : les sections sont séparées par un simple filet.
const tones: Record<SectionTone, string> = {
  bg: '',
  surface: '',
  tint: '',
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
    <section id={id} aria-labelledby={`${id}-title`} data-glow data-say={`home.${id}`} className={`story-band isolate overflow-clip border-t border-line ${tones[tone]} py-24 sm:py-32`}>
      <div className="mx-auto max-w-[76rem] px-4 sm:px-6 lg:px-8">
        <div data-reveal className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id={`${id}-title`} className="text-[clamp(2rem,4.4vw,3.4rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
              {title}
            </h2>
            {lead && <p className="mt-4 max-w-xl text-[1.05rem] leading-relaxed text-muted">{lead}</p>}
          </div>
          {more && (
            <Link
              to={more.to}
              className="group inline-flex h-10 shrink-0 items-center gap-1.5 self-start rounded-full border border-line px-4 text-[0.9rem] font-medium text-ink-soft transition-colors hover:border-line-strong hover:text-ink sm:self-auto"
            >
              {more.label}
              <ArrowUpRightIcon className="size-4 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
        <div className="mt-12 sm:mt-14">{children}</div>
      </div>
    </section>
  )
}
