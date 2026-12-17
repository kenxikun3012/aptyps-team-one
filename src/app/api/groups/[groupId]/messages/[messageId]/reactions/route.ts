import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { discussionMessageReactions, discussionMessages } from "@/db/schema";
import { groupError, groupIdSchema, requireGroupMember } from "@/lib/discussion-groups";

const emojiSchema = z.object({ emoji: z.string().trim().min(1).max(16) });

export async function POST(request: Request, { params }: { params: Promise<{ groupId: string; messageId: string }> }) {
  const { groupId, messageId } = await params;
  if (!groupIdSchema.safeParse(groupId).success || !z.string().uuid().safeParse(messageId).success) return groupError("Invalid message", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  const [message] = await getDb().select({ id: discussionMessages.id }).from(discussionMessages).where(and(eq(discussionMessages.id, messageId), eq(discussionMessages.groupId, groupId))).limit(1);
  if (!message) return groupError("Message not found", 404);
  const parsed = emojiSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return groupError("Invalid emoji", 400);
  const [reaction] = await getDb().insert(discussionMessageReactions).values({ messageId, userId: access.user.id, emoji: parsed.data.emoji }).onConflictDoNothing().returning();
  return NextResponse.json({ reaction: reaction ?? null });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ groupId: string; messageId: string }> }) {
  const { groupId, messageId } = await params;
  if (!groupIdSchema.safeParse(groupId).success || !z.string().uuid().safeParse(messageId).success) return groupError("Invalid message", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  const emoji = new URL(request.url).searchParams.get("emoji") ?? "";
  if (!emoji || emoji.length > 16) return groupError("Invalid emoji", 400);
  await getDb().delete(discussionMessageReactions).where(and(eq(discussionMessageReactions.messageId, messageId), eq(discussionMessageReactions.userId, access.user.id), eq(discussionMessageReactions.emoji, emoji)));
  return new NextResponse(null, { status: 204 });
}
