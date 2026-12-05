const CACHE_NAME = 'muslims-invite-pwa-v20';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/404.html',
  '/manifest.json',
  '/logo-muslims-invite.png',
  '/icon-192.png',
  '/icon-512.png',
  '/quran-editorial.css',
  '/catalog.js',
  '/quran-catalog.js',
  '/riyad-catalog.js',
  '/seerah-catalog.js',
  '/divine-catalog.js',
  '/stories-catalog.js',
  '/intro-catalog.js',
  '/vendor/lucide.min.js',
  '/vendor/chart.umd.min.js',
  '/vendor/leaflet.min.js',
  '/vendor/leaflet.min.css',
  '/vendor/d3.min.js',
  '/vendor/topojson-client.min.js',
  '/vendor/scrollama.min.js'
];

// Strip volatile cache-busting query params (?v=...) so cached HTML never bloats and always matches offline
function normalizeCacheUrl(requestUrl) {
  const u = new URL(requestUrl);
  if (u.searchParams.has('v')) {
    u.searchParams.delete('v');
  }
  // Root SPA query navigation (?section=...) resolves to canonical '/' shell offline
  if (u.pathname === '/' || u.pathname === '/index.html') {
    return u.origin + '/';
  }
  return u.origin + u.pathname + (u.search ? u.search : '');
}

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

  const cacheKey = normalizeCacheUrl(event.request.url);

  // Network-first so updates appear immediately, falling back cleanly to normalized cache when offline
  event.respondWith(
    fetch(event.request)
      .then(function(response) {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(function(cache) {
            cache.put(cacheKey, clone);
          });
        }
        return response;
      })
      .catch(function() {
        return caches.match(cacheKey, { ignoreSearch: true }).then(function(hit) {
          if (hit) return hit;
          if (event.request.mode === 'navigate') {
            return caches.match('/index.html').then(function(shell) {
              return shell || caches.match('/404.html');
            });
          }
          return undefined;
        });
      })
  );
});
