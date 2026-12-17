import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { discussionGroupMembers } from "@/db/schema";
import { groupError, groupIdSchema, requireGroupMember } from "@/lib/discussion-groups";
import { resolveDisplayNames } from "@/lib/member-names";

export async function GET(_request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  const rows = await getDb().select().from(discussionGroupMembers).where(eq(discussionGroupMembers.groupId, groupId));
  const names = await resolveDisplayNames(rows.map((row) => row.userId));
  const members = rows.map((row) => ({ ...row, displayName: names[row.userId] }));
  return NextResponse.json({ members });
}
