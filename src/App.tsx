import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/layout/Layout'
import { ScrollManager } from './components/layout/ScrollManager'
import HomePage from './pages/HomePage'
// Pages secondaires : chargées à la demande et préchargées à l'avance (voir lib/routePreload.ts).
import {
  AboutPage,
  ActivitiesPage,
  AutomationPage,
  CartPage,
  CheckoutPage,
  ContactPage,
  LegalPage,
  NotFoundPage,
  ProjectDetailPage,
  ProjectsPage,
  ServicesPage,
  ShopPage,
} from './lib/routePreload'
import { isProMode, routerBase } from './lib/proMode'

// Administration : chargée uniquement quand on visite /admin (aucun coût pour les visiteurs).
// Son accès réel est contrôlé par Firebase (claim admin, règles, fonctions), pas par ces routes.
const AdminRoot = lazy(() => import('./admin/AdminRoot'))
const AdminLoginPage = lazy(() => import('./admin/pages/LoginPage'))
const AdminOverviewPage = lazy(() => import('./admin/pages/OverviewPage'))
const AdminProjectsPage = lazy(() => import('./admin/pages/ProjectsPage'))
const AdminProjectEditorPage = lazy(() => import('./admin/pages/ProjectEditorPage'))
const AdminShopPage = lazy(() => import('./admin/pages/ShopPage'))
const AdminOfferEditorPage = lazy(() => import('./admin/pages/OfferEditorPage'))
const AdminGamesPage = lazy(() => import('./admin/pages/GamesPage'))
const AdminGameEditorPage = lazy(() => import('./admin/pages/GameEditorPage'))
const AdminOrdersPage = lazy(() => import('./admin/pages/OrdersPage'))
const AdminMessagesPage = lazy(() => import('./admin/pages/MessagesPage'))
const AdminAccountPage = lazy(() => import('./admin/pages/AccountPage'))

// BASE_URL vient de l'option "base" de Vite (ex. "/" ou "/krimossimo-web/"),
// suivi de /pro dans la version recruteur (voir lib/proMode.ts).
const basename = routerBase || '/'

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <ScrollManager />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:id" element={<ProjectDetailPage />} />
          <Route path="shop" element={<ShopPage />} />
          <Route path="services" element={<ServicesPage />} />
          {/* Les jeux vidéo sont désormais une section de la page Projets (anciens liens conservés). */}
          <Route path="games" element={<Navigate to="/projects#games" replace />} />
          {/* Version recruteur : pas de page Vidéos. */}
          <Route path="activities" element={isProMode ? <Navigate to="/" replace /> : <ActivitiesPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        {/* Offre d'automatisation : page autonome et sobre, avec son propre en-tête (ni Kosmo, ni trophées). */}
        <Route
          path="automatisation"
          element={
            <Suspense fallback={null}>
              <AutomationPage />
            </Suspense>
          }
        />
        <Route
          path="mentions-legales"
          element={
            <Suspense fallback={null}>
              <LegalPage />
            </Suspense>
          }
        />
        {/* L'administration n'existe pas sous /pro. */}
        {!isProMode && (
        <Route
          path="admin"
          element={
            <Suspense fallback={null}>
              <AdminRoot />
            </Suspense>
          }
        >
          <Route index element={<AdminOverviewPage />} />
          <Route path="login" element={<AdminLoginPage />} />
          <Route path="projects" element={<AdminProjectsPage />} />
          <Route path="projects/new" element={<AdminProjectEditorPage />} />
          <Route path="projects/:id" element={<AdminProjectEditorPage />} />
          <Route path="shop" element={<AdminShopPage />} />
          <Route path="shop/new" element={<AdminOfferEditorPage />} />
          <Route path="shop/:id" element={<AdminOfferEditorPage />} />
          <Route path="games" element={<AdminGamesPage />} />
          <Route path="games/new" element={<AdminGameEditorPage />} />
          <Route path="games/:id" element={<AdminGameEditorPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="messages" element={<AdminMessagesPage />} />
          <Route path="account" element={<AdminAccountPage />} />
          <Route path="*" element={<AdminOverviewPage />} />
        </Route>
        )}
      </Routes>
    </BrowserRouter>
  )
}
