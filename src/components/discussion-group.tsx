"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import type { SealedLiveQuery } from "@neon/realtime/client";
import { useRouter } from "next/navigation";
import { Hash, Info, MessageCircle, Paperclip, Send, Users } from "lucide-react";
import { realtimeClient } from "@/lib/realtime/client";
import { ShareActions } from "./share-actions";
import { FeatureShell } from "./atu/feature-shell";

type Group = {
  id: string;
  name: string;
  description: string;
  category: string;
  rules: string | null;
  visibility: "public" | "private";
  joinPolicy: "open" | "approval" | "invite_only";
};
type Membership = {
  id: string;
  role: "owner" | "admin" | "member";
  status: "active" | "pending" | "invited" | "blocked";
} | null;
type Message = {
  id: string;
  groupId: string;
  senderId: string;
  body: string | null;
  messageType: "text" | "image" | "system";
  imageKey: string | null;
  replyToId: string | null;
  createdAt: string;
};
type LiveRow = Message;

function LiveMessages({
  query,
  groupId,
  onRows,
}: {
  query: SealedLiveQuery<LiveRow>;
  groupId: string;
  onRows: (rows: readonly LiveRow[]) => void;
}) {
  const { data, status, error } = useLiveQuery(query, {
    refreshQuery: async () => {
      const response = await fetch(`/api/groups/${groupId}/live`, { method: "POST" });
      if (!response.ok) throw new Error("Unable to reconnect group updates.");
      return response.json();
    },
  });
  useEffect(() => {
    if (data) onRows(data);
  }, [data, onRows]);
  if (status === "error")
    return (
      <p className="text-xs text-amber-700">
        Live sync paused: {error.message}
      </p>
    );
  return <span className="text-xs text-emerald-700">● Live</span>;
}

export function DiscussionGroup({ groupId }: { groupId: string }) {
  return (
    <RealtimeProvider client={realtimeClient}>
      <DiscussionGroupContent groupId={groupId} />
    </RealtimeProvider>
  );
}

