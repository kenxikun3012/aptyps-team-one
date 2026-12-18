import { NextResponse } from "next/server";
import { rawSql } from "@neon/realtime";
import { auth } from "@/lib/auth/server";
import { realtime } from "@/lib/realtime/server";
import { getGroupMembership, groupError, groupIdSchema, getGroup } from "@/lib/discussion-groups";

export type GroupLiveRow = { id: string; groupId: string; displayName: string; isMine: boolean; body: string | null; messageType: "text" | "image" | "system"; imageKey: string | null; replyToId: string | null; createdAt: string };

export async function POST(_request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const { data: session } = await auth.getSession();
  const membership = session?.user?.id ? await getGroupMembership(groupId, session.user.id) : null;
  if (!session?.user?.id || !await getGroup(groupId) || !membership || membership.status !== "active") return groupError("Group membership required", 403);
  const query = rawSql<GroupLiveRow>(
    `SELECT m.id::text AS id, m.group_id::text AS "groupId",
       CASE WHEN m.profile_type = 'secondary' THEN COALESCE(sp.display_name, p.display_name) ELSE p.display_name END AS "displayName",
       (m.sender_id = $2::uuid) AS "isMine", m.body, m.message_type::text AS "messageType", m.image_key AS "imageKey", m.reply_to_id::text AS "replyToId", m.created_at::text AS "createdAt"
     FROM discussion_messages m
     LEFT JOIN profiles p ON p.user_id = m.sender_id
     LEFT JOIN secondary_profiles sp ON sp.id = m.secondary_profile_id AND sp.owner_user_id = m.sender_id
     WHERE m.group_id = $1::uuid AND m.deleted_at IS NULL`,
    [groupId, session.user.id],
  );
  return NextResponse.json(await realtime.seal({ query }));
}
