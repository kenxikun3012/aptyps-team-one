"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { Globe, Image as ImageIcon, Users, BookOpen, BriefcaseBusiness, House, FolderOpen } from "lucide-react";
import { burmese, english } from "./copy";

const key = "atu-language";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

export function useLanguage() {
  const my = useSyncExternalStore(subscribe, () => localStorage.getItem(key) === "my", () => false);
  useEffect(() => {
    document.documentElement.lang = my ? "my" : "en";
    return () => { document.documentElement.lang = "en"; };
  }, [my]);
  return my ? burmese : english;
}

export function Language() {
  const t = useLanguage();
  function toggle() {
    localStorage.setItem(key, t === english ? "my" : "en");
    window.dispatchEvent(new Event("storage"));
  }
  return (
    <button className="language" aria-label={t.language} onClick={toggle}>
      <Globe size={18} /><span lang={t === english ? "my" : "en"}>{t === english ? "မြန်မာ" : "English"}</span>
    </button>
  );
}

export function Brand() {
  return (
    <Link className="brand" href="/" lang="en">
      <svg viewBox="0 0 44 44" width="42" height="42" aria-hidden="true">
        {Array.from({length: 8}, (_, i) => (
          <ellipse key={i} cx="22" cy="11" rx="5.7" ry="10.3" fill="currentColor" transform={`rotate(${i * 45} 22 22)`} />
        ))}
        <circle cx="22" cy="22" r="5.2" fill="#f1dfd0" />
      </svg>
      <span>Atu Hlun<b>.</b></span>
    </Link>
  );
}

export const icons = {
  home: House, community: Users, academy: BookOpen,
  opportunities: BriefcaseBusiness, portfolio: FolderOpen,
};

export function PhotoSlot({ label }: { label: string }) {
  return <div className="photo-slot" role="img" aria-label={label}><ImageIcon size={44} strokeWidth={1.25} /></div>;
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
