// Redueix les metadades incrustades en WebP al mínim imprescindible, sense
// recodificar la imatge (només es reescriuen els blocs EXIF i XMP del RIFF).
//
// Es conserva:
//   EXIF: model de càmera, obertura, velocitat, ISO, data (sense hora), autor, copyright
//   XMP:  autor, copyright i paraules clau (dc:subject, per al text alternatiu)
// Tota la resta (números de sèrie, objectius, GPS, historial d'edició, perfil
// de càmera, programari...) s'elimina.
//
// Ús: node scripts/minimize-metadata.mjs fitxer.webp [més.webp ...]
// Idempotent: tornar-hi a passar un fitxer ja netejat el deixa igual.
import fs from 'node:fs';
import ExifReader from 'exifreader';

const first = (tag) => (Array.isArray(tag?.value) ? tag.value[0] : tag?.value);
const text = (tag) => {
  const v = first(tag);
  return typeof v === 'string' && v.trim() ? v.trim() : undefined;
};

// ---- Lectura de les dades que es volen conservar ----
const readKept = (buffer) => {
  const tags = ExifReader.load(buffer, { expanded: false });
  const rational = (tag) => {
    const v = Array.isArray(tag?.value) ? tag.value : undefined;
    return v && v.length === 2 && v[1] ? [v[0], v[1]] : undefined;
  };
  const iso = first(tags.ISOSpeedRatings) ?? first(tags.PhotographicSensitivity);
  const date = text(tags.DateTimeOriginal) ?? text(tags.DateTimeDigitized) ?? text(tags.DateTime);
  const ymd = date?.match(/^(\d{4}):(\d{2}):(\d{2})/);
  return {
    model: text(tags.Model),
    fNumber: rational(tags.FNumber),
    exposure: rational(tags.ExposureTime),
    iso: Number.isInteger(iso) && iso > 0 && iso < 65536 ? iso : undefined,
    date: ymd ? `${ymd[1]}:${ymd[2]}:${ymd[3]} 00:00:00` : undefined,
    artist: text(tags.Artist),
    copyright: text(tags.Copyright),
    creator: [tags.creator?.value ?? []].flat().map((c) => c?.description).filter(Boolean),
    rights: [tags.rights?.value ?? []].flat().map((c) => c?.description).filter(Boolean),
    keywords: [tags.subject?.value ?? []].flat().map((k) => k?.description).filter(Boolean),
  };
};

// ---- Escriptura d'un EXIF mínim (TIFF little-endian) ----
const buildExif = (k) => {
  const ascii = (s) => Buffer.from(`${s}\0`, 'latin1');
  const entries0 = []; // IFD0
  const entriesX = []; // Exif IFD
  if (k.model) entries0.push({ tag: 0x0110, type: 2, data: ascii(k.model) });
  if (k.artist) entries0.push({ tag: 0x013b, type: 2, data: ascii(k.artist) });
  if (k.copyright) entries0.push({ tag: 0x8298, type: 2, data: ascii(k.copyright) });
  const rat = (r) => {
    const b = Buffer.alloc(8);
    b.writeUInt32LE(r[0], 0);
    b.writeUInt32LE(r[1], 4);
    return b;
  };
  if (k.exposure) entriesX.push({ tag: 0x829a, type: 5, data: rat(k.exposure) });
  if (k.fNumber) entriesX.push({ tag: 0x829d, type: 5, data: rat(k.fNumber) });
  if (k.iso) {
    const b = Buffer.alloc(2);
    b.writeUInt16LE(k.iso, 0);
    entriesX.push({ tag: 0x8827, type: 3, data: b });
  }
  if (k.date) entriesX.push({ tag: 0x9003, type: 2, data: ascii(k.date) });
  if (!entries0.length && !entriesX.length) return undefined;

  const hasX = entriesX.length > 0;
  if (hasX) entries0.push({ tag: 0x8769, type: 4, data: Buffer.alloc(4) }); // punter, s'omple després
  entries0.sort((a, b) => a.tag - b.tag);
  entriesX.sort((a, b) => a.tag - b.tag);

  // Disposició: capçalera(8) | IFD0 | dades IFD0 | Exif IFD | dades Exif IFD
  const ifdSize = (n) => 2 + n * 12 + 4;
  const dataSize = (es) => es.reduce((s, e) => s + (e.data.length > 4 ? e.data.length + (e.data.length & 1) : 0), 0);
  const ifd0Off = 8;
  const ifd0DataOff = ifd0Off + ifdSize(entries0.length);
  const exifOff = ifd0DataOff + dataSize(entries0);
  const exifDataOff = exifOff + (hasX ? ifdSize(entriesX.length) : 0);
  const total = exifDataOff + dataSize(entriesX);

  if (hasX) entries0.find((e) => e.tag === 0x8769).data.writeUInt32LE(exifOff, 0);

  const out = Buffer.alloc(total);
  out.write('II', 0, 'latin1');
  out.writeUInt16LE(42, 2);
  out.writeUInt32LE(ifd0Off, 4);
  const writeIfd = (es, off, dataOff) => {
    out.writeUInt16LE(es.length, off);
    let p = off + 2;
    let d = dataOff;
    for (const e of es) {
      out.writeUInt16LE(e.tag, p);
      out.writeUInt16LE(e.type, p + 2);
      const count = e.type === 5 ? e.data.length / 8 : e.type === 3 ? e.data.length / 2 : e.type === 4 ? 1 : e.data.length;
      out.writeUInt32LE(count, p + 4);
      if (e.data.length <= 4) e.data.copy(out, p + 8);
      else {
        out.writeUInt32LE(d, p + 8);
        e.data.copy(out, d);
        d += e.data.length + (e.data.length & 1);
      }
      p += 12;
    }
    out.writeUInt32LE(0, p); // sense IFD següent
  };
  writeIfd(entries0, ifd0Off, ifd0DataOff);
  if (hasX) writeIfd(entriesX, exifOff, exifDataOff);
  return out;
};

