"use client";

import Link from "next/link";
import { Search, Users, LockKeyhole, ArrowRight, Plus, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";

type Group = { id: string; name: string; description: string; category: string; visibility: "public" | "private"; joinPolicy: "open" | "approval" | "invite_only" };

export function DiscussionGroupDirectory() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/groups${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`, { signal: controller.signal })
      .then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error); return data; })
      .then((data) => { setGroups(data.groups ?? []); setError(""); })
      .catch((fetchError) => { if (fetchError.name !== "AbortError") setError("Unable to load discussion groups."); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [query]);

  return <main className="min-h-screen bg-[#f7f3ef] px-5 py-8 text-[#142d4e] sm:px-10 sm:py-12">
    <div className="mx-auto max-w-6xl">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-[#d77b5d]">← Dashboard</Link>
      <header className="mt-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#d77b5d]">Community</p><h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Find your people</h1><p className="mt-3 max-w-xl text-base leading-7 text-slate-600">Join conversations where your interests, questions, and next ideas have a place to grow.</p></div>
        <Link href="/groups/new" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#142d4e]/15 transition hover:-translate-y-0.5"><Plus size={17} />Create a group</Link>
      </header>
      <div className="mt-8 rounded-[1.5rem] border border-[#e8dfd8] bg-white p-2 shadow-sm"><label className="flex items-center gap-3 px-3"><Search size={19} className="text-slate-400" /><span className="sr-only">Search groups</span><input value={query} onChange={(event) => { setLoading(true); setQuery(event.target.value); }} placeholder="Search groups by name or topic" className="min-w-0 flex-1 bg-transparent px-1 py-3 text-sm outline-none placeholder:text-slate-400" /></label></div>
      {error && <p role="alert" className="mt-6 rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      <section aria-label="Discussion groups" className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((group) => <Link key={group.id} href={`/groups/${group.id}`} className="group rounded-[1.75rem] border border-[#e8dfd8] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-[#142d4e]/10"><div className="flex items-start justify-between gap-4"><div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#e8f1f7] to-[#f5eee9] text-[#d77b5d]"><MessageCircle size={25} /></div><span className="inline-flex items-center gap-1 rounded-full bg-[#f7f3ef] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">{group.visibility === "private" ? <LockKeyhole size={12} /> : <Users size={12} />}{group.visibility}</span></div><p className="mt-5 text-xs font-bold uppercase tracking-widest text-[#d77b5d]">{group.category}</p><h2 className="mt-2 text-xl font-bold">{group.name}</h2><p className="mt-2 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-slate-600">{group.description || "A community discussion group."}</p><div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm font-semibold"><span className="text-slate-500">{group.joinPolicy === "approval" ? "Request to join" : group.joinPolicy === "invite_only" ? "Invite only" : "Open to everyone"}</span><ArrowRight size={17} className="text-[#d77b5d] transition group-hover:translate-x-1" /></div></Link>)}
        {loading && <div className="rounded-[1.75rem] border border-dashed border-[#d9c8bd] p-12 text-center text-sm text-slate-600 md:col-span-2 xl:col-span-3">Loading groups…</div>}
        {!loading && !groups.length && !error && <div className="rounded-[1.75rem] border border-dashed border-[#d9c8bd] bg-white/50 p-12 text-center md:col-span-2 xl:col-span-3"><div className="mx-auto grid size-14 place-items-center rounded-full bg-white text-[#d77b5d] shadow-sm"><MessageCircle /></div><h2 className="mt-4 text-lg font-bold">No groups found yet</h2><p className="mt-2 text-sm text-slate-600">Create a welcoming space for an interest you care about.</p><Link href="/groups/new" className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white">Create the first group <ArrowRight size={16} /></Link></div>}
      </section>
    </div>
  </main>;
}
