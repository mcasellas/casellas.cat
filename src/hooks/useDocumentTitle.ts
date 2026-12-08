import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

// Cada pàgina té el seu títol i descripció; sense (la home), els generals del web.
// scripts/prerender.js escriu els mateixos a l'HTML de cada pàgina.
export function useDocumentTitle(page?: string, description?: string) {
  const { t, i18n } = useTranslation();

  useEffect(() => {
    document.title = page ? `${page} · Marc Casellas` : t('seo.title');
    document.querySelector('meta[name="description"]')?.setAttribute('content', description ?? t('seo.description'));
  }, [page, description, t, i18n.language]);
}
