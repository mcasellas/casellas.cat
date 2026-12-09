import { useState, useEffect, Fragment } from 'react';
import { toUrlSlug } from '../utils/humanizeSlug';
import { useTranslation, Trans } from 'react-i18next';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { Footer } from '../components/Footer';
import { useFeaturedPhotoThumbs } from '../hooks/usePortfolioImages';
import { FEATURED_PHOTOS } from '../config/featuredPhotos';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const glyphs = 'X/_[]*\\#%&+$@01█▒░';
const fontFamilies = [
  'var(--font-sans)',
  'monospace',
  'serif',
  'system-ui'
];
const fontWeights = ['100', '300', '500', '700', '900'];

const GlitchWord = ({ word }: { word: string }) => {
  const [chars, setChars] = useState(word.split('').map(c => ({ char: c, style: {} })));

  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) return;
    let interval: NodeJS.Timeout;
    let timer: NodeJS.Timeout;

    const runGlitch = () => {
      let count = 0;
      interval = setInterval(() => {
        setChars(() =>
          word.split('').map((c) => {
            if (Math.random() < 0.25) {
              const shouldScramble = Math.random() < 0.4;
              const randomGlyph = glyphs[Math.floor(Math.random() * glyphs.length)];
              const randomFont = fontFamilies[Math.floor(Math.random() * fontFamilies.length)];
              const randomWeight = fontWeights[Math.floor(Math.random() * fontWeights.length)];
              const skewX = Math.random() * 20 - 10;
              const scaleY = Math.random() * 0.4 + 0.8;

              return {
                char: shouldScramble ? randomGlyph : c,
                style: {
                  fontFamily: randomFont,
                  fontWeight: randomWeight as any,
                  transform: `skewX(${skewX}deg) scaleY(${scaleY})`,
                  color: Math.random() < 0.1 ? '#ffcc00' : Math.random() < 0.1 ? '#00fff9' : undefined,
                  display: 'inline-block'
                }
              };
            }
            return { char: c, style: {} };
          })
        );

        count++;
        if (count > 8) {
          clearInterval(interval);
          setChars(word.split('').map(c => ({ char: c, style: {} })));
          timer = setTimeout(runGlitch, Math.random() * 5000 + 10000);
        }
      }, 75);
    };

    timer = setTimeout(runGlitch, 2000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      setChars(word.split('').map(c => ({ char: c, style: {} })));
    };
  }, [word, reduceMotion]);

  return (
    <span className="relative inline-block select-none whitespace-nowrap">
      {/* Invisible static text to preserve layout space and prevent shifts.
          Les lletres es pinten amb CSS perquè el nom no surti repetit al text de l'h1. */}
      <span className="invisible pointer-events-none before:content-[attr(data-text)]" data-text={word} />
      {/* Absolute container that does the glitching */}
      <span className="absolute top-0 left-0 w-full h-full overflow-visible whitespace-nowrap">
        {chars.map((item, idx) => (
          <span key={idx} style={item.style} className="before:content-[attr(data-text)]" data-text={item.char} />
        ))}
      </span>
    </span>
  );
};

const GlitchTitle = ({ text }: { text: string }) => {
  const words = text.split(' ');

  return (
    <>
      {/* El lector de pantalla llegeix el text fix, no els símbols de l'animació. */}
      <span className="sr-only">{text}</span>
      <span className="inline-block select-none" aria-hidden="true">
        {words.map((word, idx) => (
          <Fragment key={idx}>
            {idx > 0 && ' '}
            <GlitchWord word={word} />
          </Fragment>
        ))}
      </span>
    </>
  );
};

// Mateix ordre que FEATURED_PHOTOS.
const PHOTO_META = [
  { tag: 'home.tags.traditions', aspect: 'aspect-[4/5]' },
  { tag: 'home.tags.nature', aspect: 'aspect-[3/2]' },
  { tag: 'home.tags.catalonia', aspect: 'aspect-[4/5]' },
  { tag: 'home.tags.travel', aspect: 'aspect-[3/2]' },
  { tag: 'home.tags.street', aspect: 'aspect-square' },
];
// Mòbil: dues columnes iguals. A partir de md: tres columnes iguals, cada una més avall.
const PHOTO_COLUMNS_SM = [[0, 3, 1], [2, 4]];
const PHOTO_COLUMNS_MD = [[0, 3], [1, 4], [2]];
const COLUMN_OFFSET_SM = ['', 'mt-12'];
const COLUMN_OFFSET_MD = ['', 'mt-16', 'mt-32'];

const NAV_LINKS = [
  { to: '/cv', label: 'home.links.cv', desc: 'home.links.cv_desc', external: false },
  { to: '/photos', label: 'home.links.photos', desc: 'home.links.photos_desc', external: false },
  { to: 'https://radiovoltrega.com/endramaliats', label: 'home.links.podcast', desc: 'home.links.podcast_desc', external: true },
];

