import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

// Mòbil o tauleta aguantat en vertical.
const PORTRAIT_TOUCH = '(pointer: coarse) and (orientation: portrait)';

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(PORTRAIT_TOUCH);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/**
 * Pantalla completa del visor. L'iPhone no té l'API de pantalla completa per a
 * pàgines, així que el visor s'expandeix per CSS i l'API només s'hi afegeix on hi és.
 */
export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isPortraitTouch = useSyncExternalStore(subscribe, () => window.matchMedia(PORTRAIT_TOUCH).matches, () => false);

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);

  const toggleFullscreen = () => {
    if (isFullscreen) {
      exitFullscreen();
      return;
    }
    setIsFullscreen(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  };

  useEffect(() => {
    // Sortida des del navegador (Esc, botó enrere d'Android...).
    const handleChange = () => {
      if (!document.fullscreenElement) setIsFullscreen(false);
    };
    document.addEventListener('fullscreenchange', handleChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleChange);
      exitFullscreen();
    };
  }, [exitFullscreen]);

  return { isFullscreen, isPortraitTouch, toggleFullscreen, exitFullscreen };
}
