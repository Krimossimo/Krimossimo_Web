import { useTranslation } from 'react-i18next'
import { useGame } from '../../game/game-context'
import { PixelMark } from '../ui/PixelMark'
import { CloseIcon } from '../ui/Icons'
import type { AchievementId } from '../../game/achievements'

/** Notifications « Succès débloqué », empilées en bas de l'écran. */
export function AchievementToasts() {
  const game = useGame()
  const { t } = useTranslation()
  if (!game) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 bottom-3 z-[60] flex flex-col items-stretch gap-3 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[22rem]"
    >
      {game.toasts.map((toast) => (
        <Toast
          key={toast.key}
          id={toast.id}
          label={t('game.unlockedLabel')}
          title={t(`game.items.${toast.id}.title`)}
          text={t(`game.items.${toast.id}.text`)}
          dismissLabel={t('game.dismiss')}
          onDismiss={() => game.dismiss(toast.key)}
        />
      ))}
    </div>
  )
}

type ToastProps = {
  id: AchievementId
  label: string
  title: string
  text: string
  dismissLabel: string
  onDismiss: () => void
}

function Toast({ id, label, title, text, dismissLabel, onDismiss }: ToastProps) {
  return (
    <div className="toast-in pointer-events-auto flex items-center gap-3.5 rounded-2xl border border-line bg-raised/85 p-3 pr-2 shadow-lift backdrop-blur-xl">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface">
        <PixelMark seed={`achievement-${id}`} className="size-6 text-blue" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[0.75rem] font-medium uppercase tracking-[0.08em] text-muted">{label}</p>
        <p className="text-[0.95rem] font-semibold leading-tight tracking-[-0.01em] text-ink">{title}</p>
        <p className="mt-0.5 text-[0.85rem] leading-snug text-muted">{text}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={dismissLabel}
        className="inline-flex size-9 shrink-0 items-center justify-center self-start rounded-lg text-muted transition-colors hover:bg-surface hover:text-ink"
      >
        <CloseIcon className="size-4" />
      </button>
    </div>
  )
}
