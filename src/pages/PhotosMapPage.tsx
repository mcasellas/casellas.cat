import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Footer } from '../components/Footer';
import { PageHeader } from '../components/PageHeader';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { photoPath } from '../utils/photoPath';
import { resolveThumb } from '../hooks/usePortfolioImages';
import gpsData from '../data/photo-gps.json';

interface GeoPhoto {
  lat: number;
  lon: number;
  category: string;
  subcategory?: string;
  filename: string;
}

// "categoria[/subcategoria]/foto.webp" -> [lat, lon]
const PHOTOS: GeoPhoto[] = Object.entries(gpsData as Record<string, number[]>).map(([key, [lat, lon]]) => {
  const parts = key.split('/');
  return { lat, lon, category: parts[0], subcategory: parts.length > 2 ? parts[1] : undefined, filename: parts[parts.length - 1] };
});

const CELL = 64; // mida (px) de la cel·la d'agrupació; com més petita, més detall
const MAX_ZOOM = 18;

const keyOf = (p: GeoPhoto) => `${p.category}/${p.subcategory ?? ''}/${p.filename}`;
const hrefOf = (p: GeoPhoto) => photoPath(p.category, p.subcategory, p.filename);
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Miniatures de les fotos del mapa (url per clau); es carreguen totes d'entrada.
const useThumbs = () => {
  const [thumbs, setThumbs] = useState<Map<string, string>>(new Map());
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      PHOTOS.map(async (p) => [keyOf(p), await (resolveThumb(p.category, p.filename, p.subcategory) ?? Promise.resolve(''))] as const),
    ).then((entries) => {
      if (!cancelled) setThumbs(new Map(entries.filter(([, url]) => url)));
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return thumbs;
};

const thumbLink = (p: GeoPhoto, thumbs: Map<string, string>) =>
  `<a class="map-thumb" href="${esc(hrefOf(p))}" data-spa><img src="${esc(thumbs.get(keyOf(p)) ?? '')}" alt="" loading="lazy" /></a>`;

interface Cluster { photos: GeoPhoto[]; lat: number; lon: number }

// Agrupa les fotos per cel·les de píxels al zoom actual: en apropar-se, les
// cel·les cobreixen menys terreny i els grups es van desfent.
const cluster = (map: L.Map): Cluster[] => {
  const zoom = map.getZoom();
  const cells = new Map<string, GeoPhoto[]>();
  for (const p of PHOTOS) {
    const pt = map.project([p.lat, p.lon], zoom);
    const k = `${Math.floor(pt.x / CELL)}:${Math.floor(pt.y / CELL)}`;
    const list = cells.get(k);
    if (list) list.push(p);
    else cells.set(k, [p]);
  }
  return [...cells.values()].map((photos) => ({
    photos,
    lat: photos.reduce((s, p) => s + p.lat, 0) / photos.length,
    lon: photos.reduce((s, p) => s + p.lon, 0) / photos.length,
  }));
};

export const PhotosMapPage = () => {
  const { t } = useTranslation();
  const el = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const thumbs = useThumbs();
  const thumbsRef = useRef(thumbs);
  const renderRef = useRef<() => void>(undefined);

  // En arribar les miniatures es redibuixen els marcadors (sense tocar la vista).
  useEffect(() => {
    thumbsRef.current = thumbs;
    renderRef.current?.();
  }, [thumbs]);
  useDocumentTitle(`${t('photos.map')} · ${t('home.links.photos')}`, t('seo.descriptions.map'));
  const hasPhotos = useMemo(() => PHOTOS.length > 0, []);

  useEffect(() => {
    if (!el.current || !hasPhotos) return;
    const map = L.map(el.current, { worldCopyJump: true, minZoom: 2, maxZoom: MAX_ZOOM, zoomSnap: 0.5 });
    // Esri Dark Gray Canvas (fons + etiquetes a part): fosc i minimalista, sense clau.
    const esri = (layer: string) =>
      `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${layer}/MapServer/tile/{z}/{y}/{x}`;
    L.tileLayer(esri('World_Dark_Gray_Base'), {
      maxZoom: MAX_ZOOM,
      maxNativeZoom: 16,
      attribution: '&copy; Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    L.tileLayer(esri('World_Dark_Gray_Reference'), { maxZoom: MAX_ZOOM, maxNativeZoom: 16 }).addTo(map);
    map.fitBounds(L.latLngBounds(PHOTOS.map((p) => [p.lat, p.lon] as [number, number])), { padding: [60, 60], maxZoom: 12 });

    const layer = L.layerGroup().addTo(map);
    const render = () => {
      const thumbs = thumbsRef.current;
      layer.clearLayers();
      for (const c of cluster(map)) {
        const n = c.photos.length;
        const first = c.photos[0];
        const firstThumb = thumbs.get(keyOf(first));
        let marker: L.Marker;
        if (n === 1) {
          // Foto sola: el marcador és la mateixa miniatura; clic = obre la foto.
          const size = 52;
          marker = L.marker([c.lat, c.lon], {
            icon: L.divIcon({
              className: '',
              html: `<div class="map-photo" style="width:${size}px;height:${size}px">${firstThumb ? `<img src="${esc(firstThumb)}" alt="" />` : ''}</div>`,
              iconSize: [size, size],
            }),
            keyboard: true,
            title: first.filename,
          });
          marker.on('click', () => navigate(hrefOf(first)));
        } else {
          const size = Math.round(30 + Math.min(Math.sqrt(n) * 7, 40));
          marker = L.marker([c.lat, c.lon], {
            icon: L.divIcon({
              className: '',
              html: `<div class="map-bubble" style="width:${size}px;height:${size}px">${n}</div>`,
              iconSize: [size, size],
            }),
            keyboard: true,
            title: String(n),
          });
          // Previsualització en passar-hi per sobre: les primeres miniatures.
          const preview = c.photos
            .slice(0, 4)
            .map((p) => thumbs.get(keyOf(p)))
            .filter(Boolean)
            .map((url) => `<img src="${esc(url!)}" alt="" />`)
            .join('');
          if (preview) marker.bindTooltip(`<div class="map-preview">${preview}</div>`, { direction: 'top', offset: [0, -size / 2], className: 'map-tip' });
          marker.on('click', () => {
            const bounds = L.latLngBounds(c.photos.map((p) => [p.lat, p.lon] as [number, number]));
            const sameSpot = bounds.getSouthWest().equals(bounds.getNorthEast(), 1e-5);
            if (!sameSpot && map.getZoom() < MAX_ZOOM) {
              map.flyToBounds(bounds, { padding: [80, 80], maxZoom: MAX_ZOOM, duration: 0.6 });
              return;
            }
            // Totes al mateix punt: graella de miniatures, cadascuna amb el seu enllaç.
            marker.closeTooltip();
            const html = `<div class="map-grid">${c.photos.map((p) => thumbLink(p, thumbs)).join('')}</div>`;
            L.popup({ closeButton: false, className: 'map-popup', maxWidth: 320 }).setLatLng([c.lat, c.lon]).setContent(html).openOn(map);
          });
        }
        marker.addTo(layer);
      }
    };
    renderRef.current = render;
    map.on('zoomend', render);
    render();
    // Enllaços dels popups: navegació dins de l'app, sense recarregar la pàgina.
    const container = el.current;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a[data-spa]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      navigate(a.getAttribute('href')!);
    };
    container.addEventListener('click', onClick);
    return () => {
      container.removeEventListener('click', onClick);
      renderRef.current = undefined;
      map.remove();
    };
  }, [hasPhotos, navigate]);

  return (
    <div className="min-h-screen text-[#f0f0f0] font-display flex flex-col p-6 md:px-16 md:py-12 lg:px-20 relative z-10 selection:bg-[#FFCC00] selection:text-black">
      <PageHeader
        breadcrumbs={[
          { label: t('breadcrumb.home'), path: '/' },
          { label: t('breadcrumb.photos'), path: '/photos' },
          { label: t('photos.map'), path: '/photos/map' },
        ]}
        subtitle={t('photos.map_title')}
      />
      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} className="flex-grow flex flex-col">
        {hasPhotos ? (
          <div ref={el} className="w-full h-[70vh] min-h-[420px] bg-[#0e0e0e] border border-white/10" />
        ) : (
          <p className="py-20 text-center italic text-[#999]">{t('photos.map_empty')}</p>
        )}
      </motion.main>
      <Footer showUsageNotice />
    </div>
  );
};
