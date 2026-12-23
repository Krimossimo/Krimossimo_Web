import { useTranslation } from 'react-i18next'
import { Hero } from '../components/home/Hero'
import { ProjectsPreview } from '../components/home/ProjectsPreview'
import { ShopPreview } from '../components/home/ShopPreview'
import { ActivitiesPreview } from '../components/home/ActivitiesPreview'
import { AboutPreview } from '../components/home/AboutPreview'
import { ContactSection } from '../components/home/ContactSection'
import { StoryRail } from '../components/home/StoryRail'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { ProProfile } from '../components/pro/ProProfile'
import { HomeSection } from '../components/home/HomeSection'
import { isProMode } from '../lib/proMode'
import './home-scenes.css'

/**
 * Accueil : un parcours en défilement à travers les pages du site
 * (Projets, Logiciels, Vidéos, À propos), qui se termine par le formulaire de contact.
 * Chaque partie est une scène différente ; toute la mise en scène est dans home-scenes.css.
 */
export default function HomePage() {
  const { t } = useTranslation()
  useDocumentTitle(t(isProMode ? 'pro.tagline' : 'meta.tagline'))

  return (
    // .home-story : active le scrollytelling (animations liées au défilement, voir index.css).
    <div className="home-story">
      <StoryRail />
      <Hero />
      {/* Version recruteur (/pro) : le profil d'abord, et pas de vidéos. */}
      {isProMode && (
        <HomeSection id="profil" tone="tint" title={t('pro.profileTitle')}>
          <ProProfile />
        </HomeSection>
      )}
      <ProjectsPreview />
      <ShopPreview />
      {!isProMode && <ActivitiesPreview />}
      <AboutPreview />
      <ContactSection />
    </div>
  )
}
