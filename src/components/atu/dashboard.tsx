"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowRight, Bell, Bookmark, Check, ChevronRight, Coffee,
  FolderOpen, LogOut, PlayCircle, Search, UserRound,
} from "lucide-react";
import { sections, type Screen } from "./copy";
import { Brand, Language, PhotoSlot, Progress, icons, useLanguage } from "./shared";

type Props = {
  initial?: Screen;
  member?: { name?: string | null };
};

export default function Dashboard({ initial = "home", member }: Props) {
  const t = useLanguage();
  const router = useRouter();
  const name = member ? member.name || t.profile : t.learner;
  const [screen, setScreen] = useState(initial);
  const [query, setQuery] = useState("");
  const [finished, setFinished] = useState(false);
  const [saved, setSaved] = useState(false);
  const [projects, setProjects] = useState<string[]>([]);
  const [anonymous, setAnonymous] = useState(false);
  const [reply, setReply] = useState("");
  const [error, setError] = useState(false);
  const content = useRef<HTMLElement>(null);
  const current = screen === "lesson" ? "academy" : screen;

  function visit(id: Screen) {
    setScreen(id);
    setQuery("");
    content.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  useEffect(() => {
    function onBestie(event: Event) {
      const id = (event as CustomEvent<string>).detail;
      if (["home","academy","lesson","community","opportunities","portfolio","profile"].includes(id)) {
        setScreen(id as Screen);
        setQuery("");
        content.current?.focus({preventScroll:true});
      }
    }
    window.addEventListener("bestie-navigate", onBestie);
    const requested = new URLSearchParams(window.location.search).get("bestie");
    if (requested) onBestie(new CustomEvent("bestie-navigate", {detail:requested}));
    return () => window.removeEventListener("bestie-navigate", onBestie);
  }, []);

  const shortcuts = [
    { id: "lesson", label: finished ? t.done : t.resume, Icon: finished ? Check : PlayCircle },
    { id: "community", label: t.cafe, Icon: Coffee },
    { id: "portfolio", label: t.update, Icon: FolderOpen },
  ] as const;
  const results = [
    { id: "lesson", label: t.course },
    { id: "lesson", label: t.lesson },
    { id: "community", label: t.room },
    { id: "opportunities", label: t.listing },
    ...sections.map(id => ({ id, label: t[id] })),
  ].filter(item => item.label.toLowerCase().includes(query.trim().toLowerCase()));

  async function signOut() {
    try {
      const { authClient } = await import("@/lib/auth/client");
      const result = await authClient.signOut();
      if (result.error) setError(true);
      else router.replace("/");
    } catch {
      setError(true);
    }
  }

  return (
    <div className="atu learner">
      <aside className="rail">
        <Brand />
        <nav aria-label={t.menu}>
          {sections.map(id => {
            const Icon = icons[id];
            return (
              <button key={id} aria-current={id === current ? "page" : undefined} onClick={() => visit(id)}>
                <Icon size={21} />{t[id]}
              </button>
            );
          })}
        </nav>
        <Link className="leave" href="/"><ArrowLeft size={18} />{t.exit}</Link>
      </aside>
      <div className="workspace">
        <header>
          <Brand />
          <div className="search" onBlur={e => {
            if (!e.currentTarget.contains(e.relatedTarget)) setQuery("");
          }} onKeyDown={e => {
            if (e.key === "Escape") setQuery("");
            if (e.key === "Enter" && e.target instanceof HTMLInputElement && results[0]) visit(results[0].id as Screen);
          }}>
            <Search size={18} />
            <input type="search" aria-label={t.search} placeholder={t.search} value={query} onChange={e => setQuery(e.target.value)} />
            {query.trim() && (
              <div className="results">
                {results.map(item => (
                  <button key={item.label} onClick={() => visit(item.id as Screen)}>{item.label}</button>
                ))}
                {!results.length && <p role="status">{t.noResults}</p>}
              </div>
            )}
          </div>
          <Language />
          <button aria-label={t.notifications} onClick={() => visit("notifications")}><Bell size={21} /></button>
          <button className="avatar" aria-label={t.profile} onClick={() => visit("profile")}><UserRound size={21} /></button>
        </header>
        <main ref={content} tabIndex={-1}>
          <div className="title-line">
            {screen !== "home" && <button className="back" onClick={() => visit("home")} aria-label={t.back}><ArrowLeft /></button>}
            <h1>{screen === "home" ? t.greeting(name) : screen === "community" ? t.room : t[screen]}</h1>
            <small>{t.demo}</small>
          </div>
          {screen === "home" ? (
            <>
              <p className="status">{t.course} · {t.progress(finished ? 6 : 5)}</p>
              <section className="feature">
                <div>
                  <h2>{t.hero} <em>{t.accent}</em></h2>
                  <button className="primary" onClick={() => visit("academy")}>{t.browse}<ArrowRight size={18} /></button>
                </div>
                <PhotoSlot label={t.featured} />
              </section>
              <section className="shortcuts" aria-label={t.shortcuts}>
                {shortcuts.map(({ id, label, Icon }) => (
                  <button key={id} className={id} onClick={() => visit(id)}>
                    <Icon />{label}<ChevronRight size={17} />
                  </button>
                ))}
              </section>
            </>
          ) : null}
          {(screen === "academy" || screen === "home") && <section className="detail"><h2>{t.language === "Switch to Burmese" ? "Offline Academy" : "အင်တာနက်မလို သင်တန်းများ"}</h2><p>{t.language === "Switch to Burmese" ? "Download a sample lesson and keep learning without internet." : "နမူနာသင်ခန်းစာ ဒေါင်းလုဒ်လုပ်ပြီး အင်တာနက်မရှိလည်း ဆက်လေ့လာပါ။"}</p><a className="secondary" href="/offline/index.html">↓ {t.language === "Switch to Burmese" ? "Open offline learning" : "သင်ခန်းစာ ဖွင့်မယ်"}</a></section>}
          {(screen === "academy" || screen === "home") && (
            <section className="course-row">
              <PhotoSlot label={t.course} />
              <div>
                <h2>{t.course}</h2>
                {screen === "academy" && <><p>{t.teacher}</p><p>{t.match}</p></>}
                <Progress finished={finished} />
              </div>
              <button className="secondary" onClick={() => visit("lesson")}>{t.next}<ArrowRight size={17} /></button>
            </section>
          )}
          {screen === "lesson" && (
            <section className="detail">
              <p>{t.course} · {t.next}</p>
              <p>{t.practice}</p>
              <Progress finished={finished} />
              {finished ? (
                <>
                  <strong role="status"><Check size={19} />{t.done}</strong>
                  <button className="primary" onClick={() => visit("portfolio")}>{t.addPhoto}<ArrowRight size={18} /></button>
                </>
              ) : <button className="primary" onClick={() => setFinished(true)}>{t.complete}<Check size={18} /></button>}
            </section>
          )}
          {screen === "community" && (
            <section className="detail cafe">
              <strong><UserRound size={18} />{t.author}</strong>
              <h2>{t.chat}</h2>
              <p>{t.advice}</p>
              <form onSubmit={e => {
                e.preventDefault();
                setReply(String(new FormData(e.currentTarget).get("reply")).trim());
              }}>
                <label><input type="checkbox" checked={anonymous} onChange={e => setAnonymous(e.target.checked)} />{t.anonymous}</label>
                <strong aria-live="polite"><UserRound size={18} />{anonymous ? t.author : name}</strong>
                <textarea required name="reply" placeholder={t.message} aria-label={t.message} />
                <button className="primary">{t.post}</button>
              </form>
              {reply && <p role="status"><b>{anonymous ? t.author : name}</b> · {reply}</p>}
            </section>
          )}
          {screen === "portfolio" && (
            <section className="detail">
              <h2>{name}</h2>
              <ul aria-live="polite">
                {[t.work, ...projects].map((project, i) => <li key={i}><FolderOpen size={19} />{project}</li>)}
              </ul>
              <form onSubmit={e => {
                e.preventDefault();
                const title = String(new FormData(e.currentTarget).get("title")).trim();
                if (!title) return;
                setProjects([...projects, title]);
                e.currentTarget.reset();
              }}>
                <label htmlFor="title">{t.title}</label>
                <input id="title" name="title" required pattern=".*\S.*" maxLength={100} />
                <button className="primary">{t.save}</button>
              </form>
            </section>
          )}
          {screen === "opportunities" && (
            <section className="detail">
              <h2>{t.listing}</h2>
              <p>{t.detail}</p><p>{t.skills}</p>
              <button className="primary" aria-pressed={saved} onClick={() => setSaved(!saved)}>
                {saved ? <Check size={18} /> : <Bookmark size={18} />}{saved ? t.saved : t.bookmark}
              </button>
            </section>
          )}
          {screen === "notifications" && <p className="status">{t.noUpdates}</p>}
          {screen === "profile" && (
            <section className="detail">
              <h2>{name}</h2>
              <button className="primary" onClick={() => visit("portfolio")}>{t.edit}</button>
              {member && <button onClick={signOut}><LogOut size={18} />{t.signOut}</button>}
              {error && <p role="alert">{t.signOutError}</p>}
              <Link href="/">{t.exit}</Link>
            </section>
          )}
          <p className="note">{t.temporary}</p>
        </main>
      </div>
    </div>
  );
}
