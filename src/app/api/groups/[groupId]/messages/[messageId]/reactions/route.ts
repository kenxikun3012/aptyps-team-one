import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { discussionMessageReactions, discussionMessages } from "@/db/schema";
import { groupError, groupIdSchema, requireGroupMember } from "@/lib/discussion-groups";

const emojiSchema = z.object({ emoji: z.enum(["❤️", "👍", "😂", "😮", "😢", "👏"]) });

function summarize(rows: { emoji: string; userId: string }[], userId: string) {
  const counts: Record<string, number> = {};
  const mine: string[] = [];
  for (const row of rows) {
    counts[row.emoji] = (counts[row.emoji] ?? 0) + 1;
    if (row.userId === userId) mine.push(row.emoji);
  }
  return { counts, mine };
}

export async function GET(_request: Request, { params }: { params: Promise<{ groupId: string; messageId: string }> }) {
  const { groupId, messageId } = await params;
  if (!groupIdSchema.safeParse(groupId).success || !z.string().uuid().safeParse(messageId).success) return groupError("Invalid message", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  const [message] = await getDb().select({ id: discussionMessages.id }).from(discussionMessages).where(and(eq(discussionMessages.id, messageId), eq(discussionMessages.groupId, groupId))).limit(1);
  if (!message) return groupError("Message not found", 404);
  const rows = await getDb().select({ emoji: discussionMessageReactions.emoji, userId: discussionMessageReactions.userId }).from(discussionMessageReactions).where(eq(discussionMessageReactions.messageId, messageId));
  return NextResponse.json(summarize(rows, access.user.id));
}

export async function POST(request: Request, { params }: { params: Promise<{ groupId: string; messageId: string }> }) {
  const { groupId, messageId } = await params;
  if (!groupIdSchema.safeParse(groupId).success || !z.string().uuid().safeParse(messageId).success) return groupError("Invalid message", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  const [message] = await getDb().select({ id: discussionMessages.id }).from(discussionMessages).where(and(eq(discussionMessages.id, messageId), eq(discussionMessages.groupId, groupId))).limit(1);
  if (!message) return groupError("Message not found", 404);
  const parsed = emojiSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return groupError("Invalid emoji", 400);
  const db = getDb();
  const [existing] = await db.select().from(discussionMessageReactions).where(and(eq(discussionMessageReactions.messageId, messageId), eq(discussionMessageReactions.userId, access.user.id), eq(discussionMessageReactions.emoji, parsed.data.emoji))).limit(1);
  if (existing) await db.delete(discussionMessageReactions).where(eq(discussionMessageReactions.id, existing.id));
  else await db.insert(discussionMessageReactions).values({ messageId, userId: access.user.id, emoji: parsed.data.emoji });
  const rows = await db.select({ emoji: discussionMessageReactions.emoji, userId: discussionMessageReactions.userId }).from(discussionMessageReactions).where(eq(discussionMessageReactions.messageId, messageId));
  return NextResponse.json({ reaction: existing ? null : { emoji: parsed.data.emoji }, ...summarize(rows, access.user.id) });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ groupId: string; messageId: string }> }) {
  const { groupId, messageId } = await params;
  if (!groupIdSchema.safeParse(groupId).success || !z.string().uuid().safeParse(messageId).success) return groupError("Invalid message", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  const emoji = new URL(request.url).searchParams.get("emoji") ?? "";
  if (!emojiSchema.safeParse({ emoji }).success) return groupError("Invalid emoji", 400);
  await getDb().delete(discussionMessageReactions).where(and(eq(discussionMessageReactions.messageId, messageId), eq(discussionMessageReactions.userId, access.user.id), eq(discussionMessageReactions.emoji, emoji)));
  return new NextResponse(null, { status: 204 });
}
