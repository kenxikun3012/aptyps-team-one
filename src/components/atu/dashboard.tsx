"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowRight, Bell, Bookmark, Check, ChevronRight, Coffee,
  FolderOpen, LogOut, MessageCircle, MessagesSquare, Mic, PanelLeftClose,
  PanelLeftOpen, PlayCircle, Search, UserRound,
} from "lucide-react";
import { sections, type Screen } from "./copy";
import CommunityFeed, { type OpenProfile } from "./community-feed";
import { Brand, CourseCover, Language, StudyPhoto, ThemeToggle, Progress, icons, useLanguage } from "./shared";

type Props = {
  initial?: Screen;
  member?: { name?: string | null };
};

const communityTabs = [
  { id: "posts", key: "posts", Icon: MessageCircle },
  { id: "groups", key: "discussionGroups", Icon: MessagesSquare },
  { id: "voice", key: "voiceRooms", Icon: Mic },
] as const;
type CommunityTab = (typeof communityTabs)[number]["id"];

export default function Dashboard({ initial = "home", member }: Props) {
  const t = useLanguage();
  const router = useRouter();
  const name = member ? member.name || t.profile : t.learner;
  const [screen, setScreen] = useState(initial);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [communityTab, setCommunityTab] = useState<CommunityTab>("posts");
  const [query, setQuery] = useState("");
  const [finished, setFinished] = useState(false);
  const [saved, setSaved] = useState(false);
  const [projects, setProjects] = useState<string[]>([]);
  const [error, setError] = useState(false);
  const [today, setToday] = useState<string | null>(null);
  const content = useRef<HTMLElement>(null);
  // Another member's name from the feed; null means the Profile screen shows your own.
  const [viewedProfile, setViewedProfile] = useState<string | null>(null);
  const current = screen === "lesson" ? "academy" : viewedProfile ? "community" : screen;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const locale = document.documentElement.lang === "my" ? "my-MM" : "en-US";
      setToday(new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "long",
        timeZone: "Asia/Yangon",
        year: "numeric",
      }).format(new Date()));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [t]);

  function visit(id: Screen) {
    setViewedProfile(null);
    setScreen(id);
    setQuery("");
    content.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  const openProfile: OpenProfile = author => {
    visit("profile");
    if (!author.isMine) setViewedProfile(author.name);
  };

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
    <div className={`atu learner${sidebarOpen ? "" : " rail-collapsed"}`}>
      <aside id="sidebar" className="rail">
        <Brand />
        <nav aria-label={t.menu}>
          {sections.map(id => {
            const Icon = icons[id];
            return (
              <button key={id} aria-current={id === current ? "page" : undefined} onClick={() => visit(id)} title={sidebarOpen ? undefined : t[id]}>
                <Icon size={21} /><span className="label">{t[id]}</span>
              </button>
            );
          })}
        </nav>
        <Link className="leave" href="/" title={sidebarOpen ? undefined : t.exit}><ArrowLeft size={18} /><span className="label">{t.exit}</span></Link>
      </aside>
      <div className="workspace">
        <header>
          <button
            className="sidebar-toggle"
            aria-label={sidebarOpen ? t.hideSidebar : t.showSidebar}
            aria-controls="sidebar"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <PanelLeftClose size={21} /> : <PanelLeftOpen size={21} />}
          </button>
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
          <ThemeToggle />
          <button aria-label={t.notifications} onClick={() => visit("notifications")}><Bell size={21} /></button>
          <button className="avatar" aria-label={t.profile} onClick={() => visit("profile")}><UserRound size={21} /></button>
        </header>
        <main ref={content} tabIndex={-1}>
          {screen !== "community" && (
            <div className="title-line">
              {screen !== "home" && <button className="back" onClick={() => visit(viewedProfile ? "community" : "home")} aria-label={viewedProfile ? t.backToCommunity : t.back}><ArrowLeft /></button>}
              <h1>{screen === "home" ? t.greeting(name) : t[screen]}</h1>
              <small>{today && t.demoDate(today)}</small>
            </div>
          )}
          {screen === "home" ? (
            <>
              <p className="status">{t.course} · {t.progress(finished ? 6 : 5)}</p>
              <section className="feature glass">
                <div>
                  <h2>{t.hero} <em>{t.accent}</em></h2>
                  <button className="primary" onClick={() => visit("academy")}>{t.browse}<ArrowRight size={18} /></button>
                </div>
                <StudyPhoto />
              </section>
              <section className="shortcuts" aria-label={t.shortcuts}>
                {shortcuts.map(({ id, label, Icon }) => (
                  <button key={id} className="glass" onClick={() => visit(id)}>
                    <span className={`app-icon ${id}`}><Icon size={21} /></span>{label}<ChevronRight size={17} />
                  </button>
                ))}
              </section>
            </>
          ) : null}
          {(screen === "academy" || screen === "home") && (
            <section className="course-row glass">
              <CourseCover />
              <div>
                <h2>{t.course}</h2>
                {screen === "academy" && <><p>{t.teacher}</p><p>{t.match}</p></>}
                <Progress finished={finished} />
              </div>
              <button className="secondary" onClick={() => visit("lesson")}>{t.next}<ArrowRight size={17} /></button>
            </section>
          )}
          {screen === "lesson" && (
            <section className="glass detail">
              <div>
                <strong>{!member && <>{t.sample} · </>}{t.course} · {t.next}</strong>
                <p>{t.teacher}</p>
              </div>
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
            <section className="community-view" aria-labelledby="community-title">
              <h1 id="community-title">{t.community}</h1>
              <div
                className="community-tabs"
                role="tablist"
                aria-label={t.communityTabs}
                onKeyDown={e => {
                  const index = communityTabs.findIndex(tab => tab.id === communityTab);
                  const last = communityTabs.length - 1;
                  const next =
                    e.key === "ArrowRight" ? (index + 1) % communityTabs.length :
                    e.key === "ArrowLeft" ? (index - 1 + communityTabs.length) % communityTabs.length :
                    e.key === "Home" ? 0 :
                    e.key === "End" ? last : null;
                  if (next === null) return;
                  e.preventDefault();
                  const id = communityTabs[next].id;
                  setCommunityTab(id);
                  document.getElementById(`community-tab-${id}`)?.focus();
                }}
              >
                {communityTabs.map(({ id, key, Icon }) => (
                  <button
                    key={id}
                    id={`community-tab-${id}`}
                    role="tab"
                    aria-selected={communityTab === id}
                    aria-controls="community-panel"
                    tabIndex={communityTab === id ? 0 : -1}
                    onClick={() => id === "voice" ? router.push("/rooms") : id === "groups" ? router.push("/groups") : setCommunityTab(id)}
                  >
                    <Icon size={18} />{t[key]}
                  </button>
                ))}
              </div>
              <div className="glass detail community-panel" id="community-panel" role="tabpanel" aria-labelledby={`community-tab-${communityTab}`}>
                {communityTab === "posts" && <CommunityFeed signedIn={!!member} name={name} onOpenProfile={openProfile} />}
                {communityTab === "groups" && (
                  <ul className="community-rooms">
                    {t.communityRooms.map(room => <li key={room}><MessagesSquare size={18} />{room}</li>)}
                  </ul>
                )}
                {communityTab === "voice" && (
                  <div className="voice-empty">
                    <Mic size={22} />
                    <p>{t.voiceEmpty}</p>
                  </div>
                )}
              </div>
            </section>
          )}
          {screen === "portfolio" && (
            <section className="glass detail">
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
            <section className="glass detail">
              <h2>{t.listing}</h2>
              <p>{t.detail}</p><p>{t.skills}</p>
              <button className="primary" aria-pressed={saved} onClick={() => setSaved(!saved)}>
                {saved ? <Check size={18} /> : <Bookmark size={18} />}{saved ? t.saved : t.bookmark}
              </button>
            </section>
          )}
          {screen === "notifications" && <p className="status">{t.noUpdates}</p>}
          {screen === "profile" && viewedProfile && (
            <section className="glass detail member-profile">
              <span className="profile-avatar" aria-hidden="true"><UserRound size={30} /></span>
              <h2>{viewedProfile}</h2>
              <p>{t.memberProfileDemo}</p>
              <button className="secondary" onClick={() => visit("community")}><ArrowLeft size={17} />{t.backToCommunity}</button>
            </section>
          )}
          {screen === "profile" && !viewedProfile && (
            <section className="glass detail">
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
