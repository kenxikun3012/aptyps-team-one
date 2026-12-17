import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { discussionGroups } from "@/db/schema";
import { getGroup, groupError, groupIdSchema, requireGroupMember } from "@/lib/discussion-groups";
import { requireAuthenticatedUser } from "@/lib/voice-rooms";

const updateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(500).optional(),
  category: z.string().trim().min(2).max(40).optional(),
  rules: z.string().trim().max(2000).nullable().optional(),
  visibility: z.enum(["public", "private"]).optional(),
  joinPolicy: z.enum(["open", "approval", "invite_only"]).optional(),
});

export async function GET(_request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const group = await getGroup(groupId);
  if (!group) return groupError("Group not found", 404);
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) {
    if (group.visibility === "private") return groupError("Group not found", 404);
    return NextResponse.json({ group });
  }
  const access = await requireGroupMember(groupId);
  if ("response" in access && group.visibility === "private") return groupError("Group not found", 404);
  return NextResponse.json({ group, membership: "membership" in access ? access.membership : null });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const access = await requireGroupMember(groupId, { admin: true });
  if ("response" in access) return access.response;
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return groupError("Invalid group details", 400);
  const [group] = await getDb().update(discussionGroups).set({ ...parsed.data, updatedAt: new Date() }).where(eq(discussionGroups.id, groupId)).returning();
  return NextResponse.json({ group });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  if (!("membership" in access) || access.membership.role !== "owner") return groupError("Only the owner can delete this group", 403);
  await getDb().update(discussionGroups).set({ deletedAt: new Date(), updatedAt: new Date() }).where(eq(discussionGroups.id, groupId));
  return new NextResponse(null, { status: 204 });
}
