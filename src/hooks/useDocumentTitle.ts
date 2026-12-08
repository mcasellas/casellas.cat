import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

// Cada pàgina té el seu títol; sense nom (la home), el general del web.
export function useDocumentTitle(page?: string) {
  const { t, i18n } = useTranslation();

  useEffect(() => {
    document.title = page ? `${page} · Marc Casellas` : t('seo.title');
  }, [page, t, i18n.language]);
}
