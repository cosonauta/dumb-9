import { rasterURL } from '../raster.mjs';

export const tags = counts => Object.keys(counts ?? {}).filter(tag => counts[tag] > 0);
export const languages = counts => [...new Set([...counts.values()].flatMap(tags))].sort();
export const imageURL = image => image.svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(image.svg)}` : rasterURL(image);

export function catalogTitle(db, id, tag) {
  const entry = db.entries.get(id);
  const name = entry?.languages[tag]?.name;
  if (!name || !entry.source) return db.name(id, tag);
  const repo = entry.source.name;
  return name === repo || name.startsWith(`${repo} · `) ? name : `${name} · ${repo}`;
}

export function preferred(supported) {
  const match = navigator.languages.flatMap(tag => [tag, tag.split('-')[0]]).find(tag => supported.includes(tag));
  return match ?? (supported.includes('en') ? 'en' : supported[0]);
}

export function catalogPicker(db, onlyMatching) {
  return {
    query: '', counts: db.counts(), imageURL, search: null, matches: [],
    languages() { return languages(this.counts); },
    indexCatalogs() {
      const entries = [];
      const language = onlyMatching ? this.questionLanguage : this.browsingLanguage;
      for (const id of db.catalogs.keys()) {
        const counts = this.counts.get(id);
        const available = tags(counts);
        const tag = available.includes(language) ? language : available[0] ?? language;
        if (onlyMatching && !available.includes(language)) continue;
        entries.push({
          id, tag, name: catalogTitle(db, id, tag), ...db.details(id, tag),
          label: available.map(lang => `${lang.toUpperCase()} ${counts[lang]}`).join(' · '),
        });
      }
      const all = () => entries;
      this.search = all;
      import('../search.mjs').then(({ catalogSearchIndex }) => {
        if (this.search === all) this.search = catalogSearchIndex(entries);
      });
    },
  };
}
