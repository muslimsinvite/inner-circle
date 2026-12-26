const CACHE_NAME = 'muslims-invite-pwa-v49';
const CHAPTER_CACHE = CACHE_NAME + '-chapters';
const VENDOR_CACHE = 'muslims-invite-vendor-v1';
const MAX_CHAPTER_CACHE_ENTRIES = 40;

const CRITICAL_ASSETS = [
  '/',
  '/app.css',
  '/app.js',
  '/chapter-runtime.js',
  '/offline.html',
  '/404.html',
  '/manifest.json',
  '/quran-editorial.css',
  '/catalog.js'
];

const OPTIONAL_CORE_ASSETS = [
  '/library.html',
  '/favicon.ico',
  '/logo-muslims-invite.png',
  '/icon-192.png',
  '/icon-192-maskable.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
  '/quran-catalog.js',
  '/riyad-catalog.js',
  '/seerah-catalog.js',
  '/divine-catalog.js',
  '/stories-catalog.js',
  '/intro-catalog.js',
  '/hisn-catalog.js'
];

const CHAPTER_PATH_RE = /^\/(?:intro|quran|riyad|stories|seerah|divine|hisn)\/.+\.html$/i;

// Strip volatile cache-busting & marketing query params so cached URLs stay canonical and bounded
function normalizeCacheUrl(requestUrl) {
  const u = new URL(requestUrl);
  ['v', 'source', 'fbclid', 'igshid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function(k) {
    if (u.searchParams.has(k)) u.searchParams.delete(k);
  });
  if (u.pathname === '/' || u.pathname === '/index.html') {
    return u.origin + '/';
  }
  if (CHAPTER_PATH_RE.test(u.pathname) || u.pathname.startsWith('/vendor/') || u.pathname === '/library.html') {
    return u.origin + u.pathname;
  }
  return u.origin + u.pathname + (u.search ? u.search : '');
}

function trimCache(cacheName, maxEntries) {
  return caches.open(cacheName).then(function(cache) {
    return cache.keys().then(function(keys) {
      if (keys.length <= maxEntries) return;
      const excess = keys.length - maxEntries;
      return Promise.all(
        keys.slice(0, excess).map(function(req) { return cache.delete(req); })
      );
    });
  }).catch(function() {});
}

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(CRITICAL_ASSETS).then(function() {
        return Promise.all(
          OPTIONAL_CORE_ASSETS.map(function(assetUrl) {
            return cache.add(assetUrl).catch(function() {});
          })
        );
      });
    }).then(function() {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function(event) {
  const keep = new Set([CACHE_NAME, CHAPTER_CACHE, VENDOR_CACHE]);
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return !keep.has(k); }).map(function(k) { return caches.delete(k); })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function(event) {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache private/sample Inner Circle guide files in SW cache
  if (url.pathname.toLowerCase().startsWith('/guides/')) {
    return;
  }

  const cacheKey = normalizeCacheUrl(event.request.url);

  // Cache-first for immutable self-hosted vendor libraries (~1.8 MB maps/charts/icons)
  if (url.pathname.startsWith('/vendor/')) {
    event.respondWith(
      caches.open(VENDOR_CACHE).then(function(vCache) {
        return vCache.match(cacheKey).then(function(cached) {
          if (cached) return cached;
          return fetch(event.request).then(function(response) {
            if (response && response.status === 200 && response.type === 'basic') {
              vCache.put(cacheKey, response.clone()).catch(function() {});
            }
            return response;
          });
        });
      })
    );
    return;
  }

  const isChapter = CHAPTER_PATH_RE.test(url.pathname);
  const targetCache = isChapter ? CHAPTER_CACHE : CACHE_NAME;

  // Network-first so updates appear immediately, falling back cleanly to cache or /offline.html
  event.respondWith(
    fetch(event.request)
      .then(function(response) {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(targetCache).then(function(cache) {
            return cache.put(cacheKey, clone).then(function() {
              if (isChapter) return trimCache(CHAPTER_CACHE, MAX_CHAPTER_CACHE_ENTRIES);
            });
          }).catch(function() {});
        }
        return response;
      })
      .catch(function() {
        return caches.open(targetCache).then(function(cache) {
          return cache.match(cacheKey);
        }).then(function(hit) {
          if (hit) return hit;
          return caches.match(cacheKey);
        }).then(function(hit) {
          if (hit) return hit;
          if (event.request.mode === 'navigate') {
            if (url.pathname === '/' || url.pathname === '/index.html') {
              return caches.match('/').then(function(shell) {
                return shell || caches.match('/offline.html');
              });
            }
            // Prevent nested-SPA "iframe inception": uncached chapter/subpage navigations get /offline.html
            return caches.match('/offline.html').then(function(off) {
              return off || caches.match('/404.html');
            });
          }
          return new Response('', { status: 503, statusText: 'Offline' });
        });
      })
  );
});
