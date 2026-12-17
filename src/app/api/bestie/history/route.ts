import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { bestieConversations, bestieMessages, bestiePreferences, bestieMemories } from "@/db/schema";
import { account, findConversation, history, conversationMessages } from "@/lib/bestie/account";
export const dynamic = "force-dynamic";
const fail = (error: string, status: number) => Response.json({ error }, { status });
const uuid = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export async function GET(req: Request) {
  try {
    const user = await account(req);
    if (!user) return Response.json({ guest: true, conversations: [], preferences: null, memories: [] });
    const id = new URL(req.url).searchParams.get("id");
    if (id) {
      if (!uuid(id) || !(await findConversation(user.id, id))) return fail("Conversation not found.", 404);
      return Response.json({ messages: await conversationMessages(id) });
    }
    try {
      return Response.json({ userId: user.id, ...(await history(user.id)) });
    } catch (error) {
      // A deploy can precede the optional chat-history migration.
      const cause = error instanceof Error ? error.cause : undefined;
      if (cause && typeof cause === "object" && "code" in cause && cause.code === "42P01") {
        return Response.json({
          userId: user.id,
          storageReady: false,
          conversations: [],
          preferences: null,
          memories: [],
        });
      }
      throw error;
    }
  } catch {
    return fail("Chat history is unavailable. Check database setup.", 503);
  }
}
export async function POST(req: Request) {
  try {
    if (req.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
      return fail("Expected JSON.", 415);
    const user = await account(req);
    if (!user) return fail("Sign in to save chats.", 401);
    const body = await req.json();
    const db = getDb();
    if (body.action === "delete" && uuid(body.id)) {
      await db
        .delete(bestieConversations)
        .where(and(eq(bestieConversations.id, body.id), eq(bestieConversations.userId, user.id)));
    } else if (body.action === "preferences") {
      const values = {
        preferredName: typeof body.preferredName === "string" ? body.preferredName.slice(0, 60) : "",
        preferredLanguage: ["en", "my", "auto"].includes(body.preferredLanguage)
          ? String(body.preferredLanguage)
          : "auto",
        companionEnabled: body.companionEnabled !== false,
        memoryEnabled: body.memoryEnabled === true,
        updatedAt: new Date(),
      };
      await db
        .insert(bestiePreferences)
        .values({ userId: user.id, ...values })
        .onConflictDoUpdate({ target: bestiePreferences.userId, set: values });
    } else if (
      body.action === "remember" &&
      body.consent === true &&
      typeof body.content === "string" &&
      body.content.trim() &&
      body.content.length <= 500
    ) {
      const state = await history(user.id);
      if (!state.preferences?.memoryEnabled || state.memories.length >= 30)
        return fail("Enable memory first; maximum 30 notes.", 400);
      await db.insert(bestieMemories).values({ userId: user.id, content: body.content.trim() });
    } else if (body.action === "forget" && uuid(body.id)) {
      await db
        .delete(bestieMemories)
        .where(and(eq(bestieMemories.id, body.id), eq(bestieMemories.userId, user.id)));
    } else if (body.action === "forgetAll") {
      await db.delete(bestieMemories).where(eq(bestieMemories.userId, user.id));
    } else if (body.action === "regenerate" && uuid(body.id)) {
      if (!(await findConversation(user.id, body.id))) return fail("Conversation not found.", 404);
      const last = (await conversationMessages(body.id)).at(-1);
      if (last?.role === "assistant") await db.delete(bestieMessages).where(eq(bestieMessages.id, last.id));
    } else return fail("Invalid request.", 400);
    return Response.json({ userId: user.id, ...(await history(user.id)) });
  } catch {
    return fail("Could not update Bestie settings.", 503);
  }
}
