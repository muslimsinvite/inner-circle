const CACHE_NAME = 'muslims-invite-pwa-v37';
const CORE_ASSETS = [
  '/',
  '/library.html',
  '/404.html',
  '/manifest.json',
  '/favicon.ico',
  '/logo-muslims-invite.png',
  '/icon-192.png',
  '/icon-192-maskable.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
  '/quran-editorial.css',
  '/catalog.js',
  '/quran-catalog.js',
  '/riyad-catalog.js',
  '/seerah-catalog.js',
  '/divine-catalog.js',
  '/stories-catalog.js',
  '/intro-catalog.js'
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
      return Promise.all(
        CORE_ASSETS.map(function(assetUrl) {
          return cache.add(assetUrl).catch(function() {});
        })
      );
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

  // Never cache private/sample Inner Circle guide files in SW cache
  if (url.pathname.startsWith('/guides/')) {
    return;
  }

  const cacheKey = normalizeCacheUrl(event.request.url);

  // Cache-first for immutable self-hosted vendor libraries (~1.8 MB maps/charts/icons)
  if (url.pathname.startsWith('/vendor/')) {
    event.respondWith(
      caches.match(cacheKey, { ignoreSearch: true }).then(function(cached) {
        if (cached) return cached;
        return fetch(event.request).then(function(response) {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(function(cache) {
              cache.put(cacheKey, clone);
            });
          }
          return response;
        });
      })
    );
    return;
  }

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
            return caches.match('/').then(function(shell) {
              return shell || caches.match('/404.html');
            });
          }
          return undefined;
        });
      })
  );
});
