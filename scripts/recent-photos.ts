// Plugin de Vite: ordena les fotos per data de captura (EXIF DateTimeOriginal)
// i exposa les més recents com a mòdul 'virtual:recent-photos'.
import fs from 'node:fs';
import path from 'node:path';
import ExifReader from 'exifreader';
import type { Plugin } from 'vite';

const ID = 'virtual:recent-photos';
const portfolioDir = path.resolve('src/images/portfolio');
const LIMIT = 12;

// "2026:07:30 22:34:53" -> "2026-07-30" (només la data, sense zona horària).
const toIsoDate = (exifDate?: string) => {
  const m = exifDate?.match(/^(\d{4}):(\d{2}):(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : undefined;
};

const readRecent = async () => {
  const photos: { category: string; subcategory?: string; filename: string; date: string }[] = [];
  const files = fs.readdirSync(portfolioDir, { recursive: true, encoding: 'utf8' });
  for (const file of files) {
    const parts = file.split(path.sep);
    if (parts[1] !== 'fulls' || !/\.(jpe?g|png|webp)$/i.test(file)) continue;
    const tags: any = await ExifReader.load(fs.readFileSync(path.join(portfolioDir, file)));
    const date = toIsoDate(tags.DateTimeOriginal?.description ?? tags.DateTimeDigitized?.description);
    if (!date) continue;
    const rest = parts.slice(2);
    photos.push({
      category: parts[0],
      subcategory: rest.length > 1 ? rest[0] : undefined,
      filename: rest[rest.length - 1],
      date,
    });
  }
  return photos.sort((a, b) => b.date.localeCompare(a.date) || a.filename.localeCompare(b.filename)).slice(0, LIMIT);
};

export const recentPhotos = (): Plugin => ({
  name: 'recent-photos',
  resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
  async load(id) {
    if (id === `\0${ID}`) return `export default ${JSON.stringify(await readRecent())};`;
  },
});
