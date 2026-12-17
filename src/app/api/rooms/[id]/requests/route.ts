import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { speakerRequests } from "@/db/schema";
import { badRequest, forbidden, getParticipant, getRoom, requireAuthenticatedUser, roomIdSchema } from "@/lib/voice-rooms";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const room = await getRoom(id);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  const participant = await getParticipant(id, auth.user.id);
  if (!participant) return forbidden("Join the room first.");
  const requests = await getDb().select().from(speakerRequests).where(and(
    eq(speakerRequests.roomId, id),
    room.hostId === auth.user.id ? eq(speakerRequests.status, "pending") : eq(speakerRequests.userId, auth.user.id),
  )).orderBy(desc(speakerRequests.createdAt));
  return NextResponse.json({ requests });
}

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!roomIdSchema.safeParse(id).success) return badRequest("Invalid room ID");
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const room = await getRoom(id);
  const participant = await getParticipant(id, auth.user.id);
  if (!room || room.status !== "live" || !participant) return forbidden("Join the live room before requesting to speak.");
  if (participant.role !== "listener") return badRequest("Only listeners can request to speak.");

  const [request] = await getDb().insert(speakerRequests).values({ roomId: id, userId: auth.user.id }).onConflictDoNothing().returning();
  if (!request) return NextResponse.json({ error: "You already have an active request." }, { status: 409 });
  return NextResponse.json({ request }, { status: 201 });
}
