import { getCategorySlugs, getSubcategorySlugs } from '../hooks/usePortfolioImages';
import { fromUrlSlug, toUrlSlug } from './humanizeSlug';

// Les fotos s'enllacen com /photos/<categoria>[/<subcategoria>]/<foto>, amb la
// foto sense extensió (p. ex. /photos/natura/MC211032). El segon segment pot
// ser una subcategoria o una foto: es decideix mirant les subcategories reals.

export const photoSlug = (filename: string): string => filename.replace(/\.[^.]+$/, '');

export interface PhotoRoute {
  category?: string;
  subcategory?: string;
  /** Foto demanada a la URL, sense extensió. */
  photo?: string;
  /** Falta l'àlbum o hi ha segments que no corresponen a res. */
  valid: boolean;
}

export const resolvePhotoRoute = (categoryParam?: string, second?: string, third?: string): PhotoRoute => {
  const category = fromUrlSlug(categoryParam, getCategorySlugs());
  const subcategory = category ? fromUrlSlug(second, getSubcategorySlugs(category)) : undefined;
  const photo = subcategory ? third : third === undefined ? second : undefined;
  const valid = !!category && (second === undefined || !!subcategory || third === undefined);
  return { category, subcategory, photo, valid };
};

export const albumPath = (category: string, subcategory?: string): string =>
  `/photos/${toUrlSlug(category)}${subcategory ? `/${toUrlSlug(subcategory)}` : ''}`;

export const photoPath = (category: string, subcategory: string | undefined, filename: string): string =>
  `${albumPath(category, subcategory)}/${encodeURIComponent(photoSlug(filename))}`;

// Clau de la ruta: passar d'una foto a una altra dins del mateix àlbum no ha de
// tornar a muntar la pàgina (ni repetir-ne l'animació).
export const routeKey = (pathname: string): string => {
  const [, section, category, second, third] = pathname.split('/');
  if (section !== 'photos' || !category || category === 'map') return pathname;
  const route = resolvePhotoRoute(decodeURIComponent(category), second && decodeURIComponent(second), third && decodeURIComponent(third));
  return route.valid ? albumPath(route.category!, route.subcategory) : pathname;
};
