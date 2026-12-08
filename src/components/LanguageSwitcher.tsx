import { useTranslation } from 'react-i18next';
import { setLanguage } from '../i18n';

export const LanguageSwitcher = ({ className = '' }: { className?: string }) => {
  const { i18n } = useTranslation();
  const isCa = i18n.language.startsWith('ca');
  const btn = (active: boolean) =>
    `cursor-pointer px-2 py-2 transition-colors ${active ? 'text-white underline underline-offset-4' : 'text-[#999] hover:text-white'}`;

  return (
    <div className={`flex items-center text-sm -mr-2 ${className}`}>
      <button onClick={() => setLanguage('ca')} className={btn(isCa)} lang="ca" aria-label="ca, català" aria-pressed={isCa}>ca</button>
      <span className="text-[#666]" aria-hidden="true">/</span>
      <button onClick={() => setLanguage('en')} className={btn(!isCa)} lang="en" aria-label="en, English" aria-pressed={!isCa}>en</button>
    </div>
  );
};
