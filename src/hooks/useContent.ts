import { useCallback, useEffect, useState } from 'react'

export type ContentState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; error: unknown }

type Loader<T> = ((fresh: boolean) => Promise<T>) & { peek?: () => T | undefined }

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)

/**
 * Charge un contenu via un service (src/content/) et expose son état.
 * `load` doit être stable (fonction du service, ou mémorisée avec useMemo).
 * Si une version est déjà connue (`load.peek`), elle s'affiche dès le premier rendu : pas d'écran de
 * chargement en changeant de page. La réponse du serveur ne remplace l'affichage que si elle diffère.
 * `retry()` relance le chargement en ignorant le cache.
 */
export function useContent<T>(load: Loader<T>): ContentState<T> & { retry: () => void } {
  const initial = (): ContentState<T> => {
    const data = load.peek?.()
    return data === undefined ? { status: 'loading' } : { status: 'ready', data }
  }
  const [state, setState] = useState(initial)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setState((current) => {
      const next = initial()
      return current.status === next.status && (next.status !== 'ready' || (current.status === 'ready' && current.data === next.data)) ? current : next
    })
    load(attempt > 0).then(
      (data) => active && setState((current) => (current.status === 'ready' && same(current.data, data) ? current : { status: 'ready', data })),
      // Une panne n'efface pas ce qui est déjà affiché.
      (error: unknown) => active && setState((current) => (current.status === 'ready' ? current : { status: 'error', error })),
    )
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `initial` ne dépend que de `load`
  }, [load, attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { ...state, retry }
}

/**
 * Vrai seulement si `active` le reste plus de `delay` ms : évite qu'un chargement
 * très court fasse clignoter un état de chargement.
 */
export function useDelayedFlag(active: boolean, delay = 250): boolean {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (!active) {
      setVisible(false)
      return
    }
    const timer = window.setTimeout(() => setVisible(true), delay)
    return () => window.clearTimeout(timer)
  }, [active, delay])
  return visible
}
