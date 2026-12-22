import { useEffect } from 'react'
import { startGlow, startReveal, startTilt } from './effects'

/**
 * Active les effets globaux (apparitions, reflet des cartes, halo de souris) pour tout le site public.
 * Les explosions de pixels au clic sur les boutons sont désactivées : le site reste sobre.
 */
export function useMotionEffects() {
  useEffect(() => {
    const stops = [startReveal(), startTilt(), startGlow()]
    return () => stops.forEach((stop) => stop())
  }, [])
}
