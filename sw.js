// Смены няни — service worker.
// Страницу (index.html) всегда берём из сети, а кеш нужен только без интернета.
// Поэтому новая версия приложения появляется сразу после загрузки на сайт.
const CACHE = "nanny-2026-12-10";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k); // стираем старые кеши
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return; // Firebase и прочее — напрямую

  // Страница: сначала сеть, кеш — только если сети нет
  if (req.mode === "navigate" || req.destination === "document") {
    e.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: "no-store" });
        const c = await caches.open(CACHE); c.put("./", res.clone());
        return res;
      } catch (err) {
        return (await caches.match("./")) || (await caches.match(req)) || Response.error();
      }
    })());
    return;
  }

  // Иконки, манифест: отдаём из кеша и тихо обновляем
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(req);
    const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  })());
});
