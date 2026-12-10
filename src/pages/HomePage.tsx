import { useTranslation } from 'react-i18next'
import { Hero } from '../components/home/Hero'
import { ProjectsPreview } from '../components/home/ProjectsPreview'
import { ShopPreview } from '../components/home/ShopPreview'
import { ActivitiesPreview } from '../components/home/ActivitiesPreview'
import { AboutPreview } from '../components/home/AboutPreview'
import { ContactSection } from '../components/home/ContactSection'
import { StoryRail } from '../components/home/StoryRail'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

/**
 * Accueil : un parcours en défilement à travers les pages du site
 * (Projets, Logiciels, Activités, À propos), qui se termine par le formulaire de contact.
 */
export default function HomePage() {
  const { t } = useTranslation()
  useDocumentTitle(t('meta.tagline'))

  return (
    // .home-story : active le scrollytelling (animations liées au défilement, voir index.css).
    <div className="home-story">
      <StoryRail />
      <Hero />
      <ProjectsPreview />
      <ShopPreview />
      <ActivitiesPreview />
      <AboutPreview />
      <ContactSection />
    </div>
  )
}
