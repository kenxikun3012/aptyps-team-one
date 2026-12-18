# PWA and Offline Mode — Step-by-step Implementation List

**Goal:** Atu Hlan can be installed like an app, and when there is no internet the website itself,
the courses and the posts people already loaded still open. Posting, liking, commenting and
signing in need a connection and say so.

**Approach:** A web app manifest plus a small hand-written service worker (`public/sw.js`), no
extra library. Course content is already part of the app bundle, so caching the app shell makes
courses work offline. Posts and comments are cached the last time they loaded.

**Source:** `node_modules/next/dist/docs/app/guides/progressive-web-apps.md` (manifest, sw.js
headers) and `offline-support.md` (a full offline reload needs a service worker).

## Rules that apply to every step

- The service worker only runs in production builds (`next build` + `next start`), never in `next dev`.
- Only same-origin GET requests are ever cached. Sign-in (`/auth/*`, `/api/auth/*`) and every
  other `/api/*` route except the two post feeds are never cached.
- Never cache a redirected or non-OK response (a signed-out visit to `/dashboard` redirects to sign-in).
- Shared phones: Sign Out deletes every saved page and post before leaving the dashboard.
- Writes are never queued for later. Offline, the buttons are disabled with a short reason.
- Cache names are versioned (`atu-static-v1`, `atu-pages-v1`, `atu-data-v1`); bumping the version
  clears old caches on the next visit.

---

## Step 1 — App icons

- [x] Create `public/icons/icon.svg`: the Atu Hlan brand mark (same paths as `Brand` in
      `src/components/atu/shared.tsx`) in white and light blue on the `--action` navy `#092758`,
      on a full-bleed square so it also works as a maskable icon (mark inside the middle 60%).
- [x] Generate PNGs from it with `sharp` (already installed): `icon-192.png`, `icon-512.png`,
      `icon-maskable-512.png`, and `apple-touch-icon.png` (180×180), all in `public/icons/`.
- **Done when:** the four PNGs open and show the mark centred, not clipped.

## Step 2 — Web app manifest and install metadata

- [x] Create `src/app/manifest.ts` returning: name `Atu Hlan`, short_name `Atu Hlan`,
      description (same as the layout metadata), `start_url: "/dashboard"`, `scope: "/"`,
      `display: "standalone"`, `background_color: "#ecf4ff"`, `theme_color: "#092758"`, icons
      192 and 512 (`purpose: "any"`) and the maskable 512 (`purpose: "maskable"`).
- [x] In `src/app/layout.tsx`: add `appleWebApp` (capable, title `Atu Hlan`), the apple-touch
      icon, and an exported `viewport` with `themeColor` for light (`#ecf4ff`) and dark (`#06142d`).
- **Done when:** `/manifest.webmanifest` returns the JSON above, and the browser's install
  check finds no manifest errors.

## Step 3 — Offline fallback page

- [x] ~~A Next.js `/offline` route~~ — **changed during testing:** a Next page needs its own script
      files, which are never saved for a page the visitor hasn't opened, so it crashed into
      "This page couldn't load". The fallback is now plain HTML built inside `public/sw.js`
      (`offlinePage()`): no scripts, styles inline, English and Burmese, light and dark, and a
      "Try again" link that reloads the same address.
- **Done when:** opening a never-visited page offline shows the bilingual offline card.

## Step 4 — Service worker

