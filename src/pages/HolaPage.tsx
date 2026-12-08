import { motion } from 'motion/react';
import { useTranslation, Trans } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Camera, Github, Instagram, Linkedin, Mic } from 'lucide-react';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

// lucide no té el logo d'X.
const XLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const LINKS = [
  { id: 'portfolio', url: '/', Icon: Camera },
  { id: 'instagram', url: 'https://www.instagram.com/marc.casellas', Icon: Instagram },
  { id: 'linkedin', url: 'https://linkedin.com/in/casellas98', Icon: Linkedin },
  { id: 'github', url: 'https://github.com/mcasellas', Icon: Github },
  { id: 'twitter', url: 'https://twitter.com/casellas98', Icon: XLogo },
  { id: 'podcast', url: 'https://radiovoltrega.com/endramaliats', Icon: Mic },
];

// Pàgina d'enllaços (link-in-bio): un botó amb logo per a cada enllaç.
export const HolaPage = () => {
  const { t } = useTranslation();
  useDocumentTitle(t('seo.links'), t('seo.descriptions.links'));

  return (
    <div className="min-h-screen text-[#f0f0f0] font-display flex flex-col p-6 md:p-12 relative z-10 selection:bg-[#FFCC00] selection:text-black">
      <div className="w-full max-w-md mx-auto flex flex-col flex-grow">
        <LanguageSwitcher className="justify-end mb-8" />

        <main className="flex flex-col flex-grow">
          <header className="mb-8 text-center">
            <h1 className="font-sans text-4xl md:text-5xl font-black tracking-tighter leading-none mb-3 uppercase text-white">
              <Trans i18nKey="hola.title" defaultValue="MARC CASELLAS" />
            </h1>
            <p className="italic text-base text-[#FFCC00] lowercase">
              <Trans i18nKey="hola.subtitle" defaultValue="NetDevOps · Fotografia · Ràdio" />
            </p>
          </header>

          <motion.nav
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex flex-col flex-grow"
          >
            {LINKS.map(({ id, url, Icon }) => {
              const content = (
                <>
                  <Icon className="w-6 h-6 shrink-0 text-[#777] transition-colors group-hover:text-[#FFCC00] group-active:text-[#FFCC00]" />
                  <span className="flex flex-col">
                    <span className="font-light text-3xl text-white transition-colors group-hover:text-[#FFCC00] group-hover:italic group-active:text-[#FFCC00]">
                      {t(`hola.links.${id}`)}
                    </span>
                    <span className="italic text-sm text-[#aaa] mt-1">{t(`hola.links.${id}_desc`)}</span>
                  </span>
                </>
              );
              const className = 'group flex items-center gap-5 py-4 border-t border-white/10 last:border-b';
              return url.startsWith('/') ? (
                <Link key={id} to={url} className={className}>{content}</Link>
              ) : (
                <a key={id} href={url} target="_blank" rel="noopener noreferrer" className={className}>{content}</a>
              );
            })}
          </motion.nav>
        </main>

        <footer className="mt-12 text-center text-sm text-[#999]">
          casellas.cat · {new Date().getFullYear()} ·{' '}
          <Link to="/legal" className="hover:text-[#FFCC00] transition-colors">{t('legal.link')}</Link>
        </footer>
      </div>
    </div>
  );
};
