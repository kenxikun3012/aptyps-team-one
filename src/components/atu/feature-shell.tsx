"use client";

import { ReactNode, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bell, PanelLeftClose, PanelLeftOpen, Search, UserRound } from "lucide-react";
import { Brand, Language, ThemeToggle, icons } from "./shared";
import styles from "./feature-shell.module.css";

type FeatureShellProps = {
  active: "groups" | "rooms";
  children: ReactNode;
};

const nav = [
  ["home", "Home", "/dashboard"],
  ["community", "Community", "/groups"],
  ["academy", "Academy", "/dashboard"],
  ["opportunities", "Opportunities", "/dashboard"],
] as const;

export function FeatureShell({ active, children }: FeatureShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  return (
    <div className={`atu learner feature-${active}${sidebarOpen ? "" : " rail-collapsed"} ${styles.shell}`}>
      <aside className="rail" aria-label="Main navigation">
        <Brand />
        <nav>
          {nav.map(([id, label, href]) => {
            const Icon = icons[id];
            return (
              <Link key={id} href={href} className={styles.navLink} aria-current={id === "community" ? "page" : undefined}>
                <Icon size={21} /><span className="label">{label}</span>
              </Link>
            );
          })}
        </nav>
        <Link className="leave" href="/dashboard"><ArrowLeft size={18} /><span className="label">Back to dashboard</span></Link>
      </aside>
      <div className="workspace">
        <header>
          <button className="sidebar-toggle" aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"} aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <PanelLeftClose size={21} /> : <PanelLeftOpen size={21} />}
          </button>
          <Brand />
          <div className="search"><Search size={18} /><input aria-label="Search courses, rooms, and work" placeholder="Search courses, rooms, and work" /></div>
          <Language /><ThemeToggle />
          <button aria-label="Notifications"><Bell size={21} /></button>
          <button className="avatar" aria-label="Profile"><UserRound size={21} /></button>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
