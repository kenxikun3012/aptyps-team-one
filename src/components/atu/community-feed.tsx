"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, ImagePlus, LogIn, MessageCircle, Plus, RefreshCw, Search, Trash, UserRound, VenetianMask, X } from "lucide-react";
import type { PublicComment, PublicPost } from "@/lib/community";
import { burmese, type english } from "./copy";
import { useLanguage } from "./shared";

type Copy = typeof english;
export type OpenProfile = (author: { name: string; isMine: boolean }) => void;
type Sort = "newest" | "liked";
type FeedComment = PublicComment & { authorAvatar?: string; bodyMy?: string };
type FeedPost = PublicPost & { title?: string; titleMy?: string; image?: string; authorAvatar?: string; bodyMy?: string; isDemo?: boolean; localOnly?: boolean; sampleComments?: FeedComment[] };
type FeedState = { status: "loading" | "ready" | "error"; posts: FeedPost[]; hasMore: boolean; loadedAt: number };

const demoPosts: FeedPost[] = [
  {
    id: "demo-post-ei-thandar-welcome", title: "A Space for Women", titleMy: "အမျိုးသမီးများအတွက် နေရာလေး", body: "Welcome to Atu Hlan! A space for women to learn, share and support each other. Everyone belongs here. 💙", bodyMy: "Atu Hlan မှ ကြိုဆိုပါတယ်။ အမျိုးသမီးများအတူတကွ သင်ယူ၊ မျှဝေပြီး အချင်းချင်း ပံ့ပိုးနိုင်တဲ့ နေရာလေးပါ။ အားလုံး ဒီနေရာမှာ ပါဝင်ခွင့်ရှိပါတယ်။ 💙", createdAt: "2026-12-18T11:30:00.000Z", author: { name: "Ei Thandar" }, authorAvatar: "/community/demo-profile-ei-thandar.png", image: "/community/demo-women-space.jpg", isAnonymous: false, isMine: false, likeCount: 36, likedByMe: false, commentCount: 2, isDemo: true,
    sampleComments: [
      { id: "demo-comment-welcome-1", postId: "demo-post-ei-thandar-welcome", body: "So happy to be here! 🌷", bodyMy: "ဒီမှာရှိရတာ အရမ်းဝမ်းသာပါတယ်။ 🌷", createdAt: "2026-12-18T11:45:00.000Z", author: { name: "Thiri Zaw" }, isAnonymous: false, isMine: false },
      { id: "demo-comment-welcome-2", postId: "demo-post-ei-thandar-welcome", body: "Let's grow together!", bodyMy: "အတူတူ တိုးတက်ကြရအောင်။", createdAt: "2026-12-18T11:50:00.000Z", author: { name: "Phyu Sin" }, authorAvatar: "/community/demo-profile-phyu-sin.png", isAnonymous: false, isMine: false },
    ],
  },
  {
    id: "demo-post-phyu-sin-growing", title: "Growing Together", titleMy: "အတူတူ တိုးတက်ကြမယ်", body: "Every woman has a skill worth sharing. What are you learning today? Let's inspire each other! 🌱", bodyMy: "အမျိုးသမီးတိုင်းမှာ မျှဝေထိုက်တဲ့ ကျွမ်းကျင်မှုတစ်ခုစီ ရှိပါတယ်။ ဒီနေ့ ဘာတွေ သင်ယူနေပါသလဲ။ အချင်းချင်း အားပေးကြရအောင်။ 🌱", createdAt: "2026-12-18T10:15:00.000Z", author: { name: "Phyu Sin" }, authorAvatar: "/community/demo-profile-phyu-sin.png", image: "/community/demo-growing-together.jpg", isAnonymous: false, isMine: false, likeCount: 29, likedByMe: false, commentCount: 2, isDemo: true,
    sampleComments: [
      { id: "demo-comment-growing-1", postId: "demo-post-phyu-sin-growing", body: "I'm learning digital marketing!", bodyMy: "ဒစ်ဂျစ်တယ် မားကတ်တင်းကို သင်ယူနေပါတယ်။", createdAt: "2026-12-18T10:30:00.000Z", author: { name: "Yoon Wadi" }, isAnonymous: false, isMine: false },
      { id: "demo-comment-growing-2", postId: "demo-post-phyu-sin-growing", body: "I'm practicing coding. 💻", bodyMy: "Coding ကို လေ့ကျင့်နေပါတယ်။ 💻", createdAt: "2026-12-18T10:40:00.000Z", author: { name: "Thiri Zaw" }, isAnonymous: false, isMine: false },
    ],
  },
  {
    id: "demo-post-thin-zar", body: "Our little study circle turned a big idea into a simple plan today. Starting small feels much less scary when we learn together.", bodyMy: "ဒီနေ့ ကျွန်မတို့လေ့လာရေးအဖွဲ့လေးက စိတ်ကူးကြီးတစ်ခုကို ရိုးရှင်းတဲ့အစီအစဉ်လေးအဖြစ် ပြောင်းလဲနိုင်ခဲ့တယ်။ အတူတူလေ့လာတဲ့အခါ သေးသေးလေးကနေ စတင်ရတာ ပိုပြီးရဲရင့်လာတယ်။", createdAt: "2026-12-18T08:30:00.000Z", author: { name: "သင်းဇာ" }, authorAvatar: "/members/su-mon-demo.png", image: "/community/demo-study.jpg", isAnonymous: false, isMine: false, likeCount: 24, likedByMe: false, commentCount: 2, isDemo: true,
    sampleComments: [
      { id: "demo-comment-tz-1", postId: "demo-post-thin-zar", body: "Love this reminder. One small step at a time!", bodyMy: "ဒီလိုသတိပေးချက်လေးကို သဘောကျတယ်။ တစ်ဆင့်ချင်းစီ လှမ်းကြရအောင်။", createdAt: "2026-12-18T09:00:00.000Z", author: { name: "မေသက်" }, authorAvatar: "/members/may-thu-demo.png", isAnonymous: false, isMine: false },
      { id: "demo-comment-tz-2", postId: "demo-post-thin-zar", body: "Can I join your next session?", bodyMy: "နောက်တစ်ခေါက် လေ့လာချိန်မှာ ကျွန်မပါဝင်လို့ရမလား။", createdAt: "2026-12-18T09:20:00.000Z", author: { name: "နှင်းပွင့်" }, authorAvatar: "/members/khin-myat-demo.png", isAnonymous: false, isMine: false },
    ],
  },
  {
    id: "demo-post-mya-thandar", body: "A quiet café morning, a fresh notebook, and a new plan for my handmade shop. What helps you get inspired?", bodyMy: "ကော်ဖီဆိုင်မှာ အေးအေးဆေးဆေး မနက်ခင်းတစ်ခု၊ မှတ်စုစာအုပ်အသစ်တစ်အုပ်နဲ့ လက်လုပ်ပစ္စည်းဆိုင်အတွက် အစီအစဉ်အသစ်လေး။ စိတ်ကူးသစ်ရဖို့ ဘာတွေက ကူညီပေးလဲ။", createdAt: "2026-12-17T14:15:00.000Z", author: { name: "မြသန္တာ" }, authorAvatar: "/members/may-thu-demo.png", image: "/camera-cafe.jpg", isAnonymous: false, isMine: false, likeCount: 18, likedByMe: false, commentCount: 2, isDemo: true,
    sampleComments: [
      { id: "demo-comment-mt-1", postId: "demo-post-mya-thandar", body: "A walk and a cup of tea always help me reset.", bodyMy: "လမ်းလျှောက်ပြီး လက်ဖက်ရည်တစ်ခွက်သောက်ရင် စိတ်ပြန်လည်လန်းဆန်းတယ်။", createdAt: "2026-12-17T15:00:00.000Z", author: { name: "အိအိခိုင်" }, authorAvatar: "/members/nandar-hlaing-demo.png", isAnonymous: false, isMine: false },
      { id: "demo-comment-mt-2", postId: "demo-post-mya-thandar", body: "I love planning at a café too!", bodyMy: "ကျွန်မလည်း ကော်ဖီဆိုင်မှာ အစီအစဉ်ရေးရတာ ကြိုက်တယ်။", createdAt: "2026-12-17T15:25:00.000Z", author: { name: "သင်းဇာ" }, authorAvatar: "/members/su-mon-demo.png", isAnonymous: false, isMine: false },
    ],
  },
  {
    id: "demo-post-ei-ei", body: "I tested a new product photo setup near the window this afternoon. Natural light makes such a difference!", bodyMy: "ဒီနေ့နေ့လယ်မှာ ပြတင်းပေါက်နားမှာ ကုန်ပစ္စည်းဓာတ်ပုံရိုက်ဖို့ နေရာအသစ် စမ်းကြည့်ခဲ့တယ်။ သဘာဝအလင်းရောင်က တကယ်ကို ကွာခြားမှုရှိစေတယ်။", createdAt: "2026-12-16T10:00:00.000Z", author: { name: "အိအိခိုင်" }, authorAvatar: "/members/nandar-hlaing-demo.png", image: "/community/demo-craft.jpg", isAnonymous: false, isMine: false, likeCount: 31, likedByMe: false, commentCount: 2, isDemo: true,
    sampleComments: [
      { id: "demo-comment-ee-1", postId: "demo-post-ei-ei", body: "The colors look lovely. Keep sharing your tips!", bodyMy: "အရောင်လေးတွေ လှတယ်။ အကြံပြုချက်တွေ ဆက်မျှဝေပေးပါဦး။", createdAt: "2026-12-16T10:40:00.000Z", author: { name: "မြသန္တာ" }, authorAvatar: "/members/may-thu-demo.png", isAnonymous: false, isMine: false },
      { id: "demo-comment-ee-2", postId: "demo-post-ei-ei", body: "Try a white paper as a reflector too.", bodyMy: "အလင်းပြန်ဖို့ စက္ကူအဖြူလေးလည်း စမ်းသုံးကြည့်ပါ။", createdAt: "2026-12-16T11:05:00.000Z", author: { name: "နှင်းပွင့်" }, authorAvatar: "/members/khin-myat-demo.png", isAnonymous: false, isMine: false },
    ],
  },
  {
    id: "demo-post-hnin-pwint", body: "This week I’m learning to write down every small business expense. It already feels easier to see where I can save.", bodyMy: "ဒီအပတ်မှာ လုပ်ငန်းအသေးစားရဲ့ ကုန်ကျစရိတ်အသေးလေးတွေကို မှတ်တမ်းတင်ဖို့ သင်ယူနေတယ်။ ဘယ်နေရာမှာ ချွေတာနိုင်မလဲဆိုတာ ပိုမြင်လာပြီ။", createdAt: "2026-12-14T06:45:00.000Z", author: { name: "နှင်းပွင့်" }, authorAvatar: "/members/khin-myat-demo.png", image: "/community/demo-shop.jpg", isAnonymous: false, isMine: false, likeCount: 12, likedByMe: false, commentCount: 2, isDemo: true,
    sampleComments: [
      { id: "demo-comment-hp-1", postId: "demo-post-hnin-pwint", body: "That habit helped me plan my next market day.", bodyMy: "ဒီအလေ့အကျင့်က နောက်ဈေးရောင်းမယ့်နေ့ကို စီစဉ်ဖို့ ကူညီပေးတယ်။", createdAt: "2026-12-14T07:15:00.000Z", author: { name: "အိအိခိုင်" }, authorAvatar: "/members/nandar-hlaing-demo.png", isAnonymous: false, isMine: false },
      { id: "demo-comment-hp-2", postId: "demo-post-hnin-pwint", body: "Small notes really add up. Thanks for sharing!", bodyMy: "မှတ်စုအသေးလေးတွေက တဖြည်းဖြည်း အကျိုးရှိလာတယ်။ မျှဝေပေးလို့ ကျေးဇူးပါ။", createdAt: "2026-12-14T08:00:00.000Z", author: { name: "မြသန္တာ" }, authorAvatar: "/members/may-thu-demo.png", isAnonymous: false, isMine: false },
    ],
  },
];

