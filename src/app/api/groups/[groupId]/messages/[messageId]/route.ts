import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { discussionMessages } from "@/db/schema";
import { groupError, groupIdSchema, requireGroupMember } from "@/lib/discussion-groups";

export async function DELETE(_request: Request, { params }: { params: Promise<{ groupId: string; messageId: string }> }) {
  const { groupId, messageId } = await params;
  if (!groupIdSchema.safeParse(groupId).success || !z.string().uuid().safeParse(messageId).success) return groupError("Invalid message", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  if (!("membership" in access)) return groupError("Group membership required", 403);
  const [message] = await getDb().select().from(discussionMessages).where(and(eq(discussionMessages.id, messageId), eq(discussionMessages.groupId, groupId))).limit(1);
  if (!message) return groupError("Message not found", 404);
  if (message.senderId !== access.user.id && access.membership.role !== "owner" && access.membership.role !== "admin") return groupError("You cannot delete this message", 403);
  await getDb().update(discussionMessages).set({ deletedAt: new Date(), updatedAt: new Date() }).where(eq(discussionMessages.id, messageId));
  return new NextResponse(null, { status: 204 });
}
