"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function CreateDiscussionGroup() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/groups", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: form.get("name"), description: form.get("description"), category: form.get("category"), visibility: form.get("visibility"), joinPolicy: form.get("joinPolicy"), rules: form.get("rules") }) });
    const data = await response.json().catch(() => ({})); setLoading(false);
    if (!response.ok) { setError(data.error ?? "Unable to create group."); return; }
    router.push(`/groups/${data.group.id}`);
  }
  return <form onSubmit={submit} className="mt-8 space-y-5 rounded-[2rem] bg-white p-7 shadow-xl shadow-[#142d4e]/10 sm:p-10">{error && <p role="alert" className="rounded-2xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<label className="block text-sm font-semibold">Group name<input name="name" required minLength={2} maxLength={80} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#d77b5d]" placeholder="Women building with technology" /></label><label className="block text-sm font-semibold">Description<textarea name="description" maxLength={500} rows={4} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#d77b5d]" placeholder="What is this group about?" /></label><label className="block text-sm font-semibold">Category<input name="category" defaultValue="general" maxLength={40} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#d77b5d]" /></label><div className="grid gap-5 sm:grid-cols-2"><label className="block text-sm font-semibold">Visibility<select name="visibility" className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal"><option value="public">Public</option><option value="private">Private</option></select></label><label className="block text-sm font-semibold">Join policy<select name="joinPolicy" defaultValue="open" className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal"><option value="open">Anyone can join</option><option value="approval">Approval required</option><option value="invite_only">Invite only</option></select></label></div><label className="block text-sm font-semibold">Group rules<textarea name="rules" maxLength={2000} rows={3} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#d77b5d]" /></label><button disabled={loading} className="w-full rounded-full bg-[#142d4e] px-5 py-3.5 font-semibold text-white disabled:opacity-60">{loading ? "Creating…" : "Create group"}</button></form>;
}
