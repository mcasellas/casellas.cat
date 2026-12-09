import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

const SOCIALS = [
  { name: 'instagram', href: 'https://www.instagram.com/marc.casellas' },
  { name: 'linkedin', href: 'https://linkedin.com/in/casellas98' },
  { name: 'github', href: 'https://github.com/mcasellas' },
  { name: 'x', href: 'https://twitter.com/casellas98' },
];

export const Footer = ({ showUsageNotice, tight }: { showUsageNotice?: boolean; tight?: boolean } = {}) => {
  const { t } = useTranslation();

  return (
    <footer className={`${tight ? 'mt-10 md:mt-14' : 'mt-20 md:mt-28'} border-t border-[#262626] pt-9 flex flex-col items-start gap-5 text-sm text-[#999]`}>
      <span className="font-sans font-black text-2xl tracking-tighter text-[#f0f0f0]">casellas.cat</span>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {SOCIALS.map(s => (
          <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" className="hover:text-[#FFCC00] active:text-[#FFCC00] transition-colors">
            {s.name}
          </a>
        ))}
      </div>
      {showUsageNotice && <span className="italic">{t('photos.usage_notice')}</span>}
      <div className="flex items-baseline gap-6 text-xs text-[#999]">
        <span>{new Date().getFullYear()}</span>
        <Link to="/legal" className="hover:text-[#FFCC00] active:text-[#FFCC00] transition-colors">
          {t('legal.link')}
        </Link>
      </div>
    </footer>
  );
};
