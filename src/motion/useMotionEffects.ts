import { useEffect } from 'react'
import { startBurstOnClick, startGlow, startReveal, startTilt } from './effects'

/** Active les effets globaux (apparitions, inclinaison, pixels au clic, halo de souris) pour tout le site public. */
export function useMotionEffects() {
  useEffect(() => {
    const stops = [startReveal(), startTilt(), startBurstOnClick(), startGlow()]
    return () => stops.forEach((stop) => stop())
  }, [])
}
