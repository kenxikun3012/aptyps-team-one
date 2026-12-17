"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Room = { id: string; name: string; description: string; category: string; speakers: number; listeners: number; isPrivate: boolean };

export function VoiceRoomDirectory() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [error, setError] = useState("");
  useEffect(() => { fetch("/api/rooms").then((response) => response.json()).then((data) => setRooms(data.rooms ?? [])).catch(() => setError("Unable to load live rooms.")); }, []);
  return <main className="min-h-screen bg-[#f7f3ef] px-5 py-10 text-[#142d4e] sm:px-10">
    <div className="mx-auto max-w-5xl">
      <div className="flex items-center justify-between gap-4"><div><Link href="/dashboard" className="text-sm font-semibold text-[#d77b5d]">← Dashboard</Link><h1 className="mt-5 text-4xl font-bold tracking-tight">Live rooms</h1><p className="mt-2 text-slate-600">Listen, learn and find your people.</p></div><Link href="/rooms/new" className="rounded-full bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white">Create room</Link></div>
      {error && <p role="alert" className="mt-8 rounded-2xl bg-red-50 p-4 text-red-700">{error}</p>}
      <section className="mt-10 grid gap-4 md:grid-cols-2">{rooms.map((room) => <Link key={room.id} href={`/rooms/${room.id}`} className="rounded-[1.75rem] border border-[#e8dfd8] bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-lg"><div className="flex items-start justify-between gap-4"><span className="rounded-full bg-[#f5eee9] px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#a85c43]">{room.category}</span><span className="text-xs text-slate-500">{room.speakers} speakers · {room.listeners} listeners</span></div><h2 className="mt-5 text-xl font-bold">{room.name}</h2><p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{room.description || "Join the conversation."}</p><p className="mt-5 text-sm font-semibold text-[#d77b5d]">Join room →</p></Link>)}{!rooms.length && !error && <div className="rounded-[1.75rem] border border-dashed border-[#d9c8bd] p-10 text-center text-slate-600 md:col-span-2">No live rooms yet. Create the first one.</div>}</section>
    </div>
  </main>;
}
