"use client";

import Image from "next/image";
import { useCallback, useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { Bell, BriefcaseBusiness, Check, CheckCircle2, GraduationCap, MessageCircle, MoreHorizontal, Search, Send, ShieldAlert, ShieldBan, Users, X } from "lucide-react";
import { academyStorageKey, getAcademySnapshot, getServerAcademySnapshot, parseEnrollments, subscribeAcademy } from "../academy/academy-storage";
import { burmese } from "../copy";
import { useLanguage } from "../shared";
import { getProfileSnapshot, getServerProfileSnapshot, parseProfile, profileKey, subscribeProfile } from "../profile/profile-storage";
import { getCurrentMember, demoMembers, type Member } from "./member-data";
import { connectionsKey, getConnectionsSnapshot, getServerConnectionsSnapshot, parseConnections, saveConnections, subscribeConnections, type ConnectionsData } from "./connections-storage";
import styles from "./opportunities.module.css";

type Props = { userId?: string; initialName: string };
type View = "discover" | "connections";

export default function OpportunitiesHome({ userId, initialName }: Props) {
  const t = useLanguage();
  const my = t === burmese;
  const [view, setView] = useState<View>("discover");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("demo-nandar-hlaing");
  const [profileViewId, setProfileViewId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const key = connectionsKey(userId);
  const profileStoreKey = profileKey(userId);
  const learningStoreKey = academyStorageKey(userId);

  const profileSub = useCallback((listener: () => void) => subscribeProfile(listener), []);
  const profileSnap = useCallback(() => getProfileSnapshot(profileStoreKey), [profileStoreKey]);
  const profileData = useSyncExternalStore(profileSub, profileSnap, getServerProfileSnapshot);
  const profile = useMemo(() => parseProfile(profileData), [profileData]);
  const academySub = useCallback((listener: () => void) => subscribeAcademy(listener), []);
  const academySnap = useCallback(() => getAcademySnapshot(learningStoreKey), [learningStoreKey]);
  const academyData = useSyncExternalStore(academySub, academySnap, getServerAcademySnapshot);
  const enrollments = useMemo(() => parseEnrollments(academyData), [academyData]);
  const connectionSub = useCallback((listener: () => void) => subscribeConnections(listener), []);
  const connectionSnap = useCallback(() => getConnectionsSnapshot(key), [key]);
  const connectionData = useSyncExternalStore(connectionSub, connectionSnap, getServerConnectionsSnapshot);
  const connections = useMemo(() => parseConnections(connectionData), [connectionData]);
  const self = useMemo(() => getCurrentMember(profile, enrollments, userId, initialName, my), [profile, enrollments, userId, initialName, my]);

  const members = useMemo(() => [...demoMembers, ...(self ? [self] : [])], [self]);
  const memberById = useMemo(() => new Map(members.map(member => [member.id, member])), [members]);
  const incoming = Object.entries(connections.states).filter(([, status]) => status === "incoming").map(([id]) => memberById.get(id)).filter((item): item is Member => Boolean(item));
  const connected = Object.entries(connections.states).filter(([, status]) => status === "connected").map(([id]) => memberById.get(id)).filter((item): item is Member => Boolean(item));
  const selectedMember = memberById.get(selectedId) ?? connected[0];

  const copy = my ? {
    title: "အခွင့်အလမ်းများ", tagline: "အချင်းချင်း ချိတ်ဆက်ပြီး အတူတကွ တိုးတက်ကြပါစို့။", discover: "အဖွဲ့ဝင်များ ရှာရန်", connections: "ကျွန်ုပ်၏ ချိတ်ဆက်မှုများ", search: "အမည် သို့မဟုတ် ကျွမ်းကျင်မှုဖြင့် ရှာရန်...", open: "အတူပူးပေါင်းရန် အသင့်ရှိသည်", unavailable: "ပူးပေါင်းမှု မရနိုင်သေးပါ", courses: "ပြီးဆုံးသင်တန်း", viewProfile: "ပရိုဖိုင်ကြည့်ရန်", connect: "ချိတ်ဆက်ရန်", pending: "တုံ့ပြန်ရန် စောင့်နေသည်", cancel: "တောင်းဆိုမှု ပယ်ဖျက်ရန်", accept: "လက်ခံရန်", decline: "ငြင်းပယ်ရန်", message: "မက်ဆေ့ချ်", requests: "ဝင်လာသော တောင်းဆိုမှုများ", members: "ချိတ်ဆက်ထားသူများ", conversations: "စကားပြောခန်းများ", emptyRequests: "ဝင်လာသော တောင်းဆိုမှု မရှိသေးပါ။", emptyConnections: "လက်ခံထားသော ချိတ်ဆက်မှု မရှိသေးပါ။", chooseConversation: "စကားပြောရန် အဖွဲ့ဝင်တစ်ဦးကို ရွေးပါ။", connected: "ချိတ်ဆက်ပြီး", simulated: "သရုပ်ပြမုဒ် · မက်ဆေ့ချ်များကို ဤစက်တွင်သာ သိမ်းဆည်းထားသည်။", input: "မက်ဆေ့ချ်ရေးပါ...", send: "ပို့ရန်", block: "ပိတ်ဆို့ရန်", report: "တိုင်ကြားရန်", reported: "တိုင်ကြားပြီးပါပြီ", blocked: "ပိတ်ဆို့ထားသည်", sent: "ချိတ်ဆက်ရန် တောင်းဆိုမှု ပို့ပြီးပါပြီ။", canceled: "တောင်းဆိုမှုကို ပယ်ဖျက်ပြီးပါပြီ။", requestAccepted: "ချိတ်ဆက်မှုကို လက်ခံပြီးပါပြီ။", requestDeclined: "တောင်းဆိုမှုကို ငြင်းပယ်ပြီးပါပြီ။", noMatches: "ကိုက်ညီသော အဖွဲ့ဝင် မတွေ့ပါ။", demo: "နမူနာအဖွဲ့ဝင်", anonymous: "အမည်မဖော်လိုသော အဖွဲ့ဝင်", privateProfile: "ကိုယ်ရေးအချက်အလက်ကို မျှဝေရန် ရွေးချယ်ထားခြင်း မရှိပါ။", skillTitle: "သင်ယူရရှိထားသော ကျွမ်းကျင်မှုများ", confirmBlock: "အဖွဲ့ဝင်ကို ပိတ်ဆို့လိုပါသလား။", request: "ချိတ်ဆက်ရန် တောင်းဆိုမှု", back: "စကားပြောခန်းသို့ ပြန်ရန်", reportSent: "တိုင်ကြားမှုကို ဤသရုပ်ပြစက်တွင် မှတ်သားထားပါသည်။", close: "ပိတ်ရန်", profileDetails: "အဖွဲ့ဝင်အချက်အလက်", privacyNote: "သင့် Profile တွင် ရွေးချယ်ထားသော ကိုယ်ရေးအချက်အလက် ခွင့်ပြုချက်များကို အသုံးပြုထားသည်။",
  } : {
    title: "Opportunities", tagline: "Meet other members and build meaningful connections.", discover: "Discover Members", connections: "My Connections", search: "Search by name or skill...", open: "Open to collaborate", unavailable: "Not available for collaboration", courses: "courses completed", viewProfile: "View Profile", connect: "Connect", pending: "Pending", cancel: "Cancel request", accept: "Accept", decline: "Decline", message: "Message", requests: "Incoming Requests", members: "Connected Members", conversations: "Conversations", emptyRequests: "No incoming requests right now.", emptyConnections: "You have no accepted connections yet.", chooseConversation: "Choose a member to open a conversation.", connected: "Connected", simulated: "Demo mode · messages are simulated and saved on this device.", input: "Write a message...", send: "Send", block: "Block", report: "Report", reported: "Reported", blocked: "Blocked", sent: "Connection request sent.", canceled: "Request canceled.", requestAccepted: "Connection accepted.", requestDeclined: "Request declined.", noMatches: "No members match your search.", demo: "Demo member", anonymous: "Private member", privateProfile: "No profile details have been selected for sharing.", skillTitle: "Skills Acquired from Academy", confirmBlock: "Block this member?", request: "Connection request", back: "Back to conversations", reportSent: "Report saved in this demo only.", close: "Close", profileDetails: "Member profile", privacyNote: "Your Profile's sharing preferences control what is shown.",
  };

  const visibleMembers = members.filter(member => {
    if (connections.states[member.id] === "blocked") return false;
    const term = query.trim().toLocaleLowerCase();
    return !term || member.name.toLocaleLowerCase().includes(term) || member.title.toLocaleLowerCase().includes(term) || member.skills.some(skill => skill.toLocaleLowerCase().includes(term));
  });

  function updateConnections(next: ConnectionsData) { saveConnections(key, next); }
  function connect(member: Member) {
    if (member.isSelf || member.id === (userId || "demo-current-user")) return;
    const status = connections.states[member.id];
    if (status === "incoming") {
      updateConnections({ ...connections, states: { ...connections.states, [member.id]: "connected" } });
      setSelectedId(member.id); setView("connections"); setNotice(copy.requestAccepted);
    } else if (status === "pending") {
      const states = { ...connections.states }; delete states[member.id];
      updateConnections({ ...connections, states }); setNotice(copy.canceled);
    } else if (status === "connected") {
      setSelectedId(member.id); setView("connections");
    } else if (status !== "blocked") {
      updateConnections({ ...connections, states: { ...connections.states, [member.id]: "pending" } }); setNotice(copy.sent);
    }
  }
  function requestAction(memberId: string, accept: boolean) {
    updateConnections({ ...connections, states: { ...connections.states, [memberId]: accept ? "connected" : "declined" } });
    if (accept) setSelectedId(memberId);
    setNotice(accept ? copy.requestAccepted : copy.requestDeclined);
  }
  function blockMember(memberId: string) {
    if (typeof window !== "undefined" && !window.confirm(copy.confirmBlock)) return;
    const states = { ...connections.states, [memberId]: "blocked" as const };
    setMessage(""); updateConnections({ ...connections, states });
    const nextSelected = connected.find(member => member.id !== memberId)?.id;
    if (selectedId === memberId) setSelectedId(nextSelected ?? "");
  }
  function reportMember(memberId: string) {
    if (connections.reported.includes(memberId)) return;
    updateConnections({ ...connections, reported: [...connections.reported, memberId] });
    setNotice(copy.reportSent);
  }
  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = message.trim();
    if (!body || !selectedMember || connections.states[selectedMember.id] !== "connected") return;
    const entry = { id: crypto.randomUUID(), body, sentAt: new Date().toISOString(), from: "me" as const };
    updateConnections({ ...connections, messages: { ...connections.messages, [selectedMember.id]: [...(connections.messages[selectedMember.id] ?? []), entry] } });
    setMessage("");
  }

  return <section className={styles.opportunities}>
    <div className={styles.header}><div><span className={styles.eyebrow}><BriefcaseBusiness size={15} />{my ? "အလုပ်အကိုင်နှင့် ပူးပေါင်းမှု" : "WORK & COLLABORATION"}</span><h1>{copy.title}</h1><p>{copy.tagline}</p></div><span className={styles.headerArt}><Users size={26} /></span></div>
    <div className={styles.tabs} role="tablist" aria-label={copy.title}>
      <button role="tab" aria-selected={view === "discover"} className={view === "discover" ? styles.activeTab : styles.tab} onClick={() => setView("discover")}><Search size={16} />{copy.discover}</button>
      <button role="tab" aria-selected={view === "connections"} className={view === "connections" ? styles.activeTab : styles.tab} onClick={() => setView("connections")}><MessageCircle size={16} />{copy.connections}{incoming.length ? <span className={styles.countBadge}>{incoming.length}</span> : null}</button>
    </div>
    {notice && <p className={styles.notice} role="status">{notice}<button aria-label={my ? "ပိတ်ရန်" : "Dismiss"} onClick={() => setNotice("")}>×</button></p>}
    {view === "discover" ? <section className={styles.discover}>
      <div className={styles.discoverHeading}><div><h2>{copy.discover}</h2><p>{my ? "ပူးပေါင်းလုပ်ဆောင်လိုသူများနှင့် တွေ့ဆုံပါ။" : "Find people to learn, work, and grow with."}</p></div><span className={styles.countBadge}>{visibleMembers.length}</span></div>
      <label className={styles.searchBox}><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={copy.search} aria-label={copy.search} /></label>
      {visibleMembers.length ? <div className={styles.memberGrid}>{visibleMembers.map(member => <MemberCard key={member.id} member={member} my={my} copy={copy} status={connections.states[member.id]} reported={connections.reported.includes(member.id)} onConnect={() => connect(member)} onView={() => setProfileViewId(member.id)} />)}</div> : <div className={styles.emptyDiscover}><span><Users size={23} /></span><p>{copy.noMatches}</p></div>}
      {self && <p className={styles.privateNote}><ShieldBan size={14} />{copy.privacyNote}</p>}
    </section> : <section className={styles.messaging}>
      <aside className={styles.messageSidebar}>
        <div className={styles.demoBanner}><MessageCircle size={15} /><span>{copy.simulated}</span></div>
        <section className={styles.listSection}><h3><Bell size={15} />{copy.requests}<span>{incoming.length}</span></h3>{incoming.length ? incoming.map(member => <div className={styles.requestRow} key={member.id}><Avatar member={member} /><div className={styles.rowIdentity}><strong>{displayName(member, my, copy)}</strong><small>{localizedTitle(member, my)}</small></div><div className={styles.requestActions}><button aria-label={`${copy.accept} ${member.name}`} onClick={() => requestAction(member.id, true)}><Check size={15} /></button><button aria-label={`${copy.decline} ${member.name}`} onClick={() => requestAction(member.id, false)}>×</button></div></div>) : <p className={styles.emptySmall}>{copy.emptyRequests}</p>}</section>
        <section className={styles.listSection}><h3><Users size={15} />{copy.members}<span>{connected.length}</span></h3>{connected.length ? connected.map(member => <button key={member.id} className={selectedMember?.id === member.id ? styles.selectedConversation : styles.conversationItem} onClick={() => setSelectedId(member.id)}><Avatar member={member} /><span className={styles.rowIdentity}><strong>{displayName(member, my, copy)}</strong><small>{connections.messages[member.id]?.at(-1)?.body ?? copy.connected}</small></span><i /></button>) : <p className={styles.emptySmall}>{copy.emptyConnections}</p>}</section>
      </aside>
      <section className={styles.chatPanel}>
        {selectedMember && connections.states[selectedMember.id] === "connected" ? <>
          <header className={styles.chatHeader}><Avatar member={selectedMember} /><div><strong>{displayName(selectedMember, my, copy)}</strong><span><i />{copy.connected}</span></div><div className={styles.chatTools}><button title={copy.block} aria-label={copy.block} onClick={() => blockMember(selectedMember.id)}><ShieldBan size={17} /></button><button title={copy.report} aria-label={copy.report} disabled={connections.reported.includes(selectedMember.id)} onClick={() => reportMember(selectedMember.id)}><ShieldAlert size={17} /></button></div></header>
          <div className={styles.chatMessages} aria-live="polite">{(connections.messages[selectedMember.id] ?? []).map(entry => <article key={entry.id} className={entry.from === "me" ? styles.myMessage : styles.theirMessage}><p>{entry.body}</p><time dateTime={entry.sentAt}>{formatTime(entry.sentAt, my)}</time></article>)}</div>
          <form className={styles.messageForm} onSubmit={sendMessage}><input value={message} onChange={event => setMessage(event.target.value)} placeholder={copy.input} aria-label={copy.input} maxLength={1000} /><button className={styles.primaryButton} type="submit" disabled={!message.trim()}><Send size={16} />{copy.send}</button></form>
        </> : <div className={styles.chatEmpty}><MessageCircle size={29} /><p>{copy.chooseConversation}</p></div>}
      </section>
    </section>}
    {profileViewId && memberById.has(profileViewId) ? <MemberProfileDialog member={memberById.get(profileViewId)!} my={my} copy={copy} status={connections.states[profileViewId]} onClose={() => setProfileViewId(null)} onConnect={() => { connect(memberById.get(profileViewId)!); setProfileViewId(null); }} /> : null}
  </section>;
}

function MemberCard({ member, my, copy, status, reported, onConnect, onView }: { member: Member; my: boolean; copy: Record<string, string>; status?: string; reported: boolean; onConnect: () => void; onView: () => void }) {
  const self = Boolean(member.isSelf);
  const buttonText = self ? (my ? "သင်" : "You") : status === "incoming" ? copy.accept : status === "pending" ? copy.pending : status === "connected" ? copy.message : status === "blocked" ? copy.blocked : copy.connect;
  const disabled = self || status === "blocked" || (status === "connected" && reported);
  return <article className={styles.memberCard}>
    <div className={styles.memberTop}><Avatar member={member} /><span className={member.available ? styles.openBadge : styles.closedBadge}><i />{member.available ? copy.open : copy.unavailable}</span></div>
    <h3>{displayName(member, my, copy)}</h3><p className={styles.memberTitle}>{localizedTitle(member, my)}</p><p className={styles.memberBio}>{localizedBio(member, my) || copy.privateProfile}</p>
    <div className={styles.memberSkills} aria-label={copy.skillTitle}>{member.skills.slice(0, 4).map((skill, index) => <span key={`${skill}-${index}`}>{member.isDemo ? <>{my ? getDemoSkillMy(member, index) : skill}</> : <><GraduationCap size={12} />{skill}</>}</span>)}{member.skills.length > 4 && <small>+{member.skills.length - 4}</small>}</div>
    <div className={styles.memberFooter}><span><CheckCircle2 size={14} />{member.completedCourses} {copy.courses}</span>{member.isDemo && <small>{copy.demo}</small>}</div>
    <div className={styles.cardActions}><button className={styles.secondaryButton} onClick={onView}>{copy.viewProfile}</button><button aria-label={status === "pending" ? copy.cancel : buttonText} title={status === "pending" ? copy.cancel : undefined} className={status === "connected" ? styles.connectedButton : status === "pending" ? styles.pendingButton : styles.primaryButton} onClick={onConnect} disabled={disabled}>{status === "connected" ? <MessageCircle size={15} /> : status === "pending" ? <MoreHorizontal size={15} /> : status === "incoming" ? <Check size={15} /> : <Users size={15} />}{buttonText}</button></div>
  </article>;
}

function MemberProfileDialog({ member, my, copy, status, onClose, onConnect }: { member: Member; my: boolean; copy: Record<string, string>; status?: string; onClose: () => void; onConnect: () => void }) {
  return <div className={styles.dialogBackdrop} role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><section className={styles.profileDialog} role="dialog" aria-modal="true" aria-labelledby="member-dialog-title"><button className={styles.closeDialog} aria-label={copy.close} onClick={onClose}><X size={18} /></button><Avatar member={member} /><p className={styles.eyebrow}>{copy.profileDetails}</p><h2 id="member-dialog-title">{displayName(member, my, copy)}</h2>{localizedTitle(member, my) && <p className={styles.memberTitle}>{localizedTitle(member, my)}</p>}<p className={styles.dialogBio}>{localizedBio(member, my) || copy.privateProfile}</p><div className={styles.memberSkills}>{member.skills.map((skill, index) => <span key={`${skill}-${index}`}>{member.isDemo ? <>{my ? getDemoSkillMy(member, index) : skill}</> : <><GraduationCap size={12} />{skill}</>}</span>)}</div><p className={styles.dialogCourses}><CheckCircle2 size={15} />{member.completedCourses} {copy.courses}</p><button className={status === "connected" ? styles.connectedButton : status === "pending" ? styles.pendingButton : styles.primaryButton} aria-label={status === "pending" ? copy.cancel : undefined} onClick={onConnect} disabled={member.isSelf || status === "blocked"}>{status === "connected" ? copy.message : status === "pending" ? copy.pending : status === "incoming" ? copy.accept : copy.connect}</button></section></div>;
}

function Avatar({ member }: { member: Member }) {
  const [failed, setFailed] = useState(false);
  const initials = member.name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase() || "?";
  return <span className={styles.avatar}>{member.avatar && !failed ? <Image src={member.avatar} alt={member.name} fill sizes="58px" unoptimized onError={() => setFailed(true)} /> : <span>{initials}</span>}</span>;
}

function displayName(member: Member, my: boolean, copy: Record<string, string>) { return member.isSelf && (!member.name || member.name === "Private member") ? copy.anonymous : member.name; }
function localizedTitle(member: Member, my: boolean) { return my && member.isDemo ? member.titleMy ?? member.title : member.title; }
function localizedBio(member: Member, my: boolean) { return my && member.isDemo ? member.bioMy ?? member.bio : member.bio; }
function getDemoSkillMy(member: Member, index: number) { return member.skillsMy?.[index] ?? member.skills[index]; }
function formatTime(value: string, my: boolean) { try { return new Date(value).toLocaleString(my ? "my-MM" : "en-US", { dateStyle: "medium", timeStyle: "short" }); } catch { return value; } }
