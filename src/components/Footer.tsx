import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

const SOCIALS = [
  { name: 'instagram', href: 'https://www.instagram.com/marc.casellas' },
  { name: 'linkedin', href: 'https://linkedin.com/in/casellas98' },
  { name: 'github', href: 'https://github.com/mcasellas' },
  { name: 'x', href: 'https://twitter.com/casellas98' },
];

export const Footer = ({ showUsageNotice }: { showUsageNotice?: boolean } = {}) => {
  const { t } = useTranslation();

  return (
    <footer className="mt-20 md:mt-28 flex flex-col md:flex-row md:justify-between md:items-end gap-4 text-sm text-[#999]">
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {SOCIALS.map(s => (
          <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" className="hover:text-[#FFCC00] active:text-[#FFCC00] transition-colors">
            {s.name}
          </a>
        ))}
      </div>
      <div className="flex flex-col md:items-end gap-1">
        {showUsageNotice && <span className="italic">{t('photos.usage_notice')}</span>}
        <span>
          casellas.cat · {new Date().getFullYear()} ·{' '}
          <Link to="/legal" className="hover:text-[#FFCC00] transition-colors">{t('legal.link')}</Link>
        </span>
      </div>
    </footer>
  );
};
