"use client";

import Link from "next/link";
import { Search, Users, LockKeyhole, ArrowRight, Plus, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { FeatureShell } from "./atu/feature-shell";
import styles from "./community.module.css";

type Group = { id: string; name: string; description: string; category: string; visibility: "public" | "private"; joinPolicy: "open" | "approval" | "invite_only" };

export function DiscussionGroupDirectory() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => fetch(`/api/groups${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`, { signal: controller.signal })
      .then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error); return data; })
      .then((data) => { setGroups(data.groups ?? []); setError(""); })
      .catch((fetchError) => { if (fetchError.name !== "AbortError") setError("Unable to load discussion groups."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); }), 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query]);

  return (
    <FeatureShell active="groups">
      <section className={styles.page} aria-labelledby="group-directory-title">
        <div className={styles.head}>
          <div>
            <h1 id="group-directory-title">Find your people</h1>
            <p className={styles.lede}>Join conversations where your interests, questions, and next ideas have a place to grow.</p>
          </div>
          <Link href="/groups/new" className="primary"><Plus size={17} />Create a group</Link>
        </div>
        <label className={styles.search}>
          <Search size={18} />
          <span className="sr-only">Search groups</span>
          <input value={query} onChange={(event) => { setLoading(true); setQuery(event.target.value); }} placeholder="Search groups by name or topic" />
        </label>
        {error && <p role="alert" className={styles.alert}>{error}</p>}
        <div className={styles.grid} aria-label="Discussion groups">
          {groups.map((group) => (
            <Link key={group.id} href={`/groups/${group.id}`} className={styles.card}>
              <div className={styles.cardTop}>
                <div className="app-icon community"><MessageCircle size={22} /></div>
                <span className={styles.badge}>{group.visibility === "private" ? <LockKeyhole size={12} /> : <Users size={12} />}{group.visibility}</span>
              </div>
              <p className={styles.kicker}>{group.category}</p>
              <h3>{group.name}</h3>
              <p>{group.description || "A community discussion group."}</p>
              <div className={styles.cardFoot}>
                <span>{group.joinPolicy === "approval" ? "Request to join" : group.joinPolicy === "invite_only" ? "Invite only" : "Open to everyone"}</span>
                <ArrowRight size={17} />
              </div>
            </Link>
          ))}
          {loading && <div className={styles.empty}><p>Loading groups…</p></div>}
          {!loading && !groups.length && !error && (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}><MessageCircle size={22} /></div>
              <h2>No groups found yet</h2>
              <p>Create a welcoming space for an interest you care about.</p>
              <Link href="/groups/new" className="primary">Create the first group <ArrowRight size={16} /></Link>
            </div>
          )}
        </div>
      </section>
    </FeatureShell>
  );
}
