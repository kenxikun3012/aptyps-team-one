"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowRight, Bell, Check,
  MessageCircle, MessagesSquare, Mic, PanelLeftClose, Sparkles,
  PanelLeftOpen, Search, UserRound,
} from "lucide-react";
import { burmese, sections, type Screen } from "./copy";
import CommunityFeed, { type OpenProfile } from "./community-feed";
import SuccessStories from "./success-stories";
import { DiscussionGroupDirectory } from "../discussion-group-directory";
import { VoiceRoomDirectory } from "../voice-room-directory";
import { Brand, Language, ThemeToggle, Progress, icons, useLanguage } from "./shared";
import AcademyHome from "./academy/academy-home";
import AcademyProfile from "./profile/academy-profile";
import OpportunitiesHome from "./opportunities/opportunities-home";

type Props = {
  initial?: Screen;
  member?: { id?: string; name?: string | null };
};

const communityTabs = [
  { id: "posts", key: "posts", Icon: MessageCircle },
  { id: "stories", key: "successStories", Icon: Sparkles },
  { id: "groups", key: "discussionGroups", Icon: MessagesSquare },
  { id: "voice", key: "voiceRooms", Icon: Mic },
] as const;
type CommunityTab = (typeof communityTabs)[number]["id"];

export default function Dashboard({ initial = "home", member }: Props) {
  const t = useLanguage();
  const isMy = t === burmese;
  const router = useRouter();
  const name = member ? member.name || t.profile : t.learner;
  const [screen, setScreen] = useState(initial);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [communityTab, setCommunityTab] = useState<CommunityTab>("posts");
  const [query, setQuery] = useState("");
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState(false);
  const [today, setToday] = useState<string | null>(null);
  const [academyFocusCourseId, setAcademyFocusCourseId] = useState<string | undefined>();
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

  const visit = useCallback((id: Screen) => {
    setViewedProfile(null);
    setScreen(id);
    if (id !== "academy") setAcademyFocusCourseId(undefined);
    setQuery("");
    content.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  useEffect(() => {
    function navigate(event: Event) {
      const id = (event as CustomEvent<string>).detail;
      const target = id === "lesson" || id === "profile" ? id : sections.find(section => section === id);
      if (target) visit(target);
    }
    window.addEventListener("bestie-navigate", navigate);
    return () => window.removeEventListener("bestie-navigate", navigate);
  }, [visit]);

  const openProfile: OpenProfile = author => {
    visit("profile");
    if (!author.isMine) setViewedProfile(author.name);
  };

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
          {screen !== "home" && screen !== "community" && screen !== "academy" && screen !== "profile" && (
            <div className="title-line">
              <button className="back" onClick={() => visit(viewedProfile ? "community" : "home")} aria-label={viewedProfile ? t.backToCommunity : t.back}><ArrowLeft /></button>
              <h1>{t[screen]}</h1>
              <small>{today && t.demoDate(today)}</small>
            </div>
          )}
          {screen === "home" ? (
            <>
              <section className="feature home-hero glass">
                <div className="home-hero-content">
                  <span className="home-hero-kicker">{isMy ? "မြန်မာနိုင်ငံရှိ အမျိုးသမီးများအတွက်" : "A platform for women in Myanmar"}</span>
                  <h2>{isMy ? "အတူတကွ ရှေ့သို့တက်လှမ်းကြမယ်။" : "Together, We Rise."}</h2>
                  <p className="home-hero-subtitle">{isMy ? "သင်ယူပါ။ ချိတ်ဆက်ပါ။ တိုးတက်ပါ။" : "Learn. Connect. Grow."}</p>
                  <p className="home-hero-intro">{isMy ? "သင်ယူမှု၊ လူမှုအသိုင်းအဝိုင်းနှင့် အခွင့်အလမ်းများမှတစ်ဆင့် အမျိုးသမီးများကို အားပေးမြှင့်တင်ပေးသည်။" : "Atu Hlan empowers women through learning, community and opportunities."}</p>
                  <div className="home-hero-actions">
                    <button className="primary" onClick={() => visit("academy")}>{isMy ? "သင်တန်းများကို လေ့လာရန်" : "Explore Academy"}<ArrowRight size={18} /></button>
                    <button className="secondary" onClick={() => visit("community")}>{isMy ? "အသိုင်းအဝိုင်းသို့ ဝင်ရန်" : "Join Community"}<ArrowRight size={18} /></button>
                  </div>
                </div>
                <div className="home-hero-photo">
                  <Image className="home-hero-image" src="/images/women-holding-hands.png" alt={isMy ? "အတူတကွ လက်တွဲရပ်တည်နေသော အမျိုးသမီးများ" : "Women standing hand in hand at sunset"} fill preload sizes="(max-width: 740px) 100vw, 46vw" />
                </div>
              </section>
              <section className="home-inspiration glass" aria-labelledby="home-inspiration-title">
                <div className="home-inspiration-image">
                  <Image src="/images/michelle-obama-quote.png" alt="Michelle Obama: There is no limit to what we, as women, can accomplish." width={1600} height={900} sizes="(max-width: 740px) 100vw, 42vw" />
                </div>
                <div className="home-inspiration-copy">
                  <span className="home-feature-kicker">{isMy ? "အမျိုးသမီးများအတွက် အားတက်စရာ" : "WOMEN'S INSPIRATION"}</span>
                  <h2 id="home-inspiration-title">{isMy ? "အတူတကွ အမျိုးသမီးများကို အားပေးမြှင့်တင်ခြင်း" : "Empowering Women, Together"}</h2>
                  <p>{isMy ? "ပညာရေးက အမျိုးသမီးများအတွက် အခွင့်အလမ်းများကို ဖွင့်ပေးသည်။ ယုံကြည်မှုက မိမိအသံကို မျှဝေစေပြီး အခွင့်အလမ်းများက အိပ်မက်များကို လက်တွေ့အကောင်အထည်ဖော်ရန် ကူညီပေးသည်။" : "Education opens doors. Confidence helps women share their voices, and meaningful opportunities make it possible to shape brighter futures."}</p>
                </div>
              </section>
              <section className="home-platform" aria-label={isMy ? "Atu Hlan ပလက်ဖောင်းကဏ္ဍများ" : "Explore the Atu Hlan platform"}>
                {([
                  { id: "academy" as const, Icon: icons.academy, description: isMy ? "ကိုယ်ပိုင်အရှိန်အဟုန်ဖြင့် လက်တွေ့ကျွမ်းကျင်မှုများ တည်ဆောက်ပါ။" : "Build practical skills at your own pace." },
                  { id: "community" as const, Icon: icons.community, description: isMy ? "အချင်းချင်း ချိတ်ဆက်၊ အတွေးအမြင်မျှဝေပြီး အတူတူ တိုးတက်ပါ။" : "Connect, exchange ideas and grow together." },
                  { id: "opportunities" as const, Icon: icons.opportunities, description: isMy ? "ရှေ့ဆက်တိုးတက်စေမည့် အလုပ်နှင့် ချိတ်ဆက်မှုများကို ရှာဖွေပါ။" : "Find work and connections that move you forward." },
                ]).map(({ id, Icon, description }) => (
                  <button type="button" className="home-platform-card glass" key={id} onClick={() => visit(id)}>
                    <span className={`home-platform-icon ${id}`}><Icon size={21} /></span>
                    <span className="home-platform-copy"><strong>{t[id]}</strong><small>{description}</small></span>
                    <ArrowRight className="home-platform-arrow" size={18} />
                  </button>
                ))}
              </section>
            </>
          ) : null}
          {(screen === "academy" || screen === "home") && (
            <section className="detail">
              <h2>{t.language === "Switch to Burmese" ? "Offline Academy" : "အင်တာနက်မလို သင်တန်းများ"}</h2>
              <p>{t.language === "Switch to Burmese" ? "Download a sample lesson and keep learning without internet." : "နမူနာသင်ခန်းစာ ဒေါင်းလုဒ်လုပ်ပြီး အင်တာနက်မရှိလည်း ဆက်လေ့လာပါ။"}</p>
              <a className="secondary" href="/offline/index.html">↓ {t.language === "Switch to Burmese" ? "Open offline learning" : "သင်ခန်းစာ ဖွင့်မယ်"}</a>
            </section>
          )}
          {screen === "academy" ? <AcademyHome userId={member?.id} focusCourseId={academyFocusCourseId} /> : null}
          {screen === "lesson" && (
            <section className="glass detail">
              <div>
                <strong>{!member && <>{t.sample} · </>}{t.course} · {t.next}</strong>
                <p>{t.teacher}</p>
              </div>
              <p>{t.practice}</p>
              <Progress finished={finished} />
              {finished ? (
                <strong role="status"><Check size={19} />{t.done}</strong>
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
                    onClick={() => setCommunityTab(id)}
                  >
                    <Icon size={18} />{t[key]}
                  </button>
                ))}
              </div>
              <div className="glass detail community-panel" id="community-panel" role="tabpanel" aria-labelledby={`community-tab-${communityTab}`}>
                {communityTab === "posts" && <CommunityFeed signedIn={!!member} name={name} onOpenProfile={openProfile} />}
                {communityTab === "stories" && <SuccessStories />}
                {communityTab === "groups" && <DiscussionGroupDirectory embedded />}
                {communityTab === "voice" && <VoiceRoomDirectory embedded />}
              </div>
            </section>
          )}
          {screen === "opportunities" && <OpportunitiesHome userId={member?.id} initialName={name} />}
          {screen === "notifications" && <p className="status">{t.noUpdates}</p>}
          {screen === "profile" && (
            <AcademyProfile userId={member?.id} initialName={member?.name || ""} signedIn={Boolean(member)} onSignOut={signOut} signOutError={error} onExploreAcademy={() => visit("academy")} onCourseAction={courseId => { setAcademyFocusCourseId(courseId); visit("academy"); }} />
          )}
          {screen !== "academy" && screen !== "profile" && screen !== "opportunities" && <p className="note">{t.temporary}</p>}
        </main>
      </div>
    </div>
  );
}
