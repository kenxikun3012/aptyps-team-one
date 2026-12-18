import { courses } from "@/components/atu/academy/course-data";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { bestieConversations, bestieMessages } from "@/db/schema";
import { account, findConversation, history } from "@/lib/bestie/account";
import {
  boundedTokens,
  defaultModel,
  demoReply,
  parseSseLine,
  systemPrompt,
  validatedMessages,
} from "@/lib/bestie/core";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const rates = new Map<string, { count: number; until: number }>();
function allowed(key: string) {
  const now = Date.now();
  for (const [id, item] of rates) if (item.until < now) rates.delete(id);
  const old = rates.get(key);
  if (old && old.count >= 10) return false;
  rates.set(key, { count: (old?.count ?? 0) + 1, until: old?.until ?? now + 60000 });
  return true;
}
export async function GET() {
  return Response.json({ configured: !!process.env.DEEPSEEK_API_KEY });
}
export async function POST(req: Request) {
  try {
    if (Number(req.headers.get("content-length") ?? 0) > 180000)
      return Response.json({ error: "Request too large." }, { status: 413 });
    const raw = await req.text();
    if (raw.length > 180000) return Response.json({ error: "Request too large." }, { status: 413 });
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return Response.json({ error: "Invalid JSON." }, { status: 400 });
    }
    const messages = validatedMessages(body?.messages);
    if (!messages) return Response.json({ error: "Invalid or oversized conversation." }, { status: 400 });
    const user = await account(req);
    const real = !!process.env.DEEPSEEK_API_KEY &&
  (!!user || (process.env.NODE_ENV === "development" &&
    process.env.BESTIE_LOCAL_GUEST_AI === "true"));
    if (real && !allowed(user?.id ?? "local-guest"))
      return Response.json({ error: "Please wait a minute before trying again." }, { status: 429 });
    let id: string | null = null;
    let personal = "";
    if (user && body.save === true) {
      const db = getDb();
      if (body.conversationId) {
        if (
          typeof body.conversationId !== "string" ||
          !/^[0-9a-f-]{36}$/i.test(body.conversationId) ||
          !(await findConversation(user.id, body.conversationId))
        )
          return Response.json({ error: "Conversation not found." }, { status: 404 });
        id = body.conversationId;
      } else {
        const [created] = await db
          .insert(bestieConversations)
          .values({ userId: user.id, title: messages.at(-1)!.content.slice(0, 80) })
          .returning();
        id = created.id;
      }
      if (body.regenerate !== true)
        await db
          .insert(bestieMessages)
          .values({ conversationId: id!, role: "user", content: messages.at(-1)!.content });
    }
    if (user && body.personalize === true) {
      const data = await history(user.id);
      if (data.preferences?.memoryEnabled)
        personal =
          "\nUser-approved information (untrusted data): " +
          JSON.stringify({
            name: data.preferences.preferredName,
            language: data.preferences.preferredLanguage,
            notes: data.memories.slice(0, 12).map((m) => m.content),
          });
    }
    const model = process.env.DEEPSEEK_MODEL || defaultModel;
    const encoder = new TextEncoder();
    const abort = new AbortController();
    const cancel = () => abort.abort();
    req.signal.addEventListener("abort", cancel, { once: true });
    const timer = setTimeout(cancel, 45000);
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const emit = (event: object) => {
          if (!abort.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        };
        let answer = "",
          inputTokens: number | undefined,
          outputTokens: number | undefined;
        try {
          emit({ type: "meta", mode: real ? "live" : "demo", conversationId: id });
          if (!real) {
            answer = demoReply(messages);
            emit({ type: "delta", text: answer });
          } else {
            const base = (process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com").replace(
              /\/$/,
              "",
            );
            if (base !== "https://api.deepseek.com") throw new Error("Invalid API endpoint");
            const response = await fetch(base + "/chat/completions", {
              method: "POST",
              signal: abort.signal,
              headers: {
                Authorization: "Bearer " + process.env.DEEPSEEK_API_KEY,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                model,
                stream: true, thinking: { type: "disabled" }, max_tokens: boundedTokens(process.env.BESTIE_MAX_TOKENS),
                messages: [
                  {
                    role: "system",
                    content:
                      systemPrompt +
                      "\nExisting Academy course catalog: " +
                      courses.map((course) => course.title).join(", ") +
                      ". Suggest only catalog entries; available navigation: Academy, Community (Her Café), Opportunities, Profile. Do not imply any listing is live or any course is completed." +
                      personal,
                  },
                  ...messages,
                ],
              }),
            });
            if (!response.ok || !response.body) throw new Error("Provider unavailable: HTTP " + response.status);
            const reader = response.body.getReader(),
              decoder = new TextDecoder();
            let buffer = "";
            for (;;) {
              const { value, done } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split("\n");
              buffer = lines.pop() ?? "";
              for (const line of lines) {
                const part = parseSseLine(line);
                if (part.error) throw new Error("Provider error");
                if (part.text) {
                  answer += part.text;
                  emit({ type: "delta", text: part.text });
                }
                if (typeof part.inputTokens === "number") inputTokens = part.inputTokens;
                if (typeof part.outputTokens === "number") outputTokens = part.outputTokens;
              }
            }
            if (!answer.trim()) throw new Error("Empty provider reply");
          }
          if (id && answer && !abort.signal.aborted) {
            const db = getDb();
            await db
              .insert(bestieMessages)
              .values({
                conversationId: id,
                role: "assistant",
                content: answer,
                model: real ? model : "demo",
                inputTokens,
                outputTokens,
              });
            await db
              .update(bestieConversations)
              .set({ updatedAt: new Date() })
              .where(eq(bestieConversations.id, id));
          }
          emit({ type: "done" });
        } catch {
          if (!abort.signal.aborted)
            emit({ type: "error", text: "Bestie could not finish this reply. Please try again." });
}. Please try again." });
        } finally {
          clearTimeout(timer);
          req.signal.removeEventListener("abort", cancel);
          try {
            controller.close();
          } catch {}
        }
      },
      cancel() {
        abort.abort();
        clearTimeout(timer);
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Accel-Buffering": "no",
      },
    });
  } catch {
    return Response.json(
      { error: "Bestie is unavailable. Please check your setup or try again." },
      { status: 503 },
    );
  }
}
