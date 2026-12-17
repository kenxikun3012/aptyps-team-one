import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { roomParticipants } from "@/db/schema";
import { getParticipant, getRoom, requireAuthenticatedUser, roomIdSchema } from "@/lib/voice-rooms";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!roomIdSchema.safeParse(id).success) return NextResponse.json({ error: "Invalid room ID" }, { status: 400 });
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const room = await getRoom(id);
  const participant = await getParticipant(id, auth.user.id);
  if (!room || !participant) return NextResponse.json({ error: "You are not in this room." }, { status: 404 });
  if (room.hostId === auth.user.id) return NextResponse.json({ error: "The host must end the room." }, { status: 409 });
  await getDb().delete(roomParticipants).where(and(eq(roomParticipants.roomId, id), eq(roomParticipants.userId, auth.user.id)));
  return NextResponse.json({ ok: true });
}
