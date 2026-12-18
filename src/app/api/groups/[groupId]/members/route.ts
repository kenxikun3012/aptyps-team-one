import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { discussionGroupMembers } from "@/db/schema";
import { groupError, groupIdSchema, requireGroupMember } from "@/lib/discussion-groups";
import { publicIdentityForUser } from "@/lib/profile-service";

export async function GET(_request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  const rows = await getDb().select().from(discussionGroupMembers).where(eq(discussionGroupMembers.groupId, groupId));
  const members = await Promise.all(rows.map(async (row) => ({
    id: row.id, role: row.role, status: row.status,
    ...(await publicIdentityForUser(row.userId, row.profileType, row.secondaryProfileId)),
  })));
  return NextResponse.json({ members });
}
