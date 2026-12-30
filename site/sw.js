// Offline support: the app's own files come from the cache. Exchange rates always go to the network
// (js/rates.js keeps the last good set).
// The deploy workflow replaces __V__ with the commit id, so each deploy gets a new cache. The new
// version shows the next time the app opens.

const PREFIX = 'unit-converter-';
const CACHE = `${PREFIX}__V__`;
const FILES = [
  './',
  'css/style.css',
  'js/main.js',
  'js/amount.js',
  'js/convert.js',
  'js/currencies.js',
  'js/icons.js',
  'js/rates.js',
  'js/store.js',
  'js/units.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  // 'reload' skips the browser's HTTP cache (GitHub Pages allows 10 minutes), so a new version
  // never gets filled with the previous version's files.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Other apps on the same domain have caches too: delete only this app's old ones.
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => (await cache.match(event.request, { ignoreSearch: true })) ?? fetch(event.request)),
  );
});
