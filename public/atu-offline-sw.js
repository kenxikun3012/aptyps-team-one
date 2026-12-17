/* Only the public learning pack is cached. Never cache account pages or API results. */
const CACHE = "atu-offline-pack-v1";
const PACK = ["/offline/index.html", "/offline/offline.css", "/offline/offline.js", "/offline/bestie-demo.js", "/offline/icon-192.png", "/offline/icon-512.png", "/offline/manifest.webmanifest"];
const PACK_SET = new Set(PACK);
async function downloadPack() {
  const cache = await caches.open(CACHE);
  await cache.addAll(PACK.map(path => new Request(path, {cache:"reload",credentials:"omit",redirect:"error"})));
}
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    await downloadPack();
    await self.skipWaiting();
  })());
});
self.addEventListener("message", event => {
  if (event.data !== "download-public-pack" || !event.ports[0]) return;
  event.waitUntil(downloadPack().then(
    () => event.ports[0].postMessage({ok:true}),
    () => event.ports[0].postMessage({ok:false})
  ));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(key => key.startsWith("atu-offline-pack-") && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (PACK_SET.has(url.pathname) && !url.search) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(url.pathname)) || fetch(req);
    })());
    return;
  }
  if (req.mode === "navigate") {
    event.respondWith((async () => {
      try { return await fetch(req); }
      catch {
        const cached = await (await caches.open(CACHE)).match("/offline/index.html");
        if (cached) return cached;
        return new Response("Offline pack not available. Reconnect and download it from Atu Hlan.", {status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
      }
    })());
  }
});
