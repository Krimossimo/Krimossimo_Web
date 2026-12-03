import type { CSSProperties } from 'react'

/**
 * Libellé de lien qui « roule » au survol : chaque lettre glisse vers le haut,
 * l'une après l'autre, et laisse place à sa copie bleue.
 * Le texte réel reste lisible par les lecteurs d'écran (copie visuelle masquée).
 */
export function NavRoll({ label }: { label: string }) {
  return (
    <>
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="nav-roll">
        {[...label].map((letter, i) => (
          <span key={i} className="nav-roll-l" style={{ '--i': i } as CSSProperties}>
            <span>{letter === ' ' ? ' ' : letter}</span>
            <span className="nav-roll-copy">{letter === ' ' ? ' ' : letter}</span>
          </span>
        ))}
      </span>
    </>
  )
}
