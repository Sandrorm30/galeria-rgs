const CACHE_NAME = 'sistema-unificado-v1';
const urlsToCache = [
  './',
  './login.html',
  './menu.html',
  './gallery.html',
  './pdf-viewer.html',
  './login-styles.css',
  './menu-styles.css',
  './styles.css',
  './auth.js',
  './menu-script.js',
  './gallery-script.js',
  './pdf-script.js',
  './pwa.js',
  './manifest.json',
  './icons/android-chrome-192x192.png',
  './icons/android-chrome-512x512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32x32.png',
  './icons/favicon-16x16.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Cache aberto');
        return cache.addAll(urlsToCache);
      })
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        if (response) {
          return response;
        }
        return fetch(event.request);
      }
    )
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