const POST_LIMIT = 2000;
const COMMENT_LIMIT = 1000;
const SHOW_COUNTER_AT = 200;

class ApiError extends Error {
  constructor(readonly status: number) {
    super(`Request failed with ${status}`);
  }
}

// null = no error, "auth" = the session expired, "failed" = anything else.
type ActionFailure = null | "auth" | "failed";

function failureOf(error: unknown): ActionFailure {
  return error instanceof ApiError && error.status === 401 ? "auth" : "failed";
}

function ActionError({ failure, t, className }: { failure: ActionFailure; t: Copy; className?: string }) {
  if (!failure) return null;
  return (
    <p role="alert" className={className}>
      {failure === "auth" ? <Link href="/auth/sign-in">{t.signInToInteract}</Link> : t.actionError}
    </p>
  );
}

async function send<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });
  if (!response.ok) throw new ApiError(response.status);
  return response.json() as Promise<T>;
}

function feedUrl(search: string, sort: Sort, offset: number) {
  const params = new URLSearchParams({ sort, offset: String(offset) });
  if (search) params.set("q", search);
  return `/api/posts?${params}`;
}

function localDemoFeed(search: string, sort: Sort) {
  const term = search.toLocaleLowerCase();
  const rows = demoPosts.filter((post) => !term || [post.title ?? "", post.titleMy ?? "", post.body, post.bodyMy ?? "", post.author?.name ?? "", ...(post.sampleComments ?? []).flatMap((comment) => [comment.body, comment.bodyMy ?? "", comment.author?.name ?? ""])].join(" ").toLocaleLowerCase().includes(term));
  return rows.sort((a, b) => sort === "liked" ? b.likeCount - a.likeCount : b.createdAt.localeCompare(a.createdAt));
}

