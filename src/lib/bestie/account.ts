import { and, eq, desc, asc } from "drizzle-orm";
import { getDb } from "@/db";
import { bestieConversations, bestieMessages, bestiePreferences, bestieMemories, users } from "@/db/schema";
export async function account(request: Request) {
  if (!request.headers.get("cookie")) return null;
  if (!process.env.NEON_AUTH_BASE_URL || !process.env.NEON_AUTH_COOKIE_SECRET || !process.env.DATABASE_URL)
    return null;
  const { auth } = await import("@/lib/auth/server");
  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (
    !user?.id ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id) ||
    !user.email
  )
    return null;
  await getDb()
    .insert(users)
    .values({ id: user.id, email: user.email })
    .onConflictDoUpdate({ target: users.id, set: { email: user.email, updatedAt: new Date() } });
  return { id: user.id, name: user.name, email: user.email };
}
export async function findConversation(userId: string, id: string) {
  return (
    await getDb()
      .select()
      .from(bestieConversations)
      .where(and(eq(bestieConversations.id, id), eq(bestieConversations.userId, userId)))
      .limit(1)
  )[0];
}
export async function history(userId: string) {
  const db = getDb();
  const conversations = await db
    .select()
    .from(bestieConversations)
    .where(eq(bestieConversations.userId, userId))
    .orderBy(desc(bestieConversations.updatedAt))
    .limit(50);
  const preferences =
    (await db.select().from(bestiePreferences).where(eq(bestiePreferences.userId, userId)).limit(1))[0] ??
    null;
  const memories = await db
    .select()
    .from(bestieMemories)
    .where(eq(bestieMemories.userId, userId))
    .orderBy(desc(bestieMemories.createdAt))
    .limit(30);
  return { conversations, preferences, memories };
}
export async function conversationMessages(id: string) {
  return getDb()
    .select()
    .from(bestieMessages)
    .where(eq(bestieMessages.conversationId, id))
    .orderBy(asc(bestieMessages.createdAt))
    .limit(200);
}
