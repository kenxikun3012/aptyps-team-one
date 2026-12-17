import { NextResponse } from "next/server";
import { rawSql } from "@neon/realtime";
import { auth } from "@/lib/auth/server";
import { realtime } from "@/lib/realtime/server";
import { getParticipant, roomIdSchema } from "@/lib/voice-rooms";

export type RoomLiveRow = {
  id: string;
  kind: "participant" | "request";
  userId: string;
  role: "host" | "speaker" | "listener" | null;
  status: "pending" | "approved" | "rejected" | "cancelled" | null;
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
    `SELECT id::text AS id, 'participant'::text AS kind, user_id::text AS "userId", role::text AS role, NULL::text AS status, is_muted AS "isMuted"
     FROM room_participants
     WHERE room_id = $1::uuid
     UNION ALL
     SELECT id::text AS id, 'request'::text AS kind, user_id::text AS "userId", NULL::text AS role, status::text AS status, NULL::boolean AS "isMuted"
     FROM speaker_requests
     WHERE room_id = $1::uuid AND status = 'pending'::speaker_request_status`,
    [id],
  );
  return NextResponse.json(await realtime.seal({ query }));
}