function sortLocalPosts(posts: FeedPost[], sort: Sort) {
  return [...posts].sort((a, b) => sort === "liked" ? b.likeCount - a.likeCount : b.createdAt.localeCompare(a.createdAt));
}

const timeUnits: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

function relativeTime(iso: string, now: number, locale: string) {
  const date = new Date(iso);
  // Clock skew can put a fresh post slightly in the future; show it as "now".
  const seconds = Math.min(0, (date.getTime() - now) / 1000);
  try {
    const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    for (const [unit, size] of timeUnits) {
      if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
    }
    return format.format(0, "second");
  } catch {
    return date.toLocaleDateString();
  }
}

export default function CommunityFeed({ signedIn, name, onOpenProfile }: { signedIn: boolean; name: string; onOpenProfile: OpenProfile }) {
  const t = useLanguage();
  // Follows the language toggle in the same render; <html lang> is only updated after an effect.
  const locale = t === burmese ? "my" : "en";

  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const [reloadKey, setReloadKey] = useState(0);
  const localPosts = useRef<FeedPost[]>([]);
  const [feed, setFeed] = useState<FeedState>({ status: "ready", posts: demoPosts, hasMore: false, loadedAt: new Date("2026-12-18T12:00:00.000Z").getTime() });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const [posted, setPosted] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const generation = useRef(0);
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Every filter change starts a new generation; responses from older ones are dropped.
  useEffect(() => {
    const current = ++generation.current;
    const controller = new AbortController();
    fetch(feedUrl(search, sort, 0), { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error(`Request failed with ${response.status}`);
        return response.json() as Promise<{ posts: PublicPost[]; hasMore: boolean }>;
      })
      .then(data => {
        if (current !== generation.current) return;
        const remotePosts = data.posts as FeedPost[];
        const local = localPosts.current.filter((post) => !search || `${post.body} ${post.author?.name ?? ""}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
        const visiblePosts = sortLocalPosts([...local, ...localDemoFeed(search, sort), ...remotePosts], sort);
        setFeed({ status: "ready", posts: visiblePosts, hasMore: data.posts.length ? data.hasMore : false, loadedAt: Date.now() });
        setLoadingMore(false);
        setMoreError(false);
      })
      .catch(() => {
        if (controller.signal.aborted || current !== generation.current) return;
        setFeed({ status: "ready", posts: sortLocalPosts([...localPosts.current.filter((post) => !search || `${post.body} ${post.author?.name ?? ""}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())), ...localDemoFeed(search, sort)], sort), hasMore: false, loadedAt: Date.now() });
      });
    return () => controller.abort();
  }, [search, sort, reloadKey]);

  useEffect(() => () => clearTimeout(debounce.current), []);

  function markLoading() {
    setPosted(false);
    setFeed(previous => ({ ...previous, status: "loading" }));
  }

  function changeQuery(value: string) {
    setQuery(value);
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => {
      const next = value.trim();
      if (next === search) return;
      markLoading();
      setSearch(next);
    }, 300);
  }

  function changeSort(next: Sort) {
    markLoading();
    setSort(next);
  }

  function reload() {
    markLoading();
    setReloadKey(key => key + 1);
  }

  // A new post only shows on the first page of the unsearched newest feed, so go there.
  function handlePosted(localPost?: FeedPost) {
    if (localPost) localPosts.current = [localPost, ...localPosts.current];
    clearTimeout(debounce.current);
    markLoading();
    setQuery("");
    setSearch("");
    setSort("newest");
    setReloadKey(key => key + 1);
    setPosted(true);
  }

  async function loadMore() {
    const current = generation.current;
    setLoadingMore(true);
    setMoreError(false);
    try {
      const data = await send<{ posts: FeedPost[]; hasMore: boolean }>(feedUrl(search, sort, feed.posts.filter((post) => !post.isDemo && !post.localOnly).length));
      if (current !== generation.current) return;
      setFeed(previous => {
        // New posts can shift offsets; skip any already on screen.
        const seen = new Set(previous.posts.map(post => post.id));
        return { ...previous, posts: sortLocalPosts([...previous.posts, ...data.posts.filter(post => !seen.has(post.id))], sort), hasMore: data.hasMore };
      });
    } catch {
      if (current === generation.current) setMoreError(true);
    } finally {
      if (current === generation.current) setLoadingMore(false);
    }
  }

  function patchPost(id: string, patch: Partial<FeedPost> | ((post: FeedPost) => Partial<FeedPost>)) {
    localPosts.current = localPosts.current.map((post) => post.id === id ? { ...post, ...(typeof patch === "function" ? patch(post) : patch) } : post);
    setFeed(previous => ({
      ...previous,
      posts: previous.posts.map(post => (post.id === id ? { ...post, ...(typeof patch === "function" ? patch(post) : patch) } : post)),
    }));
  }

  function removePost(id: string) {
    localPosts.current = localPosts.current.filter((post) => post.id !== id);
    setFeed(previous => ({ ...previous, posts: previous.posts.filter(post => post.id !== id) }));
  }

  const filtered = Boolean(search);
  const { status, posts, hasMore, loadedAt } = feed;
  const announcement =
    status === "loading" ? t.loadingPosts :
    status === "error" ? t.feedError :
    posted ? t.posted :
    posts.length === 0 ? (filtered ? t.noMatches : t.emptyFeed) :
    `${t.posts}: ${posts.length}`;

  return (
    <div className="community-feed">
      {signedIn ? (
        <div className="community-create-row">
          <button type="button" className="primary community-create-button" onClick={() => setCreateOpen(true)}><Plus size={18} />{locale === "my" ? "ပို့စ်တစ်ခု ဖန်တီးရန်" : "Create Post"}</button>
          <span>{locale === "my" ? "သင့်အသိုင်းအဝိုင်းနှင့် အတွေးအမြင်များ မျှဝေပါ။" : "Share an update with your community."}</span>
        </div>
      ) : (
        <div className="feed-signin">
          <Link className="secondary" href="/auth/sign-in"><LogIn size={18} />{t.signInToPost}</Link>
        </div>
      )}
      {createOpen && <Composer t={t} name={name} locale={locale} onCancel={() => setCreateOpen(false)} onPosted={(post) => { setCreateOpen(false); handlePosted(post); }} />}

      <div className="feed-toolbar">
        <div className="feed-search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={query}
            maxLength={100}
            placeholder={t.searchPosts}
            aria-label={t.searchPosts}
            onChange={e => changeQuery(e.target.value)}
          />
        </div>
        <label className="feed-sort">
          <span>{t.sortLabel}</span>
          <select value={sort} onChange={e => changeSort(e.target.value as Sort)}>
            <option value="newest">{t.sortNewest}</option>
            <option value="liked">{t.sortLiked}</option>
          </select>
        </label>
        <button type="button" className="secondary feed-refresh" onClick={reload}>
          <RefreshCw size={18} aria-hidden="true" /><span>{t.refresh}</span>
        </button>
      </div>

      <p className="sr-only" aria-live="polite">{announcement}</p>

      {status === "error" ? (
        <div className="feed-state">
          <p role="alert">{t.feedError}</p>
          <button type="button" className="secondary" onClick={reload}>{t.retry}</button>
        </div>
      ) : status === "loading" && posts.length === 0 ? (
        <p className="feed-state">{t.loadingPosts}</p>
      ) : posts.length === 0 ? (
        <p className="feed-state">{filtered ? t.noMatches : t.emptyFeed}</p>
      ) : (
        <>
          <ul className="feed-list" aria-busy={status === "loading"}>
            {posts.map(post => (
              <li key={post.id}>
                <PostItem
                  key={`${post.id}-${loadedAt}`}
                  post={post}
                  onOpenProfile={onOpenProfile}
                  t={t}
                  locale={locale}
                  now={loadedAt}
                  signedIn={signedIn}
                  name={name}
                  onPatch={patchPost}
                  onRemove={removePost}
                />
              </li>
            ))}
          </ul>
          {moreError && <p role="alert" className="feed-error">{t.feedError}</p>}
          {hasMore && (
            <button type="button" className="secondary feed-more" disabled={loadingMore || status === "loading"} onClick={loadMore}>
              {loadingMore ? t.loadingPosts : t.loadMore}
            </button>
          )}
        </>
      )}
    </div>
  );
}

