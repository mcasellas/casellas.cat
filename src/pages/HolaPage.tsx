import { motion } from 'motion/react';
import { useTranslation, Trans } from 'react-i18next';
import { Link } from 'react-router-dom';
import { LanguageSwitcher } from '../components/LanguageSwitcher';

// Pàgina d'enllaços (link-in-bio): el mateix estil que els links de la home.
export const HolaPage = () => {
  const { t } = useTranslation();

  const links = [
    { title: t('hola.links.portfolio'), desc: t('hola.links.portfolio_desc'), url: '/', isInternal: true },
    { title: t('hola.links.instagram'), desc: t('hola.links.instagram_desc'), url: 'https://www.instagram.com/marc.casellas', isInternal: false },
    { title: t('hola.links.linkedin'), desc: t('hola.links.linkedin_desc'), url: 'https://linkedin.com/in/casellas98', isInternal: false },
    { title: t('hola.links.github'), desc: t('hola.links.github_desc'), url: 'https://github.com/mcasellas', isInternal: false },
    { title: t('hola.links.twitter'), desc: t('hola.links.twitter_desc'), url: 'https://twitter.com/casellas98', isInternal: false },
    { title: t('hola.links.podcast'), desc: t('hola.links.podcast_desc'), url: 'https://radiovoltrega.com/endramaliats', isInternal: false },
  ];

  return (
    <div className="min-h-screen text-[#f0f0f0] font-display flex flex-col p-6 md:p-12 relative z-10 selection:bg-[#FFCC00] selection:text-black">
      <div className="w-full max-w-xl mx-auto flex flex-col flex-grow">
        <LanguageSwitcher className="justify-end mb-8" />

        <header className="mb-10 md:mb-12">
          <h1 className="font-sans text-5xl md:text-6xl font-black tracking-tighter leading-[0.8] mb-4 ml-[-0.05em] uppercase text-white">
            <Trans i18nKey="hola.title" defaultValue="MARC CASELLAS" />
          </h1>
          <p className="text-base md:text-lg text-[#FFCC00] lowercase">
            <Trans i18nKey="hola.subtitle" defaultValue="NetDevOps · Fotografia · Ràdio" />
          </p>
        </header>

        <motion.nav
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
          className="flex flex-col flex-grow"
        >
          {links.map(link => {
            const content = (
              <>
                <span className="font-light text-3xl md:text-4xl text-white transition-colors group-hover:text-[#FFCC00] group-hover:italic group-active:text-[#FFCC00]">
                  {link.title} <span className="text-xl text-[#777] group-hover:text-[#FFCC00]">{link.isInternal ? '→' : '↗︎'}</span>
                </span>
                <span className="italic text-sm text-[#aaa] mt-1">{link.desc}</span>
              </>
            );
            const className = 'group flex flex-col py-4 border-t border-white/10 last:border-b';
            return link.isInternal ? (
              <Link key={link.url} to={link.url} className={className}>{content}</Link>
            ) : (
              <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className={className}>{content}</a>
            );
          })}
        </motion.nav>

        <footer className="mt-12 text-sm text-[#999]">
          casellas.cat · {new Date().getFullYear()} ·{' '}
          <Link to="/legal" className="hover:text-[#FFCC00] transition-colors">{t('legal.link')}</Link>
        </footer>
      </div>
    </div>
  );
};
