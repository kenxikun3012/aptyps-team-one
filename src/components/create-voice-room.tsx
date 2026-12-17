"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function CreateVoiceRoom() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/rooms", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: form.get("name"), description: form.get("description"), category: form.get("category"), isPrivate: form.get("isPrivate") === "on", maxParticipants: Number(form.get("maxParticipants")) }) });
    const data = await response.json(); setLoading(false);
    if (!response.ok) { setError(data.error ?? "Unable to create room."); return; }
    router.push(`/rooms/${data.room.id}`);
  }
  return <form onSubmit={submit} className="mt-8 space-y-5 rounded-[2rem] bg-white p-7 shadow-xl shadow-[#142d4e]/10 sm:p-10">{error && <p role="alert" className="rounded-2xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<label className="block text-sm font-semibold">Room name<input name="name" required maxLength={120} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#d77b5d]" placeholder="Career stories over coffee" /></label><label className="block text-sm font-semibold">Description<textarea name="description" maxLength={500} rows={4} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#d77b5d]" placeholder="What are we talking about?" /></label><label className="block text-sm font-semibold">Category<input name="category" defaultValue="community" maxLength={40} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#d77b5d]" /></label><label className="block text-sm font-semibold">Participant limit<input name="maxParticipants" type="number" min={2} max={1000} defaultValue={100} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#d77b5d]" /></label><label className="flex items-center gap-3 text-sm font-semibold"><input name="isPrivate" type="checkbox" /> Private room</label><button disabled={loading} className="w-full rounded-full bg-[#142d4e] px-5 py-3.5 font-semibold text-white disabled:opacity-60">{loading ? "Creating…" : "Create live room"}</button></form>;
}
