"use client";
import { useEffect, useRef, useState, type PointerEvent, type KeyboardEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLanguage } from "../shared";
import { burmese } from "../copy";
import BestieRobot, { type RobotMood } from "./bestie-robot";
import type { Message } from "@/lib/bestie/core";
import { demoReply } from "../../../../public/offline/bestie-demo.js";
import styles from "./bestie.module.css";
type ChatMessage = Message & { time?: string };
type History = { id: string; title: string };
type Memory = { id: string; content: string };
type Pref = {
  preferredName: string;
  preferredLanguage: string;
  companionEnabled: boolean;
  memoryEnabled: boolean;
};
const initialPref: Pref = {
  preferredName: "",
  preferredLanguage: "auto",
  companionEnabled: true,
  memoryEnabled: false,
};
const prompts = [
  ["💬 Let's just talk.", "💬 စကားလေးပြောကြမယ်။"],
  ["💙 I need someone to listen.", "💙 ရင်ဖွင့်ချင်တယ်။"],
  ["🌱 Help me discover my strengths.", "🌱 အားသာချက်တွေ ရှာပေးပါ။"],
  ["📚 What should I learn next?", "📚 ဘာဆက်သင်ရမလဲ။"],
  ["💼 Help me plan my career.", "💼 အလုပ်အကိုင် စီစဉ်ချင်တယ်။"],
  ["💡 I have a business idea.", "💡 စီးပွားရေး အကြံတစ်ခုရှိတယ်။"],
  ["🧶 Help me sell my handmade products.", "🧶 လက်မှုပစ္စည်း ရောင်းချင်တယ်။"],
  ["✨ Give me some motivation.", "✨ အားပေးစကားလေး ပြောပါ။"],
  ["🎯 Help me set a goal.", "🎯 ရည်မှန်းချက် ချမှတ်ချင်တယ်။"],
  ["🌸 I'm having a difficult day.", "🌸 ဒီနေ့ စိတ်ပင်ပန်းနေတယ်။"],
];
const greetings = [
  ["Hey bestie! How’s your day going? 💙", "ဟေး! ဒီနေ့ ဘယ်လိုနေလဲ။ 💙"],
  ["Wanna learn something new today?", "ဒီနေ့ ဘာအသစ်လေး သင်ယူကြမလဲ။"],
  ["Got something on your mind?", "ရင်ဖွင့်စရာရှိရင် ပြောလို့ရတယ်နော်။"],
];
const stamp = () => new Date().toISOString();
export default function BestieWidget() {
  const pathname = usePathname();
  if (pathname.startsWith("/auth")) return null;
  return <BestieChat key={pathname} pathname={pathname} />;
}
function BestieChat({ pathname }: { pathname: string }) {
  const router = useRouter(),
    locale = useLanguage();
  const [open, setOpen] = useState(false),
    [view, setView] = useState<"chat" | "history" | "settings">("chat"),
    [messages, setMessages] = useState<ChatMessage[]>([]),
    [input, setInput] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [mode, setMode] = useState<"demo" | "live" | "offline">("demo"),
    [signed, setSigned] = useState(false),
    [configured, setConfigured] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [convo, setConvo] = useState<string | null>(null),
    [history, setHistory] = useState<History[]>([]),
    [memories, setMemories] = useState<Memory[]>([]),
    [pref, setPref] = useState<Pref>(initialPref),
    [save, setSave] = useState(false),
    [personalize, setPersonalize] = useState(false),
    [memoryNote, setMemoryNote] = useState("");
  const [mood, setMood] = useState<RobotMood>("idle"),
    [hearts, setHearts] = useState(0),
    [eyes, setEyes] = useState<[number, number]>([0, 0]),
    [greeting, setGreeting] = useState(-1),
    [greetEnabled, setGreetEnabled] = useState(true),
    [position, setPosition] = useState<{ x: number; y: number } | null>(null),
    [hidden, setHidden] = useState(false);
  const sessionRef = useRef<string | null>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null),
    robot = useRef<HTMLButtonElement>(null),
    bottom = useRef<HTMLDivElement>(null),
    field = useRef<HTMLTextAreaElement>(null),
    abort = useRef<AbortController | null>(null),
    idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const my = pref.preferredLanguage === "my" || (pref.preferredLanguage === "auto" && locale === burmese);
  function tr(en: string, mm: string) {
    return my ? mm : en;
  }
  function apply(data: {
    conversations?: History[];
    memories?: Memory[];
    preferences?: Pref | null;
    guest?: boolean;
  }) {
    if (data.conversations) setHistory(data.conversations);
    if (data.memories) setMemories(data.memories);
    if (data.preferences) setPref(data.preferences);
    setSigned(!data.guest);
  }
  async function refresh() {
    try {
      const r = await fetch("/api/bestie/history", { cache: "no-store" });
      if (r.ok) apply(await r.json());
    } catch {}
  }
  async function update(body: object) {
    try {
      const r = await fetch("/api/bestie/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      apply(d);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save settings.");
      return false;
    }
  }
  useEffect(() => {
    let alive = true;
    void fetch("/api/bestie/chat")
      .then((r) => r.json())
      .then((d) => {
        if (alive) setConfigured(!!d.configured);
      })
      .catch(() => {});
    void fetch("/api/bestie/history")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d) {
          const identity = d.userId || "guest";
          if (sessionRef.current !== null && sessionRef.current !== identity) {
            setMessages([]);
            setConvo(null);
            setSave(false);
            setPersonalize(false);
          }
          sessionRef.current = identity;
          setHistory(d.conversations || []);
          setMemories(d.memories || []);
          setPref(d.preferences || initialPref);
          setSigned(!d.guest);
          setStorageReady(!d.guest && d.storageReady !== false);
        }
      })
      .catch(() => {});
    const restore = setTimeout(() => {
      try {
        const p = JSON.parse(localStorage.getItem("bestie-position") || "null");
        if (p && Number.isFinite(p.x) && Number.isFinite(p.y))
          setPosition({
            x: Math.max(0, Math.min(p.x, innerWidth - 140)),
            y: Math.max(0, Math.min(p.y, innerHeight - 145)),
          });
        setGreetEnabled(localStorage.getItem("bestie-greetings") !== "off");
        setHidden(localStorage.getItem("bestie-hidden") === "yes");
      } catch {}
    }, 0);
    return () => {
      alive = false;
      clearTimeout(restore);
    };
  }, [pathname]);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (open && messages.length) {
      bottom.current?.scrollIntoView({ block: "nearest" });
    }
  }, [messages, open]);
  useEffect(() => {
    if (open && view === "chat") field.current?.focus();
  }, [open, view]);
  useEffect(() => {
    if (!greetEnabled || open || hidden) return;
    const first = setTimeout(() => setGreeting(Math.floor(Math.random() * greetings.length)), 12000);
    const repeat = setInterval(() => setGreeting(Math.floor(Math.random() * greetings.length)), 180000);
    return () => {
      clearTimeout(first);
      clearInterval(repeat);
    };
  }, [open, greetEnabled, hidden]);
  useEffect(() => {
    if (greeting < 0) return;
    const timeout = setTimeout(() => setGreeting(-1), 8000);
    return () => clearTimeout(timeout);
  }, [greeting]);
  useEffect(() => {
    function wake() {
      if (idleTimer.current) clearTimeout(idleTimer.current);
      setMood((m) => (m === "sleeping" ? "waking" : m));
      setTimeout(() => setMood((m) => (m === "waking" ? "idle" : m)), 1000);
      idleTimer.current = setTimeout(() => {
        if (!open) setMood("sleeping");
      }, 90000);
    }
    wake();
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, [open]);
  useEffect(() => {
    function resize() {
      setPosition((p) =>
        p
          ? {
              x: Math.max(0, Math.min(p.x, innerWidth - 140)),
              y: Math.max(0, Math.min(p.y, innerHeight - 145)),
            }
          : null,
      );
    }
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  function startPointer(e: PointerEvent<HTMLButtonElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    drag.current = { x: e.clientX, y: e.clientY, left: r.left, top: r.top, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function movePointer(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    if (Math.hypot(dx, dy) > 6) d.moved = true;
    if (d.moved)
      setPosition({
        x: Math.max(0, Math.min(d.left + dx, innerWidth - 140)),
        y: Math.max(0, Math.min(d.top + dy, innerHeight - 150)),
      });
  }
  function endPointer(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (d.moved) {
      const p = {
        x: Math.max(0, Math.min(d.left + e.clientX - d.x, innerWidth - 140)),
        y: Math.max(0, Math.min(d.top + e.clientY - d.y, innerHeight - 150)),
      };
      setPosition(p);
      localStorage.setItem("bestie-position", JSON.stringify(p));
    } else toggle();
  }
  function toggle() {
    setGreeting(-1);
    setHearts((h) => h + 1);
    setMood("happy");
    setOpen((v) => !v);
    setTimeout(() => setMood((m) => (m === "happy" ? "idle" : m)), 1200);
  }
  function close() {
    setOpen(false);
    robot.current?.focus();
  }
  function newChat() {
    abort.current?.abort();
    setMode("demo");
    setMessages([]);
    setConvo(null);
    setError("");
    setView("chat");
  }
  async function load(id: string) {
    try {
      const r = await fetch("/api/bestie/history?id=" + encodeURIComponent(id));
      if (!r.ok) throw Error();
      const data = await r.json();
      setMode("demo");
      setConvo(id);
      setMessages(
        data.messages.map((m: { role: Message["role"]; content: string; createdAt: string }) => ({
          role: m.role,
          content: m.content,
          time: m.createdAt,
        })),
      );
      setSave(true);
      setView("chat");
    } catch {
      setError("Could not load chat.");
    }
  }
  async function send(text: string, regenerate = false) {
    if (busy || !text.trim()) return;
    const next = regenerate
      ? messages.slice(0, -1)
      : [...messages, { role: "user" as const, content: text.trim(), time: stamp() }];
    function respondOffline() {
      setMode("offline");
      setSave(false);
      setPersonalize(false);
      setConvo(null);
      setInput("");
      setError("");
      setMood("idle");
      setMessages([...next, { role: "assistant", content: demoReply(next), time: stamp() }]);
    }
    if (!navigator.onLine || mode === "offline") {
      respondOffline();
      return;
    }
    if (regenerate && convo && save && !(await update({ action: "regenerate", id: convo }))) return;
    setInput("");
    setError("");
    setBusy(true);
    setMood("thinking");
    setMessages([...next, { role: "assistant", content: "", time: stamp() }]);
    const ac = new AbortController();
    abort.current = ac;
    try {
      const response = await fetch("/api/bestie/chat", {
        method: "POST",
        signal: ac.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next.slice(-24).map(({ role, content }) => ({ role, content })),
          conversationId: convo,
          save: signed && save,
          personalize: signed && personalize,
          regenerate,
        }),
      });
      if (!response.ok || !response.body) {
        const d = await response.json();
        throw Error(d.error || "Could not send.");
      }
      const reader = response.body.getReader(),
        decoder = new TextDecoder();
      let buffer = "",
        answer = "",
        finished = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line) continue;
          const d = JSON.parse(line);
          if (d.type === "meta") {
            setMode(d.mode);
            setConvo(d.conversationId);
          }
          if (d.type === "delta") {
            answer += d.text;
            setMood("talking");
            setMessages([...next, { role: "assistant", content: answer, time: stamp() }]);
          }
          if (d.type === "done") finished = true;
          if (d.type === "error") throw Error(d.text);
        }
      }
      if (!finished) throw Error("The reply was interrupted. Try again.");
    } catch (e) {
      if (!ac.signal.aborted && !navigator.onLine) {
        respondOffline();
      } else {
        if (!ac.signal.aborted) setError(e instanceof Error ? e.message : "Connection failed.");
        setMessages((m) => (m.at(-1)?.content === "" ? m.slice(0, -1) : m));
      }
    } finally {
      setBusy(false);
      setMood("idle");
      abort.current = null;
      if (signed && save) void refresh();
    }
  }
  function navigate(screen: string) {
    setOpen(false);
    if (document.querySelector(".learner")) {
      window.dispatchEvent(new CustomEvent("bestie-navigate", { detail: screen }));
    } else router.push(signed ? "/dashboard?bestie=" + screen : "/?preview=" + screen);
  }
  function key(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(input);
    }
  }
  const links = [
    ["academy", tr("Explore courses", "သင်တန်းများ")],
    ["lesson", tr("Continue learning", "ဆက်လေ့လာရန်")],
    ["community", tr("Visit Her Café", "Her Café သို့")],
    ["opportunities", tr("Find opportunities", "အခွင့်အလမ်းများ")],
    ["profile", tr("View profile", "Profile ကြည့်ရန်")],
  ];
  if (hidden)
    return (
      <button
        className={styles.restore}
        onClick={() => {
          setHidden(false);
          localStorage.removeItem("bestie-hidden");
        }}
      >
        💙 Bestie
      </button>
    );
  return (
    <div
      className={styles.root}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) close();
      }}
    >
      <div
        className={styles.launcher}
        style={position ? { left: position.x, top: position.y, right: "auto", bottom: "auto" } : undefined}
      >
        {!open && greeting >= 0 && (
          <div className={styles.greeting}>
            <button onClick={() => setGreeting(-1)} aria-label="Dismiss greeting">
              ×
            </button>
            {greetings[greeting][my ? 1 : 0]}
          </div>
        )}
        <button
          ref={robot}
          className={styles.pet}
          aria-label={open ? "Minimize Bestie" : "Open Bestie AI; drag to move"}
          aria-expanded={open}
          onPointerDown={startPointer}
          onPointerMove={movePointer}
          onPointerUp={endPointer}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onClick={(e) => {
            if (e.detail === 0) toggle();
          }}
          onMouseMove={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            setEyes([(e.clientX - b.left - b.width / 2) / 25, (e.clientY - b.top - b.height / 2) / 28]);
          }}
          onMouseLeave={() => setEyes([0, 0])}
        >
          <BestieRobot mood={mood} eyes={eyes} />
          <span key={hearts} className={hearts ? styles.hearts : ""} aria-hidden>
            {hearts ? "♥" : ""}
          </span>
          <span className={styles.petLabel}>Bestie</span>
        </button>
      </div>
      {open && (
        <section className={styles.chat} role="dialog" aria-label="Bestie AI">
          <header className={styles.header}>
            <div className={styles.avatar}>
              <BestieRobot mood={mood} />
            </div>
            <div className={styles.name}>
              <strong>Bestie AI</strong>
              <small>
                {busy
                  ? tr("Responding…", "ဖြေနေပါတယ်…")
                  : configured && signed && (!messages.length || mode === "live")
                    ? tr("Available", "အဆင်သင့်")
                    : tr("Chat companion", "AI အဖော်")}
              </small>
            </div>
            <button title="New chat" disabled={busy} onClick={newChat}>
              ＋
            </button>
            <button
              title="History"
              disabled={busy}
              onClick={() => {
                setView(view === "history" ? "chat" : "history");
                void refresh();
              }}
            >
              ◷
            </button>
            <button title="Settings" onClick={() => setView(view === "settings" ? "chat" : "settings")}>
              ⚙
            </button>
            <button title="Minimize" onClick={close}>
              —
            </button>
          </header>
          <div className={styles.notice}>
            {mode === "offline"
              ? tr("Offline · Local scripted replies. Start a new chat to reconnect.", "အင်တာနက်မလို နမူနာအဖြေများ · ပြန်ချိတ်ရန် စကားဝိုင်းအသစ် စပါ။")
              : configured && signed
              ? tr("AI companion · Messages sent to OpenRouter", "AI အဖော် · OpenRouter သို့ ပို့မည်")
              : tr("Demo mode · Scripted replies", "Demo Mode · နမူနာအဖြေများ")}
          </div>
          <div className={styles.scroll}>
            {view === "chat" && (
              <>
                {!messages.length && (
                  <div className={styles.welcome}>
                    <BestieRobot mood="happy" />
                    <h2>{tr("Hey bestie!", "ဟေး Bestie!")}</h2>
                    <p>{tr("What's on your mind today?", "ဒီနေ့ ဘာပြောချင်လဲ။")}</p>
                    <div className={styles.prompts}>
                      {prompts.map((p) => (
                        <button key={p[0]} onClick={() => void send(p[my ? 1 : 0])}>
                          {p[my ? 1 : 0]}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {messages.map((m, i) => (
                  <div key={i} className={m.role === "user" ? styles.user : styles.assistant}>
                    <div className={styles.bubble}>
                      {m.content ? <SafeMarkdown text={m.content} /> : "•••"}
                    </div>
                    <div className={styles.meta}>
                      {m.time &&
                        new Date(m.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      {m.role === "assistant" && m.content && (
                        <button
                          title="Copy message"
                          onClick={() => void navigator.clipboard.writeText(m.content)}
                        >
                          Copy
                        </button>
                      )}
                      {m.role === "assistant" &&
                        i === messages.length - 1 &&
                        !busy &&
                        messages[i - 1]?.role === "user" && (
                          <button onClick={() => void send(messages[i - 1].content, true)}>Retry</button>
                        )}
                    </div>
                  </div>
                ))}
                {messages.length > 0 && !busy && (
                  <div className={styles.links}>
                    {links.map(([id, label]) => (
                      <button key={id} onClick={() => navigate(id)}>
                        {label} ↗
                      </button>
                    ))}
                    <button
                      onClick={() =>
                        void send(tr("Help me explore business ideas", "စီးပွားရေး စိတ်ကူးတွေ ရှာပေးပါ"))
                      }
                    >
                      {tr("Explore business ideas", "စီးပွားရေး အကြံများ")}
                    </button>
                  </div>
                )}
                <div ref={bottom} />
              </>
            )}
            {view === "history" && (
              <div className={styles.settings}>
                <h2>{tr("Chat history", "စကားဝိုင်းမှတ်တမ်း")}</h2>
                {!signed ? (
                  <p>Sign in to save conversations. Guest chats are temporary.</p>
                ) : !storageReady ? (
                  <p>Chat history is unavailable. New messages won’t be saved to your account.</p>
                ) : !history.length ? (
                  <p>No saved chats yet. Enable chat history in Settings.</p>
                ) : (
                  history.map((h) => (
                    <div className={styles.history} key={h.id}>
                      <button onClick={() => void load(h.id)}>{h.title}</button>
                      <button
                        aria-label="Delete conversation"
                        onClick={() => {
                          if (confirm("Delete this conversation?"))
                            void update({ action: "delete", id: h.id }).then((ok) => {
                              if (ok && convo === h.id) newChat();
                            });
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
            {view === "settings" && (
              <div className={styles.settings}>
                <h2>{tr("Settings & privacy", "ဆက်တင်နှင့် လုံခြုံမှု")}</h2>
                <p>
                  Bestie is an AI, not a human or licensed professional. Avoid sharing sensitive information.
                  Live chats are sent to OpenRouter and its model provider. Guests use temporary scripted
                  conversations.
                </p>
                <label>
                  <input
                    type="checkbox"
                    checked={greetEnabled}
                    onChange={(e) => {
                      setGreetEnabled(e.target.checked);
                      localStorage.setItem("bestie-greetings", e.target.checked ? "on" : "off");
                      setGreeting(-1);
                    }}
                  />{" "}
                  Greeting bubbles
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={save}
                    disabled={!storageReady || busy}
                    onChange={(e) => {
                      setSave(e.target.checked);
                      if (!e.target.checked) setConvo(null);
                      else if (messages.length) newChat();
                    }}
                  />{" "}
                  Save new conversations to my account
                </label>
                <label>
                  Preferred language
                  <select
                    value={pref.preferredLanguage}
                    onChange={(e) => setPref({ ...pref, preferredLanguage: e.target.value })}
                  >
                    <option value="auto">Auto</option>
                    <option value="en">English</option>
                    <option value="my">မြန်မာ</option>
                  </select>
                </label>
                {signed && !storageReady && (
                  <p>Saved chats and memory are unavailable. You can still chat without saving.</p>
                )}
                {storageReady && (
                  <>
                    <label>
                      Preferred name
                      <input
                        maxLength={60}
                        value={pref.preferredName}
                        onChange={(e) => setPref({ ...pref, preferredName: e.target.value })}
                      />
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={pref.memoryEnabled}
                        onChange={(e) => {
                          setPref({ ...pref, memoryEnabled: e.target.checked });
                          if (!e.target.checked) setPersonalize(false);
                        }}
                      />{" "}
                      Enable optional memory
                    </label>
                    <button onClick={() => void update({ action: "preferences", ...pref })}>
                      Save preferences
                    </button>
                    <label>
                      <input
                        type="checkbox"
                        checked={personalize}
                        disabled={!pref.memoryEnabled}
                        onChange={(e) => setPersonalize(e.target.checked)}
                      />{" "}
                      Use my approved memories in AI replies
                    </label>
                    {pref.memoryEnabled && (
                      <>
                        <label>
                          Memory note
                          <input
                            maxLength={500}
                            placeholder="e.g. I enjoy sewing"
                            value={memoryNote}
                            onChange={(e) => setMemoryNote(e.target.value)}
                          />
                        </label>
                        <button
                          disabled={!memoryNote.trim()}
                          onClick={() => {
                            if (confirm("Save this note to your account for future personalization?"))
                              void update({ action: "remember", content: memoryNote, consent: true }).then(
                                (ok) => {
                                  if (ok) setMemoryNote("");
                                },
                              );
                          }}
                        >
                          Remember this note
                        </button>
                      </>
                    )}
                    {memories.map((m) => (
                      <div className={styles.history} key={m.id}>
                        <span>{m.content}</span>
                        <button onClick={() => void update({ action: "forget", id: m.id })}>Forget</button>
                      </div>
                    ))}
                    <button
                      onClick={() => {
                        if (confirm("Delete all saved memory notes?")) void update({ action: "forgetAll" });
                      }}
                    >
                      Delete all memories
                    </button>
                  </>
                )}
                <button
                  onClick={() => {
                    setPosition(null);
                    localStorage.removeItem("bestie-position");
                  }}
                >
                  Reset robot position
                </button>
                <button
                  onClick={() => {
                    setHidden(true);
                    setOpen(false);
                    localStorage.setItem("bestie-hidden", "yes");
                  }}
                >
                  Hide companion
                </button>
              </div>
            )}
          </div>
          {error && (
            <div role="alert" className={styles.error}>
              {error}
            </div>
          )}
          {view === "chat" && (
            <form
              className={styles.composer}
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
            >
              <textarea
                ref={field}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (!busy) setMood("listening");
                }}
                onKeyDown={key}
                placeholder={tr("Tell me anything, bestie…", "ပြောပြပါ Bestie ရေ…")}
                aria-label="Message Bestie"
                maxLength={5000}
                rows={2}
              />
              {busy ? (
                <button type="button" onClick={() => abort.current?.abort()}>
                  ■ Stop
                </button>
              ) : (
                <button type="submit" disabled={!input.trim()} aria-label="Send message">
                  ➤
                </button>
              )}
            </form>
          )}
        </section>
      )}
    </div>
  );
}

// Render a deliberately limited Markdown subset as React text; never render raw HTML.
function SafeMarkdown({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => (
        <span key={i}>
          {line
            .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
            .map((part, j) =>
              part.startsWith("**") && part.endsWith("**") ? (
                <strong key={j}>{part.slice(2, -2)}</strong>
              ) : part.startsWith("`") && part.endsWith("`") ? (
                <code key={j}>{part.slice(1, -1)}</code>
              ) : (
                part
              ),
            )}
          {i < text.split("\n").length - 1 ? "\n" : ""}
        </span>
      ))}
    </>
  );
}
