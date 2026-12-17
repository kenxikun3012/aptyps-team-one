"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { FeatureShell } from "./atu/feature-shell";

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
  return <FeatureShell active="groups" eyebrow="Community" title="Community"><form onSubmit={submit} className="glass detail mt-6 space-y-7 p-6 sm:p-9">
    {error && <p role="alert" className="rounded-2xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div><h2 className="text-lg font-bold">Give your group a home</h2><p className="mt-1 text-sm leading-6 text-slate-500">A clear name and description help the right people find you.</p></div>
    <label className="block text-sm font-semibold">Group name<input name="name" required minLength={2} maxLength={80} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-[#d77b5d] focus:ring-4 focus:ring-[#d77b5d]/10" placeholder="Women building with technology" /></label>
    <label className="block text-sm font-semibold">Description<textarea name="description" maxLength={500} rows={4} className="mt-2 w-full resize-y rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-[#d77b5d] focus:ring-4 focus:ring-[#d77b5d]/10" placeholder="What will members talk about?" /></label>
    <label className="block text-sm font-semibold">Category<input name="category" defaultValue="general" maxLength={40} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-[#d77b5d] focus:ring-4 focus:ring-[#d77b5d]/10" /></label>
    <div className="grid gap-5 sm:grid-cols-2"><label className="block text-sm font-semibold">Visibility<select name="visibility" className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none focus:border-[#d77b5d]"><option value="public">Public</option><option value="private">Private</option></select></label><label className="block text-sm font-semibold">Join policy<select name="joinPolicy" defaultValue="open" className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none focus:border-[#d77b5d]"><option value="open">Anyone can join</option><option value="approval">Approval required</option><option value="invite_only">Invite only</option></select></label></div>
    <label className="block text-sm font-semibold">Group rules<span className="ml-2 font-normal text-slate-400">optional</span><textarea name="rules" maxLength={2000} rows={3} className="mt-2 w-full resize-y rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-[#d77b5d] focus:ring-4 focus:ring-[#d77b5d]/10" placeholder="Be kind, stay on topic…" /></label>
    <div className="flex gap-3 rounded-2xl bg-[#f7f3ef] p-4 text-xs leading-5 text-slate-600"><ShieldCheck size={18} className="shrink-0 text-[#d77b5d]" /> You can update your group settings after creating it.</div>
    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between"><Link href="/groups" className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold"><ArrowLeft size={16} /> Cancel</Link><button disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#142d4e] px-5 py-3.5 text-sm font-semibold text-white disabled:opacity-60">{loading ? "Creating…" : "Create group"}<ArrowRight size={17} /></button></div>
  </form></FeatureShell>;
}
