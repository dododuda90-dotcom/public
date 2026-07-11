/*
 * Offshore Shift Tracker — service worker (hand-rolled, no build step).
 * Registered PROD-only from main.tsx. Bump VERSION to invalidate old caches.
 *
 * Strategies:
 *  - navigations      → network-first, fall back to cached index, then offline.html
 *  - /assets/* (hashed) → stale-while-revalidate
 *  - /api GETs        → network-first, fall back to cache (same-origin only)
 *  - everything else  → cache-first, then network
 */
const VERSION = 'v2';
const STATIC_CACHE = `offshore-static-${VERSION}`;
const RUNTIME_CACHE = `offshore-runtime-${VERSION}`;
const OFFLINE_URL = '/offline.html';
const PRECACHE = ['/', '/index.html', '/offline.html', '/manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only same-origin GETs are handled; let the browser do everything else.
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // App shell navigations.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Only cache a genuine, successful shell — never a 4xx/5xx body.
          if (response.ok) {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put('/index.html', copy));
          }
          return response;
        })
        .catch(async () => {
          const cachedIndex = await caches.match('/index.html');
          return cachedIndex || (await caches.match(OFFLINE_URL));
        }),
    );
    return;
  }

  // API reads: fresh when online, last-known when offline.
  if (url.pathname.startsWith('/api')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Don't persist error responses as "last-known" API data.
          if (response.ok) {
            const copy = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request)),
    );
    return;
  }

  // Hashed build assets: serve cached instantly, refresh in background.
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const network = fetch(request)
          .then((response) => {
            if (response.ok) cache.put(request, response.clone());
            return response;
          })
          .catch(() => cached);
        return cached || network;
      }),
    );
    return;
  }

  // Fallback: cache-first.
  event.respondWith(caches.match(request).then((cached) => cached || fetch(request)));
});
