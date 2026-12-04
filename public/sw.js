// Offline: aplicația merge și fără internet după prima deschidere.
const CACHE = 'lirico-__VERSION__';
const ASSETS = ['./', 'index.html', 'app.js', 'styles.css', 'scena.css', 'voce.css', 'auz.css', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png'];
// pianul real: 19 note, ca să sune și fără internet după prima deschidere
const PIANO = [33, 36, 39, 42, 45, 48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78, 81, 84, 87].map((m) => `pian/${m}.mp3`);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS).then(() => c.addAll(PIANO).catch(() => undefined))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))),
  );
});
