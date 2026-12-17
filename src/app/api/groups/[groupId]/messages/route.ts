import { NextResponse } from "next/server";
import { and, desc, eq, isNull, lt } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { discussionMessages } from "@/db/schema";
import { groupError, groupIdSchema, requireGroupMember } from "@/lib/discussion-groups";

const messageSchema = z.object({
  body: z.string().trim().max(2000).optional(),
  replyToId: z.string().uuid().nullable().optional(),
  imageKey: z.string().regex(/^discussion-groups\/[0-9a-f-]+\/[0-9a-f-]+\/[0-9a-f-]+\.(jpeg|png|webp|gif)$/).optional(),
});

export async function GET(request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  const { searchParams } = new URL(request.url);
  const beforeValue = searchParams.get("before");
  const before = beforeValue ? new Date(beforeValue) : null;
  if (beforeValue && Number.isNaN(before?.getTime())) return groupError("Invalid message cursor", 400);
  const conditions = [eq(discussionMessages.groupId, groupId), isNull(discussionMessages.deletedAt)];
  if (before) conditions.push(lt(discussionMessages.createdAt, before));
  const messages = await getDb().select().from(discussionMessages).where(and(...conditions)).orderBy(desc(discussionMessages.createdAt)).limit(50);
  return NextResponse.json({ messages: messages.reverse(), hasMore: messages.length === 50 });
}

export async function POST(request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  const parsed = messageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || (!parsed.data.body && !parsed.data.imageKey)) return groupError("Message cannot be empty", 400);
  const imageKey = parsed.data.imageKey;
  if (imageKey && !imageKey.startsWith(`discussion-groups/${groupId}/${access.user.id}/`)) return groupError("Invalid image", 400);
  const [message] = await getDb().insert(discussionMessages).values({ groupId, senderId: access.user.id, body: parsed.data.body ?? null, messageType: imageKey ? "image" : "text", imageKey: imageKey ?? null, replyToId: parsed.data.replyToId ?? null }).returning();
  return NextResponse.json({ message }, { status: 201 });
}
