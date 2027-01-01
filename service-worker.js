const CACHE_NAME = "bp-v3";
const PRECACHE = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.json",
  "./service-worker.js",
  "./data/bp-2-digits.csv",
  "./data/latest.csv",
  "./icon-192.png",
  "./icon-512.png",
  "./robots.txt"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

function networkFirst(request, fallbackUrl) {
  return fetch(request)
    .then((response) => {
      const copy = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      return response;
    })
    .catch(() => caches.match(request).then((cached) => cached || caches.match(fallbackUrl)));
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  const isLatest = url.pathname.endsWith("/data/latest.csv") || url.pathname.endsWith("data/latest.csv");
  const isHistory = url.pathname.endsWith("/data/bp-2-digits.csv") || url.pathname.endsWith("data/bp-2-digits.csv");
  const isGithubLatest = url.hostname === "raw.githubusercontent.com" && url.pathname.endsWith("/data/latest.csv");

  if (isLatest || isGithubLatest) {
    event.respondWith(networkFirst(event.request, "./data/latest.csv"));
    return;
  }

  if (isHistory) {
    event.respondWith(networkFirst(event.request, "./data/bp-2-digits.csv"));
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
