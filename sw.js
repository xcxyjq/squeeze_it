/** 捏它吧离线缓存：首次联网打开后，断网也能继续进入固定网址 */
const CACHE_NAME = 'squeeze-it-offline-v19';
const ASSETS = [
  "./",
  "assets/css/style.css",
  "assets/css/toys.css",
  "assets/favicon.svg",
  "assets/js/app.js",
  "assets/js/audio.js",
  "assets/js/comments.js",
  "assets/js/dentEngine.js",
  "assets/js/mixPaint.js",
  "assets/js/previews.js",
  "assets/js/shellCrack.js",
  "assets/js/toys/bread.js",
  "assets/js/toys/bunny.js",
  "assets/js/toys/chemPouch.js",
  "assets/js/toys/dolphin.js",
  "assets/js/toys/doughBall.js",
  "assets/js/toys/duckEgg.js",
  "assets/js/toys/luminol.js",
  "assets/js/toys/milkStick.js",
  "assets/js/toys/mintChoco.js",
  "assets/js/toys/osmanthusBall.js",
  "assets/js/toys/siliconePaw.js",
  "assets/js/toys/slowSurface.js",
  "assets/js/toys/sodaBubbles.js",
  "assets/js/toys/sweetPotato.js",
  "assets/js/utils.js",
  "assets/js/vacuumBag.js",
  "index.html"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response && response.ok) cache.put(request, response.clone());
      return response;
    } catch (error) {
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      if (request.mode === 'navigate') {
        const index = await cache.match(new URL('index.html', self.registration.scope).href);
        if (index) return index;
      }
      throw error;
    }
  })());
});
