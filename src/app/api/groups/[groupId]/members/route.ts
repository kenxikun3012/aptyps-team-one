import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { discussionGroupMembers } from "@/db/schema";
import { groupError, groupIdSchema, requireGroupMember } from "@/lib/discussion-groups";

export async function GET(_request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  const members = await getDb().select().from(discussionGroupMembers).where(eq(discussionGroupMembers.groupId, groupId));
  return NextResponse.json({ members });
}
