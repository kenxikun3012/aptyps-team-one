"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { Globe, Moon, Sun, Users, BookOpen, BriefcaseBusiness, House, FolderOpen } from "lucide-react";
import studyPhoto from "../../../public/study-together.jpg";
import { burmese, english } from "./copy";

const key = "atu-language";
let languageOverride: string | undefined;

function isBurmese() {
  try {
    return (languageOverride ?? localStorage.getItem(key)) === "my";
  } catch {
    return languageOverride === "my";
  }
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

// Connection state: false after the browser goes offline or a request fails for lack of network
// (navigator.onLine alone says "online" on Wi-Fi with no internet). While offline, a cheap health
// check runs every 15 seconds so the app notices when the connection is back.
let online = true;
let connectionKnown = false;
let probe: ReturnType<typeof setInterval> | undefined;
const connectionListeners = new Set<() => void>();

function startProbe() {
  if (probe === undefined && connectionListeners.size) probe = setInterval(checkConnection, 15_000);
}

function stopProbe() {
  clearInterval(probe);
  probe = undefined;
}

async function checkConnection() {
  try {
    const response = await fetch("/api/health", { cache: "no-store" });
    if (response.ok) setConnection(true);
  } catch {
    // Still offline; the probe tries again.
  }
}

export function setConnection(next: boolean) {
  if (next === online) return;
  online = next;
  if (online) stopProbe();
  else startProbe();
  connectionListeners.forEach(listener => listener());
}

function subscribeConnection(listener: () => void) {
  if (!connectionKnown) {
    connectionKnown = true;
    online = navigator.onLine;
  }
  connectionListeners.add(listener);
  if (!online) startProbe();
  const goOnline = () => setConnection(true);
  const goOffline = () => setConnection(false);
  window.addEventListener("online", goOnline);
  window.addEventListener("offline", goOffline);
  return () => {
    connectionListeners.delete(listener);
    if (!connectionListeners.size) stopProbe();
    window.removeEventListener("online", goOnline);
    window.removeEventListener("offline", goOffline);
  };
}

export function useOnline() {
  return useSyncExternalStore(subscribeConnection, () => online, () => true);
}

// Saved pages and posts belong to whoever was signed in; Sign Out removes them (shared phones).
// App files (static cache) stay, since they hold nothing personal.
export async function clearSavedData() {
  try {
    if (!("caches" in window)) return;
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("atu-pages-") || key.startsWith("atu-data-")).map(key => caches.delete(key)));
  } catch {
    // Nothing saved, or storage is blocked; there is nothing to clear.
  }
}

export function useLanguage() {
  const my = useSyncExternalStore(subscribe, isBurmese, () => false);
  return my ? burmese : english;
}

export function Language() {
  const t = useLanguage();
  useEffect(() => {
    document.documentElement.lang = t === burmese ? "my" : "en";
  }, [t]);

  function toggle() {
    const next = t === english ? "my" : "en";
    try {
      localStorage.setItem(key, next);
      languageOverride = undefined;
    } catch {
      languageOverride = next;
    }
    window.dispatchEvent(new Event("storage"));
  }
  return (
    <button className="language" aria-label={t.language} onClick={toggle}>
      <Globe size={18} /><span lang={t === english ? "my" : "en"}>{t === english ? "မြန်မာ" : "English"}</span>
    </button>
  );
}

export function ThemeToggle() {
  const t = useLanguage();
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("atu-theme", next);
    } catch {
      // Private browsing may restrict storage. The tab can still switch themes.
    }
  }

  return (
    <button className="theme-toggle" type="button" onClick={toggle}>
      <span className="to-dark"><Moon size={20} /><span className="sr-only">{t.darkMode}</span></span>
      <span className="to-light"><Sun size={21} /><span className="sr-only">{t.lightMode}</span></span>
    </button>
  );
}

export function Brand() {
  return (
    <Link className="brand" href="/" lang="en">
      <svg viewBox="0 0 48 44" width="44" height="41" fill="currentColor" aria-hidden="true">
        <path d="M1 16c11 1 19 7 22 23C16 33 9 32 1 32zm46 0c-11 1-19 7-22 23 7-6 14-7 22-7z" />
        <path d="M8 6c10 3 15 11 15 24C19 21 15 17 8 15zm32 0C30 9 25 17 25 30c4-9 8-13 15-15z" fill="var(--accent)" />
        <path d="M24 0c-5 6-5 10 0 16 5-6 5-10 0-16Z" fill="var(--accent)" />
      </svg>
      <span>Atu Hlan</span>
    </Link>
  );
}

export const icons = {
  home: House, community: Users, academy: BookOpen,
  opportunities: BriefcaseBusiness, portfolio: FolderOpen,
};

export function StudyPhoto() {
  return (
    <Image className="study-photo" alt="" src={studyPhoto} placeholder="blur"
      sizes="(max-width: 740px) 100vw, 62vw" preload />
  );
}

export function CourseCover() {
  return <div className="course-cover" aria-hidden="true" />;
}

export function Progress({ finished = false }: { finished?: boolean }) {
  const t = useLanguage();
  const count = finished ? 6 : 5;
  return (
    <div className="course-progress">
      <progress aria-label={t.course} max={6} value={count} />
      <div><span>{t.progress(count)}</span><strong>{Math.round(count / 6 * 100)}%</strong></div>
    </div>
  );
}
