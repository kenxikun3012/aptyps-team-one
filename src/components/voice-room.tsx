"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Mic, MicOff, PhoneOff, Radio, ShieldCheck, UserRound, Volume2 } from "lucide-react";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import type { SealedLiveQuery } from "@neon/realtime/client";
import { realtimeClient } from "@/lib/realtime/client";
import { AgoraVoiceClient } from "@/lib/agora-client";

type Role = "host" | "speaker" | "listener";
type Room = { id: string; name: string; description: string; hostId: string; agoraChannel: string; category: string; status: "live" | "ended"; maxParticipants: number };
type Participant = { id: string; userId: string; agoraUid: number; role: Role; isMuted: boolean };
type Request = { id: string; userId: string; status: "pending" | "approved" | "rejected" | "cancelled" };
type LiveRow = { id: string; kind: "participant" | "request"; userId: string; role: Role | null; status: Request["status"] | null; isMuted: boolean | null };

function LiveRoomSync({ query, onRows }: { query: SealedLiveQuery<LiveRow>; onRows: (rows: readonly LiveRow[]) => void }) {
  const { data, status, error } = useLiveQuery(query, { refreshQuery: async () => query });
  useEffect(() => { if (data) onRows(data); }, [data, onRows]);
  if (status === "error") return <p className="text-xs text-amber-700">Live sync paused: {error.message}</p>;
  return <span className="text-xs text-emerald-700">● Live sync</span>;
}

export function VoiceRoom({ roomId }: { roomId: string }) {
  return <RealtimeProvider client={realtimeClient}><VoiceRoomContent roomId={roomId} /></RealtimeProvider>;
}

