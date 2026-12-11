import { Suspense, lazy } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { HomePage } from './pages/HomePage';

// Lazy load pages for better performance and smaller bundle size
const CVPage = lazy(() => import('./pages/CVPage').then(m => ({ default: m.CVPage })));
const PhotosPage = lazy(() => import('./pages/PhotosPage').then(m => ({ default: m.PhotosPage })));
const PhotosCategoryPage = lazy(() => import('./pages/PhotosCategoryPage').then(m => ({ default: m.PhotosCategoryPage })));
const PhotosMapPage = lazy(() => import('./pages/PhotosMapPage').then(m => ({ default: m.PhotosMapPage })));
const LegalPage = lazy(() => import('./pages/LegalPage').then(m => ({ default: m.LegalPage })));
const HolaPage = lazy(() => import('./pages/HolaPage').then(m => ({ default: m.HolaPage })));

// Loading component for Suspense
const PageLoader = () => {
  const { t } = useTranslation();
  return (
    <div role="status" className="min-h-screen flex items-center justify-center relative z-10">
      <div className="size-12 rounded-full border-2 border-[#FFCC00]/20 border-t-[#FFCC00] animate-spin" />
      <span className="sr-only">{t('common.loading')}…</span>
    </div>
  );
};

import { SiteBackground } from './components/SiteBackground';
import { routeKey } from './utils/photoPath';
import { ScrollToTop } from './components/ScrollToTop';

function App() {
  const location = useLocation();

  return (
    <MotionConfig reducedMotion="user">
      <ScrollToTop />
      <SiteBackground />
      <AnimatePresence mode="wait">
        <Suspense fallback={<PageLoader />}>
          <Routes location={location} key={routeKey(location.pathname)}>
            <Route path="/" element={<HomePage />} />
            <Route path="/cv" element={<CVPage />} />
            <Route path="/photos" element={<PhotosPage />} />
            <Route path="/photos/map" element={<PhotosMapPage />} />
            <Route path="/photos/:category" element={<PhotosCategoryPage />} />
            <Route path="/photos/:category/:subcategory" element={<PhotosCategoryPage />} />
            <Route path="/photos/:category/:subcategory/:photo" element={<PhotosCategoryPage />} />
            <Route path="/hola" element={<HolaPage />} />
            <Route path="/legal" element={<LegalPage />} />
            <Route path="/index.html" element={<Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AnimatePresence>
    </MotionConfig>
  );
}

export default App;
