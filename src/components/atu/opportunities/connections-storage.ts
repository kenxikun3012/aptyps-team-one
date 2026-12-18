export type ConnectionState = "incoming" | "pending" | "connected" | "declined" | "blocked";
export type ChatMessage = { id: string; body: string; sentAt: string; from: "me" | "them" };
export type ConnectionsData = { states: Record<string, ConnectionState>; messages: Record<string, ChatMessage[]>; reported: string[] };

export function connectionsKey(userId?: string) { return `atu-connections-v1:${userId || "demo"}`; }

export function initialConnections(): ConnectionsData {
  return {
    states: { "demo-su-mon": "incoming", "demo-nandar-hlaing": "connected" },
    messages: {
      "demo-nandar-hlaing": [
        { id: "seed-1", body: "မင်္ဂလာပါ။ ဒီဇိုင်းနဲ့ လက်ရာစုစည်းမှုကို စိတ်ဝင်စားပါတယ်။", sentAt: "2026-12-17T09:00:00.000Z", from: "them" },
        { id: "seed-2", body: "Thanks! I would love to exchange ideas about small business websites.", sentAt: "2026-12-17T11:10:00.000Z", from: "me" },
        { id: "seed-3", body: "အတူတူစီးပွါးရေးအကြောင်းလေးတွေ ဆွေးနွှေးချင်လား", sentAt: "2026-12-17T12:00:00.000Z", from: "them" },
      ],
    },
    reported: [],
  };
}

export function subscribeConnections(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("atu-connections-update", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("atu-connections-update", listener);
  };
}

export function getConnectionsSnapshot(key: string) {
  try {
    const snapshot = localStorage.getItem(key);
    if (!snapshot) return JSON.stringify(initialConnections());
    const saved = parseConnections(snapshot);
    const starterMessages = initialConnections().messages["demo-nandar-hlaing"];
    const savedMessages = saved.messages["demo-nandar-hlaing"] ?? [];
    const mergedMessages = new Map([...starterMessages, ...savedMessages].map((message) => [message.id, message]));
    return JSON.stringify({
      ...saved,
      messages: {
        ...saved.messages,
        "demo-nandar-hlaing": [...mergedMessages.values()].sort((left, right) => left.sentAt.localeCompare(right.sentAt)),
      },
    });
  } catch { return JSON.stringify(initialConnections()); }
}

export function getServerConnectionsSnapshot() { return JSON.stringify(initialConnections()); }

export function parseConnections(value: string): ConnectionsData {
  try {
    const data = JSON.parse(value) as Partial<ConnectionsData>;
    const states = data.states && typeof data.states === "object" ? Object.fromEntries(Object.entries(data.states).filter((entry): entry is [string, ConnectionState] => ["incoming", "pending", "connected", "declined", "blocked"].includes(entry[1] as string))) : {};
    const messages = data.messages && typeof data.messages === "object" ? Object.fromEntries(Object.entries(data.messages).map(([id, rows]) => [id, Array.isArray(rows) ? rows.filter(row => row && typeof row.body === "string" && typeof row.sentAt === "string" && (row.from === "me" || row.from === "them")) as ChatMessage[] : []])) : {};
    return { states, messages, reported: Array.isArray(data.reported) ? data.reported.filter((id): id is string => typeof id === "string") : [] };
  } catch { return initialConnections(); }
}

export function saveConnections(key: string, data: ConnectionsData) {
  localStorage.setItem(key, JSON.stringify(data));
  window.dispatchEvent(new Event("atu-connections-update"));
  window.dispatchEvent(new Event("storage"));
}
