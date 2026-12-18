import { NextResponse } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { roomParticipants } from "@/db/schema";
import { badRequest, getParticipant, getRoom, requireAuthenticatedUser, roomIdSchema, uidForUser } from "@/lib/voice-rooms";
import { resolveOwnedSelection } from "@/lib/profile-service";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!roomIdSchema.safeParse(id).success) return badRequest("Invalid room ID");
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const room = await getRoom(id);
  if (!room || room.status !== "live") return NextResponse.json({ error: "This room has ended." }, { status: 404 });
  if (room.isPrivate && room.hostId !== auth.user.id) return NextResponse.json({ error: "This room is private." }, { status: 403 });
  const selection = await resolveOwnedSelection(auth.user.id, await request.json().catch(() => ({})));
  if (!selection) return badRequest("Invalid profile selection");

  const existing = await getParticipant(id, auth.user.id);
  if (existing) {
    await getDb().update(roomParticipants).set({ lastSeenAt: new Date(), profileType: selection.profileType, secondaryProfileId: selection.secondaryProfileId }).where(eq(roomParticipants.id, existing.id));
    return NextResponse.json({ participant: existing });
  }

  const [{ count }] = await getDb().select({ count: sql<number>`count(*)::int` }).from(roomParticipants).where(and(
    eq(roomParticipants.roomId, id),
    gt(roomParticipants.lastSeenAt, sql`now() - interval '2 minutes'`),
  ));
  if (count >= room.maxParticipants) return NextResponse.json({ error: "This room is full." }, { status: 409 });

  const [participant] = await getDb().insert(roomParticipants).values({
    roomId: id,
    userId: auth.user.id,
    agoraUid: uidForUser(auth.user.id, id),
    role: "listener",
    profileType: selection.profileType,
    secondaryProfileId: selection.secondaryProfileId,
  }).returning();
  return NextResponse.json({ participant }, { status: 201 });
}
