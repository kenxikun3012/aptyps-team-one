import { NextResponse } from "next/server";
import { and, eq, lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { roomParticipants } from "@/db/schema";
import { getParticipant, requireAuthenticatedUser, roomIdSchema } from "@/lib/voice-rooms";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!roomIdSchema.safeParse(id).success) return NextResponse.json({ error: "Invalid room ID" }, { status: 400 });
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const participant = await getParticipant(id, auth.user.id);
  if (!participant) return NextResponse.json({ error: "Room membership required" }, { status: 403 });
  const db = getDb();
  await db.update(roomParticipants).set({ lastSeenAt: new Date() }).where(eq(roomParticipants.id, participant.id));
  await db.delete(roomParticipants).where(and(
    eq(roomParticipants.roomId, id),
    lt(roomParticipants.lastSeenAt, sql`now() - interval '2 minutes'`),
  ));
  return NextResponse.json({ ok: true });
}
