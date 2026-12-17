"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  ShieldCheck,
  UserRound,
  Volume2,
} from "lucide-react";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import type { SealedLiveQuery } from "@neon/realtime/client";
import { realtimeClient } from "@/lib/realtime/client";
import { AgoraVoiceClient } from "@/lib/agora-client";
import { ShareActions } from "./share-actions";
import { FeatureShell } from "./atu/feature-shell";
import styles from "./community.module.css";

type Role = "host" | "speaker" | "listener";
type Room = {
  id: string;
  name: string;
  description: string;
  hostId: string;
  agoraChannel: string;
  category: string;
  status: "live" | "ended";
  maxParticipants: number;
};
type Participant = {
  id: string;
  userId: string;
  agoraUid: number;
  role: Role;
  isMuted: boolean;
};
type Request = {
  id: string;
  userId: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
};
type LiveRow = {
  id: string;
  sourceId: string;
  kind: "participant" | "request" | "room";
  userId: string;
  role: Role | null;
  status: Room["status"] | Request["status"] | null;
  isMuted: boolean | null;
};

function LiveRoomSync({
  query,
  roomId,
  onRows,
}: {
  query: SealedLiveQuery<LiveRow>;
  roomId: string;
  onRows: (rows: readonly LiveRow[]) => void;
}) {
  const { data, status, error } = useLiveQuery(query, {
    refreshQuery: async () => {
      const response = await fetch(`/api/rooms/${roomId}/live`, { method: "POST" });
      if (!response.ok) throw new Error("Unable to reconnect room updates.");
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
  return <span className="text-xs text-emerald-700">● Live sync</span>;
}

export function VoiceRoom({ roomId }: { roomId: string }) {
  return (
    <RealtimeProvider client={realtimeClient}>
      <VoiceRoomContent roomId={roomId} />
    </RealtimeProvider>
  );
}

function VoiceRoomContent({ roomId }: { roomId: string }) {
  const router = useRouter();
  const [room, setRoom] = useState<Room | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [current, setCurrent] = useState<Participant | null>(null);
  const [sealedQuery, setSealedQuery] =
    useState<SealedLiveQuery<LiveRow> | null>(null);
  const [micOn, setMicOn] = useState(false);
  const [remoteCount, setRemoteCount] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const agora = useRef<AgoraVoiceClient | null>(null);
  const joined = useRef(false);
  const requestedJoin = useRef(false);
  const connectedRole = useRef<Role | null>(null);
  const remoteUids = useRef(new Set<string | number>());
  const [removed, setRemoved] = useState(false);

  const refresh = useCallback(async () => {
    const response = await fetch(`/api/rooms/${roomId}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Unable to load this room.");
      return;
    }
    setRoom(data.room);
    setParticipants(data.participants);
    setRequests(data.requests ?? []);
    setCurrent(data.currentParticipant);
    const liveResponse = await fetch(`/api/rooms/${roomId}/live`, {
      method: "POST",
    });
    if (liveResponse.ok) setSealedQuery(await liveResponse.json());
  }, [roomId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  useEffect(() => {
    if (!room || current || requestedJoin.current) return;
    requestedJoin.current = true;
    void fetch(`/api/rooms/${roomId}/join`, { method: "POST" })
      .then(async (response) => {
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          setError(data.error ?? "Unable to join this room.");
          return;
        }
        await refresh();
      })
      .catch(() => setError("Unable to join this room."));
  }, [room, current, roomId, refresh]);

  useEffect(() => {
    if (!room || !current || joined.current) return;
    let cancelled = false;
    async function connect() {
      try {
        const role = current?.role;
        if (!role) return;
        const tokenResponse = await fetch(`/api/rooms/${roomId}/token`, {
          method: "POST",
        });
        const tokenData = await tokenResponse.json();
        if (!tokenResponse.ok)
          throw new Error(tokenData.error ?? "Unable to authorize audio.");
        const client = new AgoraVoiceClient({
          onRemoteUser: (user) => {
            if (remoteUids.current.has(user.uid)) return;
            remoteUids.current.add(user.uid);
            setRemoteCount((count) => count + 1);
          },
          onRemoteUserUnpublished: (user) => {
            if (!remoteUids.current.delete(user.uid)) return;
            setRemoteCount((count) => Math.max(0, count - 1));
          },
          onRemoteUserLeft: (user) => {
            if (!remoteUids.current.delete(user.uid)) return;
            setRemoteCount((count) => Math.max(0, count - 1));
          },
          onTokenWillExpire: () => {
            void fetch(`/api/rooms/${roomId}/token`, { method: "POST" })
              .then(async (response) => {
                const data = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(data.error ?? "Unable to renew audio token.");
                await client.renewToken(data.token);
              })
              .catch(() => setError("Audio session expired. Please reconnect."));
          },
          onTokenDidExpire: () => setError("Audio session expired. Please reconnect."),
          onError: () => setError("Audio connection failed. Please retry."),
        });
        await client.join(
          tokenData.appId,
          tokenData.channel,
          tokenData.token,
          tokenData.uid,
          role === "listener" ? "audience" : "host",
        );
        if (!cancelled) {
          agora.current = client;
          joined.current = true;
          connectedRole.current = role;
          setNotice("You are connected to the room.");
        } else await client.leave();
      } catch (connectError) {
        if (!cancelled)
          setError(
            connectError instanceof Error
              ? connectError.message
              : "Unable to connect to audio.",
          );
      }
    }
    void connect();
    return () => {
      cancelled = true;
    };
  }, [room, current, roomId]);

  useEffect(() => {
    if (
      !current ||
      !joined.current ||
      !agora.current ||
      !connectedRole.current ||
      current.role === connectedRole.current
    )
      return;
    const nextRole = current.role;
    let cancelled = false;
    async function transition() {
      try {
        const response = await fetch(`/api/rooms/${roomId}/token`, {
          method: "POST",
        });
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error ?? "Unable to update audio permissions.");
        await agora.current?.renewToken(data.token);
        if (nextRole === "listener") {
          await agora.current?.becomeAudience();
          setMicOn(false);
        } else await agora.current?.becomeHost();
        if (!cancelled) connectedRole.current = nextRole;
      } catch (transitionError) {
        if (!cancelled)
          setError(
            transitionError instanceof Error
              ? transitionError.message
              : "Unable to update audio permissions.",
          );
      }
    }
    void transition();
    return () => {
      cancelled = true;
    };
  }, [current, roomId]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void fetch(`/api/rooms/${roomId}/heartbeat`, { method: "POST" });
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [roomId]);

  useEffect(
    () => () => {
      void agora.current?.leave();
    },
    [],
  );

  async function call(path: string, options?: RequestInit) {
    setActionBusy(true);
    try {
      const response = await fetch(`/api/rooms/${roomId}${path}`, {
        ...options,
        headers: {
          "content-type": "application/json",
          ...(options?.headers ?? {}),
        },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Action failed");
      await refresh();
    } finally {
      setActionBusy(false);
    }
  }

  const applyLiveRows = useCallback((rows: readonly LiveRow[]) => {
    const roomState = rows.find((row) => row.kind === "room");
    if (roomState?.status === "ended") {
      setRoom((previous) => previous ? { ...previous, status: "ended" } : previous);
      setNotice("This room has ended.");
      void agora.current?.leave();
      joined.current = false;
      connectedRole.current = null;
    }
    const liveParticipants = rows.filter((row) => row.kind === "participant");
    const liveRequests = rows.filter((row) => row.kind === "request");
    setParticipants((previous) => {
      const previousById = new Map(
        previous.map((participant) => [participant.id, participant]),
      );
      return liveParticipants.map((row) => {
        const previousParticipant = previousById.get(row.sourceId);
        return previousParticipant
          ? {
              ...previousParticipant,
              role: row.role ?? previousParticipant.role,
              isMuted: row.isMuted ?? previousParticipant.isMuted,
            }
          : {
              id: row.sourceId,
              userId: row.userId,
              agoraUid: 0,
              role: row.role ?? "listener",
              isMuted: row.isMuted ?? true,
            };
      });
    });
    setRequests((previous) => {
      const previousById = new Map(
        previous.map((request) => [request.id, request]),
      );
      return liveRequests.map(
        (row) => {
          const status = row.status === "approved" || row.status === "rejected" || row.status === "cancelled"
            ? row.status
            : "pending";
          return previousById.get(row.sourceId) ?? { id: row.sourceId, userId: row.userId, status };
        },
      );
    });
    setCurrent((previous) => {
      if (!previous) return previous;
      const next = liveParticipants.find((row) => row.sourceId === previous.id);
      if (!next && roomState?.status !== "ended") {
        setRemoved(true);
        setNotice("You were removed from this room.");
        void agora.current?.leave();
      }
      return next
        ? { ...previous, role: next.role ?? previous.role, isMuted: next.isMuted ?? previous.isMuted }
        : null;
    });
  }, []);

  useEffect(() => {
    if (!removed) return;
    const timer = window.setTimeout(() => router.push("/rooms"), 1500);
    return () => window.clearTimeout(timer);
  }, [removed, router]);

  async function toggleMic() {
    try {
      if (
        !agora.current ||
        !current ||
        (current.role !== "host" && current.role !== "speaker")
      )
        return;
      if (micOn) {
        await agora.current.setMuted(true);
        try {
          await call(`/participants/${current.id}`, {
            method: "PATCH",
            body: JSON.stringify({ action: "mute" }),
          });
        } catch (error) {
          await agora.current.setMuted(false);
          throw error;
        }
        setMicOn(false);
      } else {
        await agora.current.publishMicrophone();
        try {
          await call(`/participants/${current.id}`, {
            method: "PATCH",
            body: JSON.stringify({ action: "unmute" }),
          });
        } catch (error) {
          await agora.current.setMuted(true);
          throw error;
        }
        setMicOn(true);
      }
    } catch {
      setError("Microphone permission was denied or unavailable.");
    }
  }

  async function leave() {
    try {
      await agora.current?.leave();
      await call("/leave", { method: "POST" });
      router.push("/rooms");
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : "Unable to leave room",
      );
    }
  }
  async function endRoom() {
    try {
      await call("/end", { method: "POST" });
      await agora.current?.leave();
      router.push("/rooms");
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : "Unable to end room",
      );
    }
  }

  if (!room)
    return (
      <FeatureShell active="rooms">
        <div className={styles.empty}><p>{error || "Loading room…"}</p></div>
      </FeatureShell>
    );
  const speakers = participants.filter(
    (participant) => participant.role !== "listener",
  );
  const listeners = participants.filter(
    (participant) => participant.role === "listener",
  );
  const isHost = current?.role === "host";
  return (
    <FeatureShell active="rooms">
      <div className={styles.room}>
        <div className={styles.heroTop}>
          <Link href="/rooms" className={styles.back}>← Live rooms</Link>
          <ShareActions title={room.name} code={room.agoraChannel} />
          <span className={styles.live}>
            <Radio size={14} />
            {room.status === "ended" ? "Ended" : "Live"}
            {sealedQuery && (
              <LiveRoomSync roomId={roomId} query={sealedQuery} onRows={applyLiveRows} />
            )}
          </span>
        </div>
        <header className={styles.hero}>
          <span className={styles.badge}>{room.category}</span>
          <h1>{room.name}</h1>
          <p>{room.description || "A live community conversation."}</p>
          <div className={styles.chips}>
            <span>{participants.length}/{room.maxParticipants} in room</span>
            <span>{remoteCount} audio connections</span>
          </div>
        </header>
        {error && <p role="alert" className={styles.alert}>{error}</p>}
        {notice && <p role="status" className={styles.status}>{notice}</p>}
        <section aria-labelledby="stage-heading" className={styles.panel}>
          <div className={styles.panelHead}>
            <h2 id="stage-heading"><ShieldCheck size={17} /> On stage · {speakers.length}</h2>
            <span>The conversation</span>
          </div>
          <div className={styles.stage}>
            {speakers.map((participant) => (
              <div key={participant.id} className={styles.speaker}>
                <div className={styles.avatar}>
                  <UserRound size={28} />
                  {!participant.isMuted && <span className={styles.mic}><Mic size={12} /></span>}
                </div>
                <strong>{participant.userId === current?.userId ? "You" : `Member ${participant.userId.slice(0, 6)}`}</strong>
                <small>{participant.role}{participant.isMuted ? " · muted" : " · speaking"}</small>
                {isHost && participant.role !== "host" && (
                  <button
                    onClick={() =>
                      void call(`/participants/${participant.id}`, {
                        method: "PATCH",
                        body: JSON.stringify({ action: "demote" }),
                      }).catch((e) => setError(e.message))
                    }
                    className={styles.textButton}
                  >
                    Move to listeners
                  </button>
                )}
              </div>
            ))}
            {!speakers.length && <p className={styles.quiet}>The stage is waiting for the first speaker.</p>}
          </div>
        </section>
        <section aria-labelledby="listeners-heading" className={styles.panel}>
          <div className={styles.panelHead}>
            <h2 id="listeners-heading"><Volume2 size={17} /> Listeners · {listeners.length}</h2>
            <span>Listening quietly</span>
          </div>
          <div className={styles.listeners}>
            {listeners.map((participant) => (
              <div key={participant.id} className={styles.listener}>
                <span className={styles.person}>
                  <span className={styles.mini}><UserRound size={16} /></span>
                  <span>{participant.userId === current?.userId ? "You" : `Member ${participant.userId.slice(0, 6)}`}</span>
                </span>
                {isHost && (
                  <button
                    onClick={() =>
                      void call(`/participants/${participant.id}`, {
                        method: "PATCH",
                        body: JSON.stringify({ action: "promote" }),
                      }).catch((e) => setError(e.message))
                    }
                    className={styles.textButton}
                  >
                    Invite to stage
                  </button>
                )}
              </div>
            ))}
            {!listeners.length && <p className={styles.quiet}>No listeners yet.</p>}
          </div>
        </section>
        {isHost && requests.length > 0 && (
          <section className={styles.panel}>
            <div className={styles.panelHead}><h2>Requests to speak</h2></div>
            <div className={styles.requests}>
              {requests.map((request) => (
                <div key={request.id} className={styles.request}>
                  <span>Member {request.userId.slice(0, 6)}</span>
                  <span>
                    <button
                      onClick={() =>
                        void call(`/requests/${request.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ action: "approve" }),
                        }).catch((e) => setError(e.message))
                      }
                      className="primary"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() =>
                        void call(`/requests/${request.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ action: "reject" }),
                        }).catch((e) => setError(e.message))
                      }
                      className="secondary"
                    >
                      Reject
                    </button>
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
        <div className={styles.dock}>
          <p>{current?.role === "listener" ? "You are listening" : "You are on stage"}</p>
          <div className={styles.dockActions}>
            {room.status === "ended" ? (
              <span className={styles.badge}>Room ended</span>
            ) : current?.role === "listener" ? (
              <button
                onClick={() => {
                  const request = requests.find(
                    (item) =>
                      item.userId === current.userId &&
                      item.status === "pending",
                  );
                  if (request)
                    void call(`/requests/${request.id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ action: "cancel" }),
                    }).catch((e) => setError(e.message));
                  else
                    void call("/requests", { method: "POST" }).catch((e) =>
                      setError(e.message),
                    );
                }}
                disabled={actionBusy}
                className="primary"
              >
                {requests.some(
                  (item) =>
                    item.userId === current.userId &&
                    item.status === "pending",
                )
                  ? "Cancel request"
                  : "Request to speak"}
              </button>
            ) : (
              <button
                onClick={() => void toggleMic()}
                disabled={actionBusy}
                className={styles.iconButton}
                aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
                title={micOn ? "Mute microphone" : "Unmute microphone"}
              >
                {micOn ? <Mic size={20} /> : <MicOff size={20} />}
              </button>
            )}
            {isHost ? (
              <button onClick={() => void endRoom()} disabled={actionBusy} className={styles.danger}>End room</button>
            ) : (
              <button
                onClick={() => void leave()}
                disabled={actionBusy}
                className={styles.leaveRoom}
                aria-label="Leave room"
                title="Leave room"
              >
                <PhoneOff size={19} />
              </button>
            )}
          </div>
        </div>
      </div>
    </FeatureShell>
  );
}
