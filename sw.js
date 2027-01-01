/* Erzeugt beim Bauen — nicht von Hand ändern.
   Netz zuerst, Zwischenspeicher als Rückfall: so sieht man immer die
   neueste Fassung, hat aber bei Verbindungsabbruch noch etwas. */
const VERSION = "6.11.0";
const CACHE = "checklists-by-bejhan-v" + VERSION;
const FILES = ["./","./index.html","./manifest.json","./icon.svg","./assets/app.js","./assets/index.css"];
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});
self.addEventListener("activate", e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener("fetch", e => e.respondWith(fetch(e.request).catch(() => caches.match(e.request))));