function Counter({ id, length, limit, t }: { id: string; length: number; limit: number; t: Copy }) {
  const left = limit - length;
  return left <= SHOW_COUNTER_AT ? <small id={id} className="feed-count">{t.charactersLeft(left)}</small> : null;
}

function Composer({ t, name, locale, onPosted, onCancel }: { t: Copy; name: string; locale: string; onPosted: (post?: FeedPost) => void; onCancel: () => void }) {
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [photo, setPhoto] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ActionFailure>(null);
  const my = locale === "my";

  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    node.querySelector("textarea")?.focus();
    return () => node.close();
  }, []);

  function makeLocalPost(text: string): FeedPost {
    return {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      body: text,
      createdAt: new Date().toISOString(),
      author: anonymous ? null : { name },
      isAnonymous: anonymous,
      isMine: true,
      likeCount: 0,
      likedByMe: false,
      commentCount: 0,
      image: photo || undefined,
      localOnly: true,
    };
  }

  function choosePhoto(file?: File) {
    if (!file) { setPhoto(""); setPhotoName(""); return; }
    if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) { setError("failed"); return; }
    const reader = new FileReader();
    reader.onload = () => { setPhoto(typeof reader.result === "string" ? reader.result : ""); setPhotoName(file.name); };
    reader.onerror = () => setError("failed");
    reader.readAsDataURL(file);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    setError(null);
    const localPost = makeLocalPost(text);
    try {
      if (photo) {
        onPosted(localPost);
      } else {
        try {
          await send("/api/posts", { method: "POST", body: JSON.stringify({ body: text, isAnonymous: anonymous }) });
          onPosted();
        } catch {
          onPosted(localPost);
        }
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="community-modal-backdrop"
      aria-labelledby="create-post-title"
      onCancel={event => {
        event.preventDefault();
        if (!sending) onCancel();
      }}
      onMouseDown={event => { if (event.target === event.currentTarget && !sending) onCancel(); }}
    >
      <form className="community-create-modal" onSubmit={submit} aria-busy={sending}>
        <header><div><small>{my ? "ATU HLAN · အသိုင်းအဝိုင်း" : "ATU HLAN · COMMUNITY"}</small><h2 id="create-post-title">{my ? "ပို့စ်အသစ် ဖန်တီးရန်" : "Create a post"}</h2></div><button type="button" className="community-modal-close" onClick={onCancel} aria-label={my ? "ပိတ်ရန်" : "Close"}><X size={19} /></button></header>
        <div className="community-post-as">{anonymous ? <VenetianMask size={18} /> : <UserRound size={18} />}{t.postAs(anonymous ? t.author : name)}<span>{my ? "ဒေသတွင်းသာ" : "Local preview"}</span></div>
        <textarea value={body} maxLength={POST_LIMIT} placeholder={t.composePlaceholder} aria-label={t.composePlaceholder} onChange={event => setBody(event.target.value)} />
        <label className="community-photo-upload"><ImagePlus size={19} /><span>{my ? "ဓာတ်ပုံထည့်ရန်" : "Add a photo"}<small>{my ? "ဓာတ်ပုံပါသော ပို့စ်များကို ဤစက်တွင် သိမ်းဆည်းမည်" : "Photo posts are saved on this device only"}</small></span><input type="file" accept="image/*" onChange={event => choosePhoto(event.target.files?.[0])} /></label>
        {photo && <div className="community-photo-preview"><Image src={photo} alt={photoName || (my ? "ရွေးထားသော ဓာတ်ပုံ" : "Selected photo preview")} fill unoptimized sizes="(max-width: 700px) 90vw, 520px" /><button type="button" onClick={() => choosePhoto()} aria-label={my ? "ဓာတ်ပုံဖယ်ရှားရန်" : "Remove photo"}><X size={17} /></button></div>}
        <label className="community-anonymous-toggle"><input type="checkbox" checked={anonymous} onChange={event => setAnonymous(event.target.checked)} />{t.postAnonymously}</label>
        <ActionError failure={error} t={t} />
        <footer><button type="button" className="secondary" onClick={onCancel} disabled={sending}>{my ? "မလုပ်တော့ပါ" : "Cancel"}</button><button type="submit" className="primary" disabled={sending || !body.trim()}>{sending ? t.posting : t.postButton}</button></footer>
      </form>
    </dialog>
  );
}

