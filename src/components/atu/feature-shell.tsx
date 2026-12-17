"use client";

import { ReactNode, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, PanelLeftClose, PanelLeftOpen, Search, UserRound } from "lucide-react";
import { sections } from "./copy";
import { Brand, Language, ThemeToggle, icons, useLanguage } from "./shared";
import styles from "./feature-shell.module.css";

type FeatureShellProps = {
  active: "groups" | "rooms";
  children: ReactNode;
};

export function FeatureShell({ active, children }: FeatureShellProps) {
  const t = useLanguage();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [query, setQuery] = useState("");

  const routeFor = (id: string) => {
    if (id === "groups") return "/groups";
    if (id === "rooms") return "/rooms";
    if (id === "home") return "/dashboard";
    return `/dashboard?bestie=${id}`;
  };

  const results = [
    { id: "lesson", label: t.course },
    { id: "lesson", label: t.lesson },
    { id: "groups", label: t.discussionGroups },
    { id: "rooms", label: t.voiceRooms },
    { id: "opportunities", label: t.listing },
    ...sections.map((id) => ({ id, label: t[id] })),
  ].filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className={`atu learner feature-${active}${sidebarOpen ? "" : " rail-collapsed"} ${styles.shell}`}>
      <aside id="feature-sidebar" className="rail" aria-label={t.menu}>
        <Brand />
        <nav aria-label={t.menu}>
          {sections.map((id) => {
            const Icon = icons[id];
            return (
              <Link
                key={id}
                href={routeFor(id)}
                className={styles.navLink}
                aria-current={id === "community" ? "page" : undefined}
                title={sidebarOpen ? undefined : t[id]}
              >
                <Icon size={21} />
                <span className="label">{t[id]}</span>
              </Link>
            );
          })}
        </nav>
        <Link className="leave" href="/" title={sidebarOpen ? undefined : t.exit}>
          <ArrowLeft size={18} />
          <span className="label">{t.exit}</span>
        </Link>
      </aside>
      <div className="workspace">
        <header>
          <button
            type="button"
            className="sidebar-toggle"
            aria-label={sidebarOpen ? t.hideSidebar : t.showSidebar}
            aria-controls="feature-sidebar"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <PanelLeftClose size={21} /> : <PanelLeftOpen size={21} />}
          </button>
          <Brand />
          <div
            className="search"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setQuery("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQuery("");
              if (e.key === "Enter" && e.target instanceof HTMLInputElement && results[0]) {
                router.push(routeFor(results[0].id));
                setQuery("");
              }
            }}
          >
            <Search size={18} />
            <input
              type="search"
              aria-label={t.search}
              placeholder={t.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query.trim() && (
              <div className="results">
                {results.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      router.push(routeFor(item.id));
                      setQuery("");
                    }}
                  >
                    {item.label}
                  </button>
                ))}
                {!results.length && <p role="status">{t.noResults}</p>}
              </div>
            )}
          </div>
          <Language />
          <ThemeToggle />
          <button
            type="button"
            aria-label={t.notifications}
            onClick={() => router.push("/dashboard?bestie=notifications")}
          >
            <Bell size={21} />
          </button>
          <button
            type="button"
            className="avatar"
            aria-label={t.profile}
            onClick={() => router.push("/dashboard?bestie=profile")}
          >
            <UserRound size={21} />
          </button>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
