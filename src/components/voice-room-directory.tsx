"use client";

/* eslint-disable @next/next/no-img-element -- presigned private storage URLs cannot use a fixed Next.js remote pattern. */

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Headphones,
  LockKeyhole,
  Mic,
  Mic2,
  RefreshCw,
  Search,
  SearchX,
  Users,
  Volume2,
  X,
} from "lucide-react";
import { burmese } from "./atu/copy";
import { useLanguage } from "./atu/shared";
import { FeatureShell } from "./atu/feature-shell";
import { CommunityNavTabs } from "./community-tabs";
import styles from "./community.module.css";

type Room = {
  id: string;
  name: string;
  description: string;
  category: string;
  coverImageUrl?: string | null;
  speakers: number;
  listeners: number;
  maxParticipants?: number;
  isPrivate: boolean;
  hostName?: string;
  speakerNames?: string[];
};

const presetCategories = [
  { id: "All", en: "All", my: "အားလုံး" },
  { id: "community", en: "Community", my: "အသိုင်းအဝိုင်း" },
  { id: "career", en: "Career", my: "အလုပ်အကိုင်" },
  { id: "business", en: "Business", my: "စီးပွားရေး" },
  { id: "language", en: "Language", my: "ဘာသာစကား" },
  { id: "qa", en: "Q&A", my: "အမေးအဖြေ" },
  { id: "casual", en: "Casual", my: "စကားစမြည်" },
];

