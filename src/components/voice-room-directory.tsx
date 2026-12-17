"use client";

import Link from "next/link";
import { Headphones, Mic2, Radio, ArrowRight, LockKeyhole, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { FeatureShell } from "./atu/feature-shell";

type Room = { id: string; name: string; description: string; category: string; speakers: number; listeners: number; isPrivate: boolean };

export function VoiceRoomDirectory() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const loadRooms = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const response = await fetch("/api/rooms", { signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Unable to load live rooms.");
      setRooms(data.rooms ?? []);
      setError("");
    } catch (loadError) {
      if (!(loadError instanceof DOMException && loadError.name === "AbortError")) setError("Unable to load live rooms.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void loadRooms(controller.signal), 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [loadRooms]);
  return <FeatureShell active="rooms" eyebrow="Audio community" title="Community">
    <section className="community-view" aria-labelledby="voice-directory-title">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><h2 id="voice-directory-title" className="text-3xl sm:text-4xl">Live rooms</h2><p className="mt-3 max-w-xl text-base">Drop in, listen closely, and join conversations that feel like a room full of people.</p></div><Link href="/rooms/new" className="primary shrink-0"><Mic2 size={17} />Start a room</Link></div>
      {error && <div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700"><p>{error}</p><button type="button" onClick={() => void loadRooms()} className="mt-2 font-semibold underline">Retry</button></div>}
      <section aria-label="Live voice rooms" className="grid gap-5 md:grid-cols-2">{rooms.map((room) => <Link key={room.id} href={`/rooms/${room.id}`} className="glass group relative overflow-hidden p-6 transition hover:-translate-y-1"><div className="absolute right-0 top-0 h-28 w-28 rounded-bl-full bg-[var(--tint)] opacity-60" /><div className="relative flex items-start justify-between gap-4"><div className="app-icon voice"><Headphones size={25} /></div><span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-blue-700"><Radio size={12} /> Live</span></div><div className="relative mt-6 flex items-center justify-between gap-4"><span className="rounded-full bg-[var(--tint)] px-3 py-1 text-xs font-bold uppercase tracking-wide">{room.category}</span><span className="inline-flex items-center gap-1 text-xs">{room.isPrivate && <LockKeyhole size={13} />} {room.speakers} speakers · {room.listeners} listeners</span></div><h3 className="relative mt-4 text-2xl">{room.name}</h3><p className="relative mt-2 line-clamp-2 text-sm">{room.description || "Join the conversation."}</p><div className="relative mt-6 flex items-center justify-between border-t border-[var(--line)] pt-4 text-sm font-semibold"><span className="inline-flex items-center gap-2 text-[var(--accent)]"><Users size={16} /> Join the room</span><ArrowRight size={17} /></div></Link>)}{loading && <div className="glass p-12 text-center text-sm md:col-span-2">Finding live rooms…</div>}{!loading && !rooms.length && !error && <div className="glass p-12 text-center md:col-span-2"><div className="app-icon voice mx-auto"><Headphones /></div><h2 className="mt-4 text-lg">No live rooms right now</h2><p className="mt-2 text-sm">Start a room and invite your community in.</p><Link href="/rooms/new" className="primary mt-5">Start a room <ArrowRight size={16} /></Link></div>}</section>
    </section>
  </FeatureShell>;
}
