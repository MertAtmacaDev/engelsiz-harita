// Small hand-written service worker. It only makes the installed app open without a connection:
// pages always come from the network, and when that fails the offline page is shown.
// Obstacles, photos and map tiles are never cached, old data would mislead people.
const CACHE = "engelsiz-harita-v1";
const OFFLINE_URL = "/cevrimdisi.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([OFFLINE_URL, "/icons/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
  } else if (request.method === "GET" && new URL(request.url).pathname === "/icons/icon-192.png") {
    event.respondWith(caches.match(request).then((cached) => cached ?? fetch(request)));
  }
});