type PostItemProps = {
  post: FeedPost;
  t: Copy;
  locale: string;
  now: number;
  signedIn: boolean;
  name: string;
  onPatch: (id: string, patch: Partial<FeedPost> | ((post: FeedPost) => Partial<FeedPost>)) => void;
  onRemove: (id: string) => void;
  onOpenProfile: OpenProfile;
};

/** Avatar and name for a post or comment; named authors open their profile, anonymous ones never do. */
function AuthorBadge({ author, avatar, isMine, iconSize, t, onOpenProfile, children }: {
  author: { name: string } | null;
  avatar?: string;
  children: ReactNode;
  isMine: boolean;
  iconSize: number;
  t: Copy;
  onOpenProfile: OpenProfile;
}) {
  if (!author) {
    return (
      <>
        <span className="feed-avatar" aria-hidden="true"><VenetianMask size={iconSize} /></span>
        <div><b>{t.author}</b>{children}</div>
      </>
    );
  }
  const name = author.name || t.author;
  const open = () => onOpenProfile({ name, isMine });
  return (
    <>
      {/* The name button is the keyboard and screen-reader target; the avatar is a larger mouse/touch target for the same action. */}
      <button type="button" className="feed-avatar" tabIndex={-1} aria-hidden="true" onClick={open}>
        {avatar ? <Image src={avatar} alt="" fill sizes="48px" unoptimized style={{ objectFit: "cover", objectPosition: avatar.includes("demo-profile-ei-thandar") ? "center 16%" : "center" }} /> : <UserRound size={iconSize} />}
      </button>
      <div>
        <button type="button" className="feed-author" aria-label={t.viewProfile(name)} onClick={open}>{name}</button>
        {children}
      </div>
    </>
  );
}