function VoiceRoomContent({ roomId }: { roomId: string }) {
  const router = useRouter();
  const [room, setRoom] = useState<Room | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [current, setCurrent] = useState<Participant | null>(null);
  const [sealedQuery, setSealedQuery] = useState<SealedLiveQuery<LiveRow> | null>(null);
  const [micOn, setMicOn] = useState(false);
  const [remoteCount, setRemoteCount] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const agora = useRef<AgoraVoiceClient | null>(null);
  const joined = useRef(false);
  const requestedJoin = useRef(false);
  const connectedRole = useRef<Role | null>(null);

  const refresh = useCallback(async () => {
    const response = await fetch(`/api/rooms/${roomId}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) { setError(data.error ?? "Unable to load this room."); return; }
    setRoom(data.room); setParticipants(data.participants); setRequests(data.requests ?? []); setCurrent(data.currentParticipant);
    const liveResponse = await fetch(`/api/rooms/${roomId}/live`, { method: "POST" });
    if (liveResponse.ok) setSealedQuery(await liveResponse.json());
  }, [roomId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  useEffect(() => {
    if (!room || current || requestedJoin.current) return;
    requestedJoin.current = true;
    void fetch(`/api/rooms/${roomId}/join`, { method: "POST" }).then(async (response) => {
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.error ?? "Unable to join this room.");
        return;
      }
      await refresh();
    }).catch(() => setError("Unable to join this room."));
  }, [room, current, roomId, refresh]);

  useEffect(() => {
    if (!room || !current || joined.current) return;
    let cancelled = false;
    async function connect() {
      try {
        const role = current?.role;
        if (!role) return;
        const tokenResponse = await fetch(`/api/rooms/${roomId}/token`, { method: "POST" });
        const tokenData = await tokenResponse.json();
        if (!tokenResponse.ok) throw new Error(tokenData.error ?? "Unable to authorize audio.");
        const client = new AgoraVoiceClient({ onRemoteUser: () => setRemoteCount((count) => count + 1), onRemoteUserLeft: () => setRemoteCount((count) => Math.max(0, count - 1)), onError: () => setError("Audio connection failed. Please retry.") });
        await client.join(tokenData.appId, tokenData.channel, tokenData.token, tokenData.uid, role === "listener" ? "audience" : "host");
        if (!cancelled) { agora.current = client; joined.current = true; connectedRole.current = role; setNotice("You are connected to the room."); }
        else await client.leave();
      } catch (connectError) { if (!cancelled) setError(connectError instanceof Error ? connectError.message : "Unable to connect to audio."); }
    }
    void connect();
    return () => { cancelled = true; };
  }, [room, current, roomId]);

  useEffect(() => {
    if (!current || !joined.current || !agora.current || !connectedRole.current || current.role === connectedRole.current) return;
    const nextRole = current.role;
    let cancelled = false;
    async function transition() {
      try {
        const response = await fetch(`/api/rooms/${roomId}/token`, { method: "POST" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Unable to update audio permissions.");
        await agora.current?.renewToken(data.token);
        if (nextRole === "listener") { await agora.current?.becomeAudience(); setMicOn(false); }
        else await agora.current?.becomeHost();
        if (!cancelled) connectedRole.current = nextRole;
      } catch (transitionError) { if (!cancelled) setError(transitionError instanceof Error ? transitionError.message : "Unable to update audio permissions."); }
    }
    void transition();
    return () => { cancelled = true; };
  }, [current, roomId]);

  useEffect(() => {
    const timer = window.setInterval(() => { void fetch(`/api/rooms/${roomId}/heartbeat`, { method: "POST" }); }, 30_000);
    return () => window.clearInterval(timer);
  }, [roomId]);

  useEffect(() => () => { void agora.current?.leave(); }, []);

  async function call(path: string, options?: RequestInit) {
    const response = await fetch(`/api/rooms/${roomId}${path}`, { ...options, headers: { "content-type": "application/json", ...(options?.headers ?? {}) } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error ?? "Action failed");
    await refresh();
  }

  const applyLiveRows = useCallback((rows: readonly LiveRow[]) => {
    const liveParticipants = rows.filter((row) => row.kind === "participant");
    const liveRequests = rows.filter((row) => row.kind === "request");
    setParticipants((previous) => {
      const previousById = new Map(previous.map((participant) => [participant.id, participant]));
      return liveParticipants.map((row) => {
        const previousParticipant = previousById.get(row.id);
        return previousParticipant
          ? { ...previousParticipant, role: row.role ?? previousParticipant.role, isMuted: row.isMuted ?? previousParticipant.isMuted }
          : { id: row.id, userId: row.userId, agoraUid: 0, role: row.role ?? "listener", isMuted: row.isMuted ?? true };
      });
    });
    setRequests((previous) => {
      const previousById = new Map(previous.map((request) => [request.id, request]));
      return liveRequests.map((row) => previousById.get(row.id) ?? { id: row.id, userId: row.userId, status: row.status ?? "pending" });
    });
  }, []);

  async function toggleMic() {
    try {
      if (!agora.current || !current || (current.role !== "host" && current.role !== "speaker")) return;
      if (micOn) { await agora.current.setMuted(true); setMicOn(false); }
      else { await agora.current.publishMicrophone(); setMicOn(true); }
    } catch { setError("Microphone permission was denied or unavailable."); }
  }

  async function leave() { try { await agora.current?.leave(); await call("/leave", { method: "POST" }); router.push("/rooms"); } catch (actionError) { setError(actionError instanceof Error ? actionError.message : "Unable to leave room"); } }
  async function endRoom() { try { await call("/end", { method: "POST" }); await agora.current?.leave(); router.push("/rooms"); } catch (actionError) { setError(actionError instanceof Error ? actionError.message : "Unable to end room"); } }

  if (!room) return <main className="grid min-h-screen place-items-center bg-[#f7f3ef] p-6"><p>{error || "Loading room…"}</p></main>;
  const speakers = participants.filter((participant) => participant.role !== "listener");
  const listeners = participants.filter((participant) => participant.role === "listener");
  const isHost = current?.role === "host";
  return <main className="min-h-screen bg-[#f7f3ef] px-5 py-6 pb-28 text-[#142d4e] sm:px-10"><div className="mx-auto max-w-4xl"><div className="flex items-center justify-between"><Link href="/rooms" className="text-sm font-semibold text-[#d77b5d]">← Live rooms</Link><div className="flex items-center gap-3"><Radio size={16} className="text-rose-500" /> <span className="text-sm font-semibold">LIVE</span>{sealedQuery && <LiveRoomSync query={sealedQuery} onRows={applyLiveRows} />}</div></div><header className="mt-10 rounded-[2rem] bg-[#142d4e] p-7 text-white sm:p-10"><span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wide">{room.category}</span><h1 className="mt-5 text-3xl font-bold sm:text-5xl">{room.name}</h1><p className="mt-4 max-w-2xl leading-7 text-white/75">{room.description || "A live community conversation."}</p><p className="mt-5 text-sm text-white/60">{participants.length}/{room.maxParticipants} in room · {remoteCount} audio connections</p></header>{error && <p role="alert" className="mt-5 rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}{notice && <p role="status" className="mt-5 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-700">{notice}</p>}<section className="mt-8"><h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-500"><ShieldCheck size={17} /> On stage · {speakers.length}</h2><div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">{speakers.map((participant) => <div key={participant.id} className="rounded-3xl bg-white p-5 text-center shadow-sm"><div className="mx-auto grid size-16 place-items-center rounded-full bg-[#f5eee9] text-[#d77b5d]"><UserRound size={27} /></div><p className="mt-3 truncate text-sm font-bold">{participant.userId === current?.userId ? "You" : `Member ${participant.userId.slice(0, 6)}`}</p><p className="mt-1 text-xs text-slate-500">{participant.role}{participant.isMuted ? " · muted" : " · speaking"}</p>{isHost && participant.role !== "host" && <button onClick={() => void call(`/participants/${participant.id}`, { method: "PATCH", body: JSON.stringify({ action: "demote" }) }).catch((e) => setError(e.message))} className="mt-3 text-xs font-semibold text-[#d77b5d]">Move to listeners</button>}</div>)}</div></section><section className="mt-10"><h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-500"><Volume2 size={17} /> Listeners · {listeners.length}</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{listeners.map((participant) => <div key={participant.id} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3"><span className="flex min-w-0 items-center gap-3 text-sm font-semibold"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e8f1f7]"><UserRound size={17} /></span><span className="truncate">{participant.userId === current?.userId ? "You" : `Member ${participant.userId.slice(0, 6)}`}</span></span>{isHost && <button onClick={() => void call(`/participants/${participant.id}`, { method: "PATCH", body: JSON.stringify({ action: "promote" }) }).catch((e) => setError(e.message))} className="text-xs font-semibold text-[#d77b5d]">Invite to stage</button>}</div>)}</div></section>{isHost && requests.length > 0 && <section className="mt-10 rounded-[2rem] bg-white p-6"><h2 className="text-lg font-bold">Requests to speak</h2><div className="mt-4 space-y-3">{requests.map((request) => <div key={request.id} className="flex items-center justify-between gap-4 rounded-2xl bg-[#f7f3ef] p-4"><span className="text-sm font-semibold">Member {request.userId.slice(0, 6)}</span><span className="flex gap-2"><button onClick={() => void call(`/requests/${request.id}`, { method: "PATCH", body: JSON.stringify({ action: "approve" }) }).catch((e) => setError(e.message))} className="rounded-full bg-[#142d4e] px-3 py-2 text-xs font-semibold text-white">Approve</button><button onClick={() => void call(`/requests/${request.id}`, { method: "PATCH", body: JSON.stringify({ action: "reject" }) }).catch((e) => setError(e.message))} className="rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold">Reject</button></span></div>)}</div></section>}<div className="fixed inset-x-0 bottom-0 border-t border-[#e8dfd8] bg-white/95 px-5 py-4 backdrop-blur"><div className="mx-auto flex max-w-4xl items-center justify-center gap-3 sm:justify-between"><div className="hidden text-sm text-slate-600 sm:block">{current?.role === "listener" ? "You are listening" : "You are on stage"}</div><div className="flex gap-3">{current?.role === "listener" ? <button onClick={() => { const request = requests.find((item) => item.userId === current.userId && item.status === "pending"); if (request) void call(`/requests/${request.id}`, { method: "PATCH", body: JSON.stringify({ action: "cancel" }) }).catch((e) => setError(e.message)); else void call("/requests", { method: "POST" }).catch((e) => setError(e.message)); }} className="rounded-full bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white">{requests.some((item) => item.userId === current.userId && item.status === "pending") ? "Cancel request" : "Request to speak"}</button> : <button onClick={() => void toggleMic()} className="grid size-12 place-items-center rounded-full bg-[#d77b5d] text-white" aria-label={micOn ? "Mute microphone" : "Unmute microphone"}>{micOn ? <Mic size={20} /> : <MicOff size={20} />}</button>}{isHost ? <button onClick={() => void endRoom()} className="rounded-full bg-rose-600 px-5 py-3 text-sm font-semibold text-white">End room</button> : <button onClick={() => void leave()} className="grid size-12 place-items-center rounded-full border border-rose-200 text-rose-600" aria-label="Leave room"><PhoneOff size={19} /></button>}</div></div></div></div></main>;
}
