"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, GraduationCap, LayoutDashboard, Menu, Play, X } from "lucide-react";
import { Brand, CourseCover, Language, StudyPhoto, ThemeToggle, icons, useLanguage } from "./shared";

const topics = ["academy", "community", "opportunities"] as const;

export default function Landing() {
  const t = useLanguage();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const navigation = useRef<HTMLElement>(null);

  useEffect(() => {
    if (open) navigation.current?.querySelector("a")?.focus();
  }, [open]);

  return (
    <div className="atu landing">
      <header
        onBlur={e => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
        onKeyDown={e => {
          if (open && e.key === "Escape") {
            setOpen(false);
            menuButton.current?.focus();
          }
        }}
      >
        <div className="wrap">
          <Brand />
          <nav ref={navigation} id="topics" className={open ? "expanded" : ""} aria-label={t.menu}>
            <Link href="/" aria-current="page" onClick={() => setOpen(false)}>{t.home}</Link>
            {topics.map(id => <Link key={id} href={`/?preview=${id}`}>{t[id]}</Link>)}
            <Link className="mobile-only" href="/auth/sign-in">{t.signIn}</Link>
            <Link className="menu-signup" href="/auth/sign-up">{t.start}</Link>
          </nav>
          <div className="nav-actions">
            <Language />
            <ThemeToggle />
            <Link className="login" href="/auth/sign-in">{t.signIn}</Link>
            <Link className="primary" href="/auth/sign-up">{t.start}</Link>
            <button ref={menuButton} className="mobile-only" aria-controls="topics" aria-label={t.menu} aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main>
        <div className="landscape">
          <section className="wrap welcome">
            <div className="invitation">
              <div className="eyebrow"><GraduationCap size={21} />{t.eyebrow}</div>
              <h1>{t.headline}<br /><em>{t.emphasis}</em></h1>
              <p>{t.intro}</p>
              <div className="actions">
                <Link className="primary" href="/auth/sign-up">{t.join}<ArrowRight size={18} /></Link>
                <Link className="secondary" href="/?preview=home"><LayoutDashboard size={18} />{t.preview}</Link>
                <a className="secondary" href="/offline/index.html">↓ {t.language === "Switch to Burmese" ? "Offline learning" : "အင်တာနက်မလို သင်တန်းများ"}</a>
              </div>
            </div>
            <div className="study-frame">
              <StudyPhoto />
              <Link className="lesson-preview glass" href="/?preview=lesson">
                <CourseCover />
                <div className="preview-copy">
                  <span>{t.lessonPreview}</span>
                  <h2>{t.course}</h2>
                </div>
                <span className="play"><Play size={18} fill="currentColor" /></span>
              </Link>
            </div>
          </section>
          <section className="wrap paths" aria-label={t.explore}>
            {topics.map(id => {
              const Icon = icons[id];
              return (
                <Link key={id} href={`/?preview=${id}`} className={id}
                  onPointerMove={event => {
                    if (event.pointerType !== "mouse") return;
                    const card = event.currentTarget;
                    const { left, top } = card.getBoundingClientRect();
                    card.style.setProperty("--shine-x", `${event.clientX - left}px`);
                    card.style.setProperty("--shine-y", `${event.clientY - top}px`);
                  }}
                >
                  <div className="glass path-card">
                    <div className="path-icons">
                      <span className="app-icon"><Icon size={28} strokeWidth={1.9} /></span>
                      <span className="open-path"><ArrowUpRight size={19} /></span>
                    </div>
                    <h2>{t[id]}</h2>
                    <p>{t.topics[id]}</p>
                  </div>
                </Link>
              );
            })}
          </section>
        </div>
      </main>
      <footer className="wrap"><Brand /><Link href="/auth/sign-in">{t.signIn}<ArrowRight size={17} /></Link></footer>
    </div>
  );
}
