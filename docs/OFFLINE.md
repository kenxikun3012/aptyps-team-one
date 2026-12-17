# Atu Hlan Offline Academy
Based on Aca archive commit 1cded5690e22dab11d0b68bdac73447f9f5bd124 with Bestie-Aca-Corrected.patch applied. No extra dependencies or database migrations.
## Try it
1. Apply the Offline Academy patch after running git apply --check. Start the existing Next.js app on localhost using npm.cmd run dev (or npm run dev). For deployment, use HTTPS. Keep the existing Neon environment.
2. Open the home page or Academy and choose Offline learning. Click Download learning pack and wait for the ready status.
3. In browser developer tools (F12), Network, change the connection to Offline. Reload the page. The sample lesson, progress, quiz, notes and local Bestie chat should be available. You can also open the homepage while offline; the service worker falls back to the public learning pack.
4. Mark the lesson complete, answer the quiz, save notes, reload and check that progress is retained. Use the language switch to test Burmese. Click Clear saved progress and notes to remove local data.
5. Restore connectivity; Return to Atu Hlan opens the existing online website. The manifest enables installation in supported browsers after requirements are met. On a mobile browser, use Add to Home Screen if offered.
## Architecture and privacy
- public/atu-offline-sw.js: Explicit-download service worker caches seven public pack assets, with a network-first navigation fallback. Never puts signed-in pages, account data, API responses or POST requests in its cache.
- public/offline: standalone HTML/CSS/JS, original offline sample lesson, quiz, local notes, PWA manifest and lightweight icons, a shared bilingual Bestie scripted reply module.
- Bestie chat widget uses local mode when the browser reports offline. It does not upload that conversation on reconnection; start a new chat for online AI.
- Local learning progress and notes are browser-only, not associated with a Neon user, and may be removed by browser storage eviction. Never store private content on a shared browser. Notes and progress can be cleared manually. Offline Bestie messages are not persisted.
- This Aca version has only a sample learning dashboard and no server course progress API. This feature intentionally does not claim to sync progress to Neon. Later integration should use account-scoped, idempotent sync and consent, not cache private pages. Community, marketplace data, sign-in and live AI need connectivity. If extending the pack, bump both cache version constants and update both asset lists.
## Verification
Production build passed using dummy Neon configuration and the existing local auth-peer compatibility fix. Six Node tests passed (three existing Bestie tests and three new service-worker/asset tests); TypeScript and ESLint checked. Actual HTTP smoke test confirmed all public pack assets and service worker return 200 with expected types; Bestie demo API still returned a reply. Offline worker tests simulate loss of internet in a mocked environment; browser end-to-end testing and actual mobile installation still need to be performed. No real database or credentials were used.
