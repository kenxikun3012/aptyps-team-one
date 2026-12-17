"use client";

import { ReactNode, useState } from "react";
import Link from "next/link";
import { Bell, House, MessageCircle, PanelLeftClose, PanelLeftOpen, Search, UserRound } from "lucide-react";
import { Brand, Language, ThemeToggle } from "./shared";

type FeatureShellProps = {
  active: "groups" | "rooms";
  eyebrow: string;
  title: string;
  children: ReactNode;
};

export function FeatureShell({ active, eyebrow, title, children }: FeatureShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  return (
    <div className={`atu learner${sidebarOpen ? "" : " rail-collapsed"}`}>
      <aside className="rail" aria-label="Main navigation">
        <Brand />
        <nav>
          <Link href="/dashboard"><House size={21} /><span className="label">Home</span></Link>
          <Link href="/groups" aria-current={active === "groups" ? "page" : undefined}><MessageCircle size={21} /><span className="label">Community</span></Link>
          <Link href="/rooms" aria-current={active === "rooms" ? "page" : undefined}><Search size={21} /><span className="label">Voice rooms</span></Link>
        </nav>
        <Link className="leave" href="/dashboard">← <span className="label">Back to dashboard</span></Link>
      </aside>
      <div className="workspace">
        <header>
          <button className="sidebar-toggle" aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"} onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <PanelLeftClose size={21} /> : <PanelLeftOpen size={21} />}
          </button>
          <Brand />
          <div className="search"><Search size={18} /><input aria-label="Search" placeholder="Search courses, rooms, and work" /></div>
          <Language /><ThemeToggle />
          <button aria-label="Notifications"><Bell size={21} /></button>
          <button className="avatar" aria-label="Profile"><UserRound size={21} /></button>
        </header>
        <main>
          <div className="title-line"><h1>{title}</h1><small>{eyebrow}</small></div>
          {children}
        </main>
      </div>
    </div>
  );
}
