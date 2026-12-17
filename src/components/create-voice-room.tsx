"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Mic2, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { FeatureShell } from "./atu/feature-shell";

export function CreateVoiceRoom() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/rooms", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: form.get("name"), description: form.get("description"), category: form.get("category"), isPrivate: form.get("isPrivate") === "on", maxParticipants: Number(form.get("maxParticipants")) }) });
    const data = await response.json().catch(() => ({})); setLoading(false);
    if (!response.ok) { setError(data.error ?? "Unable to create room."); return; }
    router.push(`/rooms/${data.room.id}`);
  }
  return <FeatureShell active="rooms" eyebrow="Audio community" title="Community"><form onSubmit={submit} className="glass detail mt-6 space-y-7 p-6 sm:p-9">{error && <p role="alert" className="rounded-2xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<div><div className="app-icon voice"><Mic2 size={25} /></div><h2 className="mt-5 text-lg">Set the tone for your room</h2><p className="mt-1 text-sm">Give people enough context to decide whether they want to drop in.</p></div><label className="block text-sm font-semibold">Room name<input name="name" required maxLength={120} className="mt-2 w-full rounded-2xl border border-[var(--edge)] bg-[var(--field)] px-4 py-3 font-normal outline-none focus:border-[var(--accent)]" placeholder="Career stories over coffee" /></label><label className="block text-sm font-semibold">Description<textarea name="description" maxLength={500} rows={4} className="mt-2 w-full resize-y rounded-2xl border border-[var(--edge)] bg-[var(--field)] px-4 py-3 font-normal outline-none focus:border-[var(--accent)]" placeholder="What are we talking about?" /></label><div className="grid gap-5 sm:grid-cols-2"><label className="block text-sm font-semibold">Category<input name="category" defaultValue="community" maxLength={40} className="mt-2 w-full rounded-2xl border border-[var(--edge)] bg-[var(--field)] px-4 py-3 font-normal outline-none focus:border-[var(--accent)]" /></label><label className="block text-sm font-semibold">Participant limit<input name="maxParticipants" type="number" min={2} max={1000} defaultValue={100} className="mt-2 w-full rounded-2xl border border-[var(--edge)] bg-[var(--field)] px-4 py-3 font-normal outline-none focus:border-[var(--accent)]" /></label></div><label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-[var(--tint)] p-4 text-sm font-semibold"><input name="isPrivate" type="checkbox" className="mt-0.5 size-4" /><span>Private room<span className="mt-1 block text-xs font-normal leading-5">Only people with access can join the conversation.</span></span></label><div className="flex gap-3 rounded-2xl bg-[var(--tint)] p-4 text-xs leading-5"><ShieldCheck size={18} className="shrink-0 text-[var(--accent)]" /> You can manage speakers and requests once the room is live.</div><div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between"><Link href="/rooms" className="secondary"><ArrowLeft size={16} /> Cancel</Link><button disabled={loading} className="primary disabled:opacity-60">{loading ? "Starting…" : "Start live room"}<ArrowRight size={17} /></button></div></form></FeatureShell>;
}
