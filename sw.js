// Offline support: network first, cache as the fallback.
const CACHE = 'recess-v14';
const FILES = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest',
  'js/app.js', 'js/hoops.js', 'js/levels.js', 'js/sound.js', 'js/store.js',
  'js/kit.js', 'js/spell.js', 'js/spelling-data.js', 'js/math.js', 'js/circuit.js', 'js/number.js', 'js/gears.js', 'js/spanish.js', 'js/photo.js', 'js/quiz.js', 'js/read.js', 'js/castle.js', 'js/tea.js', 'js/ball.js', 'js/music.js', 'js/piano.js',
  'img/ball.svg', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Pages come from the network first when online, so a new version's
  // security headers (camera permission, image rules) apply right away.
  if (e.request.mode === 'navigate') {
    e.respondWith(
      caches.open(CACHE).then(async (c) => {
        try {
          const r = await Promise.race([fetch(e.request), new Promise((_, no) => setTimeout(no, 4000))]);
          if (r.ok) c.put('index.html', r.clone());
          return r;
        } catch { return (await c.match(e.request, { ignoreSearch: true })) || c.match('index.html'); }
      }),
    );
    return;
  }
  // Code and pictures: network first too (so fixes reach tablets on the next
  // visit), falling back to the cache when offline or slow.
  e.respondWith(
    caches.open(CACHE).then(async (c) => {
      try {
        const r = await Promise.race([fetch(e.request), new Promise((_, no) => setTimeout(no, 4000))]);
        if (r.ok) c.put(e.request, r.clone());
        return r;
      } catch { return (await c.match(e.request, { ignoreSearch: true })) || Response.error(); }
    }),
  );
});
