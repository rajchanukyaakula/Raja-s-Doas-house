const CACHE_NAME = 'rdh-shell-v12';
const STATIC_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/icons/icon.svg',
  '/css/styles.css',
  '/js/app.js',
  '/js/brand.js',
  '/js/motion.js',
  '/js/api.js',
  '/js/qr.js',
  '/js/geo.js',
  '/js/views/public.js',
  '/js/views/smartcard.js',
  '/images/hero-dosa.jpg',
  '/images/ghee-pongal.jpg',
  '/images/ghee-kaju-podi.jpg',
  '/images/sambar-idly-vada.jpg',
  '/images/ravva-pesarattu.jpg',
  '/images/mini-tiffin.jpg',
  '/images/filter-coffee.jpg',
  '/images/cool-drinks.jpg',
  '/images/tirumala-highway.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put('/', clone)).catch(() => undefined);
          return res;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((res) => {
          if (res && res.status === 200 && url.origin === self.location.origin) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, clone)).catch(() => undefined);
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
