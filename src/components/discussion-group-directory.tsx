"use client";

import Link from "next/link";
import { Search, Users, LockKeyhole, ArrowRight, Plus, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { FeatureShell } from "./atu/feature-shell";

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

  return <FeatureShell active="groups" eyebrow="Community" title="Community">
    <section className="community-view" aria-labelledby="group-directory-title">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div><h2 id="group-directory-title" className="text-3xl sm:text-4xl">Find your people</h2><p className="mt-3 max-w-xl text-base">Join conversations where your interests, questions, and next ideas have a place to grow.</p></div>
        <Link href="/groups/new" className="primary shrink-0"><Plus size={17} />Create a group</Link>
      </div>
      <div className="glass p-2"><label className="search flex w-full items-center gap-3 border-0 bg-transparent px-3"><Search size={19} /><span className="sr-only">Search groups</span><input value={query} onChange={(event) => { setLoading(true); setQuery(event.target.value); }} placeholder="Search groups by name or topic" className="min-w-0 flex-1 bg-transparent px-1 py-3 text-sm outline-none" /></label></div>
      {error && <p role="alert" className="mt-6 rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      <section aria-label="Discussion groups" className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((group) => <Link key={group.id} href={`/groups/${group.id}`} className="glass group p-5 transition hover:-translate-y-1"><div className="flex items-start justify-between gap-4"><div className="app-icon community"><MessageCircle size={25} /></div><span className="inline-flex items-center gap-1 rounded-full bg-[var(--tint)] px-3 py-1 text-[11px] font-bold uppercase tracking-wide">{group.visibility === "private" ? <LockKeyhole size={12} /> : <Users size={12} />}{group.visibility}</span></div><p className="mt-5 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">{group.category}</p><h3 className="mt-2 text-xl">{group.name}</h3><p className="mt-2 line-clamp-3 min-h-[4.5rem] text-sm">{group.description || "A community discussion group."}</p><div className="mt-5 flex items-center justify-between border-t border-[var(--line)] pt-4 text-sm font-semibold"><span>{group.joinPolicy === "approval" ? "Request to join" : group.joinPolicy === "invite_only" ? "Invite only" : "Open to everyone"}</span><ArrowRight size={17} /></div></Link>)}
        {loading && <div className="glass p-12 text-center text-sm md:col-span-2 xl:col-span-3">Loading groups…</div>}
        {!loading && !groups.length && !error && <div className="glass p-12 text-center md:col-span-2 xl:col-span-3"><div className="app-icon community mx-auto"><MessageCircle /></div><h2 className="mt-4 text-lg">No groups found yet</h2><p className="mt-2 text-sm">Create a welcoming space for an interest you care about.</p><Link href="/groups/new" className="primary mt-5">Create the first group <ArrowRight size={16} /></Link></div>}
      </section>
    </section>
  </FeatureShell>;
}
