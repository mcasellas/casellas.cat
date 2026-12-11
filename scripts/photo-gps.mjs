// Aplica operacions sobre src/data/photo-gps.json (coordenades de /photos/map).
// El plugin de Lightroom hi escriu un fitxer d'operacions, una per línia,
// separades per tabulador:
//   set<TAB>categoria/[subcategoria/]foto.webp<TAB>lat<TAB>lon
//   remove<TAB>categoria/[subcategoria/]foto.webp
//   keep<TAB>cat1,cat2        (treu les fotos de qualsevol altra categoria)
// Les coordenades s'arrodoneixen a 3 decimals (~100 m) perquè no quedi
// publicada l'adreça exacta (p.ex. casa).
//
// Ús: node scripts/photo-gps.mjs operacions.txt
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'photo-gps.json');
const opsFile = process.argv[2];
if (!opsFile) {
  console.error('Ús: node scripts/photo-gps.mjs operacions.txt');
  process.exit(2);
}
const data = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const round = (n) => Math.round(n * 1000) / 1000;
for (const line of fs.readFileSync(opsFile, 'utf8').split(/\r?\n/)) {
  const [op, key = '', lat, lon] = line.split('\t');
  if (op === 'keep') {
    const keep = new Set(key.split(',').map((c) => c.trim()).filter(Boolean));
    for (const k of Object.keys(data)) if (!keep.has(k.split('/')[0])) delete data[k];
    continue;
  }
  if (!key) continue;
  if (op === 'set' && Number.isFinite(+lat) && Number.isFinite(+lon)) data[key] = [round(+lat), round(+lon)];
  else if (op === 'remove') delete data[key];
}
fs.writeFileSync(OUT, JSON.stringify(Object.fromEntries(Object.entries(data).sort()), null, 1) + '\n');
