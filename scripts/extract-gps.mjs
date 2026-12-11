// Genera src/data/photo-gps.json (coordenades de les fotos, per a /photos/map)
// a partir de fitxers amb GPS a l'EXIF: p.ex. una exportació de Lightroom amb
// "Include: Location info", NO les fotos publicades (se'n treu el GPS).
//
// Ús: node scripts/extract-gps.mjs <carpeta>/<categoria>[/<subcategoria>]/foto.jpg ...
//   o: node scripts/extract-gps.mjs <carpeta-arrel>   (amb subcarpetes categoria[/subcategoria])
// Es fusiona amb el JSON existent. Les coordenades s'arrodoneixen a 3 decimals
// (~100 m) perquè no quedi l'adreça exacta (p.ex. casa) publicada.
import fs from 'node:fs';
import path from 'node:path';
import ExifReader from 'exifreader';

const OUT = path.resolve('src/data/photo-gps.json');
const root = path.resolve(process.argv[2] ?? '');
if (!process.argv[2] || !fs.existsSync(root)) {
  console.error('Ús: node scripts/extract-gps.mjs <carpeta-arrel>');
  process.exit(2);
}
const data = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
let added = 0;
for (const rel of fs.readdirSync(root, { recursive: true, encoding: 'utf8' })) {
  if (!/\.(jpe?g|png|webp|tiff?)$/i.test(rel)) continue;
  const { gps } = ExifReader.load(fs.readFileSync(path.join(root, rel)), { expanded: true });
  if (!gps?.Latitude || !gps?.Longitude) continue;
  const parts = rel.split(path.sep);
  const stem = parts.pop().replace(/\.[^.]+$/, '').replace(/^[_-]+/, '');
  if (!parts.length) continue;
  const key = `${[...parts].join('/')}/${stem}.webp`;
  data[key] = [Number(gps.Latitude.toFixed(3)), Number(gps.Longitude.toFixed(3))];
  added++;
}
fs.writeFileSync(OUT, JSON.stringify(Object.fromEntries(Object.entries(data).sort()), null, 1) + '\n');
console.log(`${added} fotos amb GPS afegides (${Object.keys(data).length} en total).`);
