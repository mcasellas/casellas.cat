import React, { useState, useEffect, useRef } from 'react';
import { humanizeSlug, toUrlSlug } from '../utils/humanizeSlug';
import { albumPath, photoPath, photoSlug, resolvePhotoRoute } from '../utils/photoPath';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams, useSearchParams, Link } from 'react-router-dom';
import ExifReader from 'exifreader';
import photoKeywords from 'virtual:photo-keywords';
import { Camera, CircleDot, Clock, Info, Calendar, X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize, Minimize } from 'lucide-react';
import { Footer } from '../components/Footer';
import { PageHeader } from '../components/PageHeader';
import { AlbumCard } from '../components/AlbumCard';
import { useImageZoom } from '../hooks/useImageZoom';
import { useFullscreen } from '../hooks/useFullscreen';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import {
  usePortfolioCategoryImages,
  usePortfolioSubcategoryPreviews,
  getCategorySlugs,
  getSubcategorySlugs,
} from '../hooks/usePortfolioImages';

const PAN_STEP = 80;
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const arrowClass = 'flex absolute p-1 md:p-2 rounded-full bg-black/40 text-white/80 hover:text-white transition-colors cursor-pointer z-50 pointer-events-auto';

const ImageWithPlaceholder = ({ src, alt }: { src: string, alt: string }) => {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <span className="block relative w-full h-full bg-[#161616]">
      <img
        src={src}
        alt={alt}
        className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-in-out group-hover:scale-105 ${isLoaded ? 'opacity-80 group-hover:opacity-100' : 'opacity-0'}`}
        loading="lazy"
        onLoad={() => setIsLoaded(true)}
        onDragStart={(e) => e.preventDefault()}
      />
    </span>
  );
};

export const PhotosCategoryPage = () => {
  const { t } = useTranslation();
  const { category: categoryParam, subcategory: secondParam, photo: thirdParam } = useParams<{ category: string; subcategory?: string; photo?: string }>();
  const { category, subcategory, photo: photoParam, valid: validRoute } = resolvePhotoRoute(categoryParam, secondParam, thirdParam);
  const { images, isLoading } = usePortfolioCategoryImages(category, subcategory);
  const { previews: subcategoryPreviews, isLoading: isLoadingSubcategories } =usePortfolioSubcategoryPreviews(subcategory ? undefined : category);
  const navigate = useNavigate();
  const legacyPhoto = useSearchParams()[0].get('photo');

  const albumUrl = category ? albumPath(category, subcategory) : '';

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState(0);
  const [exifData, setExifData] = useState<any>(null);
  const { isFullscreen, isPortraitTouch, toggleFullscreen, exitFullscreen } = useFullscreen();

  // Focus del visor: en obrir va al botó de tancar; en tancar torna a la
  // miniatura de l'última foto vista. La resta de la pàgina queda inert.
  const isOpen = selectedIndex !== null;
  const closeButton = useRef<HTMLButtonElement>(null);
  const thumbButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const lastViewed = useRef<number | null>(null);
  useEffect(() => {
    if (selectedIndex !== null) lastViewed.current = selectedIndex;
  }, [selectedIndex]);
  useEffect(() => {
    if (isOpen) closeButton.current?.focus();
    else if (lastViewed.current !== null) {
      thumbButtons.current[lastViewed.current]?.focus();
      lastViewed.current = null;
    }
  }, [isOpen]);

  // Enllaços antics (?photo=<fitxer>) -> /photos/<àlbum>/<foto>.
  useEffect(() => {
    if (legacyPhoto && category) navigate(photoPath(category, subcategory, legacyPhoto), { replace: true });
  }, [legacyPhoto, category, subcategory]);

  useEffect(() => {
    if (!photoParam || images.length === 0) return;
    const index = images.findIndex((img) => photoSlug(img.filename) === photoParam || img.filename === photoParam);
    if (index !== -1) setSelectedIndex(index);
    // Foto que no existeix: es queda a l'àlbum.
    else navigate(albumUrl, { replace: true });
  }, [images, photoParam]);

  // La URL segueix la foto oberta (/photos/<àlbum>/<foto>), per poder-la enllaçar.
  // Amb replace, per no omplir l'historial en passar fotos.
  const showImage = (index: number | null) => {
    resetZoom();
    if (index === null) exitFullscreen();
    setSelectedIndex(index);
    navigate(index === null ? albumUrl : photoPath(category!, subcategory, images[index].filename), { replace: true });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedIndex === null) return;
      // Amb zoom, les fletxes desplacen la foto; sense zoom, passen de foto.
      const arrow = ARROWS[e.key];
      if (arrow) {
        e.preventDefault();
        if (panBy(arrow[0] * PAN_STEP, arrow[1] * PAN_STEP)) return;
      }
      if (e.key === 'ArrowRight') {
        nextImage();
      } else if (e.key === 'ArrowLeft') {
        prevImage();
      } else if (e.key === 'Escape') {
        if (isFullscreen) exitFullscreen();
        else closeImage();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex, images.length, isFullscreen]);

  const openImage = (index: number) => {
    showImage(index);
  };

  const closeImage = () => {
    showImage(null);
    setDirection(0);
  };

  const nextImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (selectedIndex !== null) {
      setDirection(1);
      showImage((selectedIndex + 1) % images.length);
    }
  };

  const prevImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (selectedIndex !== null) {
      setDirection(-1);
      showImage((selectedIndex - 1 + images.length) % images.length);
    }
  };

  // Imatges ja carregades (miniatures i fulls) i si són apaïsades.
  const [landscape, setLandscape] = useState<Record<string, boolean>>({});
  const recordOrientation = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    const src = e.currentTarget.getAttribute('src')!;
    setLandscape((known) => ({ ...known, [src]: naturalWidth > naturalHeight }));
  };
  const selected = selectedIndex !== null ? images[selectedIndex] : undefined;
  // Mentre la foto gran no ha carregat, el visor mostra la miniatura ampliada.
  const fullReady = !!selected && selected.full in landscape;
  const rotated = isFullscreen && isPortraitTouch && !!selected && !!(landscape[selected.full] ?? landscape[selected.thumb]);

  // L'EXIF es llegeix quan la foto ja és a la memòria cau, per no competir amb la càrrega.
  useEffect(() => {
    setExifData(null);
    if (selectedIndex === null || !fullReady) return;
    const controller = new AbortController();
    fetch(images[selectedIndex].full, { signal: controller.signal })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return res.arrayBuffer();
      })
      .then(buffer => ExifReader.load(buffer))
      .then(tags => {
        if (!controller.signal.aborted) setExifData(tags || {});
      })
      .catch(e => {
        if (controller.signal.aborted) return;
        console.error("Failed to parse EXIF:", e);
        setExifData({});
      });
    return () => controller.abort();
  }, [selectedIndex, images, fullReady]);

  const { zoom, viewportRef, imageRef, imageStyle, gestureHandlers, toggleZoom, panBy, resetZoom } = useImageZoom({
    rotated,
    onSwipe: (step) => (step > 0 ? nextImage() : prevImage()),
    // En pantalla completa un toc als marges no ha de tancar la foto.
    onBackdropClick: () => {
      if (!isFullscreen) closeImage();
    },
  });

  // El visor canvia de mida: el desplaçament anterior ja no és vàlid.
  useEffect(() => {
    resetZoom();
  }, [isFullscreen, rotated, resetZoom]);

  const renderExifValues = () => {
    if (!exifData || Object.keys(exifData).length === 0) return null;

    const items = [];
    const model = exifData.Model?.description || exifData.Make?.description;
    let fNumber = exifData.FNumber?.description;
    if (fNumber && !fNumber.toString().toLowerCase().startsWith('f/')) {
      fNumber = `f/${fNumber}`;
    }
    const exposureTime = exifData.ExposureTime?.description;
    const iso = exifData.ISOSpeedRatings?.description || exifData.ISO?.description;
    const dateDescription = exifData.DateTimeOriginal?.description || exifData.DateTime?.description || exifData.DateTimeDigitized?.description;
    const year = dateDescription ? dateDescription.toString().split(/[:\s]/)[0] : undefined;

    if (model) items.push({ icon: <Camera size={16} strokeWidth={1.5} />, value: model });
    if (fNumber) items.push({ icon: <CircleDot size={16} strokeWidth={1.5} />, value: fNumber });
    if (exposureTime) items.push({ icon: <Clock size={16} strokeWidth={1.5} />, value: `${exposureTime}s` });
    if (iso) items.push({ icon: <Info size={16} strokeWidth={1.5} />, value: `ISO ${iso}` });
    if (year && /^\d{4}$/.test(year)) items.push({ icon: <Calendar size={16} strokeWidth={1.5} />, value: year });

    if (items.length === 0) return null;

    return (
      <div className="flex flex-wrap justify-center items-center gap-x-6 gap-y-2 text-base md:text-lg text-[#ddd]">
        {items.map((item, i) => (
          <span key={i} className="flex items-center gap-2">
            <span className="text-[#aaa]">{item.icon}</span>
            {item.value}
          </span>
        ))}
      </div>
    );
  };

  const categoryLabel = category ? t(`photos.categories.${category}`, { defaultValue: humanizeSlug(category) }) : '';
  const subcategoryLabel = subcategory
    ? t(`photos.subcategories.${category}.${subcategory}`, { defaultValue: humanizeSlug(subcategory) })
    : '';

  useDocumentTitle(
    `${subcategoryLabel || categoryLabel} · ${t('home.links.photos')}`,
    t('seo.descriptions.album', { album: subcategoryLabel || categoryLabel }),
  );

  if (!validRoute) {
    return <Navigate to="/photos" replace />;
  }

  // Àlbums veïns: subcategories germanes dins d'una subcategoria; si no, les categories.
  // En cercle: l'anterior del primer és l'últim i el següent de l'últim és el primer.
  const siblingSlugs = subcategory ? getSubcategorySlugs(category!) : getCategorySlugs();
  const currentSlug = subcategory ?? category!;
  const currentPos = siblingSlugs.indexOf(currentSlug);
  const neighbour = (offset: number) => {
    const slug = siblingSlugs[(currentPos + offset + siblingSlugs.length) % siblingSlugs.length];
    return {
      label: subcategory
        ? t(`photos.subcategories.${category}.${slug}`, { defaultValue: humanizeSlug(slug) })
        : t(`photos.categories.${slug}`, { defaultValue: humanizeSlug(slug) }),
      to: subcategory ? `/photos/${toUrlSlug(category!)}/${toUrlSlug(slug)}` : `/photos/${toUrlSlug(slug)}`,
    };
  };
  const albumLinks = siblingSlugs.length > 1 && currentPos !== -1 ? { prev: neighbour(-1), next: neighbour(1) } : null;

  // Text alternatiu: posició a l'àlbum i, si en té, les paraules clau de la foto.
  const photoLabel = (index: number) => {
    const label = t('photos.photo_alt', { index: index + 1, total: images.length, album: subcategoryLabel || categoryLabel });
    const keywords = photoKeywords[[category, subcategory, images[index].filename].filter(Boolean).join('/')];
    return keywords ? `${label}: ${keywords}` : label;
  };

  return (
    <div className="min-h-screen text-[#f0f0f0] font-display flex flex-col p-6 md:px-16 md:py-12 lg:px-20 relative z-10 selection:bg-[#FFCC00] selection:text-black">
      <div className="flex-grow flex flex-col" inert={isOpen}>
      <PageHeader
        breadcrumbs={[
          { label: t('breadcrumb.home'), path: '/' },
          { label: t('breadcrumb.photos'), path: '/photos' },
          { label: categoryLabel, path: `/photos/${toUrlSlug(category!)}` },
          ...(subcategory ? [{ label: subcategoryLabel, path: `/photos/${toUrlSlug(category!)}/${toUrlSlug(subcategory)}` }] : []),
        ]}
        subtitle={subcategory ? subcategoryLabel : categoryLabel}
      />

      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="flex-grow space-y-12 md:space-y-16"
      >
        {!subcategory && subcategoryPreviews.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 md:gap-x-4 gap-y-8">
            {subcategoryPreviews.map((preview) => (
              <Link key={preview.slug} to={`/photos/${toUrlSlug(category!)}/${toUrlSlug(preview.slug)}`} className="block">
                <AlbumCard
                  thumb={preview.thumb}
                  label={t(`photos.subcategories.${category}.${preview.slug}`, { defaultValue: humanizeSlug(preview.slug) })}
                  count={preview.count}
                  aspect="aspect-square"
                />
              </Link>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-3">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="bg-[#161616] aspect-square" />
            ))}
          </div>
        ) : images.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-3">
            {images.map((img, index) => (
              <button
                type="button"
                key={index}
                ref={(element) => { thumbButtons.current[index] = element; }}
                onClick={() => openImage(index)}
                onContextMenu={(e) => e.preventDefault()}
                className="block aspect-square relative group cursor-pointer select-none overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFCC00]"
              >
                <ImageWithPlaceholder src={img.thumb} alt={photoLabel(index)} />
                <span className="absolute inset-0 z-10" onContextMenu={(e) => e.preventDefault()}></span>
              </button>
            ))}
          </div>
        ) : !isLoadingSubcategories && subcategoryPreviews.length === 0 ? (
          <p className="py-20 text-center italic text-[#999]">{t('photos.not_found')}</p>
        ) : null}

        {albumLinks && !isLoading && (
          <nav aria-label={t('photos.neighbour_albums')} className="grid grid-cols-2 gap-4 border-t border-[#262626] pt-6">
            {([['prev', albumLinks.prev, '←', t('photos.previous_album'), ''], ['next', albumLinks.next, '→', t('photos.next_album'), 'text-right']] as const).map(([key, link, arrow, caption, align]) => (
              <Link key={key} to={link.to} className={`group block ${align}`}>
                <span className="block text-xs text-[#999]">{key === 'prev' ? `${arrow} ${caption}` : `${caption} ${arrow}`}</span>
                <span className="block font-light text-2xl md:text-3xl text-white transition-colors group-hover:text-[#FFCC00] group-hover:italic group-active:text-[#FFCC00]">
                  {link.label}
                </span>
              </Link>
            ))}
          </nav>
        )}
      </motion.main>

      <Footer showUsageNotice tight={!!albumLinks} />
      </div>

      <AnimatePresence>
        {selectedIndex !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t('photos.viewer')}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`fixed inset-0 z-50 flex items-center justify-center touch-none ${isFullscreen ? 'bg-black' : 'bg-black/95 p-4 md:p-8'}`}
            onClick={closeImage}
          >
            <p className="sr-only" aria-live="polite">{photoLabel(selectedIndex)}</p>
            <button
              ref={closeButton}
              aria-label={t('photos.close')}
              title={t('photos.close')}
              className="absolute top-4 right-4 md:top-6 md:right-6 text-white/60 hover:text-white transition-colors p-2 z-50 cursor-pointer"
              onClick={closeImage}
            >
              <X size={26} strokeWidth={1.25} />
            </button>
            <button
              className="absolute top-4 right-16 md:top-6 md:right-20 text-white/60 hover:text-white transition-colors p-2 z-50 cursor-pointer"
              aria-label={t(zoom > 1 ? 'photos.zoom_out' : 'photos.zoom_in')}
              title={t(zoom > 1 ? 'photos.zoom_out' : 'photos.zoom_in')}
              onClick={(e) => {
                e.stopPropagation();
                toggleZoom();
              }}
            >
              {zoom > 1 ? <ZoomOut size={26} strokeWidth={1.25} /> : <ZoomIn size={26} strokeWidth={1.25} />}
            </button>
            <button
              className="absolute top-4 right-28 md:top-6 md:right-34 text-white/60 hover:text-white transition-colors p-2 z-50 cursor-pointer"
              aria-label={t(isFullscreen ? 'photos.exit_fullscreen' : 'photos.fullscreen')}
              title={t(isFullscreen ? 'photos.exit_fullscreen' : 'photos.fullscreen')}
              onClick={(e) => {
                e.stopPropagation();
                toggleFullscreen();
              }}
            >
              {isFullscreen ? <Minimize size={26} strokeWidth={1.25} /> : <Maximize size={26} strokeWidth={1.25} />}
            </button>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex flex-col items-center justify-center pointer-events-none w-full h-full"
            >
              {/* Primer la foto actual; les del costat, quan ja ha carregat.
                  Els elements es reaprofiten: en canviar el src es cancel·la la càrrega anterior. */}
              <div className="hidden">
                <img src={images[selectedIndex].full} alt="" onLoad={recordOrientation} />
                <img src={fullReady ? images[(selectedIndex + 1) % images.length].full : undefined} alt="" onLoad={recordOrientation} />
                <img src={fullReady ? images[(selectedIndex - 1 + images.length) % images.length].full : undefined} alt="" onLoad={recordOrientation} />
              </div>

              {/* Amb el visor girat, les fletxes van a dalt i a baix, seguint la foto. */}
              <button
                aria-label={t('photos.previous')}
                title={t('photos.previous')}
                className={`${arrowClass} ${rotated ? 'top-4 left-1/2 -translate-x-1/2 rotate-90' : 'left-1 md:left-4 top-1/2 -translate-y-1/2'}`}
                onClick={prevImage}
              >
                <ChevronLeft size={40} strokeWidth={1} />
              </button>

              <div
                ref={viewportRef}
                className={`flex items-center justify-center select-none pointer-events-auto overflow-hidden touch-none ${
                  rotated
                    ? 'absolute left-1/2 top-1/2 w-[100dvh] h-[100dvw] shrink-0 -translate-x-1/2 -translate-y-1/2 rotate-90'
                    : isFullscreen
                      ? 'relative w-full h-full'
                      : 'relative w-full h-[60vh] md:h-[80vh] px-4 md:px-0'
                }`}
                onContextMenu={(e) => e.preventDefault()}
                {...gestureHandlers}
              >
                <AnimatePresence initial={false} custom={direction}>
                  <motion.div
                    key={selectedIndex}
                    custom={direction}
                    variants={{
                      enter: (direction: number) => ({
                        x: direction > 0 ? '100%' : '-100%',
                        opacity: 0,
                        scale: 0.9
                      }),
                      center: {
                        zIndex: 1,
                        x: 0,
                        opacity: 1,
                        scale: 1
                      },
                      exit: (direction: number) => ({
                        zIndex: 0,
                        x: direction < 0 ? '100%' : '-100%',
                        opacity: 0,
                        scale: 0.9
                      })
                    }}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{
                      x: { type: "spring", stiffness: 300, damping: 30 },
                      opacity: { duration: 0.2 },
                      scale: { duration: 0.2 }
                    }}
                    className="absolute inset-0 flex items-center justify-center will-change-transform [backface-visibility:hidden]"
                  >
                    {/* La miniatura es queda de fons fins que la foto gran és llesta:
                        així la imatge no canvia de mida ni de src enmig de l'animació. */}
                    {!fullReady && (
                      <img
                        src={images[selectedIndex].thumb}
                        alt=""
                        draggable={false}
                        onLoad={recordOrientation}
                        className="absolute inset-0 w-full h-full object-contain select-none"
                      />
                    )}
                    <img
                      ref={imageRef}
                      src={images[selectedIndex].full}
                      alt={photoLabel(selectedIndex)}
                      onLoad={recordOrientation}
                      draggable={false}
                      onDragStart={(e) => e.preventDefault()}
                      className={`max-w-full max-h-full object-contain select-none ${fullReady ? '' : 'opacity-0'}`}
                      style={imageStyle}
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              <button
                aria-label={t('photos.next')}
                title={t('photos.next')}
                className={`${arrowClass} ${rotated ? 'bottom-4 left-1/2 -translate-x-1/2 rotate-90' : 'right-1 md:right-4 top-1/2 -translate-y-1/2'}`}
                onClick={nextImage}
              >
                <ChevronRight size={40} strokeWidth={1} />
              </button>

              {!isFullscreen && (
                <div className="mt-6 w-full flex justify-center px-4 pointer-events-auto" onClick={(e) => e.stopPropagation()}>
                  {renderExifValues()}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
