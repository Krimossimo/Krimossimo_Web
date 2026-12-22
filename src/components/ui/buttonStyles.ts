/**
 * Styles des boutons (voir .btn-key dans index.css) :
 * principal plein (couleur de l'encre), secondaire au trait fin, fantôme en texte seul.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost'

const base =
  'group inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-[0.95rem] font-medium tracking-[-0.01em] ' +
  'select-none [-webkit-tap-highlight-color:transparent]'

const variants: Record<ButtonVariant, string> = {
  primary: 'btn-key btn-logo',
  secondary:
    'btn-key border-line-strong! bg-bg/40 text-ink backdrop-blur-md hover:border-ink/30! hover:bg-surface/80',
  ghost: 'text-ink transition-colors hover:text-blue',
}

export function buttonClass(variant: ButtonVariant = 'primary', className = '') {
  return `${base} ${variants[variant]} ${className}`
}
