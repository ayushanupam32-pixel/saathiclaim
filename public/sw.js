/* Offline shell. Pages: network first, saved copy when offline. Built files: saved copy first.
   Nothing under /api/ is ever stored. */
const CACHE = "saathiclaim-v1";
const SHELL = ["/", "/case/story", "/case/papers", "/case/check", "/case/owed", "/case/plan", "/case/track", "/offer", "/rules"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  const save = (r) => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); } return r; };
  if (/^\/(_next\/static|ocr|samples)\//.test(url.pathname)) { e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(save))); return; }
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).then(save).catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || caches.match("/"))));
  else e.respondWith(fetch(e.request).then(save).catch(() => caches.match(e.request).then((hit) => hit || Response.error())));
});
