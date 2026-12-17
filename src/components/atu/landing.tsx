"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, Menu, X, Play } from "lucide-react";
import { Brand, Language, icons, Progress, useLanguage } from "./shared";

const topics = ["community", "academy", "opportunities"] as const;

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
            {topics.map(id => <Link key={id} href={`/?preview=${id}`}>{t[id]}</Link>)}
            <Link className="mobile-only" href="/auth/sign-in">{t.signIn}</Link>
          </nav>
          <div className="nav-actions">
            <Language />
            <Link className="login" href="/auth/sign-in">{t.signIn}</Link>
            <Link className="primary" href="/auth/sign-up">{t.start}</Link>
            <button ref={menuButton} className="mobile-only" aria-controls="topics" aria-label={t.menu} aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main>
        <div className="wrap welcome">
          <section>
            <h1>{t.headline}<br /><em>{t.emphasis}</em></h1>
            <p>{t.intro}</p>
            <div className="actions">
              <Link className="primary" href="/auth/sign-up">{t.join}<ArrowRight size={19} /></Link>
              <Link className="secondary" href="/?preview=home">{t.preview}</Link>
              <a className="secondary" href="/offline/index.html">↓ {t.language === "Switch to Burmese" ? "Offline learning" : "အင်တာနက်မလို သင်တန်းများ"}</a>
            </div>
          </section>
          <aside className="deck">
            <Link href="/?preview=lesson" className="course-paper">
              <div className="cover">
                <BookOpen strokeWidth={1.35} size={68} />
              </div>
              <div className="paper-body">
                <h2>{t.course}</h2>
                <Progress />
                <div className="paper-foot">
                  <span><Play size={16} />{t.lessonPreview}</span>
                  <small>{t.sample}</small>
                </div>
              </div>
            </Link>
          </aside>
        </div>
        <section className="discover">
          <div className="wrap">
            <h2>{t.explore}</h2>
            <div className="paths">
              {topics.map(id => {
                const Icon = icons[id];
                return (
                  <Link key={id} href={`/?preview=${id}`} className={id}>
                    <h3><Icon />{t[id]}<ArrowUpRight size={19} /></h3>
                    <p>{t.topics[id]}</p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </main>
      <footer className="wrap"><Brand /><Link href="/auth/sign-in">{t.signIn}<ArrowRight size={17} /></Link></footer>
    </div>
  );
}
