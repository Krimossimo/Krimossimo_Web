/**
 * Point de vue sur la galaxie, page par page. En changeant de page, la « caméra » glisse de l'un à
 * l'autre : le fond ne se coupe jamais, on a l'impression de voyager dans le même ciel.
 *
 * Chaque cadrage laisse le texte de la page lisible : le cœur, très lumineux, reste à l'écart.
 */
export type Camera = {
  /** Centre de la galaxie, en fraction de l'écran. */
  x: number
  y: number
  /** Taille (1 = celle de l'accueil). */
  scale: number
  /** Inclinaison du disque : 0 = vu par la tranche, 1 = vu de face. */
  tilt: number
  /** Rotation, en radians. */
  rot: number
  /** Luminosité de la galaxie (les étoiles du fond ne changent pas). */
  light: number
}

const home: Camera = { x: 0.7, y: 0.34, scale: 1, tilt: 0.42, rot: -0.38, light: 1 }

const cameras: Record<string, Camera> = {
  '': home,
  projects: { x: 0.77, y: 0.3, scale: 0.98, tilt: 0.5, rot: -0.62, light: 1 },
  // Fiche d'un projet : la galaxie passe derrière, en haut, pour laisser la place à l'image et au texte.
  project: { x: 0.52, y: -0.04, scale: 1.35, tilt: 0.3, rot: 0.14, light: 0.62 },
  shop: { x: 0.8, y: 0.2, scale: 0.92, tilt: 0.36, rot: 0.3, light: 0.95 },
  services: { x: 0.73, y: 0.25, scale: 0.95, tilt: 0.3, rot: -0.12, light: 1 },
  activities: { x: 0.79, y: 0.17, scale: 1.02, tilt: 0.56, rot: -0.95, light: 0.9 },
  about: { x: 0.84, y: 0.3, scale: 1.18, tilt: 0.62, rot: 0.55, light: 0.9 },
  contact: { x: 0.72, y: 0.12, scale: 0.86, tilt: 0.34, rot: 0.08, light: 0.9 },
  cart: { x: 0.78, y: 0.2, scale: 0.8, tilt: 0.4, rot: 0.4, light: 0.8 },
  checkout: { x: 0.8, y: 0.06, scale: 0.8, tilt: 0.3, rot: 0.3, light: 0.6 },
  // Page introuvable : on s'est perdu loin du cadre habituel.
  lost: { x: 0.72, y: 0.4, scale: 1.12, tilt: 0.7, rot: -1.25, light: 1 },
}

/** Cadrage d'une page. Petit écran : le texte occupe toute la largeur, donc le cœur monte derrière l'en-tête. */
export function cameraFor(path: string, small: boolean): Camera {
  const [first = '', second] = path.split(/[?#]/)[0].split('/').filter(Boolean)
  const camera = cameras[first === 'projects' && second ? 'project' : first] ?? cameras.lost
  if (!small) return camera
  if (camera === home) return { ...home, x: 0.62 }
  return { ...camera, x: 0.3 + camera.x * 0.55, y: 0.05, light: camera.light * 0.8 }
}

/** Point de vue intermédiaire (k de 0 à 1). */
export function mixCameras(a: Camera, b: Camera, k: number): Camera {
  const lerp = (from: number, to: number) => from + (to - from) * k
  return {
    x: lerp(a.x, b.x),
    y: lerp(a.y, b.y),
    scale: lerp(a.scale, b.scale),
    tilt: lerp(a.tilt, b.tilt),
    rot: lerp(a.rot, b.rot),
    light: lerp(a.light, b.light),
  }
}
