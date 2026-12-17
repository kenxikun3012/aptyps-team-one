import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { roomParticipants, voiceRooms } from "@/db/schema";

export { getAuthenticatedUser, requireAuthenticatedUser } from "@/lib/auth/session";

export const roomIdSchema = z.string().uuid();
export const participantRoleSchema = z.enum(["host", "speaker", "listener"]);

export function uidForUser(userId: string) {
  const value = Number.parseInt(userId.replaceAll("-", "").slice(0, 8), 16) >>> 0;
  // Agora accepts unsigned 32-bit UIDs, while Postgres integer is signed 32-bit.
  // Keep the generated UID unique enough for this room and inside Postgres' range.
  return (value % 2_147_483_646) + 1;
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function notFound(message = "Room not found") {
  return NextResponse.json({ error: message }, { status: 404 });
}

export function forbidden(message = "You do not have permission for this action") {
  return NextResponse.json({ error: message }, { status: 403 });
}

export async function getRoom(roomId: string) {
  const [room] = await getDb().select().from(voiceRooms).where(eq(voiceRooms.id, roomId)).limit(1);
  return room;
}

export async function getParticipant(roomId: string, userId: string) {
  const [participant] = await getDb().select().from(roomParticipants).where(and(
    eq(roomParticipants.roomId, roomId),
    eq(roomParticipants.userId, userId),
  )).limit(1);
  return participant;
}

export async function touchParticipant(roomId: string, userId: string) {
  await getDb().update(roomParticipants)
    .set({ lastSeenAt: new Date() })
    .where(and(eq(roomParticipants.roomId, roomId), eq(roomParticipants.userId, userId)));
}
