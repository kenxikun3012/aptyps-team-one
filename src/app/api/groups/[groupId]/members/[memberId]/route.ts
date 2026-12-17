import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { discussionGroupMembers } from "@/db/schema";
import { groupError, groupIdSchema, requireGroupMember } from "@/lib/discussion-groups";

const input = z.object({ action: z.enum(["approve", "reject", "promote", "demote", "remove", "block"]) });

export async function PATCH(request: Request, { params }: { params: Promise<{ groupId: string; memberId: string }> }) {
  const { groupId, memberId } = await params;
  if (!groupIdSchema.safeParse(groupId).success || !z.string().uuid().safeParse(memberId).success) return groupError("Invalid member", 400);
  const access = await requireGroupMember(groupId, { admin: true });
  if ("response" in access) return access.response;
  if (!("membership" in access)) return groupError("Group admin permission required", 403);
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return groupError("Invalid member action", 400);
  const [target] = await getDb().select().from(discussionGroupMembers).where(and(eq(discussionGroupMembers.id, memberId), eq(discussionGroupMembers.groupId, groupId))).limit(1);
  if (!target) return groupError("Member not found", 404);
  if (target.role === "owner") return groupError("The owner cannot be changed", 403);
  if (parsed.data.action === "promote" && access.membership.role !== "owner") return groupError("Only the owner can promote admins", 403);
  if (parsed.data.action === "demote" && access.membership.role !== "owner") return groupError("Only the owner can demote admins", 403);
  if (parsed.data.action === "remove") { await getDb().delete(discussionGroupMembers).where(eq(discussionGroupMembers.id, memberId)); return NextResponse.json({ ok: true }); }
  const values = parsed.data.action === "approve" ? { status: "active" as const, joinedAt: new Date(), updatedAt: new Date() } : parsed.data.action === "reject" ? { status: "blocked" as const, updatedAt: new Date() } : parsed.data.action === "block" ? { status: "blocked" as const, updatedAt: new Date() } : parsed.data.action === "promote" ? { role: "admin" as const, updatedAt: new Date() } : { role: "member" as const, updatedAt: new Date() };
  const [member] = await getDb().update(discussionGroupMembers).set(values).where(eq(discussionGroupMembers.id, memberId)).returning();
  return NextResponse.json({ member });
}
