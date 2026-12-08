import { useTranslation } from 'react-i18next';
import { setLanguage } from '../i18n';

export const LanguageSwitcher = ({ className = '' }: { className?: string }) => {
  const { i18n } = useTranslation();
  const isCa = i18n.language.startsWith('ca');
  const btn = (active: boolean) =>
    `cursor-pointer px-2 py-2 transition-colors ${active ? 'text-white' : 'text-[#999] hover:text-white'}`;

  return (
    <div className={`flex items-center text-sm -mr-2 ${className}`}>
      <button onClick={() => setLanguage('ca')} className={btn(isCa)}>ca</button>
      <span className="text-[#666]">/</span>
      <button onClick={() => setLanguage('en')} className={btn(!isCa)}>en</button>
    </div>
  );
};
