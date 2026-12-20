import { readdirSync } from 'node:fs';
import { basename, dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { drawing, text } from '../docs/values.mjs';
import { checkVersion } from '../docs/formats.mjs';

export const dir = fileURLToPath(new URL('../docs/catalogs/', import.meta.url));

export function catalogFiles() {
  return readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.json') && f !== 'index.json').sort().map(f => join(dir, f));
}

export const isMetadata = path => basename(path) === 'metadata.json';

export function catalogInfo(path, data) {
  checkVersion('metadata', data);
  const slug = basename(dirname(path));
  const files = readdirSync(dirname(path));
  if (!relative(dir, path).startsWith('..') &&
      (relative(dir, path) !== join(slug, 'metadata.json') || !/^[a-z0-9][a-z0-9-]*$/.test(slug) ||
       !files.some(f => f.endsWith('.json') && !isMetadata(f))))
    throw Error('Expected <slug>/metadata.json beside at least one language edition.');
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Expected catalog metadata.');
  if (data.tutorial !== undefined && typeof data.tutorial !== 'boolean') throw Error('tutorial must be boolean.');
  if (data.icon !== undefined && (!drawing(data.icon) || data.icon.svg.length > 2048))
    throw Error('Expected a self-contained SVG icon (≤2048 characters) with alt text.');
  const { tags = {} } = data;
  if (!tags || typeof tags !== 'object' || Array.isArray(tags)) throw Error('Expected tags grouped by language.');
  for (const [language, values] of Object.entries(tags)) {
    if (Intl.getCanonicalLocales(language)[0] !== language || !files.includes(`${language}.json`))
      throw Error(`Missing edition for tags: ${language}.`);
    if (!Array.isArray(values) || values.length > 12 || !values.every(tag => text(tag, 32) && tag.trim() === tag) ||
        new Set(values.map(tag => tag.toLowerCase())).size !== values.length)
      throw Error(`Expected up to 12 distinct ${language} tags of 1–32 characters.`);
  }
  return slug;
}

export function edition(path, metadata) {
  const [slug, file, ...rest] = relative(dir, path).split(sep);
  const [language] = Intl.getCanonicalLocales(metadata?.language);
  if (!language || language !== metadata.language || !/^[a-z0-9][a-z0-9-]*$/.test(slug) ||
      rest.length || file !== `${language}.json`) {
    throw Error('Expected <slug>/<language>.json matching the canonical metadata.language tag.');
  }
  return { slug, language };
}
