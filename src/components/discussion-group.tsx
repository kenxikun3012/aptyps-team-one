"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import type { SealedLiveQuery } from "@neon/realtime/client";
import { useRouter } from "next/navigation";
import { realtimeClient } from "@/lib/realtime/client";

type Group = { id: string; name: string; description: string; category: string; rules: string | null; visibility: "public" | "private"; joinPolicy: "open" | "approval" | "invite_only" };
type Membership = { id: string; role: "owner" | "admin" | "member"; status: "active" | "pending" | "invited" | "blocked" } | null;
type Message = { id: string; groupId: string; senderId: string; body: string | null; messageType: "text" | "image" | "system"; replyToId: string | null; createdAt: string };
type LiveRow = Message;

function LiveMessages({ query, onRows }: { query: SealedLiveQuery<LiveRow>; onRows: (rows: readonly LiveRow[]) => void }) {
  const { data, status, error } = useLiveQuery(query, { refreshQuery: async () => query });
  useEffect(() => { if (data) onRows(data); }, [data, onRows]);
  if (status === "error") return <p className="text-xs text-amber-700">Live sync paused: {error.message}</p>;
  return <span className="text-xs text-emerald-700">● Live</span>;
}

export function DiscussionGroup({ groupId }: { groupId: string }) {
  return <RealtimeProvider client={realtimeClient}><DiscussionGroupContent groupId={groupId} /></RealtimeProvider>;
}

