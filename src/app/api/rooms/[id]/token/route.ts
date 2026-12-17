import { NextResponse } from "next/server";
import { createAgoraToken } from "@/lib/agora";
import { getParticipant, getRoom, requireAuthenticatedUser, roomIdSchema } from "@/lib/voice-rooms";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!roomIdSchema.safeParse(id).success) return NextResponse.json({ error: "Invalid room ID" }, { status: 400 });
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const room = await getRoom(id);
  const participant = await getParticipant(id, auth.user.id);
  if (!room || room.status !== "live" || !participant) return NextResponse.json({ error: "Room membership required." }, { status: 403 });

  const canPublish = participant.role === "host" || participant.role === "speaker";
  const result = createAgoraToken(room.agoraChannel, participant.agoraUid, canPublish);
  return NextResponse.json({ ...result, channel: room.agoraChannel, uid: participant.agoraUid, role: participant.role });
}
