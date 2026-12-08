import { Fragment } from 'react';
import { motion } from 'motion/react';
import { humanizeSlug, toUrlSlug } from '../utils/humanizeSlug';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { PageHeader } from '../components/PageHeader';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { AlbumCard, AlbumCardSkeleton } from '../components/AlbumCard';
import { usePortfolioCategoryPreviews } from '../hooks/usePortfolioImages';

export const PhotosPage = () => {
  const { t } = useTranslation();
  const { previews, isLoading } = usePortfolioCategoryPreviews();
  useDocumentTitle(t('home.links.photos'), t('seo.descriptions.photos'));

  return (
    <div className="min-h-screen text-[#f0f0f0] font-display flex flex-col p-6 md:px-16 md:py-12 lg:px-20 relative z-10 selection:bg-[#FFCC00] selection:text-black">
      <PageHeader
        breadcrumbs={[
          { label: t('breadcrumb.home'), path: '/' },
          { label: t('breadcrumb.photos'), path: '/photos' },
        ]}
        subtitle={t('photos.title')}
      />

      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="flex-grow grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-8 md:gap-y-10 content-start"
      >
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => <Fragment key={i}><AlbumCardSkeleton aspect="aspect-[4/3]" /></Fragment>)
        ) : previews.length > 0 ? (
          previews.map(preview => (
            <Link key={preview.slug} to={`/photos/${toUrlSlug(preview.slug)}`} className="block">
              <AlbumCard
                thumb={preview.thumb}
                label={t(`photos.categories.${preview.slug}`, { defaultValue: humanizeSlug(preview.slug) })}
                count={preview.count}
                aspect="aspect-[4/3]"
              />
            </Link>
          ))
        ) : (
          <p className="col-span-full py-20 text-center italic text-[#999]">{t('photos.not_found')}</p>
        )}
      </motion.main>

      <Footer showUsageNotice />
    </div>
  );
};
