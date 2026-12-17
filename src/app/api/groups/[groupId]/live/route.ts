import { NextResponse } from "next/server";
import { rawSql } from "@neon/realtime";
import { auth } from "@/lib/auth/server";
import { realtime } from "@/lib/realtime/server";
import { getGroupMembership, groupError, groupIdSchema, getGroup } from "@/lib/discussion-groups";

export type GroupLiveRow = { id: string; groupId: string; senderId: string; body: string | null; messageType: "text" | "image" | "system"; imageKey: string | null; replyToId: string | null; createdAt: string };

export async function POST(_request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const { data: session } = await auth.getSession();
  const membership = session?.user?.id ? await getGroupMembership(groupId, session.user.id) : null;
  if (!session?.user?.id || !await getGroup(groupId) || !membership || membership.status !== "active") return groupError("Group membership required", 403);
  const query = rawSql<GroupLiveRow>(
    `SELECT id::text AS id, group_id::text AS "groupId", sender_id::text AS "senderId", body, message_type::text AS "messageType", image_key AS "imageKey", reply_to_id::text AS "replyToId", created_at::text AS "createdAt"
     FROM discussion_messages WHERE group_id = $1::uuid AND deleted_at IS NULL`,
    [groupId],
  );
  return NextResponse.json(await realtime.seal({ query }));
}
