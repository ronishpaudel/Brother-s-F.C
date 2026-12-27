const CACHE_NAME = 'brothers-fc-v7';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/news.html',
  '/honours.html',
  '/about.html',
  '/install.html',
  '/matchday.html',
  '/manifest.webmanifest',
  '/images/brothers-badge.png',
  '/images/brothers-logo.svg',
  '/images/pwa-192.png',
  '/images/pwa-512.png',
  '/images/pwa-maskable-192.png',
  '/images/pwa-maskable-512.png',
  '/images/apple-touch-icon.png',
  '/images/fb/night-action.jpg',
  '/images/fb/squad-2024.jpg',
  '/images/fb/club-banner.jpg',
  '/images/fb/award-stage.jpg',
  '/images/fb/squad-2022.jpg',
  '/images/fb/squad-2023.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Always fetch API & dynamic JSON fresh from network first
  if (url.pathname.startsWith('/api/') || url.pathname === '/content.json') {
    event.respondWith(
      fetch(request).catch(() => caches.match(request))
    );
    return;
  }

  // Cache-first with background refresh for club images (instant 0ms repeat loads)
  if (url.origin === self.location.origin && url.pathname.startsWith('/images/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.status === 200) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
    return;
  }

  // Network-first with cache fallback for HTML & static assets
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && url.origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/news';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
