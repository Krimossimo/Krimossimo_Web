/** Pages du site, dans l'ordre de la navigation (les jeux vidéo sont dans la page Projets). */
export const navItems = [
  { key: 'projects', path: '/projects' },
  { key: 'shop', path: '/shop' },
  { key: 'services', path: '/services' },
  { key: 'activities', path: '/activities' },
  { key: 'about', path: '/about' },
  { key: 'contact', path: '/contact' },
] as const

export type NavKey = (typeof navItems)[number]['key']

/** Icône d'un réseau (plusieurs liens peuvent partager la même icône, ex. les chaînes YouTube). */
export type SocialIcon = 'x' | 'twitch' | 'youtube' | 'instagram' | 'tiktok' | 'github' | 'linkedin'

/** Profil LinkedIn, affiché dans la version recruteur (/pro). */
export const linkedinUrl = 'https://www.linkedin.com/in/karimsa%C3%AFd/'

/**
 * CV en PDF pour la version recruteur (/pro) : déposer le fichier dans public/cv/
 * puis indiquer son nom ici (ex. 'cv/Karim-SAID-CV.pdf'). null = pas de bouton.
 */
export const cvFile: string | null = null

/**
 * Vidéo de démonstration de la page Automatisation : déposer le fichier dans public/videos/
 * puis l'indiquer ici (ex. { src: 'videos/automatisation.mp4', poster: 'images/automatisation.webp' }).
 * null = l'emplacement reste masqué.
 */
export const automationVideo: { src: string; poster?: string } | null = null

/**
 * Mentions légales (/mentions-legales). Un champ à null n'est pas affiché.
 * Pour une offre professionnelle, l'adresse et le téléphone sont obligatoires, ainsi que le SIRET
 * une fois l'entreprise immatriculée (la mention « entrepreneur individuel » s'ajoute alors toute seule).
 * Ces informations sont PUBLIQUES.
 */
export const legalInfo: { name: string; email: string; address: string | null; phone: string | null; siret: string | null } = {
  name: 'Karim Saïd',
  email: 'krimossimo.contact@gmail.com',
  address: null,
  phone: null,
  siret: null,
}

/** Profils officiels de la marque (liste fournie par Krimossimo). */
export const socials: ReadonlyArray<{ id: string; icon: SocialIcon; label: string; url: string }> = [
  { id: 'youtube', icon: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@Krimossimo' },
  { id: 'youtube-replay', icon: 'youtube', label: 'YouTube Replay', url: 'https://www.youtube.com/@KrimossimoReplay' },
  { id: 'youtube-tech', icon: 'youtube', label: 'YouTube Tech', url: 'https://www.youtube.com/@KrimossimoTech' },
  { id: 'twitch', icon: 'twitch', label: 'Twitch', url: 'https://www.twitch.tv/krimossimo' },
  { id: 'x', icon: 'x', label: 'X', url: 'https://x.com/krimossimo_' },
  { id: 'instagram', icon: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/krimossimo_/' },
  { id: 'tiktok', icon: 'tiktok', label: 'TikTok', url: 'https://www.tiktok.com/@krimossimo' },
  { id: 'github', icon: 'github', label: 'GitHub', url: 'https://github.com/Krimossimo' },
]

/**
 * Chaînes YouTube dont les dernières vidéos s'affichent sur la page Activités.
 * Identifiants de chaîne (UC…) relevés sur les pages publiques des chaînes ; ils
 * restent valables même si le nom d'utilisateur (@…) change.
 */
export const youtubeChannels = [
  { key: 'main', channelId: 'UCynAEWeQTWW38HHo8MFX9_g', handle: '@Krimossimo', url: 'https://www.youtube.com/@Krimossimo' },
  { key: 'replay', channelId: 'UCmllvEeosCaoSpDjsvuuWBQ', handle: '@KrimossimoReplay', url: 'https://www.youtube.com/@KrimossimoReplay' },
  { key: 'tech', channelId: 'UCeTlLisyYaXQYPklmgJhN0w', handle: '@KrimossimoTech', url: 'https://www.youtube.com/@KrimossimoTech' },
] as const

export type YouTubeChannel = (typeof youtubeChannels)[number]
