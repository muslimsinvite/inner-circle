const CACHE_NAME = 'muslims-invite-pwa-v15';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/logo-muslims-invite.png',
  '/vendor/lucide.min.js',
  '/quran-editorial.css',
  '/catalog.js',
  '/quran-catalog.js',
  '/riyad-catalog.js',
  '/seerah-catalog.js',
  '/divine-catalog.js',
  '/stories-catalog.js',
  '/intro-catalog.js'
];

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(CORE_ASSETS).catch(function() {});
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE_NAME; }).map(function(k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function(event) {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache encrypted Inner Circle vault files or wrapped key envelopes in SW cache
  if (url.pathname.startsWith('/guides/') && (url.pathname.endsWith('.enc') || url.pathname.endsWith('vault-key.json'))) {
    return;
  }

  // Network-first so new Surahs & Vault drops appear immediately, falling back to cache if offline
  event.respondWith(
    fetch(event.request)
      .then(function(response) {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(function(cache) {
            cache.put(event.request, clone);
          });
        }
        return response;
      })
      .catch(function() {
        return caches.match(event.request);
      })
  );
});
