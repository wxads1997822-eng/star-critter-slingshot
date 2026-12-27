const CACHE_NAME = 'star-critter-slingshot-v4.1';

const PRECACHE_URLS = [
  './',
  './index.html',
  './style.css',
  './game.js',
  './levels.js',
  './sound.js',
  './matter.min.js',
  './manifest.json',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/heroes/dash.png',
  './assets/heroes/split.png',
  './assets/heroes/bomb.png',
  './assets/heroes/slam.png',
  './assets/heroes/boomerang.png',
  './assets/heroes/blackhole.png',
  './assets/heroes/freeze.png',
  './assets/heroes/laser.png',
  './assets/sfx/btn_click.wav',
  './assets/sfx/score_ding.wav'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => {
        if (req.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      });
    })
  );
});