function DiscussionGroupContent({ groupId }: { groupId: string }) {
  const router = useRouter();
  const [group, setGroup] = useState<Group | null>(null);
  const [membership, setMembership] = useState<Membership>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sealedQuery, setSealedQuery] = useState<SealedLiveQuery<LiveRow> | null>(null);
  const [body, setBody] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const response = await fetch(`/api/groups/${groupId}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Unable to load group.");
    setGroup(data.group); setMembership(data.membership);
    if (data.membership?.status === "active") {
      const messagesResponse = await fetch(`/api/groups/${groupId}/messages`);
      const messagesData = await messagesResponse.json();
      if (!messagesResponse.ok) throw new Error(messagesData.error ?? "Unable to load messages.");
      setMessages(messagesData.messages ?? []);
      const liveResponse = await fetch(`/api/groups/${groupId}/live`, { method: "POST" });
      if (liveResponse.ok) setSealedQuery(await liveResponse.json());
    }
  }, [groupId]);

  // Loading remote group state is the purpose of this effect; the async callbacks update the UI after the request resolves.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load().catch((loadError) => setError(loadError instanceof Error ? loadError.message : "Unable to load group.")).finally(() => setLoading(false)); }, [load]);

  const applyLiveRows = useCallback((rows: readonly LiveRow[]) => {
    setMessages(rows.map((row) => ({ ...row, createdAt: row.createdAt } )).sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
  }, []);

  async function join() {
    setBusy(true); setError("");
    const response = await fetch(`/api/groups/${groupId}/join`, { method: "POST" });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) { setError(data.error ?? "Unable to join group."); return; }
    await load();
  }

  async function leave() {
    setBusy(true); setError("");
    const response = await fetch(`/api/groups/${groupId}/leave`, { method: "POST" });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) { setError(data.error ?? "Unable to leave group."); return; }
    router.push("/groups");
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if ((!body.trim() && !selectedFile) || busy) return;
    setBusy(true); setError("");
    let imageKey: string | undefined;
    if (selectedFile) {
      const presignResponse = await fetch(`/api/groups/${groupId}/media/presign`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ fileName: selectedFile.name, contentType: selectedFile.type, size: selectedFile.size }) });
      const presign = await presignResponse.json().catch(() => ({}));
      if (!presignResponse.ok) { setBusy(false); setError(presign.error ?? "Unable to prepare image upload."); return; }
      const uploadResponse = await fetch(presign.uploadUrl, { method: "PUT", headers: { "content-type": selectedFile.type }, body: selectedFile });
      if (!uploadResponse.ok) { setBusy(false); setError("Image upload failed."); return; }
      imageKey = presign.key;
    }
    const response = await fetch(`/api/groups/${groupId}/messages`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ body: body || undefined, imageKey }) });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) { setError(data.error ?? "Unable to send message."); return; }
    setBody(""); setSelectedFile(null);
    setMessages((current) => current.some((message) => message.id === data.message.id) ? current : [...current, data.message]);
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-[#f7f3ef] p-6 text-[#142d4e]">Loading group…</main>;
  if (!group) return <main className="grid min-h-screen place-items-center bg-[#f7f3ef] p-6 text-[#142d4e]">{error || "Group not found."}</main>;
  const active = membership?.status === "active";
  return <main className="min-h-screen bg-[#f7f3ef] px-5 py-6 text-[#142d4e] sm:px-10"><div className="mx-auto max-w-4xl"><div className="flex items-center justify-between"><Link href="/groups" className="text-sm font-semibold text-[#d77b5d]">← Discussion groups</Link>{sealedQuery && <LiveMessages query={sealedQuery} onRows={applyLiveRows} />}</div><header className="mt-8 rounded-[2rem] bg-[#142d4e] p-7 text-white sm:p-10"><div className="flex flex-wrap items-start justify-between gap-5"><div><span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wide">{group.category}</span><h1 className="mt-5 text-3xl font-bold sm:text-5xl">{group.name}</h1><p className="mt-4 max-w-2xl leading-7 text-white/75">{group.description || "A community discussion group."}</p></div>{active ? <div className="flex gap-2"><button onClick={() => void fetch(`/api/groups/${groupId}/voice-room`, { method: "POST" }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error); router.push(`/rooms/${data.room.id}`); }).catch((actionError) => setError(actionError instanceof Error ? actionError.message : "Unable to start voice room."))} className="rounded-full bg-[#d77b5d] px-5 py-3 text-sm font-semibold text-white">Start voice room</button><button disabled={busy || membership?.role === "owner"} onClick={() => void leave()} className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#142d4e] disabled:opacity-60">{membership?.role === "owner" ? "Owner" : "Leave group"}</button></div> : <button disabled={busy || membership?.status === "pending"} onClick={() => void join()} className="rounded-full bg-[#d77b5d] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{membership?.status === "pending" ? "Request pending" : "Join group"}</button>}</div></header>{error && <p role="alert" className="mt-5 rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}{active ? <section className="mt-8 rounded-[2rem] bg-white p-5 shadow-sm sm:p-7"><div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-bold">Group chat</h2><span className="text-xs text-slate-500">{messages.length} messages</span></div><div className="min-h-80 space-y-3 rounded-2xl bg-[#f7f3ef] p-4">{messages.map((message) => <article key={message.id} className="rounded-2xl bg-white p-4"><p className="text-xs font-semibold text-[#d77b5d]">Member {message.senderId.slice(0, 6)} · {new Date(message.createdAt).toLocaleString()}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{message.messageType === "image" ? "🖼️ Image attachment" : message.body}</p><div className="mt-3 flex gap-2"><button onClick={() => void fetch(`/api/groups/${groupId}/messages/${message.id}/reactions`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ emoji: "❤️" }) })} className="rounded-full border border-slate-200 px-3 py-1 text-xs">❤️</button><button onClick={() => void fetch(`/api/groups/${groupId}/messages/${message.id}/reactions`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ emoji: "👍" }) })} className="rounded-full border border-slate-200 px-3 py-1 text-xs">👍</button></div></article>)}{!messages.length && <p className="py-16 text-center text-sm text-slate-500">Start the conversation.</p>}</div><form onSubmit={send} className="mt-4 flex flex-wrap gap-3"><textarea value={body} onChange={(event) => setBody(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} rows={2} maxLength={2000} placeholder="Write a message…" className="min-w-0 flex-1 rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[#d77b5d]" /><label className="grid cursor-pointer place-items-center rounded-full border border-slate-200 px-4 py-3 text-sm"><span>Image</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)} /></label><button disabled={busy || (!body.trim() && !selectedFile)} className="rounded-full bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{selectedFile ? selectedFile.name : "Send"}</button></form></section> : <section className="mt-8 rounded-[2rem] bg-white p-10 text-center shadow-sm"><h2 className="text-xl font-bold">Join this group to see the conversation</h2><p className="mt-2 text-slate-600">Members can share messages, images, reactions and group voice rooms.</p></section>}</div></main>;
}
