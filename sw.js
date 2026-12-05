// Hors ligne : on garde une copie des fichiers. Changer VERSION à chaque mise à jour.
const VERSION = 'memo-1.14';
const FILES = [
  './', 'index.html', 'style.css', 'manifest.webmanifest', 'fonts/inter.woff2',
  'js/app.js', 'js/store.js', 'js/revision.js', 'js/icons.js', 'js/ui.js',
  'js/screens/home.js', 'js/screens/add.js', 'js/screens/library.js',
  'js/screens/settings.js', 'js/screens/revise.js',
  'img/icon-180.png', 'img/icon-192.png', 'img/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Réseau d'abord (pour recevoir les mises à jour), copie locale si hors ligne
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    // no-cache : on redemande toujours au serveur s'il y a du nouveau (sinon GitHub garde l'ancienne version 10 min)
    fetch(e.request, { cache: 'no-cache' })
      .then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
