import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { roomParticipants } from "@/db/schema";
import { badRequest, forbidden, getRoom, requireAuthenticatedUser, roomIdSchema } from "@/lib/voice-rooms";

const participantActionSchema = z.object({ action: z.enum(["promote", "demote", "mute", "unmute"]) });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string; participantId: string }> }) {
  const { id, participantId } = await params;
  if (!roomIdSchema.safeParse(id).success || !roomIdSchema.safeParse(participantId).success) return badRequest("Invalid participant ID");
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const room = await getRoom(id);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  const parsed = participantActionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid participant action");
  const [participant] = await getDb().select().from(roomParticipants).where(and(
    eq(roomParticipants.id, participantId), eq(roomParticipants.roomId, id),
  )).limit(1);
  if (!participant) return NextResponse.json({ error: "Participant not found" }, { status: 404 });
  const isSelfMuteAction = parsed.data.action === "mute" || parsed.data.action === "unmute";
  if (participant.role === "host" && !(isSelfMuteAction && participant.userId === auth.user.id)) {
    return badRequest("The host cannot be changed.");
  }
  const isSelfDemoteAction = parsed.data.action === "demote" && participant.userId === auth.user.id;
  if (room.hostId !== auth.user.id && !(isSelfMuteAction && participant.userId === auth.user.id) && !isSelfDemoteAction) {
    return forbidden("Only the host can manage participants.");
  }
  if (!isSelfMuteAction && !isSelfDemoteAction && room.hostId !== auth.user.id) return forbidden("Only the host can manage participants.");
  const role = parsed.data.action === "promote" ? "speaker" : parsed.data.action === "demote" ? "listener" : participant.role;
  const isMuted = parsed.data.action === "mute" ? true : parsed.data.action === "unmute" ? false : parsed.data.action === "demote" ? true : participant.isMuted;
  const [updated] = await getDb().update(roomParticipants).set({ role, isMuted, lastSeenAt: new Date() }).where(eq(roomParticipants.id, participantId)).returning();
  return NextResponse.json({ participant: updated });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string; participantId: string }> }) {
  const { id, participantId } = await params;
  if (!roomIdSchema.safeParse(id).success || !roomIdSchema.safeParse(participantId).success) return badRequest("Invalid participant ID");
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const room = await getRoom(id);
  if (!room || room.hostId !== auth.user.id) return forbidden("Only the host can remove participants.");
  const [participant] = await getDb().select().from(roomParticipants).where(and(
    eq(roomParticipants.id, participantId), eq(roomParticipants.roomId, id),
  )).limit(1);
  if (!participant || participant.role === "host") return badRequest("The host cannot be removed.");
  await getDb().delete(roomParticipants).where(eq(roomParticipants.id, participantId));
  return NextResponse.json({ ok: true });
}
