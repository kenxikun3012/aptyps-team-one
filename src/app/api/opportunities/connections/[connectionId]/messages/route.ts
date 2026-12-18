import { and, asc, eq, or } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { privateMessages, userConnections } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth/session";

const messageSchema = z.object({ body: z.string().trim().min(1).max(1000) });

async function acceptedConnection(connectionId: string, userId: string) {
  if (!z.string().uuid().safeParse(connectionId).success) return null;
  const [connection] = await getDb().select().from(userConnections).where(and(
    eq(userConnections.id, connectionId),
    eq(userConnections.status, "accepted"),
    or(eq(userConnections.userAId, userId), eq(userConnections.userBId, userId)),
  )).limit(1);
  return connection;
}

export async function GET(_request: Request, context: { params: Promise<{ connectionId: string }> }) {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const { connectionId } = await context.params;
  const connection = await acceptedConnection(connectionId, auth.user.id);
  if (!connection) return NextResponse.json({ error: "Accepted connection not found." }, { status: 404 });
  const messages = await getDb().select().from(privateMessages)
    .where(eq(privateMessages.connectionId, connection.id))
    .orderBy(asc(privateMessages.createdAt)).limit(200);
  return NextResponse.json({ messages: messages.map((message) => ({
    id: message.id,
    body: message.body,
    sentAt: message.createdAt.toISOString(),
    from: message.senderId === auth.user.id ? "me" : "them",
  })) });
}

export async function POST(request: NextRequest, context: { params: Promise<{ connectionId: string }> }) {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const { connectionId } = await context.params;
  const connection = await acceptedConnection(connectionId, auth.user.id);
  if (!connection) return NextResponse.json({ error: "Accepted connection not found." }, { status: 403 });
  const parsed = messageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Message must contain 1 to 1000 characters." }, { status: 400 });
  const [message] = await getDb().insert(privateMessages).values({
    connectionId: connection.id,
    senderId: auth.user.id,
    body: parsed.data.body,
  }).returning();
  return NextResponse.json({ message: {
    id: message.id,
    body: message.body,
    sentAt: message.createdAt.toISOString(),
    from: "me",
  } }, { status: 201 });
}