function DiscussionGroupContent({ groupId }: { groupId: string }) {
  const router = useRouter();
  const [group, setGroup] = useState<Group | null>(null);
  const [membership, setMembership] = useState<Membership>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sealedQuery, setSealedQuery] =
    useState<SealedLiveQuery<LiveRow> | null>(null);
  const [body, setBody] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [reactionCounts, setReactionCounts] = useState<Record<string, Record<string, number>>>({});
  const [myReactions, setMyReactions] = useState<Record<string, string[]>>({});

  const load = useCallback(async () => {
    const response = await fetch(`/api/groups/${groupId}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Unable to load group.");
    setGroup(data.group);
    setMembership(data.membership);
    if (data.membership?.status === "active") {
      const messagesResponse = await fetch(`/api/groups/${groupId}/messages`);
      const messagesData = await messagesResponse.json();
      if (!messagesResponse.ok)
        throw new Error(messagesData.error ?? "Unable to load messages.");
      setMessages(messagesData.messages ?? []);
      const summaries = await Promise.all((messagesData.messages ?? []).map(async (message: Message) => {
        const reactionResponse = await fetch(`/api/groups/${groupId}/messages/${message.id}/reactions`);
        if (!reactionResponse.ok) return null;
        return { id: message.id, ...(await reactionResponse.json()) };
      }));
      setReactionCounts(Object.fromEntries(summaries.filter(Boolean).map((item) => [item!.id, item!.counts])));
      setMyReactions(Object.fromEntries(summaries.filter(Boolean).map((item) => [item!.id, item!.mine])));
      const liveResponse = await fetch(`/api/groups/${groupId}/live`, {
        method: "POST",
      });
      if (liveResponse.ok) setSealedQuery(await liveResponse.json());
    }
  }, [groupId]);

  // Loading remote group state is the purpose of this effect; the async callbacks update the UI after the request resolves.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    load()
      .catch((loadError) =>
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Unable to load group.",
        ),
      )
      .finally(() => setLoading(false));
  }, [load]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    const missing = messages
      .map((message) => message.imageKey)
      .filter((key): key is string => Boolean(key && !imageUrls[key]));
    if (!missing.length) return;
    let cancelled = false;
    void Promise.all(missing.map(async (key) => {
      const response = await fetch(`/api/groups/${groupId}/media/url?key=${encodeURIComponent(key)}`);
      if (!response.ok) return null;
      const data = await response.json();
      return [key, data.url] as const;
    })).then((entries) => {
      if (!cancelled) {
        const validEntries = entries.filter((entry): entry is readonly [string, string] => entry !== null);
        setImageUrls((previous) => ({ ...previous, ...Object.fromEntries(validEntries) }));
      }
    });
    return () => { cancelled = true; };
  }, [groupId, imageUrls, messages]);

  const applyLiveRows = useCallback((rows: readonly LiveRow[]) => {
    setMessages(
      rows
        .map((row) => ({ ...row, imageKey: row.imageKey ?? null, createdAt: row.createdAt }))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    );
  }, []);

  async function join() {
    setBusy(true);
    setError("");
    const response = await fetch(`/api/groups/${groupId}/join`, {
      method: "POST",
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "Unable to join group.");
      return;
    }
    await load();
  }

  async function leave() {
    setBusy(true);
    setError("");
    const response = await fetch(`/api/groups/${groupId}/leave`, {
      method: "POST",
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "Unable to leave group.");
      return;
    }
    router.push("/groups");
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if ((!body.trim() && !selectedFile) || busy) return;
    setBusy(true);
    setError("");
    let imageKey: string | undefined;
    if (selectedFile) {
      const presignResponse = await fetch(
        `/api/groups/${groupId}/media/presign`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            fileName: selectedFile.name,
            contentType: selectedFile.type,
            size: selectedFile.size,
          }),
        },
      );
      const presign = await presignResponse.json().catch(() => ({}));
      if (!presignResponse.ok) {
        setBusy(false);
        setError(presign.error ?? "Unable to prepare image upload.");
        return;
      }
      const uploadResponse = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: { "content-type": selectedFile.type },
        body: selectedFile,
      });
      if (!uploadResponse.ok) {
        setBusy(false);
        setError("Image upload failed.");
        return;
      }
      imageKey = presign.key;
    }
    const response = await fetch(`/api/groups/${groupId}/messages`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ body: body || undefined, imageKey }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "Unable to send message.");
      return;
    }
    setBody("");
    setSelectedFile(null);
    setMessages((current) =>
      current.some((message) => message.id === data.message.id)
        ? current
        : [...current, data.message],
    );
  }

  async function toggleReaction(messageId: string, emoji: "❤️" | "👍") {
    try {
      const response = await fetch(`/api/groups/${groupId}/messages/${messageId}/reactions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ emoji }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Unable to update reaction.");
      setReactionCounts((current) => ({ ...current, [messageId]: data.counts ?? {} }));
      setMyReactions((current) => ({ ...current, [messageId]: data.mine ?? [] }));
    } catch (reactionError) {
      setError(reactionError instanceof Error ? reactionError.message : "Unable to update reaction.");
    }
  }

  if (loading) return <FeatureShell active="groups" eyebrow="Discussion groups" title="Community"><div className="glass p-10 text-center">Loading group…</div></FeatureShell>;
  if (!group) return <FeatureShell active="groups" eyebrow="Discussion groups" title="Community"><div className="glass p-10 text-center">{error || "Group not found."}</div></FeatureShell>;
  const active = membership?.status === "active";
  return (
    <FeatureShell active="groups" eyebrow="Discussion groups" title="Community">
      <div className="grid gap-4 xl:grid-cols-[220px_minmax(0,1fr)_240px]">
        <aside className="glass hidden h-fit p-4 xl:block">
          <div className="flex items-center justify-between"><h2 className="text-sm">Discussion Groups</h2><Link href="/groups" className="text-xs text-[var(--accent)]">View all</Link></div>
          <label className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--edge)] bg-[var(--field)] px-3 py-2 text-xs text-[var(--muted)]"><Hash size={14} /><input aria-label="Search discussion groups" placeholder="Search" className="min-w-0 bg-transparent outline-none" /></label>
          <div className="mt-4 rounded-2xl border border-[var(--edge)] bg-[var(--field)] p-3"><div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-[var(--tint)] text-xs font-bold">{group.category.slice(0, 3).toUpperCase()}</span><span className="min-w-0 truncate text-xs font-semibold">{group.name}</span></div><p className="mt-2 text-[11px] text-emerald-700">● {active ? "Live" : "Join to participate"}</p></div>
        </aside>
        <div className="min-w-0">
          <div className="glass overflow-hidden">
            <header className="border-b border-[var(--line)] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0"><div className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--tint)] text-xs font-bold">{group.category.slice(0, 3).toUpperCase()}</span><div className="min-w-0"><h2 className="truncate text-lg">{group.name}</h2><p className="text-xs">Community group · <span className="text-emerald-700">● Live</span></p></div></div></div>
                <div className="flex flex-wrap items-center gap-2"><ShareActions title={group.name} />{sealedQuery && <LiveMessages groupId={groupId} query={sealedQuery} onRows={applyLiveRows} />}</div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
            {active ? (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    void fetch(`/api/groups/${groupId}/voice-room`, {
                      method: "POST",
                    })
                      .then(async (response) => {
                        const data = await response.json();
                        if (!response.ok) throw new Error(data.error);
                        router.push(`/rooms/${data.room.id}`);
                      })
                      .catch((actionError) =>
                        setError(
                          actionError instanceof Error
                            ? actionError.message
                            : "Unable to start voice room.",
                        ),
                      )
                  }
                  className="primary"
                >
                  Start voice room
                </button>
                <button
                  disabled={busy || membership?.role === "owner"}
                  onClick={() => void leave()}
                  className="secondary disabled:opacity-60"
                >
                  {membership?.role === "owner" ? "Owner" : "Leave group"}
                </button>
              </div>
            ) : (
              <button
                disabled={busy || membership?.status === "pending"}
                onClick={() => void join()}
                className="primary disabled:opacity-60"
              >
                {membership?.status === "pending"
                  ? "Request pending"
                  : "Join group"}
              </button>
            )}
              </div>
            </header>
        {error && (
          <p
            role="alert"
            className="mt-5 rounded-2xl bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        {active ? (
          <section className="p-4 sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg"><MessageCircle size={19} />Group chat</h2>
              <span className="text-xs">
                {messages.length} messages
              </span>
            </div>
            <div className="min-h-80 max-h-[560px] space-y-4 overflow-y-auto rounded-2xl bg-[var(--tint)]/45 p-4">
              {messages.map((message) => (
                <article key={message.id} className="max-w-[90%] rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 shadow-sm">
                  <p className="text-xs font-semibold text-[var(--accent)]">
                    Member {message.senderId.slice(0, 6)} ·{" "}
                    {new Date(message.createdAt).toLocaleString()}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
                    {message.messageType === "image" && message.imageKey && imageUrls[message.imageKey] ? (
                      <Image src={imageUrls[message.imageKey]} alt="Group attachment" width={640} height={480} unoptimized className="mt-2 max-h-72 w-auto rounded-xl object-cover" />
                    ) : message.messageType === "image" ? "🖼️ Loading image…" : message.body}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => void toggleReaction(message.id, "❤️")}
                      className={`rounded-full border border-[var(--edge)] px-3 py-1 text-xs ${myReactions[message.id]?.includes("❤️") ? "bg-rose-100" : ""}`}
                    >❤️ {reactionCounts[message.id]?.["❤️"] ?? 0}</button>
                    <button
                      onClick={() => void toggleReaction(message.id, "👍")}
                      className={`rounded-full border border-[var(--edge)] px-3 py-1 text-xs ${myReactions[message.id]?.includes("👍") ? "bg-amber-100" : ""}`}
                    >👍 {reactionCounts[message.id]?.["👍"] ?? 0}</button>
                  </div>
                </article>
              ))}
              {!messages.length && (
                <p className="py-16 text-center text-sm text-slate-500">
                  Start the conversation.
                </p>
              )}
            </div>
            <form onSubmit={send} className="mt-4 flex items-end gap-2 rounded-2xl border border-[var(--edge)] bg-[var(--field)] p-2">
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                rows={2}
                maxLength={2000}
                placeholder="Write a message…"
                className="min-h-12 min-w-0 flex-1 resize-none bg-transparent px-3 py-2 outline-none"
              />
              <label className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-[var(--edge)] text-sm" title="Attach image">
                <Paperclip size={18} />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(event) =>
                    setSelectedFile(event.target.files?.[0] ?? null)
                  }
                />
              </label>
              <button
                disabled={busy || (!body.trim() && !selectedFile)}
                className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--action)] text-[var(--on-action)] disabled:opacity-50"
              >
                <Send size={17} />
              </button>
            </form>
          </section>
        ) : (
          <section className="p-10 text-center">
            <h2 className="text-xl font-bold">
              Join this group to see the conversation
            </h2>
            <p className="mt-2 text-slate-600">
              Members can share messages, images, reactions and group voice
              rooms.
            </p>
          </section>
        )}
          </div>
        </div>
        <aside className="glass h-fit p-5">
          <h2 className="flex items-center gap-2 text-sm"><Info size={17} /> Group info</h2>
          <p className="mt-4 text-sm leading-6">{group.description || "A community discussion group."}</p>
          <div className="mt-5 flex items-center gap-2 border-t border-[var(--line)] pt-4 text-xs"><Users size={16} /> {group.visibility === "private" ? "Private group" : "Open community"}</div>
          <div className="mt-3 flex items-center gap-2 text-xs"><MessageCircle size={16} /> {messages.length} messages</div>
          {group.rules && <div className="mt-5 border-t border-[var(--line)] pt-4"><h3 className="text-xs font-bold uppercase tracking-wide">Group rules</h3><p className="mt-2 whitespace-pre-wrap text-xs leading-5">{group.rules}</p></div>}
        </aside>
      </div>
    </FeatureShell>
  );
}
