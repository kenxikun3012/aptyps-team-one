import Link from "next/link";
import { CreateVoiceRoom } from "@/components/create-voice-room";
export default function NewRoomPage() { return <main className="min-h-screen bg-[#f5eee9] px-5 py-10 sm:px-10"><div className="mx-auto max-w-xl"><Link href="/rooms" className="text-sm font-semibold text-[#d77b5d]">← Live rooms</Link><h1 className="mt-8 text-4xl font-bold tracking-tight text-[#142d4e]">Create a room</h1><p className="mt-3 text-slate-600">Start a thoughtful conversation with your community.</p><CreateVoiceRoom /></div></main>; }
