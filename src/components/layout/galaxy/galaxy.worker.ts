/** Fait tourner la galaxie hors du fil principal, sur un canvas que la page lui a confié. */
import { createGalaxy, type Galaxy, type GalaxyMessage, type GalaxySetup } from './engine'

export type WorkerMessage = { type: 'start'; canvas: OffscreenCanvas; setup: GalaxySetup } | GalaxyMessage

const scope = self as unknown as { onmessage: ((e: MessageEvent<WorkerMessage>) => void) | null; postMessage: (message: 'ready') => void }
let galaxy: Galaxy | null = null

scope.onmessage = ({ data }) => {
  if (data.type === 'start') {
    galaxy = createGalaxy(data.canvas, (w, h) => new OffscreenCanvas(w, h), data.setup, () => scope.postMessage('ready'))
  } else {
    galaxy?.send(data)
  }
}
