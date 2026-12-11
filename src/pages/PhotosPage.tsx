import { Fragment } from 'react';
import { motion } from 'motion/react';
import { humanizeSlug, toUrlSlug } from '../utils/humanizeSlug';
import { photoPath } from '../utils/photoPath';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { PageHeader } from '../components/PageHeader';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { AlbumCard, AlbumCardSkeleton } from '../components/AlbumCard';
import { usePortfolioCategoryPreviews, useRecentPhotos } from '../hooks/usePortfolioImages';

export const PhotosPage = () => {
  const { t, i18n } = useTranslation();
  const recent = useRecentPhotos(6);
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
        <Link to="/photos/map" className="col-span-full text-sm lowercase text-[#999] transition-colors hover:text-[#FFCC00]">
          {t('photos.map')} →
        </Link>
        {recent.length > 0 && (
          <section className="col-span-full mt-4 md:mt-6" aria-labelledby="recent-photos">
            <h2 id="recent-photos" className="mb-3 font-light text-2xl md:text-3xl text-white">
              {t('photos.recent')}
            </h2>
            <ul className="grid grid-cols-3 lg:grid-cols-6 gap-2 md:gap-4">
              {recent.map((photo) => {
                const month = new Date(`${photo.date}T12:00:00`).toLocaleDateString(i18n.language, { month: 'short', year: 'numeric' });
                return (
                  <li key={`${photo.category}/${photo.subcategory ?? ''}/${photo.filename}`}>
                    <Link to={photoPath(photo.category, photo.subcategory, photo.filename)} className="group block">
                      <div className="relative aspect-square bg-[#161616] overflow-hidden">
                        <img
                          src={photo.thumb}
                          alt=""
                          loading="lazy"
                          className="absolute inset-0 w-full h-full object-cover opacity-80 transition-all duration-700 ease-in-out group-hover:opacity-100 group-hover:scale-105"
                        />
                      </div>
                      <time dateTime={photo.date} className="mt-1 block text-xs text-[#aaa] tabular-nums">{month}</time>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </motion.main>

      <Footer showUsageNotice />
    </div>
  );
};
