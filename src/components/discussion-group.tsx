"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import type { SealedLiveQuery } from "@neon/realtime/client";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Edit3,
  Globe,
  Hash,
  Info,
  LockKeyhole,
  MessageCircle,
  Mic,
  Paperclip,
  Reply,
  Send,
  Shield,
  SmilePlus,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { realtimeClient } from "@/lib/realtime/client";
import { burmese } from "./atu/copy";
import { useLanguage } from "./atu/shared";
import { ShareActions } from "./share-actions";
import { FeatureShell } from "./atu/feature-shell";
import styles from "./community.module.css";
import { ProfileSwitcher, type ProfileSelection } from "./profile-switcher";

type Group = {
  id: string;
  name: string;
  description: string;
  category: string;
  rules: string | null;
  visibility: "public" | "private";
  joinPolicy: "open" | "approval" | "invite_only";
  memberCount?: number;
  ownerName?: string;
};

type DirectoryGroup = {
  id: string;
  name: string;
  category: string;
  myStatus?: string | null;
};

type Membership = {
  id: string;
  role: "owner" | "admin" | "member";
  status: "active" | "pending" | "invited" | "blocked";
} | null;

type GroupMember = {
  id: string;
  userId: string;
  role: "owner" | "admin" | "member";
  status: "active" | "pending" | "invited" | "blocked";
  displayName?: string;
};

type Message = {
  id: string;
  groupId: string;
  senderId?: string;
  isMine?: boolean;
  senderName?: string;
  displayName?: string;
  avatarUrl?: string | null;
  profileType?: "main" | "secondary";
  body: string | null;
  messageType: "text" | "image" | "system";
  imageKey: string | null;
  replyToId: string | null;
  createdAt: string;
};

type LiveRow = Message;
type RightTab = "about" | "members";
type MobileTab = "chat" | "about" | "members";

const REACTION_EMOJIS = ["❤️", "👍", "😂", "😮", "😢", "👏"] as const;