// ---- XMP mínim ----
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const buildXmp = (k) => {
  const creators = k.creator.length ? k.creator : k.artist ? [k.artist] : [];
  const rights = k.rights.length ? k.rights : k.copyright ? [k.copyright] : [];
  if (!creators.length && !rights.length && !k.keywords.length) return undefined;
  const seq = (tag, kind, items, attr = '') =>
    items.length ? `<dc:${tag}><rdf:${kind}>${items.map((i) => `<rdf:li${attr}>${esc(i)}</rdf:li>`).join('')}</rdf:${kind}></dc:${tag}>` : '';
  return Buffer.from(
    `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>` +
      `<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">` +
      `<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">` +
      seq('creator', 'Seq', creators) +
      seq('rights', 'Alt', rights, ' xml:lang="x-default"') +
      seq('subject', 'Bag', k.keywords) +
      `</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`,
    'utf8',
  );
};

// ---- RIFF/WebP ----
const parseChunks = (buf) => {
  if (buf.length < 12 || buf.toString('latin1', 0, 4) !== 'RIFF' || buf.toString('latin1', 8, 12) !== 'WEBP') {
    throw new Error('no és un WebP');
  }
  const chunks = [];
  let i = 12;
  while (i + 8 <= buf.length) {
    const type = buf.toString('latin1', i, i + 4);
    const size = buf.readUInt32LE(i + 4);
    chunks.push({ type, data: buf.subarray(i + 8, i + 8 + size) });
    i += 8 + size + (size & 1);
  }
  return chunks;
};

const writeChunks = (chunks) => {
  const parts = [];
  for (const c of chunks) {
    const head = Buffer.alloc(8);
    head.write(c.type, 0, 'latin1');
    head.writeUInt32LE(c.data.length, 4);
    parts.push(head, c.data);
    if (c.data.length & 1) parts.push(Buffer.alloc(1));
  }
  const body = Buffer.concat(parts);
  const riff = Buffer.alloc(12);
  riff.write('RIFF', 0, 'latin1');
  riff.writeUInt32LE(body.length + 4, 4);
  riff.write('WEBP', 8, 'latin1');
  return Buffer.concat([riff, body]);
};

const minimize = (file) => {
  const original = fs.readFileSync(file);
  const chunks = parseChunks(original);
  const vp8x = chunks.find((c) => c.type === 'VP8X');
  const hasMeta = chunks.some((c) => c.type === 'EXIF' || c.type === 'XMP ');
  if (!vp8x || !hasMeta) return 'sense metadades, no es toca';

  const kept = readKept(original);
  const exif = buildExif(kept);
  const xmp = buildXmp(kept);

  // ICCP/EXIF/XMP fora; la resta (imatge, alfa, animació) es conserva tal qual.
  const rest = chunks.filter((c) => c.type !== 'EXIF' && c.type !== 'XMP ');
  const out = [...rest];
  if (exif) out.push({ type: 'EXIF', data: exif });
  if (xmp) out.push({ type: 'XMP ', data: xmp });

  const flags = Buffer.from(vp8x.data);
  flags[0] = (flags[0] & ~0x0c) | (exif ? 0x08 : 0) | (xmp ? 0x04 : 0);
  out[out.findIndex((c) => c.type === 'VP8X')] = { type: 'VP8X', data: flags };

  const result = writeChunks(out);
  if (!result.equals(original)) fs.writeFileSync(file, result);
  return `${original.length} -> ${result.length} bytes`;
};

const files = process.argv.slice(2);
if (!files.length) {
  console.error('Ús: node scripts/minimize-metadata.mjs fitxer.webp [...]');
  process.exit(2);
}
let failed = 0;
for (const file of files) {
  try {
    const info = minimize(file);
    if (files.length === 1) console.log(info);
  } catch (e) {
    failed++;
    console.error(`${file}: ${e.message}`);
  }
}
process.exit(failed ? 1 : 0);
