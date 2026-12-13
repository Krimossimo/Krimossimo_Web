import { useEffect, useId, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useGame } from '../../game/game-context'
import { AchievementsPanel } from './AchievementsPanel'
import { TrophyIcon } from './GameIcons'

/**
 * Trophée du pied de page : compteur de succès, qui ouvre le panneau des succès (vers le haut).
 * Fermeture : Échap, clic à l'extérieur, bouton de fermeture ou changement de page.
 */
export function AchievementChip({ className = '' }: { className?: string }) {
  const game = useGame()
  const { t } = useTranslation()
  const id = useId()
  const [open, setOpen] = useState(false)
  const [bump, setBump] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const last = useRef(game?.count ?? 0)
  const { pathname } = useLocation()

  // Petit rebond du compteur à chaque nouveau succès.
  const count = game?.count ?? 0
  useEffect(() => {
    if (count > last.current) {
      setBump(true)
      const timer = window.setTimeout(() => setBump(false), 450)
      last.current = count
      return () => window.clearTimeout(timer)
    }
    last.current = count
  }, [count])

  // Fermé à chaque changement de page.
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  // Ouverture : focus dans le panneau ; Échap et clic extérieur ferment.
  useEffect(() => {
    if (!open) return
    panelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    const onPointer = (e: PointerEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  if (!game) return null
  const label = t('game.chip', { count: game.count, total: game.total })

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        title={label}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((v) => !v)}
        className={`group inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 transition-colors duration-150 ${
          open ? 'bg-surface text-ink' : 'text-muted hover:bg-surface hover:text-ink'
        }`}
      >
        <TrophyIcon
          className={`size-4 transition-[transform,color] duration-300 ease-snap group-hover:-rotate-12 group-hover:text-blue ${
            open || bump ? 'text-blue' : ''
          } ${bump ? 'scale-125' : ''}`}
        />
        <span aria-hidden="true" className="hud-chip font-nav text-[0.85rem] font-medium max-[379px]:hidden">
          {game.count}/{game.total}
        </span>
      </button>

      {open && (
        <div
          ref={panelRef}
          id={`${id}-panel`}
          role="dialog"
          aria-labelledby={`${id}-title`}
          tabIndex={-1}
          className="panel-in fixed inset-x-3 bottom-3 z-50 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-[var(--r-lg)] border border-line bg-raised p-5 text-left shadow-lift outline-none sm:absolute sm:inset-x-auto sm:bottom-[calc(100%+0.6rem)] sm:right-0 sm:w-[26rem]"
        >
          <AchievementsPanel
            titleId={`${id}-title`}
            onClose={() => {
              setOpen(false)
              buttonRef.current?.focus()
            }}
          />
        </div>
      )}
    </div>
  )
}