function PostItem({ post, t, locale, now, signedIn, name, onPatch, onRemove, onOpenProfile }: PostItemProps) {
  const [open, setOpen] = useState(Boolean(post.image));
  const [comments, setComments] = useState<PublicComment[] | null>(post.isDemo ? post.sampleComments ?? [] : null);
  const [commentsStatus, setCommentsStatus] = useState<"idle" | "loading" | "error">("idle");
  const [commentsLoadedAt, setCommentsLoadedAt] = useState(now);
  const [likePending, setLikePending] = useState(false);
  const [error, setError] = useState<ActionFailure>(null);
  const commentsId = `comments-${post.id}`;

  async function loadComments() {
    if (post.isDemo || post.localOnly) {
      setComments(post.sampleComments ?? []);
      setCommentsLoadedAt(Date.now());
      setCommentsStatus("idle");
      return;
    }
    setCommentsStatus("loading");
    try {
      const data = await send<{ comments: PublicComment[] }>(`/api/posts/${post.id}/comments`);
      setComments(data.comments);
      setCommentsLoadedAt(Date.now());
      setCommentsStatus("idle");
    } catch {
      setCommentsStatus("error");
    }
  }

  function toggleComments() {
    const next = !open;
    setOpen(next);
    if (next && comments === null && commentsStatus !== "loading") void loadComments();
  }

  async function toggleLike() {
    if (likePending) return;
    const previous = { likedByMe: post.likedByMe, likeCount: post.likeCount };
    const liked = !previous.likedByMe;
    setLikePending(true);
    setError(null);
    onPatch(post.id, { likedByMe: liked, likeCount: Math.max(0, previous.likeCount + (liked ? 1 : -1)) });
    if (post.isDemo || post.localOnly) { setLikePending(false); return; }
    try {
      const result = await send<{ likeCount: number; likedByMe: boolean }>(`/api/posts/${post.id}/like`, { method: liked ? "PUT" : "DELETE" });
      onPatch(post.id, result);
    } catch (caught) {
      onPatch(post.id, previous);
      setError(failureOf(caught));
    } finally {
      setLikePending(false);
    }
  }

  async function deletePost() {
    if (!window.confirm(t.confirmDelete)) return;
    setError(null);
    if (post.localOnly) { onRemove(post.id); return; }
    try {
      await send(`/api/posts/${post.id}`, { method: "DELETE" });
      onRemove(post.id);
    } catch (caught) {
      setError(failureOf(caught));
    }
  }

  async function deleteComment(id: string) {
    if (!window.confirm(t.confirmDelete)) return;
    setError(null);
    if (post.isDemo || post.localOnly) {
      setComments((list) => list?.filter((comment) => comment.id !== id) ?? null);
      onPatch(post.id, current => ({ commentCount: Math.max(0, current.commentCount - 1) }));
      return;
    }
    try {
      await send(`/api/posts/${post.id}/comments/${id}`, { method: "DELETE" });
      setComments(list => list?.filter(comment => comment.id !== id) ?? null);
      onPatch(post.id, current => ({ commentCount: Math.max(0, current.commentCount - 1) }));
    } catch (caught) {
      setError(failureOf(caught));
    }
  }

  function addComment(comment: FeedComment) {
    setComments(list => [...(list ?? []), comment]);
    onPatch(post.id, current => ({ commentCount: current.commentCount + 1 }));
  }

  return (
    <article className={`feed-post${post.image ? " feed-post-with-photo" : ""}`}>
      {post.image && <div className="feed-post-photo"><Image src={post.image} alt={locale === "my" ? "ပို့စ်နှင့်ဆိုင်သော ဓာတ်ပုံ" : "Photo shared with this post"} fill unoptimized sizes="(max-width: 760px) 100vw, 40vw" /></div>}
      <div className="feed-post-content">
      <div className="feed-meta">
        <AuthorBadge author={post.author} avatar={post.authorAvatar} isMine={post.isMine} iconSize={18} t={t} onOpenProfile={onOpenProfile}>
          <small>
            <time dateTime={post.createdAt} title={new Date(post.createdAt).toLocaleString(locale)}>{relativeTime(post.createdAt, now, locale)}</time>
            {(post.isDemo || post.localOnly) && <span className="feed-demo-label">{locale === "my" ? (post.isDemo ? "နမူနာပို့စ်" : "စက်တွင်းပို့စ်") : (post.isDemo ? "Demo post" : "Local post")}</span>}
          </small>
        </AuthorBadge>
        {post.isMine && (
          <button type="button" className="feed-icon" aria-label={t.deletePost} title={t.deletePost} onClick={deletePost}>
            <Trash size={18} />
          </button>
        )}
      </div>

      {post.title && <h3 className="feed-post-title">{locale === "my" && post.titleMy ? post.titleMy : post.title}</h3>}
      <p className="feed-body">{locale === "my" && post.bodyMy ? post.bodyMy : post.body}</p>

      <div className="feed-actions">
        {signedIn || post.isDemo || post.localOnly ? (
          <button
            type="button"
            className="feed-like"
            aria-pressed={post.likedByMe}
            aria-label={`${t.like}, ${t.likes(post.likeCount)}`}
            title={post.likedByMe ? t.unlike : t.like}
            onClick={toggleLike}
          >
            <Heart size={18} fill={post.likedByMe ? "currentColor" : "none"} aria-hidden="true" />
            <span aria-hidden="true">{post.likeCount}</span>
          </button>
        ) : (
          <span className="feed-tally"><Heart size={18} aria-hidden="true" />{t.likes(post.likeCount)}</span>
        )}
        <button type="button" aria-expanded={open} aria-controls={commentsId} onClick={toggleComments}>
          <MessageCircle size={18} aria-hidden="true" />
          {t.comments(post.commentCount)}
          <span className="sr-only">, {open ? t.hideComments : t.showComments}</span>
        </button>
        {!signedIn && <Link className="feed-signin-link" href="/auth/sign-in">{t.signInToInteract}</Link>}
      </div>
      <ActionError failure={error} t={t} className="feed-error" />

      <div id={commentsId} className="feed-comments" hidden={!open}>
        {commentsStatus === "loading" && <p>{t.loadingPosts}</p>}
        {commentsStatus === "error" && (
          <div className="feed-state">
            <p role="alert">{t.actionError}</p>
            <button type="button" className="secondary" onClick={loadComments}>{t.retry}</button>
          </div>
        )}
        {comments && comments.length === 0 && <small>{t.noComments}</small>}
        {comments && comments.length > 0 && (
          <ul>
            {comments.map(comment => (
              <li key={comment.id}>
                <div className="feed-meta">
                  <AuthorBadge author={comment.author} avatar={(comment as FeedComment).authorAvatar} isMine={comment.isMine} iconSize={15} t={t} onOpenProfile={onOpenProfile}>
                    <small>
                      <time dateTime={comment.createdAt} title={new Date(comment.createdAt).toLocaleString(locale)}>
                        {relativeTime(comment.createdAt, commentsLoadedAt, locale)}
                      </time>
                    </small>
                  </AuthorBadge>
                  {comment.isMine && (
                    <button type="button" className="feed-icon" aria-label={t.deleteComment} title={t.deleteComment} onClick={() => deleteComment(comment.id)}>
                      <Trash size={16} />
                    </button>
                  )}
                </div>
                <p className="feed-body">{locale === "my" && (comment as FeedComment).bodyMy ? (comment as FeedComment).bodyMy : comment.body}</p>
              </li>
            ))}
          </ul>
        )}
        {signedIn && open && comments !== null && <CommentForm postId={post.id} t={t} locale={locale} name={name} localOnly={Boolean(post.isDemo || post.localOnly)} onAdded={addComment} />}
      </div>
      </div>
    </article>
  );
}

