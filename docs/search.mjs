const local = () => import('./vendor/fuse.js/fuse.min.mjs');
async function loadFuse() {
  if (typeof window === 'undefined') return local();
  let timer;
  try {
    return await Promise.race([
      import('https://cdn.jsdelivr.net/npm/fuse.js@7.5.0/dist/fuse.min.mjs'),
      new Promise((_, reject) => { timer = setTimeout(reject, 2000); }),
    ]);
  } catch {
    return local();
  } finally {
    clearTimeout(timer);
  }
}

const { default: Fuse } = await loadFuse();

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