function LiveMessages({
  query,
  groupId,
  onRows,
  liveLabel,
  pausedLabel,
}: {
  query: SealedLiveQuery<LiveRow>;
  groupId: string;
  onRows: (rows: readonly LiveRow[]) => void;
  liveLabel: string;
  pausedLabel: string;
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
  if (status === "error") {
    return (
      <span className="text-xs text-amber-700">
        {pausedLabel}: {error.message}
      </span>
    );
  }
  return <span className={styles.livePill}>● {liveLabel}</span>;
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
  const t = useLanguage();
  const my = t === burmese;

  const [group, setGroup] = useState<Group | null>(null);
  const [membership, setMembership] = useState<Membership>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [allGroups, setAllGroups] = useState<DirectoryGroup[]>([]);
  const [groupQuery, setGroupQuery] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sealedQuery, setSealedQuery] = useState<SealedLiveQuery<LiveRow> | null>(null);

  const [body, setBody] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [openPickerId, setOpenPickerId] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<RightTab>("about");
  const [mobileTab, setMobileTab] = useState<MobileTab>("chat");

  const [editingGroup, setEditingGroup] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editRules, setEditRules] = useState("");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [reactionCounts, setReactionCounts] = useState<Record<string, Record<string, number>>>({});
  const [myReactions, setMyReactions] = useState<Record<string, string[]>>({});
  const [profileSelection, setProfileSelection] = useState<ProfileSelection>({ profileType: "main", secondaryProfileId: null });
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  const copy = my
    ? {
        back: "ဆွေးနွေးအဖွဲ့များသို့ ပြန်ရန်",
        loadingGroup: "အဖွဲ့အချက်အလက်များကို ခေါ်ယူနေပါသည်...",
        notFound: "အဖွဲ့ကို ရှာမတွေ့ပါ။",
        groupsHeading: "အဖွဲ့များ",
        viewAll: "အားလုံး",
        newGroup: "အဖွဲ့သစ်",
        searchGroups: "အဖွဲ့ရှာရန်...",
        live: "တိုက်ရိုက်",
        paused: "ခေတ္တရပ်",
        membersCount: (n: number) => `အဖွဲ့ဝင် ${n} ဦး`,
        startVoice: "အသံခန်း စတင်ရန်",
        joinGroup: "အဖွဲ့သို့ ဝင်ရန်",
        requestJoin: "ဝင်ခွင့်တောင်းဆိုရန်",
        requestPending: "ခွင့်ပြုချက် စောင့်ဆိုင်းနေသည်",
        inviteOnlyNotice: "ဤအဖွဲ့သည် ဖိတ်ကြားမှသာ ဝင်ရောက်နိုင်ပါသည်။",
        previewHeading: "စကားဝိုင်းတွင် ပါဝင်ရန် ဤအဖွဲ့သို့ ဝင်ရောက်ပါ",
        previewDesc: "အဖွဲ့ဝင်များသည် မက်ဆေ့ချ်များ၊ ဓာတ်ပုံများ၊ တုံ့ပြန်မှုများနှင့် အသံခန်းများကို အတူတကွ အသုံးပြုနိုင်ပါသည်။",
        chatTab: "စကားဝိုင်း",
        aboutTab: "အချက်အလက်",
        membersTab: "အဖွဲ့ဝင်များ",
        loadOlder: "အဟောင်းများ ထပ်ကြည့်ရန်",
        emptyChat: "ပထမဆုံး မက်ဆေ့ချ်ပို့ပြီး စကားဝိုင်းကို စတင်လိုက်ပါ။",
        reply: "ပြန်ဖြေရန်",
        react: "တုံ့ပြန်ရန်",
        deleteMsg: "ဖျက်ရန်",
        confirmDeleteMsg: "ဤမက်ဆေ့ချ်ကို ဖျက်မှာ သေချာပါသလား။",
        replyingTo: "ပြန်ဖြေနေသည်",
        writePlaceholder: "မက်ဆေ့ချ် ရေးပါ... (Enter နှိပ်၍ ပို့နိုင်သည်)",
        attachImage: "ဓာတ်ပုံတွဲရန်",
        send: "ပို့ရန်",
        you: "သင်",
        rulesTitle: "အဖွဲ့စည်းကမ်းများ",
        publicGroup: "အများမြင် အဖွဲ့",
        privateGroup: "သီးသန့် အဖွဲ့",
        openJoin: "လူတိုင်း ပါဝင်နိုင်",
        approvalJoin: "ခွင့်ပြုချက်ဖြင့်",
        inviteJoin: "ဖိတ်ကြားမှသာ",
        editGroup: "အဖွဲ့အချက်အလက် ပြင်ရန်",
        save: "သိမ်းဆည်းရန်",
        cancel: "မလုပ်တော့ပါ",
        leaveGroup: "အဖွဲ့မှ ထွက်ရန်",
        confirmLeave: "ဤအဖွဲ့မှ ထွက်မှာ သေချာပါသလား။",
        deleteGroup: "အဖွဲ့ကို ဖျက်ရန်",
        confirmDeleteGroup: "ဤအဖွဲ့ကို အပြီးဖျက်မှာ သေချာပါသလား။",
        pendingRequests: "ခွင့်ပြုချက် စောင့်ဆိုင်းနေသူများ",
        activeMembers: "လက်ရှိ အဖွဲ့ဝင်များ",
        approve: "လက်ခံ",
        reject: "ငြင်းပယ်",
        makeAdmin: "Admin ခန့်",
        removeAdmin: "Admin ဖြုတ်",
        removeMember: "ထုတ်ပယ်",
        ownerBadge: "အဖွဲ့ရှင်",
        adminBadge: "Admin",
        memberBadge: "အဖွဲ့ဝင်",
        updated: "အဖွဲ့အချက်အလက်ကို သိမ်းဆည်းပြီးပါပြီ။",
        joinedNotice: "အဖွဲ့သို့ အောင်မြင်စွာ ဝင်ရောက်ပြီးပါပြီ။",
        pendingNotice: "ဝင်ခွင့်တောင်းဆိုမှု ပို့ပြီးပါပြီ။",
      }
    : {
        back: "All discussion groups",
        loadingGroup: "Loading group…",
        notFound: "Group not found.",
        groupsHeading: "Groups",
        viewAll: "View all",
        newGroup: "New",
        searchGroups: "Search groups…",
        live: "Live",
        paused: "Sync paused",
        membersCount: (n: number) => `${n} ${n === 1 ? "member" : "members"}`,
        startVoice: "Start voice room",
        joinGroup: "Join group",
        requestJoin: "Request to join",
        requestPending: "Request pending",
        inviteOnlyNotice: "This group is invite-only.",
        previewHeading: "Join this group to see the conversation",
        previewDesc: "Members can share messages, images, reactions, replies, and launch live group voice rooms.",
        chatTab: "Chat",
        aboutTab: "About",
        membersTab: "Members",
        loadOlder: "Load older messages",
        emptyChat: "Start the conversation with a friendly hello.",
        reply: "Reply",
        react: "React",
        deleteMsg: "Delete",
        confirmDeleteMsg: "Delete this message?",
        replyingTo: "Replying to",
        writePlaceholder: "Write a message… (Enter to send)",
        attachImage: "Attach image",
        send: "Send",
        you: "You",
        rulesTitle: "Group rules",
        publicGroup: "Public group",
        privateGroup: "Private group",
        openJoin: "Open to everyone",
        approvalJoin: "Approval required",
        inviteJoin: "Invite only",
        editGroup: "Edit group info",
        save: "Save",
        cancel: "Cancel",
        leaveGroup: "Leave group",
        confirmLeave: "Leave this discussion group?",
        deleteGroup: "Delete group",
        confirmDeleteGroup: "Permanently delete this group?",
        pendingRequests: "Pending join requests",
        activeMembers: "Active members",
        approve: "Approve",
        reject: "Decline",
        makeAdmin: "Make admin",
        removeAdmin: "Remove admin",
        removeMember: "Remove",
        ownerBadge: "Owner",
        adminBadge: "Admin",
        memberBadge: "Member",
        updated: "Group info updated.",
        joinedNotice: "Welcome! You’re now in the group.",
        pendingNotice: "Your join request was sent.",
      };

  const load = useCallback(async () => {
    const [groupRes, directoryRes] = await Promise.all([
      fetch(`/api/groups/${groupId}`),
      fetch("/api/groups").catch(() => null),
    ]);
    const data = await groupRes.json();
    if (!groupRes.ok) throw new Error(data.error ?? copy.notFound);
    setGroup(data.group);
    setMembership(data.membership ?? null);
    setCurrentUserId(data.currentUserId ?? null);
    setEditName(data.group.name ?? "");
    setEditDesc(data.group.description ?? "");
    setEditRules(data.group.rules ?? "");

    if (directoryRes?.ok) {
      const dirData = await directoryRes.json().catch(() => ({}));
      setAllGroups(dirData.groups ?? []);
    }

    if (data.membership?.status === "active") {
      const [messagesResponse, membersResponse, liveResponse] = await Promise.all([
        fetch(`/api/groups/${groupId}/messages`),
        fetch(`/api/groups/${groupId}/members`),
        fetch(`/api/groups/${groupId}/live`, { method: "POST" }),
      ]);
      const messagesData = await messagesResponse.json();
      if (!messagesResponse.ok) throw new Error(messagesData.error ?? "Unable to load messages.");
      const loadedMessages: Message[] = messagesData.messages ?? [];
      setMessages(loadedMessages);
      setHasMore(Boolean(messagesData.hasMore));

      if (membersResponse.ok) {
        const membersData = await membersResponse.json().catch(() => ({}));
        setMembers(membersData.members ?? []);
      }

      if (liveResponse.ok) setSealedQuery(await liveResponse.json());

      const summaries = await Promise.all(
        loadedMessages.map(async (message) => {
          const reactionResponse = await fetch(`/api/groups/${groupId}/messages/${message.id}/reactions`);
          if (!reactionResponse.ok) return null;
          return { id: message.id, ...(await reactionResponse.json()) };
        }),
      );
      setReactionCounts(Object.fromEntries(summaries.filter(Boolean).map((item) => [item!.id, item!.counts])));
      setMyReactions(Object.fromEntries(summaries.filter(Boolean).map((item) => [item!.id, item!.mine])));
    }
  }, [groupId, copy.notFound]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load()
        .catch((loadError) =>
          setError(loadError instanceof Error ? loadError.message : copy.notFound),
        )
        .finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, copy.notFound]);

  const previewFileUrl = useMemo(() => {
    if (!selectedFile) return null;
    return URL.createObjectURL(selectedFile);
  }, [selectedFile]);

  useEffect(() => {
    return () => {
      if (previewFileUrl) URL.revokeObjectURL(previewFileUrl);
    };
  }, [previewFileUrl]);

  useEffect(() => {
    const missing = messages
      .map((message) => message.imageKey)
      .filter((key): key is string => Boolean(key && !imageUrls[key]));
    if (!missing.length) return;
    let cancelled = false;
    void Promise.all(
      missing.map(async (key) => {
        const response = await fetch(`/api/groups/${groupId}/media/url?key=${encodeURIComponent(key)}`);
        if (!response.ok) return null;
        const data = await response.json();
        return [key, data.url] as const;
      }),
    ).then((entries) => {
      if (!cancelled) {
        const validEntries = entries.filter((entry): entry is readonly [string, string] => entry !== null);
        setImageUrls((previous) => ({ ...previous, ...Object.fromEntries(validEntries) }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [groupId, imageUrls, messages]);

  const memberNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of members) {
      if (m.displayName) map[m.userId] = m.displayName;
    }
    return map;
  }, [members]);

  const messageById = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);

  const applyLiveRows = useCallback(
    (rows: readonly LiveRow[]) => {
      setMessages((previous) => {
        const prevMap = new Map(previous.map((m) => [m.id, m]));
        return rows
          .map((row) => ({
            ...row,
            displayName: prevMap.get(row.id)?.displayName ?? row.displayName,
            imageKey: row.imageKey ?? null,
            createdAt: row.createdAt,
          }))
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      });
    },
    [],
  );

  async function loadOlder() {
    if (!messages.length || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const oldest = messages[0].createdAt;
      const response = await fetch(`/api/groups/${groupId}/messages?before=${encodeURIComponent(oldest)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Unable to load older messages.");
      const older: Message[] = data.messages ?? [];
      setHasMore(Boolean(data.hasMore));
      setMessages((current) => {
        const seen = new Set(current.map((m) => m.id));
        return [...older.filter((m) => !seen.has(m.id)), ...current];
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load older messages.");
    } finally {
      setLoadingOlder(false);
    }
  }

  async function join() {
    setBusy(true);
    setError("");
    const response = await fetch(`/api/groups/${groupId}/join`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(profileSelection) });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "Unable to join group.");
      return;
    }
    setNotice(data.membership?.status === "pending" ? copy.pendingNotice : copy.joinedNotice);
    await load();
  }

  async function leave() {
    if (typeof window !== "undefined" && !window.confirm(copy.confirmLeave)) return;
    setBusy(true);
    setError("");
    const response = await fetch(`/api/groups/${groupId}/leave`, { method: "POST" });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "Unable to leave group.");
      return;
    }
    router.push("/groups");
  }

  async function deleteCurrentGroup() {
    if (typeof window !== "undefined" && !window.confirm(copy.confirmDeleteGroup)) return;
    setBusy(true);
    const response = await fetch(`/api/groups/${groupId}`, { method: "DELETE" });
    setBusy(false);
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error ?? "Unable to delete group.");
      return;
    }
    router.push("/groups");
  }

  async function saveGroupInfo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const response = await fetch(`/api/groups/${groupId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: editName.trim(),
        description: editDesc.trim(),
        rules: editRules.trim() || null,
      }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "Unable to update group.");
      return;
    }
    setGroup((prev) => (prev ? { ...prev, ...data.group } : data.group));
    setEditingGroup(false);
    setNotice(copy.updated);
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if ((!body.trim() && !selectedFile) || busy) return;
    setBusy(true);
    setError("");
    let imageKey: string | undefined;
    if (selectedFile) {
      const presignResponse = await fetch(`/api/groups/${groupId}/media/presign`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fileName: selectedFile.name,
          contentType: selectedFile.type,
          size: selectedFile.size,
        }),
      });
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
      body: JSON.stringify({
        body: body.trim() || undefined,
        imageKey,
        replyToId: replyTo?.id ?? null,
        ...profileSelection,
      }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "Unable to send message.");
      return;
    }
    setBody("");
    setSelectedFile(null);
    setReplyTo(null);
    setMessages((current) =>
      current.some((message) => message.id === data.message.id) ? current : [...current, data.message],
    );
    window.setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }, 40);
  }

  async function deleteMessage(messageId: string) {
    if (typeof window !== "undefined" && !window.confirm(copy.confirmDeleteMsg)) return;
    const response = await fetch(`/api/groups/${groupId}/messages/${messageId}`, { method: "DELETE" });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error ?? "Unable to delete message.");
      return;
    }
    setMessages((current) => current.filter((m) => m.id !== messageId));
  }

  async function toggleReaction(messageId: string, emoji: string) {
    setOpenPickerId(null);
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

  async function manageMember(memberId: string, action: "approve" | "reject" | "promote" | "demote" | "remove") {
    setBusy(true);
    setError("");
    const response = await fetch(`/api/groups/${groupId}/members/${memberId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "Unable to update member.");
      return;
    }
    await load();
  }

  function senderDisplay(message: Message) {
    if (message.isMine || (currentUserId && message.senderId === currentUserId)) return copy.you;
    return message.displayName || message.senderName || (message.senderId ? memberNameById[message.senderId] : null) || "Member";
  }

  if (loading) {
    return (
      <FeatureShell active="groups">
        <div className={styles.page}>
          <div className={styles.empty}>
            <p>{copy.loadingGroup}</p>
          </div>
        </div>
      </FeatureShell>
    );
  }

  if (!group) {
    return (
      <FeatureShell active="groups">
        <div className={styles.page}>
          <Link href="/groups" className={styles.backButton}>
            <ArrowLeft size={16} />
            {copy.back}
          </Link>
          <div className={styles.empty}>
            <p>{error || copy.notFound}</p>
          </div>
        </div>
      </FeatureShell>
    );
  }

  const active = membership?.status === "active";
  const isAdmin = membership?.role === "owner" || membership?.role === "admin";
  const isOwner = membership?.role === "owner";
  const activeMembers = members.filter((m) => m.status === "active");
  const pendingMembers = members.filter((m) => m.status === "pending");
  const filteredSidebarGroups = allGroups.filter((g) => {
    const q = groupQuery.trim().toLowerCase();
    return !q || g.name.toLowerCase().includes(q) || g.category.toLowerCase().includes(q);
  });

  const joinPolicyLabel =
    group.joinPolicy === "approval"
      ? copy.approvalJoin
      : group.joinPolicy === "invite_only"
        ? copy.inviteJoin
        : copy.openJoin;

  return (
    <FeatureShell active="groups">
      <div className={styles.page}>
        <div className={styles.roomTopBar}>
          <Link href="/groups" className={styles.backButton}>
            <ArrowLeft size={16} />
            {copy.back}
          </Link>
          {active && (
            <div className={styles.mobileDrawerTabs} role="tablist" aria-label="Group sections">
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === "chat"}
                onClick={() => setMobileTab("chat")}
              >
                {copy.chatTab}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === "about"}
                onClick={() => {
                  setMobileTab("about");
                  setRightTab("about");
                }}
              >
                {copy.aboutTab}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === "members"}
                onClick={() => {
                  setMobileTab("members");
                  setRightTab("members");
                }}
              >
                {copy.membersTab} ({activeMembers.length})
              </button>
            </div>
          )}
        </div>

        <div className={styles.groupWorkspace}>
          {/* Left Quick Switcher Sidebar */}
          <aside className={styles.sidePanel} aria-label={copy.groupsHeading}>
            <div className={styles.sideHead}>
              <h2>
                <Hash size={15} />
                {copy.groupsHeading}
              </h2>
              <Link href="/groups/new" className={styles.sideLink}>
                + {copy.newGroup}
              </Link>
            </div>
            <label className={styles.sideSearch}>
              <Hash size={14} />
              <input
                value={groupQuery}
                onChange={(e) => setGroupQuery(e.target.value)}
                aria-label={copy.searchGroups}
                placeholder={copy.searchGroups}
              />
            </label>
            <div className={styles.groupList}>
              {filteredSidebarGroups.map((item) => (
                <Link
                  key={item.id}
                  href={`/groups/${item.id}`}
                  className={item.id === groupId ? styles.groupListItemActive : styles.groupListItem}
                >
                  <span className={styles.groupTile}>{item.category.slice(0, 3).toUpperCase()}</span>
                  <span className={styles.groupListMeta}>
                    <strong>{item.name}</strong>
                    <small>{item.category}</small>
                  </span>
                </Link>
              ))}
              {!filteredSidebarGroups.length && (
                <Link href={`/groups/${group.id}`} className={styles.groupListItemActive}>
                  <span className={styles.groupTile}>{group.category.slice(0, 3).toUpperCase()}</span>
                  <span className={styles.groupListMeta}>
                    <strong>{group.name}</strong>
                    <small>{group.category}</small>
                  </span>
                </Link>
              )}
            </div>
          </aside>

          {/* Main Chat / Preview Panel */}
          <section className={`${styles.chatMain} ${active ? styles.chatWithMessages : ""} ${active && mobileTab !== "chat" ? styles.sidePanelHiddenMobile : ""}`}>
            <header className={styles.chatHeader}>
              <div className={styles.chatHeaderTop}>
                <div className={styles.chatIdentity}>
                  <span className={styles.chatIdentityBadge}>{group.category.slice(0, 3).toUpperCase()}</span>
                  <div className="min-w-0">
                    <h1 lang={my ? "my" : "en"}>{group.name}</h1>
                    <div className={styles.chatSubline}>
                      <span className={styles.pillTag}>{group.category}</span>
                      <span>
                        <Users size={13} style={{ display: "inline", marginRight: 4 }} />
                        {copy.membersCount(group.memberCount ?? activeMembers.length ?? 1)}
                      </span>
                      {sealedQuery && (
                        <LiveMessages
                          groupId={groupId}
                          query={sealedQuery}
                          onRows={applyLiveRows}
                          liveLabel={copy.live}
                          pausedLabel={copy.paused}
                        />
                      )}
                    </div>
                  </div>
                </div>

                <div className={styles.chatHeaderActions}>
                  <ShareActions title={group.name} />
                  {active && (
                    <button
                      type="button"
                      className={styles.primaryCta}
                      onClick={() =>
                        void fetch(`/api/groups/${groupId}/voice-room`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(profileSelection) })
                          .then(async (response) => {
                            const data = await response.json();
                            if (!response.ok) throw new Error(data.error);
                            router.push(`/rooms/${data.room.id}`);
                          })
                          .catch((actionError) =>
                            setError(
                              actionError instanceof Error ? actionError.message : "Unable to start voice room.",
                            ),
                          )
                      }
                    >
                      <Mic size={16} />
                      <span>{copy.startVoice}</span>
                    </button>
                  )}
                </div>
              </div>

              {error && (
                <p role="alert" className={styles.alert}>
                  {error}
                </p>
              )}
              {notice && (
                <p role="status" className={styles.noticeBanner}>
                  <span>{notice}</span>
                  <button type="button" onClick={() => setNotice("")} aria-label="Dismiss">
                    <X size={15} />
                  </button>
                </p>
              )}
            </header>

            {active ? (
              <>
                <div className={styles.chatStream} aria-live="polite">
                  {hasMore && (
                    <button
                      type="button"
                      className={styles.loadOlderBtn}
                      disabled={loadingOlder}
                      onClick={() => void loadOlder()}
                    >
                      {loadingOlder ? copy.loadingGroup : copy.loadOlder}
                    </button>
                  )}

                  {messages.map((message) => {
                    const isMine = Boolean(message.isMine || (currentUserId && message.senderId === currentUserId));
                    const sender = senderDisplay(message);
                    const parentMessage = message.replyToId ? messageById.get(message.replyToId) : undefined;
                    const counts = reactionCounts[message.id] ?? {};
                    const mine = myReactions[message.id] ?? [];
                    const activeEmojis = Object.entries(counts).filter(([, count]) => count > 0);
                    const canDelete = isMine || isAdmin;

                    return (
                      <article key={message.id} className={isMine ? styles.msgRowMine : styles.msgRow}>
                        <span className={styles.msgAvatar} aria-hidden="true">
                          {sender.slice(0, 1).toUpperCase()}
                        </span>
                        <div className={isMine ? styles.msgBubbleMine : styles.msgBubble}>
                          <div className={styles.msgHeader}>
                            <strong>{sender}</strong>
                            <time dateTime={message.createdAt}>
                              {new Date(message.createdAt).toLocaleTimeString(my ? "my-MM" : "en-US", {
                                hour: "numeric",
                                minute: "2-digit",
                              })}
                            </time>
                          </div>

                          {parentMessage && (
                            <div className={styles.replyQuote}>
                              <strong>{senderDisplay(parentMessage)}</strong>
                              <span>{parentMessage.body || "📷 Image"}</span>
                            </div>
                          )}

                          {message.messageType === "image" && message.imageKey ? (
                            imageUrls[message.imageKey] ? (
                              <Image
                                src={imageUrls[message.imageKey]}
                                alt="Group attachment"
                                width={640}
                                height={480}
                                unoptimized
                                className={styles.msgImage}
                              />
                            ) : (
                              <p className={styles.msgText}>🖼️ Loading image…</p>
                            )
                          ) : null}

                          {message.body && <p className={styles.msgText}>{message.body}</p>}

                          <div className={styles.msgToolbar}>
                            {activeEmojis.map(([emoji, count]) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => void toggleReaction(message.id, emoji)}
                                className={mine.includes(emoji) ? styles.reactionChipActive : styles.reactionChip}
                              >
                                {emoji} {count}
                              </button>
                            ))}

                            <button
                              type="button"
                              className={styles.msgActionBtn}
                              aria-label={copy.react}
                              onClick={() => setOpenPickerId(openPickerId === message.id ? null : message.id)}
                            >
                              <SmilePlus size={13} />
                            </button>

                            <button
                              type="button"
                              className={styles.msgActionBtn}
                              onClick={() => setReplyTo(message)}
                            >
                              <Reply size={13} />
                              <span>{copy.reply}</span>
                            </button>

                            {canDelete && (
                              <button
                                type="button"
                                className={styles.msgActionBtn}
                                aria-label={copy.deleteMsg}
                                onClick={() => void deleteMessage(message.id)}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>

                          {openPickerId === message.id && (
                            <div className={styles.emojiPickerRow} role="group" aria-label="Reactions">
                              {REACTION_EMOJIS.map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => void toggleReaction(message.id, emoji)}
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}

                  {!messages.length && <p className={styles.quiet}>{copy.emptyChat}</p>}
                  <div ref={chatBottomRef} />
                </div>

                <div className={styles.composerWrap}>
                  <div className={styles.composerBanner}><ProfileSwitcher value={profileSelection} onChange={setProfileSelection} label={my ? "အဖြစ် ပို့မည်" : "Posting as"} /></div>
                  {replyTo && (
                    <div className={styles.composerBanner}>
                      <span>
                        <Reply size={14} style={{ display: "inline", marginRight: 6 }} />
                        <strong>{copy.replyingTo} {senderDisplay(replyTo)}:</strong>{" "}
                        {(replyTo.body || "📷 Image").slice(0, 70)}
                      </span>
                      <button type="button" onClick={() => setReplyTo(null)} aria-label="Cancel reply">
                        <X size={15} />
                      </button>
                    </div>
                  )}

                  {selectedFile && previewFileUrl && (
                    <div className={styles.composerBanner}>
                      <span className="flex items-center gap-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={previewFileUrl} alt="" className={styles.composerThumb} />
                        <span>{selectedFile.name}</span>
                      </span>
                      <button type="button" onClick={() => setSelectedFile(null)} aria-label="Remove attachment">
                        <X size={15} />
                      </button>
                    </div>
                  )}

                  <form onSubmit={send} className={styles.composerForm}>
                    <label className={styles.attachBtn} title={copy.attachImage}>
                      <Paperclip size={18} />
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        aria-label={copy.attachImage}
                        onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
                      />
                    </label>
                    <textarea
                      value={body}
                      onChange={(event) => setBody(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey) {
                          event.preventDefault();
                          event.currentTarget.form?.requestSubmit();
                        }
                      }}
                      rows={1}
                      maxLength={2000}
                      placeholder={copy.writePlaceholder}
                      aria-label={copy.writePlaceholder}
                    />
                    <button
                      type="submit"
                      disabled={busy || (!body.trim() && !selectedFile)}
                      className={styles.sendBtn}
                      aria-label={copy.send}
                      title={copy.send}
                    >
                      <Send size={17} />
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className={styles.groupPreview}>
                <div className={styles.previewBanner}>
                  <span className={styles.pillTag} style={{ width: "max-content" }}>
                    {group.visibility === "private" ? copy.privateGroup : copy.publicGroup} · {joinPolicyLabel}
                  </span>
                  <h2>{copy.previewHeading}</h2>
                  <p>{group.description || copy.previewDesc}</p>
                </div>
                {group.rules && (
                  <div className={styles.rulesBox}>
                    <h3>{copy.rulesTitle}</h3>
                    <p>{group.rules}</p>
                  </div>
                )}
                {group.joinPolicy === "invite_only" && membership?.status !== "invited" ? (
                  <p className={styles.note}>
                    <LockKeyhole size={17} />
                    <span>{copy.inviteOnlyNotice}</span>
                  </p>
                ) : (
                  <div>
                    <button
                      type="button"
                      disabled={busy || membership?.status === "pending"}
                      onClick={() => void join()}
                      className={styles.primaryCta}
                    >
                      <UserCheck size={17} />
                      <span>
                        {membership?.status === "pending"
                          ? copy.requestPending
                          : group.joinPolicy === "approval"
                            ? copy.requestJoin
                            : copy.joinGroup}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Right Info & Members Panel */}
          <aside
            className={`${styles.sidePanel} ${active && mobileTab === "chat" ? styles.sidePanelHiddenMobile : ""}`}
            aria-label={copy.aboutTab}
          >
            {active && (
              <div className={styles.infoTabs} role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === "about"}
                  onClick={() => setRightTab("about")}
                >
                  {copy.aboutTab}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === "members"}
                  onClick={() => setRightTab("members")}
                >
                  {copy.membersTab} ({activeMembers.length})
                </button>
              </div>
            )}

            {(!active || rightTab === "about") && (
              <div className={styles.infoSection}>
                <div className={styles.sideHead}>
                  <h2>
                    <Info size={15} />
                    {copy.aboutTab}
                  </h2>
                  {isAdmin && !editingGroup && (
                    <button
                      type="button"
                      className={styles.smallBtn}
                      onClick={() => setEditingGroup(true)}
                    >
                      <Edit3 size={12} style={{ display: "inline", marginRight: 4 }} />
                      {copy.editGroup}
                    </button>
                  )}
                </div>

                {editingGroup ? (
                  <form onSubmit={saveGroupInfo} className={styles.formFields}>
                    <label className={styles.field}>
                      <span>Name</span>
                      <input value={editName} onChange={(e) => setEditName(e.target.value)} required minLength={2} maxLength={80} />
                    </label>
                    <label className={styles.field}>
                      <span>Description</span>
                      <textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} rows={3} maxLength={500} />
                    </label>
                    <label className={styles.field}>
                      <span>{copy.rulesTitle}</span>
                      <textarea value={editRules} onChange={(e) => setEditRules(e.target.value)} rows={3} maxLength={2000} />
                    </label>
                    <div className={styles.smallActionRow}>
                      <button type="submit" disabled={busy} className={styles.primaryCta}>
                        {copy.save}
                      </button>
                      <button type="button" className={styles.secondaryCta} onClick={() => setEditingGroup(false)}>
                        {copy.cancel}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <p style={{ margin: 0 }}>{group.description || copy.previewDesc}</p>
                    <div className={styles.infoRow}>
                      {group.visibility === "private" ? <LockKeyhole size={15} /> : <Globe size={15} />}
                      <span>{group.visibility === "private" ? copy.privateGroup : copy.publicGroup}</span>
                    </div>
                    <div className={styles.infoRow}>
                      <Shield size={15} />
                      <span>{joinPolicyLabel}</span>
                    </div>
                    <div className={styles.infoRow}>
                      <Users size={15} />
                      <span>{copy.membersCount(group.memberCount ?? activeMembers.length ?? 1)}</span>
                    </div>
                    <div className={styles.infoRow}>
                      <MessageCircle size={15} />
                      <span>{messages.length} messages</span>
                    </div>
                    {group.rules && (
                      <div className={styles.rulesBox}>
                        <h3>{copy.rulesTitle}</h3>
                        <p>{group.rules}</p>
                      </div>
                    )}
                    {active && !isOwner && (
                      <button type="button" disabled={busy} onClick={() => void leave()} className={styles.smallBtnDanger}>
                        {copy.leaveGroup}
                      </button>
                    )}
                    {isOwner && (
                      <button type="button" disabled={busy} onClick={() => void deleteCurrentGroup()} className={styles.smallBtnDanger}>
                        {copy.deleteGroup}
                      </button>
                    )}
                  </>
                )}
              </div>
            )}

            {active && rightTab === "members" && (
              <div className={styles.infoSection}>
                {isAdmin && pendingMembers.length > 0 && (
                  <div className={styles.memberList}>
                    <strong style={{ color: "var(--ink)", fontSize: 12 }}>
                      {copy.pendingRequests} ({pendingMembers.length})
                    </strong>
                    {pendingMembers.map((member) => (
                      <div key={member.id} className={styles.memberRow}>
                        <span className={styles.memberIdentity}>
                          <span className={styles.miniAvatar}>
                            {(member.displayName || "M").slice(0, 1).toUpperCase()}
                          </span>
                          <strong>{member.displayName || `Member ${member.userId.slice(0, 6)}`}</strong>
                        </span>
                        <div className={styles.smallActionRow}>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void manageMember(member.id, "approve")}
                            className={styles.smallBtn}
                          >
                            <Check size={12} /> {copy.approve}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void manageMember(member.id, "reject")}
                            className={styles.smallBtnDanger}
                          >
                            {copy.reject}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className={styles.memberList}>
                  <strong style={{ color: "var(--ink)", fontSize: 12 }}>
                    {copy.activeMembers} ({activeMembers.length})
                  </strong>
                  {activeMembers.map((member) => {
                    const label =
                      member.userId === currentUserId
                        ? `${member.displayName || copy.you} (${copy.you})`
                        : member.displayName || `Member ${member.userId.slice(0, 6)}`;
                    const roleText =
                      member.role === "owner"
                        ? copy.ownerBadge
                        : member.role === "admin"
                          ? copy.adminBadge
                          : copy.memberBadge;

                    return (
                      <div key={member.id} className={styles.memberRow}>
                        <span className={styles.memberIdentity}>
                          <span className={styles.miniAvatar}>
                            {(member.displayName || "M").slice(0, 1).toUpperCase()}
                          </span>
                          <span className="min-w-0">
                            <strong>{label}</strong>
                            <small>{roleText}</small>
                          </span>
                        </span>
                        {isOwner && member.role !== "owner" && (
                          <div className={styles.smallActionRow}>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void manageMember(member.id, member.role === "admin" ? "demote" : "promote")
                              }
                              className={styles.smallBtn}
                            >
                              {member.role === "admin" ? copy.removeAdmin : copy.makeAdmin}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void manageMember(member.id, "remove")}
                              className={styles.smallBtnDanger}
                            >
                              {copy.removeMember}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </FeatureShell>
  );
}
