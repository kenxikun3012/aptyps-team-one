"use client";

import { useEffect } from "react";

// Registers public/sw.js (offline reading + install). Production only: in `next dev` a cached
// page would hide code changes.
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // Without a controller, this page loaded before the worker could see (and save) it.
    const firstVisit = !navigator.serviceWorker.controller;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then(() => navigator.serviceWorker.ready)
      .then(registration => {
        if (!firstVisit) return;
        const assets = performance
          .getEntriesByType("resource")
          .map(entry => entry.name)
          .filter(url => url.startsWith(`${location.origin}/_next/static/`));
        registration.active?.postMessage({ type: "save-current", page: location.href, assets });
      })
      .catch(() => {
        // Offline support is an extra; the site works the same without it.
      });
  }, []);
  return null;
}
