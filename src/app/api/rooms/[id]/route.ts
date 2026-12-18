import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { roomParticipants, speakerRequests } from "@/db/schema";
import { resolveDisplayNames } from "@/lib/member-names";
import { getParticipant, getRoom, requireAuthenticatedUser, roomIdSchema } from "@/lib/voice-rooms";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!roomIdSchema.safeParse(id).success) return NextResponse.json({ error: "Invalid room ID" }, { status: 400 });
  const room = await getRoom(id);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  if (room.isPrivate && room.hostId !== auth.user.id) return NextResponse.json({ error: "This room is private." }, { status: 404 });

  const [rawParticipants, rawRequests] = await Promise.all([
    getDb().select().from(roomParticipants).where(eq(roomParticipants.roomId, id)),
    getDb().select().from(speakerRequests).where(and(eq(speakerRequests.roomId, id), eq(speakerRequests.status, "pending"))),
  ]);
  const currentParticipant = await getParticipant(id, auth.user.id);
  const visibleRequests = auth.user.id === room.hostId
    ? rawRequests
    : rawRequests.filter((r) => r.userId === auth.user.id);
  const names = await resolveDisplayNames([
    ...rawParticipants.map((p) => p.userId),
    ...visibleRequests.map((r) => r.userId),
  ]);

  return NextResponse.json({
    room,
    participants: rawParticipants.map((p) => ({ ...p, displayName: names[p.userId] })),
    requests: visibleRequests.map((r) => ({ ...r, displayName: names[r.userId] })),
    currentParticipant,
  });
}
