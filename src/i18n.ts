import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ca from './locales/ca.json';
import en from './locales/en.json';

type Language = 'ca' | 'en';

const STORAGE_KEY = 'lang';

// La tria manual té prioritat; si no n'hi ha, mana l'idioma preferit del
// navegador: català o castellà -> ca, la resta -> en.
const detectLanguage = (): Language => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'ca' || saved === 'en') return saved;
  } catch {
    // localStorage bloquejat: fem servir l'idioma del navegador
  }
  const preferred = navigator.languages?.[0] ?? navigator.language ?? '';
  return /^(ca|es)\b/i.test(preferred) ? 'ca' : 'en';
};

// Només es guarda quan l'usuari tria, no la detecció automàtica.
export const setLanguage = (lng: Language) => {
  try {
    localStorage.setItem(STORAGE_KEY, lng);
  } catch {
    // sense persistència, però el canvi s'aplica igualment
  }
  i18n.changeLanguage(lng);
};

// Abans de init() perquè també s'apliqui a l'idioma inicial.
i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
  // Update Title and Meta Description for SEO
  document.title = i18n.t('seo.title');
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) {
    metaDesc.setAttribute('content', i18n.t('seo.description'));
  }
});

i18n
  .use(initReactI18next)
  .init({
    resources: {
      ca: { translation: ca },
      en: { translation: en }
    },
    lng: detectLanguage(),
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;