- [x] Create `public/sw.js` with:
  - **install:** precache `/manifest.webmanifest` and the icons; `skipWaiting()`.
  - **message `save-current`:** the first visit loads before the worker controls the page, so the
    page sends its URL and the `/_next/static/*` files it loaded; the worker saves them.
  - **activate:** delete caches whose names start with `atu-` but are not the current versions;
    `clients.claim()`.
  - **fetch**, in this order:
    1. Not GET, or not same origin → leave alone (browser handles it).
    2. `/auth/*` or `/api/auth/*` → leave alone.
    3. `/_next/static/*` → cache first, `atu-static-v1` (files are content-hashed).
    4. `/_next/image*`, `/icons/*`, and `.jpg/.png/.svg/.webp/.woff2` → stale-while-revalidate, `atu-static-v1`.
    5. `GET /api/posts` and `GET /api/posts/<id>/comments` → network first. A good response is
       stored in `atu-data-v1` with an added `x-atu-saved-at` header (ISO time). Offline: serve
       the stored copy for that exact URL; if there is none, answer
       `503 {"error":"offline"}` with `x-atu-offline: 1`.
    6. Any other `/api/*` → leave alone.
    7. Page navigations (`request.mode === "navigate"`) → network first; store good,
       non-redirected HTML in `atu-pages-v1`. Offline: stored page for that URL, else the stored
       `/dashboard` page for dashboard URLs, else the built-in offline card (step 3).
    8. Next.js RSC requests (header `RSC: 1`) → leave alone; when they fail, Next.js falls back to
       a full page load, which step 7 handles.
- [x] In `next.config.ts` add `headers()` for `/sw.js`:
      `Content-Type: application/javascript; charset=utf-8`,
      `Cache-Control: no-cache, no-store, must-revalidate`,
      `Content-Security-Policy: default-src 'self'; script-src 'self'`.
- **Done when:** after one online visit, stopping the server and reloading `/dashboard` and
  `/?preview=community` still shows the page, the course, and the posts.

## Step 5 — Register the service worker

- [x] Create `src/components/service-worker.tsx` (client): in production only, register
      `/sw.js` with `{ scope: "/", updateViaCache: "none" }` after the page loads. On a first visit
      (no controller yet) post `save-current` with the page URL and loaded app files. Render nothing.
- [x] Render it once in `src/app/layout.tsx`.
- **Done when:** DevTools → Application shows `sw.js` activated on the production build and
  nothing registered in `next dev`.

## Step 6 — Offline state in the interface

- [x] Add `useOnline()` to `src/components/atu/shared.tsx` (browser `online`/`offline` events via
      `useSyncExternalStore`; server snapshot `true`).
- [x] Dashboard: when offline, show a slim status strip under the header:
      "You're offline. Showing saved pages and posts." (`role="status"`).
- [x] Community feed (`community-feed.tsx`):
  - Read `x-atu-saved-at` from the posts response; when present, show
    "Saved posts from <time>" above the list.
  - Offline: disable the composer's Post button, like buttons, comment send, delete, search box
    and sort, with the hint "You need a connection for this." Viewing posts and opening
    already-loaded comments still works.
  - A `503 offline` answer shows "These posts haven't been saved on this device yet." instead of
    the generic error.
- [x] English and Burmese copy for every new string.
- **Done when:** with the server stopped, the feed shows saved posts with the saved time, and
  every write control is disabled with the hint.

## Step 7 — Clear saved data on Sign Out

- [x] Add `clearSavedData()` (in `src/components/atu/shared.tsx` or a small
      `src/lib/offline-cache.ts`): deletes the `atu-pages-*` and `atu-data-*` caches; ignores
      browsers without the Cache API.
- [x] Call it in the dashboard's `signOut()` after a successful sign-out, before redirecting.
- **Done when:** after Sign Out, DevTools → Cache Storage holds only `atu-static-v1`.

## Step 8 — Verify

Note: the Claude app's built-in browser pane cannot register service workers, so the offline run
used a headless Microsoft Edge with a throwaway profile, driven over the DevTools protocol, with
the :3001 server stopped to cut the connection.

- [x] `npm run lint`, `npm run typecheck` (only the known `agora*` errors), `npm test`.
- [x] `npm run build`, then `npx next start -p 3001` (leave the dev server on :3000 alone).
- [x] In the browser: open `http://localhost:3001/?preview=community` and `/?preview=lesson`,
      check the manifest and the service worker are active, then stop the :3001 server and reload:
      the dashboard, the course lesson and the saved posts appear, the offline strip shows, write
      controls are disabled. Open a never-visited URL → the offline page.
- [x] Restart the server, reload: fresh posts load and the strip disappears.

## Not in this round

- Push notifications, background sync, queued posts.
- Offline video/course downloads (courses are text in the bundle today).
- Caching the portfolio and profile APIs (add them to the step 4 rule 5 list when they exist).
