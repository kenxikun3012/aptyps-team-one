import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { discussionGroupMembers } from "@/db/schema";
import { groupError, groupIdSchema, requireGroupMember } from "@/lib/discussion-groups";

export async function POST(_request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  if (!("membership" in access)) return access.response;
  if (access.membership.role === "owner") return groupError("Transfer ownership before leaving the group", 400);
  await getDb().delete(discussionGroupMembers).where(and(eq(discussionGroupMembers.groupId, groupId), eq(discussionGroupMembers.userId, access.user.id)));
  return NextResponse.json({ ok: true });
}
