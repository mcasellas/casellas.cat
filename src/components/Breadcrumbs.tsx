import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export interface BreadcrumbItem {
  label: string;
  path: string;
}

export const Breadcrumbs = ({ items }: { items: BreadcrumbItem[] }) => {
  const { t } = useTranslation();
  return (
  <nav aria-label={t('common.breadcrumbs')} className="flex items-center flex-wrap gap-x-2 gap-y-1 text-sm lowercase">
    {items.map((item, index) => (
      <Fragment key={item.path}>
        {index > 0 && <span className="text-[#666]" aria-hidden="true">/</span>}
        <Link
          to={item.path}
          aria-current={index === items.length - 1 ? 'page' : undefined}
          className={`transition-colors hover:text-[#FFCC00] ${index === items.length - 1 ? 'text-white' : 'text-[#999]'}`}
        >
          {item.label}
        </Link>
      </Fragment>
    ))}
  </nav>
  );
};
