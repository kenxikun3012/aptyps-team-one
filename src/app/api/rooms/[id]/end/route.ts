import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { roomParticipants, speakerRequests, voiceRooms } from "@/db/schema";
import { forbidden, getRoom, requireAuthenticatedUser, roomIdSchema } from "@/lib/voice-rooms";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!roomIdSchema.safeParse(id).success) return NextResponse.json({ error: "Invalid room ID" }, { status: 400 });
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const room = await getRoom(id);
  if (!room || room.hostId !== auth.user.id) return forbidden("Only the host can end this room.");
  if (room.status === "ended") return NextResponse.json({ room });
  const db = getDb();
  const [updated] = await db.update(voiceRooms).set({ status: "ended", endedAt: new Date() }).where(eq(voiceRooms.id, id)).returning();
  await db.delete(roomParticipants).where(eq(roomParticipants.roomId, id));
  await db.update(speakerRequests).set({ status: "cancelled" }).where(and(eq(speakerRequests.roomId, id), eq(speakerRequests.status, "pending")));
  return NextResponse.json({ room: updated });
}