export const HomePage = () => {
  const { t } = useTranslation();
  const thumbs = useFeaturedPhotoThumbs(FEATURED_PHOTOS);
  useDocumentTitle();

  const photo = (i: number) => {
    const p = FEATURED_PHOTOS[i];
    const tag = t(PHOTO_META[i].tag);
    const href = `/photos/${toUrlSlug(p.category)}${p.subcategory ? `/${toUrlSlug(p.subcategory)}` : ''}?photo=${encodeURIComponent(p.filename)}`;
    return (
      <Link key={p.filename} to={href} className="group block">
        <div className={`relative bg-[#161616] overflow-hidden ${PHOTO_META[i].aspect}`}>
          <img
            src={thumbs[i]}
            alt={`${tag} - ${t('common.photography_by')}`}
            className="absolute inset-0 w-full h-full object-cover opacity-80 transition-all duration-700 ease-in-out group-hover:opacity-100 group-hover:scale-105"
          />
        </div>
      </Link>
    );
  };

  return (
    <div className="min-h-screen text-[#f0f0f0] font-display flex flex-col p-6 md:px-16 md:py-12 lg:px-20 relative z-10 selection:bg-[#FFCC00] selection:text-black">
      <LanguageSwitcher className="justify-end mb-4 md:mb-6" />

      <header className="mb-8 md:mb-20 lg:mb-14">
        {/* A partir de md la mida segueix l'amplada perquè el nom càpiga en una línia (el text fa ~8.04em) */}
        <h1 className="font-sans text-6xl md:text-[length:min(8rem,calc((100vw-11rem)/8.1))] font-black tracking-tighter leading-[0.8] mb-5 md:mb-8 ml-[-0.05em]">
          <GlitchTitle text={t('home.title')} />
        </h1>
        <p className="text-base md:text-xl text-[#FFCC00]">
          <Trans
            i18nKey="home.subtitle"
            components={[
              <Link to="/cv" />,
              <Link to="/photos" />,
              <a href="https://radiovoltrega.com/endramaliats" target="_blank" rel="noopener noreferrer" />,
            ]}
          />
        </p>
      </header>

      <main className="flex-grow grid content-start grid-cols-1 lg:grid-cols-12 gap-10 md:gap-20">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
          className="max-md:contents flex flex-col gap-8 md:gap-10 lg:gap-8 lg:col-span-5"
        >
          {/* Mòbil: presentació, enllaços, fotos i p3. A partir de md: presentació, p3 i enllaços */}
          <div className="max-md:contents flex flex-col gap-5 md:gap-6">
            <p className="max-md:order-1 font-light text-[1.2rem] md:text-[1.7rem] lg:text-[1.45rem] leading-[1.25] md:leading-[1.4] text-white">
              <Trans i18nKey="home.p1" />{' '}
              <Trans i18nKey="home.p2">
                Sóc <em className="text-[#FFCC00]">enginyer informàtic</em> de professió, especialitzat en NetDevOps, monitoratge i automatització.
              </Trans>
            </p>

            <p className="max-md:order-4 text-base md:text-lg leading-relaxed md:leading-[1.75] text-[#c8c8c8]">
              <Trans i18nKey="home.p3" />
            </p>
          </div>

          <nav className="max-md:order-2 flex flex-col gap-2 md:gap-4 lg:gap-2">
            {NAV_LINKS.map(link => {
              const inner = (
                <>
                  <span className="font-light text-3xl md:text-5xl lg:text-3xl tracking-[-0.01em] transition-colors group-hover:text-[#FFCC00] group-hover:italic group-active:text-[#FFCC00]">
                    {t(link.label)}
                  </span>
                  <span className="italic text-sm text-[#aaa] transition-colors group-hover:text-[#ddd]">
                    {t(link.desc)} {link.external ? '↗︎' : '→'}
                  </span>
                </>
              );
              const cls = 'group flex flex-col md:flex-row md:flex-wrap md:items-baseline gap-x-4 gap-y-0.5 w-fit py-1 md:py-0';
              return link.external ? (
                <a key={link.label} href={link.to} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>
              ) : (
                <Link key={link.label} to={link.to} className={cls}>{inner}</Link>
              );
            })}
          </nav>
        </motion.div>

        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="max-md:order-3 lg:col-span-7"
        >
          <div className="grid grid-cols-2 gap-3 items-start md:hidden">
            {PHOTO_COLUMNS_SM.map((col, c) => (
              <div key={c} className={`flex flex-col gap-3 ${COLUMN_OFFSET_SM[c]}`}>
                {col.map(photo)}
              </div>
            ))}
          </div>
          <div className="hidden md:grid grid-cols-3 gap-4 items-start">
            {PHOTO_COLUMNS_MD.map((col, c) => (
              <div key={c} className={`flex flex-col gap-4 ${COLUMN_OFFSET_MD[c]}`}>
                {col.map(photo)}
              </div>
            ))}
          </div>
        </motion.section>
      </main>

      <Footer />
    </div>
  );
};