function CommentForm({ postId, t, locale, name, localOnly, onAdded }: { postId: string; t: Copy; locale: string; name: string; localOnly: boolean; onAdded: (comment: FeedComment) => void }) {
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ActionFailure>(null);
  const countId = `comment-count-${postId}`;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    setError(null);
    try {
      if (localOnly) {
        onAdded({ id: `local-comment-${Date.now()}`, postId, body: text, bodyMy: locale === "my" ? text : undefined, createdAt: new Date().toISOString(), author: anonymous ? null : { name }, isAnonymous: anonymous, isMine: true });
        setBody("");
        setSending(false);
        return;
      }
      const { comment } = await send<{ comment: PublicComment }>(`/api/posts/${postId}/comments`, {
        method: "POST",
        body: JSON.stringify({ body: text, isAnonymous: anonymous }),
      });
      setBody("");
      onAdded(comment);
    } catch (caught) {
      setError(failureOf(caught));
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="feed-reply" onSubmit={submit} aria-busy={sending}>
      <textarea
        value={body}
        rows={2}
        maxLength={COMMENT_LIMIT}
        placeholder={t.commentPlaceholder}
        aria-label={t.commentPlaceholder}
        aria-describedby={COMMENT_LIMIT - body.length <= SHOW_COUNTER_AT ? countId : undefined}
        onChange={e => setBody(e.target.value)}
      />
      <div className="feed-submit">
        <label className="feed-switch">
          <input type="checkbox" role="switch" checked={anonymous} onChange={e => setAnonymous(e.target.checked)} />
          {t.commentAnonymously}
        </label>
        <Counter id={countId} length={body.length} limit={COMMENT_LIMIT} t={t} />
        <button className="primary" disabled={sending || !body.trim()}>{sending ? t.posting : t.replyButton}</button>
      </div>
      <ActionError failure={error} t={t} />
    </form>
  );
}
