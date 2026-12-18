/* Atu Hlan service worker: installable app + offline reading.
 * Plan: docs/superpowers/plans/2026-12-17-pwa-offline.md (step 4).
 * Bump VERSION to drop every cache from the previous release. */
const VERSION = "v1";
const STATIC_CACHE = `atu-static-${VERSION}`;
const PAGES_CACHE = `atu-pages-${VERSION}`;
const DATA_CACHE = `atu-data-${VERSION}`;
const CURRENT = [STATIC_CACHE, PAGES_CACHE, DATA_CACHE];

const PRECACHE = [
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];
// On a slow connection, show the saved copy after this long instead of an endless spinner.
const NETWORK_TIMEOUT_MS = 6000;

const FEED_PATH = /^\/api\/posts$/;
const COMMENTS_PATH = /^\/api\/posts\/[0-9a-f-]{36}\/comments$/i;
const ASSET_PATH = /\.(?:jpe?g|png|svg|webp|avif|gif|ico|woff2?)$/i;

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith("atu-") && !CURRENT.includes(key)).map(key => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

// The first visit loads before this worker controls the page, so the page sends what it loaded.
self.addEventListener("message", event => {
  const data = event.data;
  if (!data || data.type !== "save-current" || !Array.isArray(data.assets)) return;
  const sameOrigin = url => {
    try { return new URL(url).origin === self.location.origin; } catch { return false; }
  };
  event.waitUntil((async () => {
    const assets = data.assets.filter(url => sameOrigin(url) && new URL(url).pathname.startsWith("/_next/static/"));
    const staticCache = await caches.open(STATIC_CACHE);
    await Promise.all(assets.map(async url => {
      if (await staticCache.match(url)) return;
      const response = await fetch(url).catch(() => null);
      if (storable(response)) await staticCache.put(url, response);
    }));
    if (typeof data.page === "string" && sameOrigin(data.page) && !new URL(data.page).pathname.startsWith("/auth/")) {
      const response = await fetch(data.page, { credentials: "same-origin" }).catch(() => null);
      if (storable(response) && (response.headers.get("content-type") || "").includes("text/html")) {
        await (await caches.open(PAGES_CACHE)).put(data.page, response);
      }
    }
  })());
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;

  if (path.startsWith("/auth/") || path.startsWith("/api/auth/")) return;
  if (path.startsWith("/_next/static/")) return event.respondWith(cacheFirst(request));
  if (path.startsWith("/_next/image") || path.startsWith("/icons/") || ASSET_PATH.test(path)) {
    return event.respondWith(staleWhileRevalidate(event, request));
  }
  if (FEED_PATH.test(path) || COMMENTS_PATH.test(path)) return event.respondWith(savedData(event, request));
  if (path.startsWith("/api/")) return;
  // Client-side navigations fetch RSC payloads; when they fail Next.js falls back to a full
  // page load, which the navigate branch below answers from the saved pages.
  if (request.headers.get("RSC") === "1") return;
  if (request.mode === "navigate") return event.respondWith(page(event, request));
});

function storable(response) {
  return response && response.ok && !response.redirected && response.type === "basic";
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (storable(response)) {
    const cache = await caches.open(STATIC_CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

async function staleWhileRevalidate(event, request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  const fresh = fetch(request).then(async response => {
    if (storable(response)) await cache.put(request, response.clone());
    return response;
  });
  if (cached) {
    event.waitUntil(fresh.catch(() => undefined));
    return cached;
  }
  return fresh;
}

// Resolves with the network response, or rejects on failure; `slow` fires when the timeout passes.
function networkWithTimeout(request, onSlow) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(onSlow, NETWORK_TIMEOUT_MS);
    fetch(request).then(
      response => { clearTimeout(timer); resolve(response); },
      error => { clearTimeout(timer); reject(error); },
    );
  });
}

/* Network first with a saved fallback. `store` saves a good response; `fallback` answers when
 * the network fails, or after the timeout when a saved copy exists. */
function networkFirst(event, request, { store, saved, fallback }) {
  return new Promise(resolve => {
    let settled = false;
    const finish = response => {
      if (!settled) { settled = true; resolve(response); }
    };
    const network = networkWithTimeout(request, async () => {
      const copy = await saved();
      if (copy) finish(copy);
    });
    event.waitUntil(
      network
        .then(async response => {
          if (storable(response)) await store(response.clone());
          finish(response);
        })
        .catch(async () => finish(await fallback())),
    );
  });
}

function page(event, request) {
  const saved = () => caches.match(request, { cacheName: PAGES_CACHE });
  return networkFirst(event, request, {
    saved,
    store: async response => {
      if (!(response.headers.get("content-type") || "").includes("text/html")) return;
      const cache = await caches.open(PAGES_CACHE);
      await cache.put(request, response);
    },
    fallback: async () => {
      const exact = await saved();
      if (exact) return exact;
      const path = new URL(request.url).pathname;
      if (path.startsWith("/dashboard")) {
        const dashboard = await caches.match("/dashboard", { cacheName: PAGES_CACHE });
        if (dashboard) return dashboard;
      }
      return offlinePage();
    },
  });
}

function savedData(event, request) {
  const saved = () => caches.match(request, { cacheName: DATA_CACHE });
  return networkFirst(event, request, {
    saved,
    store: async response => {
      // Stamp the copy so the feed can say when these posts were saved.
      const headers = new Headers(response.headers);
      headers.set("x-atu-saved-at", new Date().toISOString());
      const body = await response.blob();
      const cache = await caches.open(DATA_CACHE);
      await cache.put(request, new Response(body, { status: response.status, statusText: response.statusText, headers }));
    },
    fallback: async () => (await saved()) || new Response(JSON.stringify({ error: "offline" }), {
      status: 503,
      headers: { "content-type": "application/json", "x-atu-offline": "1" },
    }),
  });
}

// Self-contained (no scripts, no app files) so it always renders, in both languages.
function offlinePage() {
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Offline · Atu Hlan</title><meta name="theme-color" content="#092758">
<style>
  :root { color-scheme: light dark; --bg:#ecf4ff; --ink:#081d43; --muted:#4a5a78; --card:#ffffffcc; --line:#c9d8f0; --accent:#125bc2; --action:#092758; --on:#fff; }
  @media (prefers-color-scheme: dark) { :root { --bg:#06142d; --ink:#f7fbff; --muted:#a9bad6; --card:#0d2148cc; --line:#21407a; --accent:#92c7ff; --action:#f3f8ff; --on:#06142d; } }
  * { box-sizing: border-box; }
  body { margin:0; min-height:100dvh; display:grid; place-items:center; padding:24px; background:linear-gradient(163deg,var(--bg),color-mix(in srgb,var(--accent) 18%,var(--bg))); color:var(--ink); font:16px/1.55 system-ui,"Noto Sans Myanmar","Segoe UI",sans-serif; }
  main { width:min(100%,460px); padding:clamp(24px,5vw,40px); border:1px solid var(--line); border-radius:30px; background:var(--card); }
  .brand { display:flex; align-items:center; gap:10px; font-weight:750; font-size:20px; margin-bottom:28px; }
  h1 { font-size:30px; line-height:1.15; margin:0 0 8px; }
  p { margin:0 0 6px; color:var(--muted); }
  [lang=my] { line-height:1.9; }
  hr { border:0; border-top:1px solid var(--line); margin:20px 0; }
  .button { display:inline-flex; align-items:center; margin-top:24px; min-height:48px; padding:12px 24px; border-radius:999px; background:var(--action); color:var(--on); font-weight:650; text-decoration:none; }
  .button:focus-visible { outline:3px solid var(--accent); outline-offset:3px; }
</style></head>
<body><main>
  <div class="brand"><svg viewBox="0 0 48 44" width="38" height="35" aria-hidden="true"><path fill="currentColor" d="M1 16c11 1 19 7 22 23C16 33 9 32 1 32zm46 0c-11 1-19 7-22 23 7-6 14-7 22-7z"/><path fill="#5d9be6" d="M8 6c10 3 15 11 15 24C19 21 15 17 8 15zm32 0C30 9 25 17 25 30c4-9 8-13 15-15zM24 0c-5 6-5 10 0 16 5-6 5-10 0-16Z"/></svg>Atu Hlan</div>
  <h1>You’re offline</h1>
  <p>This page hasn’t been saved on this device yet. Pages, courses and posts you opened before still work.</p>
  <hr>
  <h1 lang="my">အင်တာနက် မရှိပါ</h1>
  <p lang="my">ဒီစာမျက်နှာကို ဒီဖုန်းထဲမှာ မသိမ်းရသေးပါ။ အရင်က ဖွင့်ခဲ့တဲ့ စာမျက်နှာ၊ သင်တန်းနဲ့ ပို့စ်တွေကို ဆက်ကြည့်လို့ ရပါတယ်။</p>
  <a class="button" href="">Try again · ထပ်ကြိုးစားမယ်</a>
</main></body></html>`;
  return new Response(html, { status: 503, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
