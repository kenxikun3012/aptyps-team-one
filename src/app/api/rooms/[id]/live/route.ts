import { NextResponse } from "next/server";
import { rawSql } from "@neon/realtime";
import { auth } from "@/lib/auth/server";
import { realtime } from "@/lib/realtime/server";
import { getParticipant, roomIdSchema } from "@/lib/voice-rooms";

export type RoomLiveRow = {
  id: string;
  sourceId: string;
  kind: "participant" | "request" | "room";
  userId: string;
  role: "host" | "speaker" | "listener" | null;
  status: "live" | "ended" | "pending" | "approved" | "rejected" | "cancelled" | null;
  isMuted: boolean | null;
};

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!roomIdSchema.safeParse(id).success) return NextResponse.json({ error: "Invalid room ID" }, { status: 400 });
  const { data: session } = await auth.getSession();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const participant = await getParticipant(id, session.user.id);
  if (!participant) return NextResponse.json({ error: "Room membership required" }, { status: 403 });

  const query = rawSql<RoomLiveRow>(
    `SELECT 'participant:' || id::text AS id, id::text AS "sourceId", 'participant'::text AS kind, user_id::text AS "userId", role::text AS role, NULL::text AS status, is_muted AS "isMuted"
     FROM room_participants
     WHERE room_id = $1::uuid
     UNION ALL
     SELECT 'request:' || id::text AS id, id::text AS "sourceId", 'request'::text AS kind, user_id::text AS "userId", NULL::text AS role, status::text AS status, NULL::boolean AS "isMuted"
     FROM speaker_requests
     WHERE room_id = $1::uuid AND status IN ('pending'::speaker_request_status, 'approved'::speaker_request_status, 'rejected'::speaker_request_status, 'cancelled'::speaker_request_status)
       AND (user_id = $2::uuid OR EXISTS (SELECT 1 FROM voice_rooms host_room WHERE host_room.id = $1::uuid AND host_room.host_id = $2::uuid))
     UNION ALL
     SELECT 'room:' || id::text AS id, id::text AS "sourceId", 'room'::text AS kind, ''::text AS "userId", NULL::text AS role, status::text AS status, NULL::boolean AS "isMuted"
     FROM voice_rooms
     WHERE id = $1::uuid`,
    [id, session.user.id],
  );
  return NextResponse.json(await realtime.seal({ query }));
}
