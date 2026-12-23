import { useEffect, useState, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { prefersReducedMotion } from '../../motion/effects'
import { isProMode } from '../../lib/proMode'

/** Les chapitres du parcours de l'accueil, dans l'ordre de la page (version recruteur : profil d'abord, sans vidéos). */
const allChapters = [
  { id: 'profil', label: 'pro.profileTitle', pro: true },
  { id: 'projets', label: 'nav.projects' },
  { id: 'boutique', label: 'nav.shop' },
  { id: 'activites', label: 'nav.activities', pro: false },
  { id: 'a-propos', label: 'nav.about' },
  { id: 'contact', label: 'nav.contact' },
] as const
const chapters = allChapters.filter((c) => !('pro' in c) || c.pro === isProMode)

/**
 * Sommaire du parcours, collé à droite sur les grands écrans :
 * le chapitre en cours s'allume et le trait se remplit au fil de la lecture.
 * Invisible sur le premier écran, il apparaît dès le premier chapitre.
 */
export function StoryRail() {
  const { t } = useTranslation()
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const sections = chapters
      .map((c) => document.getElementById(c.id))
      .filter((el): el is HTMLElement => el !== null)
    const visible = new Set<string>()
    // Un chapitre est « en cours » quand il traverse le milieu de l'écran.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id)
          else visible.delete(e.target.id)
        }
        setActive(chapters.find((c) => visible.has(c.id))?.id ?? null)
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    sections.forEach((s) => observer.observe(s))
    return () => observer.disconnect()
  }, [])

  const index = chapters.findIndex((c) => c.id === active)

  const go = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id)
    if (!target) return
    e.preventDefault()
    target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  return (
    <nav
      aria-label={t('home.chapters')}
      className={`fixed right-6 top-1/2 z-30 hidden -translate-y-1/2 transition-[opacity,transform] duration-500 min-[1440px]:block ${
        active ? 'opacity-100' : 'pointer-events-none translate-x-3 opacity-0'
      }`}
    >
      {/* Trait de progression : se remplit jusqu'au chapitre en cours. */}
      <span aria-hidden="true" className="absolute bottom-[0.55rem] right-[5px] top-[0.55rem] w-px bg-line-strong">
        <span
          className="absolute inset-x-0 top-0 h-full origin-top bg-blue transition-transform duration-500 ease-out"
          style={{ transform: `scaleY(${Math.max(index, 0) / (chapters.length - 1)})` }}
        />
      </span>
      <ol className="relative flex flex-col gap-4">
        {chapters.map((c, i) => {
          const on = c.id === active
          const done = i < index
          return (
            <li key={c.id}>
              <a
                href={`#${c.id}`}
                onClick={(e) => go(e, c.id)}
                aria-current={on ? 'location' : undefined}
                className="group flex flex-row-reverse items-center gap-3 rounded-md py-0.5 pl-2 font-nav text-[0.82rem] font-medium"
              >
                <span
                  aria-hidden="true"
                  className={`size-[9px] shrink-0 rounded-full border transition-[background-color,border-color,transform] duration-300 ${
                    on
                      ? 'scale-125 border-blue bg-blue'
                      : done
                        ? 'border-blue bg-bg'
                        : 'border-line-strong bg-bg group-hover:border-blue'
                  }`}
                />
                <span
                  className={`whitespace-nowrap transition-[opacity,transform,color] duration-300 ${
                    on ? 'rounded-full bg-bg/85 px-2.5 py-0.5 text-ink' : 'text-muted opacity-0 translate-x-1 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100'
                  }`}
                >
                  {t(c.label)}
                </span>
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
