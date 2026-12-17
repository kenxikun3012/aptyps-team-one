"use client";

import Link from "next/link";
import { MessageCircle, MessagesSquare, Mic } from "lucide-react";
import { burmese } from "./atu/copy";
import { useLanguage } from "./atu/shared";
import styles from "./community.module.css";

export function CommunityNavTabs({ active }: { active: "groups" | "rooms" }) {
  const t = useLanguage();
  const my = t === burmese;

  return (
    <nav className={styles.communitySwitch} aria-label={t.communityTabs} lang={my ? "my" : "en"}>
      <Link href="/dashboard?bestie=community" className={styles.switchItem}>
        <MessageCircle size={17} />
        <span>{t.posts}</span>
      </Link>
      <Link
        href="/groups"
        className={active === "groups" ? styles.switchItemActive : styles.switchItem}
        aria-current={active === "groups" ? "page" : undefined}
      >
        <MessagesSquare size={17} />
        <span>{t.discussionGroups}</span>
      </Link>
      <Link
        href="/rooms"
        className={active === "rooms" ? styles.switchItemActive : styles.switchItem}
        aria-current={active === "rooms" ? "page" : undefined}
      >
        <Mic size={17} />
        <span>{t.voiceRooms}</span>
      </Link>
    </nav>
  );
}
