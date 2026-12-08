import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Breadcrumbs, BreadcrumbItem } from './Breadcrumbs';
import { LanguageSwitcher } from './LanguageSwitcher';

// Capçalera de les pàgines interiors: molles de pa i idioma a dalt, el nom
// (més petit que a la home, sense glitch) i el nom de la pàgina en groc.
export const PageHeader = ({ breadcrumbs, subtitle }: { breadcrumbs: BreadcrumbItem[]; subtitle: string }) => {
  const { t } = useTranslation();
  return (
    <header className="mb-10 md:mb-14">
      <div className="flex justify-between items-center gap-4 mb-6 md:mb-8">
        <Breadcrumbs items={breadcrumbs} />
        <LanguageSwitcher />
      </div>
      <h1 className="font-sans text-5xl md:text-7xl lg:text-8xl font-black tracking-tighter leading-[0.8] mb-4 ml-[-0.05em]">
        <Link to="/">{t('home.title')}</Link>
      </h1>
      <p className="text-base md:text-xl text-[#FFCC00] lowercase">{subtitle}</p>
    </header>
  );
};
