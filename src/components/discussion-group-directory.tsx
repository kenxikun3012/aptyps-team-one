"use client";

import Link from "next/link";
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

  return <main className="min-h-screen bg-[#f7f3ef] px-5 py-10 text-[#142d4e] sm:px-10">
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><Link href="/dashboard" className="text-sm font-semibold text-[#d77b5d]">← Dashboard</Link><h1 className="mt-5 text-4xl font-bold tracking-tight">Discussion groups</h1><p className="mt-2 text-slate-600">Find people who are learning and building together.</p></div><Link href="/groups/new" className="rounded-full bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white">Create group</Link></div>
      <label className="mt-8 block"><span className="sr-only">Search groups</span><input value={query} onChange={(event) => { setLoading(true); setQuery(event.target.value); }} placeholder="Search groups" className="w-full rounded-2xl border border-[#e8dfd8] bg-white px-5 py-4 outline-none focus:border-[#d77b5d]" /></label>
      {error && <p role="alert" className="mt-6 rounded-2xl bg-red-50 p-4 text-red-700">{error}</p>}
      <section className="mt-8 grid gap-4 md:grid-cols-2">{groups.map((group) => <Link key={group.id} href={`/groups/${group.id}`} className="rounded-[1.75rem] border border-[#e8dfd8] bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-lg"><div className="flex items-start justify-between gap-4"><span className="rounded-full bg-[#f5eee9] px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#a85c43]">{group.category}</span><span className="text-xs text-slate-500">{group.visibility}</span></div><h2 className="mt-5 text-xl font-bold">{group.name}</h2><p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{group.description || "A community discussion group."}</p><p className="mt-5 text-sm font-semibold text-[#d77b5d]">View group →</p></Link>)}{loading && <div className="rounded-[1.75rem] border border-dashed border-[#d9c8bd] p-10 text-center text-slate-600 md:col-span-2">Loading groups…</div>}{!loading && !groups.length && !error && <div className="rounded-[1.75rem] border border-dashed border-[#d9c8bd] p-10 text-center text-slate-600 md:col-span-2">No groups found. Create the first one.</div>}</section>
    </div>
  </main>;
}
