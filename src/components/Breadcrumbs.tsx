import { Fragment } from 'react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  path: string;
}

export const Breadcrumbs = ({ items }: { items: BreadcrumbItem[] }) => (
  <nav className="flex items-center flex-wrap gap-x-2 gap-y-1 text-sm lowercase">
    {items.map((item, index) => (
      <Fragment key={item.path}>
        {index > 0 && <span className="text-[#666]">/</span>}
        <Link
          to={item.path}
          className={`transition-colors hover:text-[#FFCC00] ${index === items.length - 1 ? 'text-white' : 'text-[#999]'}`}
        >
          {item.label}
        </Link>
      </Fragment>
    ))}
  </nav>
);
