importScripts('./offline-assets.js');

const prefix = `dumb-9:${self.registration.scope}:`;
const current = prefix + revision;
const files = new Set(assets.map(path => new URL(path, self.location).href));
const home = new URL('./index.html', self.location).href;

// Keep the previous worker in charge until its last game window closes.
self.addEventListener('install', event => {
  event.waitUntil(caches.open(current).then(cache =>
    cache.addAll([...files].map(url => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== current)
    .map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || request.cache === 'no-store') return;
  const url = new URL(request.url);
  // SVG <use> references include the symbol fragment, but the cache holds the file.
  url.hash = '';
  if (request.mode === 'navigate') url.search = '';
  const key = url.href === self.registration.scope ? home : url.href;
  if (!files.has(key)) return;
  event.respondWith(caches.match(key, { cacheName: current }).then(hit => hit ?? fetch(request)));
});
