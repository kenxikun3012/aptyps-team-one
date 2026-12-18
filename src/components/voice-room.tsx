"use client";

import Link from "next/link";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Crown,
  Hand,
  MessagesSquare,
  Mic,
  MicOff,
  PhoneOff,
  ShieldCheck,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import type { SealedLiveQuery } from "@neon/realtime/client";
import { realtimeClient } from "@/lib/realtime/client";
import { AgoraVoiceClient } from "@/lib/agora-client";
import { burmese } from "./atu/copy";
import { useLanguage } from "./atu/shared";
import { ShareActions } from "./share-actions";
import { FeatureShell } from "./atu/feature-shell";
import styles from "./community.module.css";
import { ProfileSwitcher, type ProfileSelection } from "./profile-switcher";

type Role = "host" | "speaker" | "listener";
type Room = {
  id: string;
  name: string;
  description: string;
  hostId: string;
  groupId?: string | null;
  agoraChannel: string;
  category: string;
  status: "live" | "ended";
  maxParticipants: number;
};
type Participant = {
  id: string;
  userId: string;
  displayName?: string;
  agoraUid: number;
  role: Role;
  isMuted: boolean;
};
type Request = {
  id: string;
  userId: string;
  displayName?: string;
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
  liveLabel,
  pausedLabel,
}: {
  query: SealedLiveQuery<LiveRow>;
  roomId: string;
  onRows: (rows: readonly LiveRow[]) => void;
  liveLabel: string;
  pausedLabel: string;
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
  if (status === "error") {
    return (
      <span className="text-xs text-amber-700">
        {pausedLabel}: {error.message}
      </span>
    );
  }
  return <span className={styles.livePill}>● {liveLabel}</span>;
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
  const t = useLanguage();
  const my = t === burmese;

  const [room, setRoom] = useState<Room | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [current, setCurrent] = useState<Participant | null>(null);
  const [sealedQuery, setSealedQuery] = useState<SealedLiveQuery<LiveRow> | null>(null);
  const [micOn, setMicOn] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [speakingUids, setSpeakingUids] = useState<Set<string | number>>(new Set());
  const [remoteCount, setRemoteCount] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const agora = useRef<AgoraVoiceClient | null>(null);
  const joined = useRef(false);
  const requestedJoin = useRef(false);
  const [connectedRole, setConnectedRole] = useState<Role | null>(null);
  const remoteUids = useRef(new Set<string | number>());
  const [removed, setRemoved] = useState(false);
  const [profileSelection, setProfileSelection] = useState<ProfileSelection>({ profileType: "main", secondaryProfileId: null });

  const copy = my
    ? {
        back: "အသံခန်းများသို့ ပြန်ရန်",
        loading: "အသံခန်းသို့ ချိတ်ဆက်နေပါသည်...",
        live: "တိုက်ရိုက်",
        ended: "ပြီးဆုံးပြီး",
        syncLive: "ချိတ်ဆက်မှု ကောင်းမွန်",
        syncPaused: "ခေတ္တရပ်",
        inRoom: (n: number, max: number) => `${n} / ${max} ဦး ရှိနေသည်`,
        audioLinks: (n: number) => `အသံချိတ်ဆက်မှု ${n}`,
        openGroupChat: "အဖွဲ့စကားဝိုင်း ဖွင့်ရန်",
        connectedNotice: "အသံခန်းသို့ ချိတ်ဆက်ပြီးပါပြီ။",
        endedNotice: "ဤအသံခန်း ပြီးဆုံးသွားပါပြီ။",
        removedNotice: "သင့်အား ဤအသံခန်းမှ ဖယ်ရှားလိုက်ပါသည်။",
        stageTitle: (n: number) => `စကားပြောစင်မြင့် · ${n}`,
        stageSub: "လက်ရှိ စကားပြောနေသူများ",
        stageEmpty: "စကားပြောသူ မရှိသေးပါ။",
        listenersTitle: (n: number) => `နားထောင်သူများ · ${n}`,
        listenersSub: "တိတ်ဆိတ်စွာ နားထောင်နေသူများ",
        listenersEmpty: "နားထောင်သူ မရှိသေးပါ။",
        requestsTitle: (n: number) => `စကားပြောခွင့် တောင်းဆိုမှုများ · ${n}`,
        you: "သင်",
        hostRole: "အခန်းရှင်",
        speakerRole: "စကားပြောသူ",
        speaking: "ပြောနေသည်",
        muted: "အသံပိတ်",
        muteSpeaker: "မိုက်ပိတ်",
        moveToAudience: "နားထောင်သူသို့ ရွှေ့",
        removePerson: "ဖယ်ရှား",
        inviteToStage: "စင်မြင့်သို့ ဖိတ်",
        approve: "လက်ခံ",
        decline: "ငြင်းပယ်",
        listeningStatus: "နားထောင်နေပါသည်",
        handRaisedStatus: "လက်ထောင်ထားသည် · အခန်းရှင် လက်ခံရန် စောင့်နေသည်",
        onStageMuted: "စင်မြင့်ပေါ်တွင် ရှိနေသည် · မိုက်ပိတ်ထားသည်",
        onStageLive: "စင်မြင့်ပေါ်တွင် ရှိနေသည် · မိုက်ဖွင့်ထားသည်",
        raiseHand: "စကားပြောရန် လက်ထောင်မယ်",
        lowerHand: "လက်ပြန်ချမယ်",
        micLive: "မိုက်ဖွင့်ထားသည်",
        tapToSpeak: "မိုက်ဖွင့်ပြောရန်",
        stepDown: "နားထောင်သူအဖြစ် ပြန်ဆင်းရန်",
        deafen: "အခန်းအသံ ပိတ်ရန်",
        undeafen: "အခန်းအသံ ပြန်ဖွင့်ရန်",
        leaveQuietly: "တိတ်တဆိတ် ထွက်မယ်",
        endRoom: "အခန်းပိတ်ရန်",
        confirmEnd: "ဤအသံခန်းကို အားလုံးအတွက် ပိတ်လိုက်မှာ သေချာပါသလား။",
        raisedHandsBadge: (n: number) => `လက်ထောင်သူ ${n} ဦး`,
        roomEndedBadge: "အခန်းပြီးဆုံးပြီး",
      }
    : {
        back: "All live rooms",
        loading: "Joining voice room…",
        live: "Live",
        ended: "Ended",
        syncLive: "Live sync",
        syncPaused: "Sync paused",
        inRoom: (n: number, max: number) => `${n}/${max} in room`,
        audioLinks: (n: number) => `${n} audio active`,
        openGroupChat: "Open group chat",
        connectedNotice: "You are connected to the room.",
        endedNotice: "This room has ended.",
        removedNotice: "You were removed from this room.",
        stageTitle: (n: number) => `On Stage · ${n}`,
        stageSub: "Speakers & Host",
        stageEmpty: "The stage is waiting for the first speaker.",
        listenersTitle: (n: number) => `In the Audience · ${n}`,
        listenersSub: "Listening quietly",
        listenersEmpty: "No listeners yet. Share the link to invite people in!",
        requestsTitle: (n: number) => `Raised Hands · ${n}`,
        you: "You",
        hostRole: "Host",
        speakerRole: "Speaker",
        speaking: "Speaking",
        muted: "Muted",
        muteSpeaker: "Mute",
        moveToAudience: "Move to audience",
        removePerson: "Remove",
        inviteToStage: "Invite to stage",
        approve: "Invite up",
        decline: "Decline",
        listeningStatus: "Listening in the audience",
        handRaisedStatus: "Hand raised · waiting for host",
        onStageMuted: "On stage · Mic muted",
        onStageLive: "On stage · Mic is live",
        raiseHand: "Raise hand",
        lowerHand: "Lower hand",
        micLive: "Mic Live",
        tapToSpeak: "Unmute Mic",
        stepDown: "Step down",
        deafen: "Mute room audio",
        undeafen: "Unmute room audio",
        leaveQuietly: "Leave quietly",
        endRoom: "End room",
        confirmEnd: "End this voice room for everyone?",
        raisedHandsBadge: (n: number) => `${n} raised ${n === 1 ? "hand" : "hands"}`,
        roomEndedBadge: "Room ended",
      };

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
    void fetch(`/api/rooms/${roomId}/join`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(profileSelection) })
      .then(async (response) => {
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          setError(data.error ?? "Unable to join this room.");
          return;
        }
        await refresh();
      })
      .catch(() => setError("Unable to join this room."));
  }, [room, current, roomId, refresh, profileSelection]);

  const showConnected = useEffectEvent(() => setNotice(copy.connectedNotice));
  // Live updates replace the participant object even while Agora is still joining.
  const audioParticipantId = room?.status === "live" ? current?.id : undefined;
  useEffect(() => {
    if (!audioParticipantId || joined.current) return;
    let cancelled = false;
    async function connect() {
      try {
        const tokenResponse = await fetch(`/api/rooms/${roomId}/token`, {
          method: "POST",
        });
        const tokenData = await tokenResponse.json();
        if (cancelled) return;
        if (!tokenResponse.ok) throw new Error(tokenData.error ?? "Unable to authorize audio.");
        const role: Role = tokenData.role;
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
          onVolumeIndicator: (speaking) => {
            setSpeakingUids(speaking);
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
          setConnectedRole(role);
          showConnected();
        } else await client.leave();
      } catch (connectError) {
        if (!cancelled) {
          setError(connectError instanceof Error ? connectError.message : "Unable to connect to audio.");
        }
      }
    }
    void connect();
    return () => {
      cancelled = true;
    };
  }, [audioParticipantId, roomId]);

  useEffect(() => {
    if (
      !current ||
      !joined.current ||
      !agora.current ||
      !connectedRole ||
      current.role === connectedRole
    ) {
      return;
    }
    const nextRole = current.role;
    let cancelled = false;
    async function transition() {
      try {
        const response = await fetch(`/api/rooms/${roomId}/token`, { method: "POST" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Unable to update audio permissions.");
        await agora.current?.renewToken(data.token);
        if (nextRole === "listener") {
          await agora.current?.becomeAudience();
          setMicOn(false);
        } else {
          await agora.current?.becomeHost();
        }
        if (!cancelled) setConnectedRole(nextRole);
      } catch (transitionError) {
        if (!cancelled) {
          setError(
            transitionError instanceof Error ? transitionError.message : "Unable to update audio permissions.",
          );
        }
      }
    }
    void transition();
    return () => {
      cancelled = true;
    };
  }, [current, roomId, connectedRole]);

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

  const applyLiveRows = useCallback(
    (rows: readonly LiveRow[]) => {
      const roomState = rows.find((row) => row.kind === "room");
      if (roomState?.status === "ended") {
        setRoom((previous) => (previous ? { ...previous, status: "ended" } : previous));
        setNotice(copy.endedNotice);
        void agora.current?.leave();
        joined.current = false;
        setConnectedRole(null);
      }
      const liveParticipants = rows.filter((row) => row.kind === "participant");
      const liveRequests = rows.filter((row) => row.kind === "request");
      setParticipants((previous) => {
        const previousById = new Map(previous.map((participant) => [participant.id, participant]));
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
        const previousById = new Map(previous.map((request) => [request.id, request]));
        return liveRequests.map((row) => {
          const status =
            row.status === "approved" || row.status === "rejected" || row.status === "cancelled"
              ? row.status
              : "pending";
          return previousById.get(row.sourceId) ?? { id: row.sourceId, userId: row.userId, status };
        });
      });
      setCurrent((previous) => {
        if (!previous) return previous;
        const next = liveParticipants.find((row) => row.sourceId === previous.id);
        if (!next && roomState?.status !== "ended") {
          setRemoved(true);
          setNotice(copy.removedNotice);
          void agora.current?.leave();
        }
        return next
          ? {
              ...previous,
              role: next.role ?? previous.role,
              isMuted: next.isMuted ?? previous.isMuted,
            }
          : null;
      });
    },
    [copy.endedNotice, copy.removedNotice],
  );

  // If the host mutes a speaker remotely, reflect that in the local mic track too.
  useEffect(() => {
    if (current && current.isMuted && micOn && agora.current) {
      void agora.current.setMuted(true);
      const timer = window.setTimeout(() => setMicOn(false), 0);
      return () => window.clearTimeout(timer);
    }
  }, [current, micOn]);

  useEffect(() => {
    if (!removed) return;
    const timer = window.setTimeout(() => router.push("/rooms"), 1500);
    return () => window.clearTimeout(timer);
  }, [removed, router]);

  async function toggleMic() {
    try {
      if (!agora.current || !current || (current.role !== "host" && current.role !== "speaker")) return;
      if (micOn) {
        await agora.current.setMuted(true);
        try {
          await call(`/participants/${current.id}`, {
            method: "PATCH",
            body: JSON.stringify({ action: "mute" }),
          });
        } catch (err) {
          await agora.current.setMuted(false);
          throw err;
        }
        setMicOn(false);
      } else {
        await agora.current.publishMicrophone();
        try {
          await call(`/participants/${current.id}`, {
            method: "PATCH",
            body: JSON.stringify({ action: "unmute" }),
          });
        } catch (err) {
          await agora.current.setMuted(true);
          throw err;
        }
        setMicOn(true);
      }
    } catch {
      setError("Microphone permission was denied or unavailable.");
    }
  }

  function toggleDeafen() {
    const next = !deafened;
    agora.current?.setRemoteAudioMuted(next);
    setDeafened(next);
  }

  async function leave() {
    try {
      await agora.current?.leave();
      await call("/leave", { method: "POST" });
      router.push("/rooms");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Unable to leave room");
    }
  }

  async function endRoom() {
    if (typeof window !== "undefined" && !window.confirm(copy.confirmEnd)) return;
    try {
      await call("/end", { method: "POST" });
      await agora.current?.leave();
      router.push("/rooms");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Unable to end room");
    }
  }

  if (!room) {
    return (
      <FeatureShell active="rooms">
        <div className={styles.page}>
          <div className={styles.empty}>
            <p>{error || copy.loading}</p>
          </div>
        </div>
      </FeatureShell>
    );
  }

  const speakers = participants.filter((participant) => participant.role !== "listener");
  const listeners = participants.filter((participant) => participant.role === "listener");
  const isHost = current?.role === "host";
  const pendingRequests = requests.filter((req) => req.status === "pending");
  const myPendingRequest = pendingRequests.find((item) => item.userId === current?.userId);
  const raisedHandUsers = new Set(pendingRequests.map((req) => req.userId));

  const dockStatusText =
    current?.role === "listener"
      ? myPendingRequest
        ? copy.handRaisedStatus
        : copy.listeningStatus
      : micOn
        ? copy.onStageLive
        : copy.onStageMuted;

  return (
    <FeatureShell active="rooms">
      <div className={`${styles.page} ${styles.room}`}>
        <div className={styles.roomTopBar}>
          <Link href="/rooms" className={styles.backButton}>
            <ArrowLeft size={16} />
            {copy.back}
          </Link>
          <div className={styles.roomTopRight}>
            <ShareActions title={room.name} code={room.agoraChannel} />
            <span className={styles.liveBadge}>
              {room.status !== "ended" && <span className={styles.liveDot} />}
              {room.status === "ended" ? copy.ended : copy.live}
              {sealedQuery && (
                <LiveRoomSync
                  roomId={roomId}
                  query={sealedQuery}
                  onRows={applyLiveRows}
                  liveLabel={copy.syncLive}
                  pausedLabel={copy.syncPaused}
                />
              )}
            </span>
          </div>
        </div>

        <header className={styles.roomHero}>
          <div className={styles.roomHeroTop}>
            <span className={styles.pillTag}>{room.category}</span>
            <div className={styles.chips} style={{ marginTop: 0 }}>
              <span>
                <Users size={13} />
                {copy.inRoom(participants.length, room.maxParticipants)}
              </span>
              <span>
                <Volume2 size={13} />
                {copy.audioLinks(remoteCount)}
              </span>
              {room.groupId && (
                <Link href={`/groups/${room.groupId}`}>
                  <MessagesSquare size={13} />
                  {copy.openGroupChat}
                </Link>
              )}
            </div>
          </div>
          <h1 lang={my ? "my" : "en"}>{room.name}</h1>
          <p lang={my ? "my" : "en"}>{room.description || "A live community conversation."}</p>
        </header>

        {error && (
          <p role="alert" className={styles.alert}>
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} aria-label="Dismiss">
              <X size={15} />
            </button>
          </p>
        )}
        <div className={styles.composerBanner}><ProfileSwitcher value={profileSelection} onChange={setProfileSelection} label={my ? "အဖြစ် ဝင်မည်" : "Join as"} /></div>
        {notice && (
          <p role="status" className={styles.noticeBanner}>
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice("")} aria-label="Dismiss">
              <X size={15} />
            </button>
          </p>
        )}

        {/* Stage: Host & Speakers (Clubhouse circular avatar grid) */}
        <section aria-labelledby="stage-heading" className={styles.stagePanel}>
          <div className={styles.panelHead}>
            <h2 id="stage-heading">
              <ShieldCheck size={17} />
              {copy.stageTitle(speakers.length)}
            </h2>
            <span>{copy.stageSub}</span>
          </div>

          <div className={styles.stageGrid}>
            {speakers.map((participant) => {
              const isSelf = participant.userId === current?.userId;
              const name = participant.displayName || `Member ${participant.userId.slice(0, 6)}`;
              const isSpeaking =
                !participant.isMuted &&
                (speakingUids.has(participant.agoraUid) || (isSelf && micOn && speakingUids.has(0)));

              return (
                <div
                  key={participant.id}
                  className={`${styles.speakerTile} ${!participant.isMuted ? styles.speakerTileActive : ""}`}
                >
                  <div className={styles.speakerAvatarWrap}>
                    {isSpeaking && <span className={styles.speakingRing} aria-hidden="true" />}
                    <div className={styles.speakerAvatar}>{name.slice(0, 1).toUpperCase()}</div>
                    {participant.role === "host" && (
                      <span className={styles.hostCrown} title={copy.hostRole}>
                        <Crown size={13} />
                      </span>
                    )}
                    <span
                      className={participant.isMuted ? styles.micBadgeMuted : styles.micBadgeLive}
                      aria-label={participant.isMuted ? copy.muted : copy.speaking}
                    >
                      {participant.isMuted ? <MicOff size={13} /> : <Mic size={13} />}
                    </span>
                  </div>

                  <strong className={styles.speakerName}>
                    {isSelf ? `${name} (${copy.you})` : name}
                  </strong>
                  <small className={styles.speakerRole}>
                    {participant.role === "host" ? copy.hostRole : copy.speakerRole} ·{" "}
                    {participant.isMuted ? copy.muted : copy.speaking}
                  </small>

                  {isHost && participant.role !== "host" && (
                    <div className={styles.hostControlsRow}>
                      {!participant.isMuted && (
                        <button
                          type="button"
                          onClick={() =>
                            void call(`/participants/${participant.id}`, {
                              method: "PATCH",
                              body: JSON.stringify({ action: "mute" }),
                            }).catch((e) => setError(e.message))
                          }
                          className={styles.smallBtn}
                        >
                          {copy.muteSpeaker}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void call(`/participants/${participant.id}`, {
                            method: "PATCH",
                            body: JSON.stringify({ action: "demote" }),
                          }).catch((e) => setError(e.message))
                        }
                        className={styles.smallBtn}
                      >
                        <ArrowDown size={11} style={{ display: "inline", marginRight: 3 }} />
                        {copy.moveToAudience}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void call(`/participants/${participant.id}`, {
                            method: "DELETE",
                          }).catch((e) => setError(e.message))
                        }
                        className={styles.smallBtnDanger}
                      >
                        {copy.removePerson}
                      </button>
                    </div>
                  )}

                  {!isHost && isSelf && (
                    <div className={styles.hostControlsRow}>
                      <button
                        type="button"
                        onClick={() =>
                          void call(`/participants/${participant.id}`, {
                            method: "PATCH",
                            body: JSON.stringify({ action: "demote" }),
                          }).catch((e) => setError(e.message))
                        }
                        className={styles.smallBtn}
                      >
                        {copy.stepDown}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            {!speakers.length && <p className={styles.quiet}>{copy.stageEmpty}</p>}
          </div>
        </section>

        {/* Host Queue: Raised Hands */}
        {isHost && pendingRequests.length > 0 && (
          <section className={styles.requestsPanel} aria-label="Raised hands">
            <div className={styles.panelHead} style={{ marginBottom: 4 }}>
              <h2>
                <Hand size={17} />
                {copy.requestsTitle(pendingRequests.length)}
              </h2>
            </div>
            {pendingRequests.map((request) => {
              const reqName = request.displayName || `Member ${request.userId.slice(0, 6)}`;
              return (
                <div key={request.id} className={styles.requestRow}>
                  <span className={styles.requestPerson}>
                    <span className={styles.miniAvatar}>{reqName.slice(0, 1).toUpperCase()}</span>
                    <span>{reqName}</span>
                  </span>
                  <div className={styles.requestBtns}>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() =>
                        void call(`/requests/${request.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ action: "approve" }),
                        }).catch((e) => setError(e.message))
                      }
                      className={styles.primaryCta}
                    >
                      <Check size={15} />
                      {copy.approve}
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() =>
                        void call(`/requests/${request.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ action: "reject" }),
                        }).catch((e) => setError(e.message))
                      }
                      className={styles.secondaryCta}
                    >
                      {copy.decline}
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* Audience / Listeners Grid */}
        <section aria-labelledby="listeners-heading" className={styles.stagePanel}>
          <div className={styles.panelHead}>
            <h2 id="listeners-heading">
              <Users size={17} />
              {copy.listenersTitle(listeners.length)}
            </h2>
            <span>{copy.listenersSub}</span>
          </div>

          <div className={styles.audienceGrid}>
            {listeners.map((participant) => {
              const isSelf = participant.userId === current?.userId;
              const name = participant.displayName || `Member ${participant.userId.slice(0, 6)}`;
              const hasRaisedHand = raisedHandUsers.has(participant.userId);

              return (
                <div key={participant.id} className={styles.listenerTile}>
                  <div className={styles.listenerAvatarWrap}>
                    <div className={styles.listenerAvatar}>{name.slice(0, 1).toUpperCase()}</div>
                    {hasRaisedHand && (
                      <span className={styles.handBadge} title={copy.handRaisedStatus}>
                        <Hand size={12} />
                      </span>
                    )}
                  </div>
                  <span className={styles.listenerName}>{isSelf ? `${name} (${copy.you})` : name}</span>
                  {isHost && (
                    <button
                      type="button"
                      onClick={() =>
                        void call(`/participants/${participant.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ action: "promote" }),
                        }).catch((e) => setError(e.message))
                      }
                      className={styles.smallBtn}
                    >
                      <ArrowUp size={11} style={{ display: "inline", marginRight: 3 }} />
                      {copy.inviteToStage}
                    </button>
                  )}
                </div>
              );
            })}
            {!listeners.length && <p className={styles.quiet}>{copy.listenersEmpty}</p>}
          </div>
        </section>

        {/* Floating Clubhouse + HelloTalk Control Dock */}
        <div className={styles.dock}>
          <div className={styles.dockStatus}>
            <span>{dockStatusText}</span>
            {isHost && pendingRequests.length > 0 && (
              <span className={styles.pillTag}>
                <Hand size={12} />
                {copy.raisedHandsBadge(pendingRequests.length)}
              </span>
            )}
          </div>

          <div className={styles.dockActions}>
            <button
              type="button"
              onClick={toggleDeafen}
              className={deafened ? styles.circleToolBtnActive : styles.circleToolBtn}
              aria-label={deafened ? copy.undeafen : copy.deafen}
              title={deafened ? copy.undeafen : copy.deafen}
            >
              {deafened ? <VolumeX size={19} /> : <Volume2 size={19} />}
            </button>

            {room.status === "ended" ? (
              <span className={styles.pillTag}>{copy.roomEndedBadge}</span>
            ) : current?.role === "listener" ? (
              <button
                type="button"
                onClick={() => {
                  if (myPendingRequest) {
                    void call(`/requests/${myPendingRequest.id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ action: "cancel" }),
                    }).catch((e) => setError(e.message));
                  } else {
                    void call("/requests", { method: "POST" }).catch((e) => setError(e.message));
                  }
                }}
                disabled={actionBusy}
                className={myPendingRequest ? styles.handRaiseBtnActive : styles.handRaiseBtn}
              >
                <Hand size={17} />
                <span>{myPendingRequest ? copy.lowerHand : copy.raiseHand}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void toggleMic()}
                disabled={actionBusy}
                className={micOn ? styles.micToggleBtn : styles.micToggleBtnMuted}
                aria-label={micOn ? copy.muted : copy.tapToSpeak}
              >
                {micOn ? <Mic size={18} /> : <MicOff size={18} />}
                <span>{micOn ? copy.micLive : copy.tapToSpeak}</span>
              </button>
            )}

            {isHost ? (
              <button type="button" onClick={() => void endRoom()} disabled={actionBusy} className={styles.dangerBtn}>
                <PhoneOff size={16} />
                <span>{copy.endRoom}</span>
              </button>
            ) : (
              <button type="button" onClick={() => void leave()} disabled={actionBusy} className={styles.leaveQuietBtn}>
                <PhoneOff size={16} />
                <span>{copy.leaveQuietly}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </FeatureShell>
  );
}
