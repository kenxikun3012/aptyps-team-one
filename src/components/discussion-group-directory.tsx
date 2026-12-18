"use client";

/* eslint-disable @next/next/no-img-element -- presigned private storage URLs cannot use a fixed Next.js remote pattern. */

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  LockKeyhole,
  MessageCircle,
  MessagesSquare,
  Plus,
  Search,
  SearchX,
  Users,
  X,
} from "lucide-react";
import { burmese } from "./atu/copy";
import { useLanguage } from "./atu/shared";
import { FeatureShell } from "./atu/feature-shell";
import { CommunityNavTabs } from "./community-tabs";
import styles from "./community.module.css";

type Group = {
  id: string;
  name: string;
  description: string;
  category: string;
  coverImageUrl?: string | null;
  visibility: "public" | "private";
  joinPolicy: "open" | "approval" | "invite_only";
  memberCount?: number;
  ownerName?: string;
  myStatus?: "active" | "pending" | "invited" | "blocked" | null;
  myRole?: "owner" | "admin" | "member" | null;
};

type Tab = "all" | "mine";

const presetCategories = [
  { id: "All", en: "All", my: "အားလုံး" },
  { id: "general", en: "General", my: "အထွေထွေ" },
  { id: "career", en: "Career", my: "အလုပ်အကိုင်" },
  { id: "business", en: "Business", my: "စီးပွားရေး" },
  { id: "tech", en: "Tech & Design", my: "နည်းပညာနှင့် ဒီဇိုင်း" },
  { id: "wellness", en: "Wellness", my: "ကျန်းမာရေး" },
  { id: "study", en: "Study", my: "လေ့လာရေး" },
];

