import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { roomParticipants, speakerRequests } from "@/db/schema";
import { badRequest, forbidden, getRoom, requireAuthenticatedUser, roomIdSchema } from "@/lib/voice-rooms";

const actionSchema = z.object({ action: z.enum(["approve", "reject", "cancel"]) });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string; requestId: string }> }) {
  const { id, requestId } = await params;
  if (!roomIdSchema.safeParse(id).success || !roomIdSchema.safeParse(requestId).success) return badRequest("Invalid request ID");
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const room = await getRoom(id);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  const [speakerRequest] = await getDb().select().from(speakerRequests).where(and(
    eq(speakerRequests.id, requestId), eq(speakerRequests.roomId, id),
  )).limit(1);
  if (!speakerRequest) return NextResponse.json({ error: "Request not found" }, { status: 404 });

  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid request action");
  const action = parsed.data.action;
  if ((action === "approve" || action === "reject") && room.hostId !== auth.user.id) return forbidden("Only the host can manage speaker requests.");
  if (action === "cancel" && speakerRequest.userId !== auth.user.id) return forbidden();
  if (speakerRequest.status !== "pending") return badRequest("This request is no longer pending.");

  if (action === "approve") {
    const db = getDb();
    const [existingParticipant] = await db.select().from(roomParticipants).where(and(
      eq(roomParticipants.roomId, id), eq(roomParticipants.userId, speakerRequest.userId),
    )).limit(1);
    if (!existingParticipant) return badRequest("This request is no longer active.");
    const [[updatedRequest], [participant]] = await db.batch([
      db.update(speakerRequests).set({ status: "approved" }).where(and(
        eq(speakerRequests.id, requestId), eq(speakerRequests.status, "pending"),
      )).returning(),
      db.update(roomParticipants).set({ role: "speaker", isMuted: true, lastSeenAt: new Date() }).where(and(
        eq(roomParticipants.roomId, id), eq(roomParticipants.userId, speakerRequest.userId),
      )).returning(),
    ]);
    if (!updatedRequest || !participant) return badRequest("This request is no longer active.");
    return NextResponse.json({ request: updatedRequest, participant });
  }

  const nextStatus = action === "reject" ? "rejected" : "cancelled";
  const [updated] = await getDb().update(speakerRequests).set({ status: nextStatus }).where(eq(speakerRequests.id, requestId)).returning();
  return NextResponse.json({ request: updated });
}
