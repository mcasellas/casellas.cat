// Després del build: crea un index.html per a cada ruta, amb el seu títol,
// descripció, canonical i Open Graph, i genera sitemap.xml.
import fs from 'fs';
import path from 'path';
import { FEATURED_PHOTOS } from '../src/config/featuredPhotos.ts';
import { humanizeSlug, toUrlSlug } from '../src/utils/humanizeSlug.ts';

const SITE = 'https://casellas.cat';
const distDir = path.resolve('dist');
const portfolioDir = path.resolve('src/images/portfolio');
// L'HTML estàtic va en català, com el lang="ca" d'index.html.
const ca = JSON.parse(fs.readFileSync('src/locales/ca.json', 'utf8'));

const list = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : []);
const foldersIn = (dir) => list(dir).filter((e) => e.isDirectory()).map((e) => e.name);
const imagesIn = (dir) =>
  list(dir)
    .filter((e) => e.isFile() && /\.(jpe?g|png|webp|gif)$/i.test(e.name))
    .map((e) => path.join(dir, e.name))
    .sort();

const featured = ({ category, subcategory = '', filename }) =>
  path.join(portfolioDir, category, 'thumbs', subcategory, filename);
// La destacada de natura és apaïsada, la que millor queda en compartir l'enllaç.
const defaultImage = featured(FEATURED_PHOTOS.find((p) => p.category === 'natura') ?? FEATURED_PHOTOS[0]);

const albums = foldersIn(portfolioDir).flatMap((category) => {
  const thumbsDir = path.join(portfolioDir, category, 'thumbs');
  const subs = foldersIn(thumbsDir)
    .map((sub) => ({
      route: `photos/${toUrlSlug(category)}/${toUrlSlug(sub)}`,
      label: ca.photos.subcategories[category]?.[sub] ?? humanizeSlug(sub),
      image: imagesIn(path.join(thumbsDir, sub))[0],
    }))
    .filter((album) => album.image);
  const image = imagesIn(thumbsDir)[0] ?? subs[0]?.image;
  if (!image) return [];
  const label = ca.photos.categories[category] ?? humanizeSlug(category);
  return [{ route: `photos/${toUrlSlug(category)}`, label, image }, ...subs];
});

const page = (route, name, description, image = defaultImage) => ({
  route,
  title: name ? `${name} · Marc Casellas` : ca.seo.title,
  description,
  image,
});

const { descriptions } = ca.seo;
const pages = [
  page('', null, ca.seo.description),
  page('cv', ca.home.links.cv, descriptions.cv),
  page('photos', ca.home.links.photos, descriptions.photos),
  page('photos/map', `${ca.photos.map} · ${ca.home.links.photos}`, descriptions.map),
  page('hola', ca.seo.links, descriptions.links),
  page('legal', ca.seo.legal, descriptions.legal),
  ...albums.map(({ route, label, image }) =>
    page(route, `${label} · ${ca.home.links.photos}`, descriptions.album.replace('{{album}}', () => label), image),
  ),
];

const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'Marc Casellas',
  url: `${SITE}/`,
  jobTitle: 'NetDevOps Engineer',
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Universitat Politècnica de Catalunya' },
  sameAs: [
    'https://www.instagram.com/marc.casellas',
    'https://linkedin.com/in/casellas98',
    'https://github.com/mcasellas',
    'https://twitter.com/casellas98',
  ],
};

const escape = (text) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const replaceOnce = (html, pattern, value) => {
  if (!pattern.test(html)) throw new Error(`prerender: no s'ha trobat ${pattern} a index.html`);
  return html.replace(pattern, () => value);
};

// GitHub Pages serveix cada carpeta amb "/" final (sense, redirigeix).
const urlOf = (route) => `${SITE}/${route ? `${route}/` : ''}`;

const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
fs.mkdirSync(path.join(distDir, 'og'), { recursive: true });

for (const { route, title, description, image } of pages) {
  // Còpia amb nom estable: les imatges del build porten un hash al nom.
  const ogName = `${route.replace(/\//g, '-') || 'home'}${path.extname(image)}`;
  fs.copyFileSync(image, path.join(distDir, 'og', ogName));

  const tags = [
    `<link rel="canonical" href="${urlOf(route)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Marc Casellas" />`,
    `<meta property="og:locale" content="ca_ES" />`,
    `<meta property="og:url" content="${urlOf(route)}" />`,
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:image" content="${SITE}/og/${ogName}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...(route ? [] : [`<script type="application/ld+json">${JSON.stringify(person)}</script>`]),
  ];

  let html = replaceOnce(template, /<title>[^<]*<\/title>/, `<title>${escape(title)}</title>`);
  html = replaceOnce(html, /<meta name="description"[^>]*>/, `<meta name="description" content="${escape(description)}" />`);
  html = replaceOnce(html, /<\/head>/, `  ${tags.join('\n    ')}\n  </head>`);

  fs.mkdirSync(path.join(distDir, route), { recursive: true });
  fs.writeFileSync(path.join(distDir, route, 'index.html'), html);
  console.log(`✓ Creat ${route ? `${route}/` : ''}index.html`);
}

fs.writeFileSync(
  path.join(distDir, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(({ route }) => `  <url><loc>${urlOf(route)}</loc></url>`).join('\n')}
</urlset>
`,
);
console.log(`✓ Creat sitemap.xml (${pages.length} adreces)`);
