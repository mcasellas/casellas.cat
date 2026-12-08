// Plugin de Vite: llegeix les paraules clau que Lightroom desa a cada foto i les
// exposa com a mòdul 'virtual:photo-keywords' per fer-les servir de text alternatiu.
// Clau: "categoria/[subcategoria/]fitxer".
import fs from 'node:fs';
import path from 'node:path';
import ExifReader from 'exifreader';
import type { Plugin } from 'vite';

const ID = 'virtual:photo-keywords';
const portfolioDir = path.resolve('src/images/portfolio');

// Etiquetes d'edició o d'organització interna, que no descriuen la foto.
const IGNORED = new Set(['Denoise', 'Enhanced', 'ACCIO', 'Ajuntament LMV']);

// "Segrià (El)" -> "El Segrià", "Alt Empordà (L')" -> "L'Alt Empordà"
const withArticle = (keyword: string) =>
  keyword.replace(/^(.+) \((el|la|els|les|l')\)$/i, (_, name, article) =>
    article.endsWith("'") ? `${article}${name}` : `${article} ${name}`,
  );

const readKeywords = async () => {
  const keywords: Record<string, string> = {};
  const files = fs.readdirSync(portfolioDir, { recursive: true, encoding: 'utf8' });
  for (const file of files) {
    const parts = file.split(path.sep);
    if (parts[1] !== 'fulls' || !/\.(jpe?g|png|webp)$/i.test(file)) continue;
    const tags: any = await ExifReader.load(fs.readFileSync(path.join(portfolioDir, file)));
    const list = [tags.subject?.value ?? []]
      .flat()
      .map((tag: any) => tag.description)
      .filter((keyword: string) => keyword && !IGNORED.has(keyword))
      .map(withArticle);
    if (list.length) keywords[[parts[0], ...parts.slice(2)].join('/')] = list.join(', ');
  }
  return keywords;
};

export const photoKeywords = (): Plugin => ({
  name: 'photo-keywords',
  resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
  async load(id) {
    if (id === `\0${ID}`) return `export default ${JSON.stringify(await readKeywords())};`;
  },
});
