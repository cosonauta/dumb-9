import Fuse from './vendor/fuse.js/fuse.min.mjs';

export function catalogSearchIndex(entries) {
  const fuse = new Fuse(entries, {
    keys: [{ name: 'name', weight: 2 }, { name: 'tags', weight: 1 }],
    ignoreDiacritics: true,
    useTokenSearch: true,
    tokenMatch: 'all',
    threshold: 0.3,
  });
  return query => query.trim() ? fuse.search(query.trim()).map(result => result.item) : entries;
}