export function VoiceRoomDirectory({ embedded = false }: { embedded?: boolean }) {
  const t = useLanguage();
  const my = t === burmese;
  const [rooms, setRooms] = useState<Room[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const copy = my
    ? {
        title: "တိုက်ရိုက် အသံခန်းများ",
        lede: "Clubhouse နှင့် HelloTalk ကဲ့သို့ အသံဖြင့် ဝင်ရောက်နားထောင်ပြီး စကားဝိုင်းထဲ ပါဝင်ဆွေးနွေးလိုက်ပါ။",
        startRoom: "အသံခန်း ဖွင့်ရန်",
        refresh: "ပြန်စစ်ရန်",
        count: (n: number) => `အသံခန်း ${n} ခု`,
        searchPlaceholder: "အသံခန်းအမည် သို့မဟုတ် ခေါင်းစဉ် ရှာရန်...",
        clearSearch: "ရှာဖွေမှုရှင်းရန်",
        loadError: "တိုက်ရိုက်အသံခန်းများကို ခေါ်ယူ၍မရပါ။",
        retry: "ထပ်ကြိုးစားရန်",
        live: "တိုက်ရိုက်",
        privateBadge: "သီးသန့်",
        openBadge: "အများမြင်",
        hostedBy: "အခန်းရှင်",
        speakers: (n: number) => `စကားပြောသူ ${n}`,
        listeners: (n: number) => `နားထောင်သူ ${n}`,
        dropIn: "အခန်းထဲ ဝင်ရန်",
        loading: "တိုက်ရိုက်အသံခန်းများ ရှာဖွေနေပါသည်...",
        emptyTitle: "လက်ရှိ ဖွင့်ထားသော အသံခန်း မရှိသေးပါ",
        emptyDesc: "အသံခန်းအသစ်တစ်ခု စတင်ဖွင့်လှစ်ပြီး အသိုင်းအဝိုင်းမှ မိတ်ဆွေများကို ဖိတ်ခေါ်လိုက်ပါ။",
        clearFilters: "စစ်ထုတ်မှုများ ရှင်းရန်",
        defaultDesc: "တိုက်ရိုက် အသိုင်းအဝိုင်း စကားဝိုင်းသို့ ဝင်ရောက်ပါ။",
      }
    : {
        title: "Live voice rooms",
        lede: "Drop into live audio rooms, listen comfortably, and raise your hand whenever you’re ready to speak.",
        startRoom: "Start a room",
        refresh: "Refresh",
        count: (n: number) => `${n} ${n === 1 ? "live room" : "live rooms"}`,
        searchPlaceholder: "Search live rooms by topic or title...",
        clearSearch: "Clear search",
        loadError: "Unable to load live rooms.",
        retry: "Retry",
        live: "LIVE",
        privateBadge: "Private",
        openBadge: "Open room",
        hostedBy: "Hosted by",
        speakers: (n: number) => `${n} speaking`,
        listeners: (n: number) => `${n} listening`,
        dropIn: "Drop in",
        loading: "Finding live rooms…",
        emptyTitle: "No live rooms right now",
        emptyDesc: "Start a room on any topic and invite your community in.",
        clearFilters: "Clear filters",
        defaultDesc: "Join the live community conversation.",
      };

  const loadRooms = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      try {
        const response = await fetch("/api/rooms", { signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? copy.loadError);
        setRooms(data.rooms ?? []);
        setError("");
      } catch (loadError) {
        if (!(loadError instanceof DOMException && loadError.name === "AbortError")) {
          setError(copy.loadError);
        }
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [copy.loadError],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void loadRooms(controller.signal), 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadRooms]);

  const categoryList = useMemo(() => {
    const known = new Set(presetCategories.map((c) => c.id.toLowerCase()));
    const dynamic = rooms
      .map((r) => r.category.trim())
      .filter((cat) => cat && !known.has(cat.toLowerCase()))
      .filter((cat, index, arr) => arr.findIndex((item) => item.toLowerCase() === cat.toLowerCase()) === index)
      .map((cat) => ({ id: cat, en: cat, my: cat }));
    return [...presetCategories, ...dynamic];
  }, [rooms]);

  const visibleRooms = useMemo(() => {
    const term = query.trim().toLowerCase();
    return rooms.filter((room) => {
      if (category !== "All" && room.category.toLowerCase() !== category.toLowerCase()) return false;
      if (!term) return true;
      return (
        room.name.toLowerCase().includes(term) ||
        room.description.toLowerCase().includes(term) ||
        room.category.toLowerCase().includes(term) ||
        (room.hostName ?? "").toLowerCase().includes(term)
      );
    });
  }, [rooms, category, query]);

  const content = (
      <section className={styles.page} aria-labelledby="voice-directory-title">
        {!embedded && <CommunityNavTabs active="rooms" />}

        <div className={styles.catalogHead}>
          <div>
            <h1 id="voice-directory-title" lang={my ? "my" : "en"}>
              {copy.title}
            </h1>
            <p className={styles.lede} lang={my ? "my" : "en"}>
              {copy.lede}
            </p>
          </div>
          <div className={styles.headActions}>
            <span className={styles.countPill}>
              <Headphones size={16} />
              {copy.count(rooms.length)}
            </span>
            <button type="button" onClick={() => void loadRooms()} className={styles.secondaryCta}>
              <RefreshCw size={15} />
              <span>{copy.refresh}</span>
            </button>
            <Link href="/rooms/new" className={styles.primaryCta}>
              <Mic2 size={17} />
              <span>{copy.startRoom}</span>
            </Link>
          </div>
        </div>

        <div className={styles.filters}>
          <label className={styles.searchBar}>
            <Search size={18} />
            <span className="sr-only">{copy.searchPlaceholder}</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={copy.searchPlaceholder}
            />
            {query && (
              <button type="button" aria-label={copy.clearSearch} onClick={() => setQuery("")}>
                <X size={16} />
              </button>
            )}
          </label>
          <div className={styles.categoryChips} aria-label="Filter rooms by topic">
            {categoryList.map((item) => {
              const active = category.toLowerCase() === item.id.toLowerCase();
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  className={active ? styles.chipActive : styles.chip}
                  onClick={() => setCategory(item.id)}
                >
                  {my ? item.my : item.en}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div role="alert" className={styles.alert}>
            <span>{error}</span>
            <button type="button" onClick={() => void loadRooms()} className={styles.smallBtn}>
              {copy.retry}
            </button>
          </div>
        )}

        <div className={styles.cardGrid} aria-label="Live voice rooms">
          {visibleRooms.map((room) => {
            const hostName = room.hostName || "Host";
            const previewSpeakers = room.speakerNames?.length ? room.speakerNames : [hostName];

            return (
              <Link key={room.id} href={`/rooms/${room.id}`} className={styles.featureCard}>
                <div className={`${styles.cardBanner} ${styles.cardBannerVoice} ${room.coverImageUrl ? styles.cardBannerHasCover : ""}`}>
                  {room.coverImageUrl && <img className={styles.coverImage} src={room.coverImageUrl} alt="" />}
                  <span className={styles.cardBannerGlow} aria-hidden="true" />
                  <div className={styles.bannerSpeakers} aria-hidden="true">
                    {previewSpeakers.slice(0, 3).map((speaker, idx) => (
                      <span key={`${speaker}-${idx}`} className={styles.bannerAvatar}>
                        {speaker.slice(0, 1).toUpperCase()}
                      </span>
                    ))}
                  </div>
                  <span className={styles.bannerCategory}>{room.category}</span>
                  <span className={styles.bannerStatusLive}>
                    <span className={styles.liveDot} />
                    {copy.live}
                  </span>
                </div>

                <div className={styles.cardBody}>
                  <div className={styles.cardTitleRow}>
                    <h3 lang={my ? "my" : "en"}>{room.name}</h3>
                    <span className={styles.pillTag}>
                      {room.isPrivate ? <LockKeyhole size={11} /> : <Volume2 size={11} />}
                      {room.isPrivate ? copy.privateBadge : copy.openBadge}
                    </span>
                  </div>
                  <p className={styles.description} lang={my ? "my" : "en"}>
                    {room.description || copy.defaultDesc}
                  </p>
                  <p className={styles.hostRow}>
                    <span className={styles.miniAvatar}>{hostName.slice(0, 1).toUpperCase()}</span>
                    <span>{hostName}</span>
                    <span className={styles.dot}>·</span>
                    <span>{copy.hostedBy}</span>
                  </p>
                  <div className={styles.cardMeta}>
                    <span>
                      <Mic size={14} />
                      {copy.speakers(room.speakers)}
                    </span>
                    <span>
                      <Users size={14} />
                      {copy.listeners(room.listeners)}
                    </span>
                  </div>
                  <span className={styles.viewButton}>
                    {copy.dropIn}
                    <ArrowRight size={16} />
                  </span>
                </div>
              </Link>
            );
          })}

          {loading && (
            <div className={styles.empty}>
              <p>{copy.loading}</p>
            </div>
          )}

          {!loading && !visibleRooms.length && !error && (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}>
                {query || category !== "All" ? <SearchX size={24} /> : <Headphones size={24} />}
              </div>
              <h3>{copy.emptyTitle}</h3>
              <p>{copy.emptyDesc}</p>
              <div className={styles.headActions}>
                {(query || category !== "All") && (
                  <button
                    type="button"
                    className={styles.clearFilters}
                    onClick={() => {
                      setQuery("");
                      setCategory("All");
                    }}
                  >
                    {copy.clearFilters}
                  </button>
                )}
                <Link href="/rooms/new" className={styles.primaryCta}>
                  {copy.startRoom}
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
  );

  return embedded ? content : <FeatureShell active="rooms">{content}</FeatureShell>;
}
