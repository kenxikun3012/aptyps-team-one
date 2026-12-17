import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { getDb } from "@/db";
import { roomParticipants, users, voiceRooms } from "@/db/schema";

export const roomIdSchema = z.string().uuid();
export const participantRoleSchema = z.enum(["host", "speaker", "listener"]);

export function uidForUser(userId: string) {
  const value = Number.parseInt(userId.replaceAll("-", "").slice(0, 8), 16) >>> 0;
  // Agora accepts unsigned 32-bit UIDs, while Postgres integer is signed 32-bit.
  // Keep the generated UID unique enough for this room and inside Postgres' range.
  return (value % 2_147_483_646) + 1;
}

export async function getAuthenticatedUser() {
  const { data: session } = await auth.getSession();
  if (!session?.user?.id) return null;

  const userId = roomIdSchema.safeParse(session.user.id);
  if (!userId.success) return null;
  return { id: userId.data, name: session.user.name ?? "Member", email: session.user.email };
}

export async function requireAuthenticatedUser() {
  const user = await getAuthenticatedUser();
  if (!user) return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) } as const;

  await getDb().insert(users).values({
    id: user.id,
    email: user.email,
  }).onConflictDoUpdate({
    target: users.id,
    set: { email: user.email, updatedAt: new Date() },
  });

  return { user } as const;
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