export function DiscussionGroupDirectory({ embedded = false }: { embedded?: boolean }) {
  const t = useLanguage();
  const my = t === burmese;
  const [groups, setGroups] = useState<Group[]>([]);
  const [tab, setTab] = useState<Tab>("all");
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const copy = my
    ? {
        title: "ဆွေးနွေးအဖွဲ့များ",
        lede: "စိတ်တူကိုယ်တူ သင်ယူသူများနှင့် စကားဝိုင်းဖွဲ့ပြီး အတွေးအမြင်များ မျှဝေပါ။",
        create: "အဖွဲ့သစ်ဖွဲ့ရန်",
        allTab: "အဖွဲ့အားလုံး",
        mineTab: "ကျွန်ုပ်ပါဝင်ထားသော အဖွဲ့များ",
        count: (n: number) => `အဖွဲ့ ${n} ခု`,
        searchPlaceholder: "အဖွဲ့အမည် သို့မဟုတ် အကြောင်းအရာဖြင့် ရှာရန်...",
        clearSearch: "ရှာဖွေမှုရှင်းရန်",
        loadError: "ဆွေးနွေးအဖွဲ့များကို ခေါ်ယူ၍မရပါ။",
        joined: "ပါဝင်ပြီး",
        pending: "စောင့်ဆိုင်းဆဲ",
        privateBadge: "သီးသန့်",
        openPolicy: "အားလုံးပါဝင်နိုင်",
        approvalPolicy: "ခွင့်ပြုချက်လိုသည်",
        invitePolicy: "ဖိတ်ကြားမှသာ",
        members: (n: number) => `အဖွဲ့ဝင် ${n} ဦး`,
        openChat: "စကားဝိုင်းသို့ ဝင်ရန်",
        viewJoin: "ကြည့်ရှုပြီး ပါဝင်ရန်",
        loading: "အဖွဲ့များကို ရှာဖွေနေပါသည်...",
        emptyTitle: "ဆွေးနွေးအဖွဲ့ မတွေ့သေးပါ",
        emptyMineTitle: "ပါဝင်ထားသော အဖွဲ့ မရှိသေးပါ",
        emptyDesc: "သင်စိတ်ဝင်စားရာ ခေါင်းစဉ်ဖြင့် အဖွဲ့အသစ်တစ်ခု စတင်ဖန်တီးနိုင်ပါသည်။",
        emptyMineDesc: "အဖွဲ့အားလုံးထဲမှ နှစ်သက်ရာအဖွဲ့တစ်ခုကို ရွေးချယ်ပါဝင်လိုက်ပါ။",
        clearFilters: "စစ်ထုတ်မှုများ ရှင်းရန်",
        createFirst: "ပထမဆုံးအဖွဲ့ ဖွဲ့ရန်",
        defaultDesc: "အသိုင်းအဝိုင်း ဆွေးနွေးအဖွဲ့တစ်ခုဖြစ်ပါသည်။",
        hostedBy: "ဖန်တီးသူ",
      }
    : {
        title: "Explore discussion groups",
        lede: "Join supportive topic circles where your questions, ideas, and daily progress have a home.",
        create: "Create group",
        allTab: "All Groups",
        mineTab: "My Groups",
        count: (n: number) => `${n} ${n === 1 ? "group" : "groups"}`,
        searchPlaceholder: "Search groups by name or topic...",
        clearSearch: "Clear search",
        loadError: "Unable to load discussion groups.",
        joined: "Joined",
        pending: "Pending",
        privateBadge: "Private",
        openPolicy: "Open",
        approvalPolicy: "Approval",
        invitePolicy: "Invite only",
        members: (n: number) => `${n} ${n === 1 ? "member" : "members"}`,
        openChat: "Open Chat",
        viewJoin: "View & Join",
        loading: "Loading discussion groups…",
        emptyTitle: "No discussion groups found",
        emptyMineTitle: "You haven’t joined a group yet",
        emptyDesc: "Try a different keyword or start a welcoming group for a topic you care about.",
        emptyMineDesc: "Browse All Groups and join a circle that matches your interests.",
        clearFilters: "Clear filters",
        createFirst: "Create a group",
        defaultDesc: "A community discussion group.",
        hostedBy: "Started by",
      };

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(
      () =>
        fetch(`/api/groups${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`, {
          signal: controller.signal,
        })
          .then(async (response) => {
            const data = await response.json();
            if (!response.ok) throw new Error(data.error);
            return data;
          })
          .then((data) => {
            setGroups(data.groups ?? []);
            setError("");
          })
          .catch((fetchError) => {
            if (fetchError.name !== "AbortError") setError(copy.loadError);
          })
          .finally(() => {
            if (!controller.signal.aborted) setLoading(false);
          }),
      200,
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, copy.loadError]);

  const myGroupsCount = useMemo(
    () => groups.filter((g) => g.myStatus === "active" || g.myStatus === "pending").length,
    [groups],
  );

  const categoryList = useMemo(() => {
    const known = new Set(presetCategories.map((c) => c.id.toLowerCase()));
    const dynamic = groups
      .map((g) => g.category.trim())
      .filter((cat) => cat && !known.has(cat.toLowerCase()))
      .filter((cat, index, arr) => arr.findIndex((item) => item.toLowerCase() === cat.toLowerCase()) === index)
      .map((cat) => ({ id: cat, en: cat, my: cat }));
    return [...presetCategories, ...dynamic];
  }, [groups]);

  const visibleGroups = useMemo(() => {
    return groups.filter((group) => {
      if (tab === "mine" && group.myStatus !== "active" && group.myStatus !== "pending") return false;
      if (category !== "All" && group.category.toLowerCase() !== category.toLowerCase()) return false;
      return true;
    });
  }, [groups, tab, category]);

  const content = (
      <section className={styles.page} aria-labelledby="group-directory-title">
        {!embedded && <CommunityNavTabs active="groups" />}

        <div className={styles.catalogHead}>
          <div>
            <h1 id="group-directory-title" lang={my ? "my" : "en"}>
              {copy.title}
            </h1>
            <p className={styles.lede} lang={my ? "my" : "en"}>
              {copy.lede}
            </p>
          </div>
          <div className={styles.headActions}>
            <span className={styles.countPill}>
              <MessagesSquare size={16} />
              {copy.count(groups.length)}
            </span>
            <Link href="/groups/new" className={styles.primaryCta}>
              <Plus size={17} />
              <span>{copy.create}</span>
            </Link>
          </div>
        </div>

        <div className={styles.tabsRow}>
          <div className={styles.tabs} role="tablist" aria-label={copy.title}>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "all"}
              className={tab === "all" ? styles.tabActive : styles.tab}
              onClick={() => setTab("all")}
            >
              <MessagesSquare size={16} />
              {copy.allTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "mine"}
              className={tab === "mine" ? styles.tabActive : styles.tab}
              onClick={() => setTab("mine")}
            >
              <Users size={16} />
              {copy.mineTab}
              {myGroupsCount > 0 && <span className={styles.tabCount}>{myGroupsCount}</span>}
            </button>
          </div>
        </div>

        <div className={styles.filters}>
          <label className={styles.searchBar}>
            <Search size={18} />
            <span className="sr-only">{copy.searchPlaceholder}</span>
            <input
              value={query}
              onChange={(event) => {
                setLoading(true);
                setQuery(event.target.value);
              }}
              placeholder={copy.searchPlaceholder}
            />
            {query && (
              <button
                type="button"
                aria-label={copy.clearSearch}
                onClick={() => {
                  setLoading(true);
                  setQuery("");
                }}
              >
                <X size={16} />
              </button>
            )}
          </label>
          <div className={styles.categoryChips} aria-label="Filter by category">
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
          <p role="alert" className={styles.alert}>
            {error}
          </p>
        )}

        <div className={styles.cardGrid} aria-label="Discussion groups">
          {visibleGroups.map((group) => {
            const isJoined = group.myStatus === "active";
            const isPending = group.myStatus === "pending";
            const policyLabel =
              group.joinPolicy === "approval"
                ? copy.approvalPolicy
                : group.joinPolicy === "invite_only"
                  ? copy.invitePolicy
                  : copy.openPolicy;
            const ownerName = group.ownerName || "Member";

            return (
              <Link key={group.id} href={`/groups/${group.id}`} className={styles.featureCard}>
                <div className={`${styles.cardBanner} ${group.coverImageUrl ? styles.cardBannerHasCover : ""}`}>
                  {group.coverImageUrl && <img className={styles.coverImage} src={group.coverImageUrl} alt="" />}
                  <span className={styles.cardBannerGlow} aria-hidden="true" />
                  <span className={styles.bannerIconBadge}>
                    <MessageCircle size={19} />
                  </span>
                  <span className={styles.bannerCategory}>{group.category}</span>
                  {isJoined ? (
                    <span className={styles.bannerStatusJoined}>
                      <CheckCircle2 size={12} />
                      {copy.joined}
                    </span>
                  ) : isPending ? (
                    <span className={styles.bannerStatus}>
                      <Clock size={12} />
                      {copy.pending}
                    </span>
                  ) : group.visibility === "private" ? (
                    <span className={styles.bannerStatus}>
                      <LockKeyhole size={12} />
                      {copy.privateBadge}
                    </span>
                  ) : null}
                </div>

                <div className={styles.cardBody}>
                  <div className={styles.cardTitleRow}>
                    <h3 lang={my ? "my" : "en"}>{group.name}</h3>
                    <span className={styles.pillTag}>{policyLabel}</span>
                  </div>
                  <p className={styles.description} lang={my ? "my" : "en"}>
                    {group.description || copy.defaultDesc}
                  </p>
                  <p className={styles.hostRow}>
                    <span className={styles.miniAvatar}>{ownerName.slice(0, 1).toUpperCase()}</span>
                    <span>{ownerName}</span>
                    <span className={styles.dot}>·</span>
                    <span>{copy.hostedBy}</span>
                  </p>
                  <div className={styles.cardMeta}>
                    <span>
                      <Users size={14} />
                      {copy.members(group.memberCount ?? 1)}
                    </span>
                    <span>
                      {group.visibility === "private" ? <LockKeyhole size={14} /> : <MessagesSquare size={14} />}
                      {group.visibility === "private" ? copy.privateBadge : policyLabel}
                    </span>
                  </div>
                  <span className={`${styles.viewButton} ${isJoined ? styles.viewButtonJoined : ""}`}>
                    {isJoined ? copy.openChat : copy.viewJoin}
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

          {!loading && !visibleGroups.length && !error && (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}>
                {tab === "mine" ? <Users size={24} /> : <SearchX size={24} />}
              </div>
              <h3>{tab === "mine" && !query ? copy.emptyMineTitle : copy.emptyTitle}</h3>
              <p>{tab === "mine" && !query ? copy.emptyMineDesc : copy.emptyDesc}</p>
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
                {tab === "mine" ? (
                  <button type="button" className={styles.primaryCta} onClick={() => setTab("all")}>
                    {copy.allTab}
                  </button>
                ) : (
                  <Link href="/groups/new" className={styles.primaryCta}>
                    {copy.createFirst}
                    <ArrowRight size={16} />
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
  );

  return embedded ? content : <FeatureShell active="groups">{content}</FeatureShell>;
}
