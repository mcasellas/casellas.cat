import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Footer } from '../components/Footer';
import { PageHeader } from '../components/PageHeader';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const SECTIONS = ['owner', 'data', 'cookies', 'rights', 'photos', 'credits'];

// L'adreça es munta al navegador perquè els robots d'spam no la trobin
// escrita ni a l'HTML ni al JavaScript. No l'escriguis sencera enlloc.
const EMAIL = ['web', 'casellas.cat'].join(String.fromCharCode(64));

const LINK_CLASS = 'text-[#FFCC00] underline decoration-[#FFCC00]/40 underline-offset-4 hover:decoration-[#FFCC00]';

// Els textos poden portar enllaços en format Markdown: [text](https://...).
const LINK = /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g;

const withLinks = (text: string) => {
  // split amb grups: [text, etiqueta, url, text, etiqueta, url, ..., text]
  const parts = text.split(LINK);
  return parts.map((part, i) => {
    if (i % 3 === 0) return <Fragment key={i}>{withEmailLink(part)}</Fragment>;
    if (i % 3 === 1) return null;
    return (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
        {parts[i - 1]}
      </a>
    );
  });
};

const withEmailLink = (text: string) =>
  text.split(EMAIL).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && (
        <a href={`mailto:${EMAIL}`} className={LINK_CLASS}>
          {EMAIL}
        </a>
      )}
      {part}
    </Fragment>
  ));

// Avís legal, privacitat i crèdits. Els textos són a locales/*.json (legal.*).
export const LegalPage = () => {
  const { t } = useTranslation();
  useDocumentTitle(t('seo.legal'), t('seo.descriptions.legal'));

  return (
    <div className="min-h-screen text-[#f0f0f0] font-display flex flex-col p-6 md:px-16 md:py-12 lg:px-20 relative z-10 selection:bg-[#FFCC00] selection:text-black">
      <PageHeader
        breadcrumbs={[
          { label: t('breadcrumb.home'), path: '/' },
          { label: t('legal.link'), path: '/legal' },
        ]}
        subtitle={t('legal.title')}
      />

      <main className="flex-grow space-y-12 md:space-y-16 text-[1.05rem]">
        {SECTIONS.map(id => (
          <section key={id} className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-12 border-t border-white/10 pt-8 md:pt-10">
            <h2 className="lg:col-span-3 font-light text-2xl md:text-3xl text-white">{t(`legal.sections.${id}.title`)}</h2>
            <div className="lg:col-span-9 max-w-3xl space-y-4 text-[#c8c8c8] leading-relaxed">
              {(t(`legal.sections.${id}.paragraphs`, { returnObjects: true, email: EMAIL }) as string[]).map(p => (
                <p key={p}>{withLinks(p)}</p>
              ))}
            </div>
          </section>
        ))}
        <p className="italic text-sm text-[#999]">{t('legal.updated')}</p>
      </main>

      <Footer />
    </div>
  );
};
