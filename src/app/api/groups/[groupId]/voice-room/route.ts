import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { roomParticipants, voiceRooms } from "@/db/schema";
import { groupError, groupIdSchema, requireGroupMember } from "@/lib/discussion-groups";
import { uidForUser } from "@/lib/voice-rooms";

export async function POST(_request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  if (!("group" in access)) return groupError("Group membership required", 403);
  const db = getDb();
  const agoraChannel = `heridea-group-${groupId.replaceAll("-", "").slice(0, 24)}-${crypto.randomUUID().slice(0, 8)}`;
  const room = await db.transaction(async (tx) => {
    const [created] = await tx.insert(voiceRooms).values({
      name: `${access.group.name} voice room`,
      description: access.group.description,
      hostId: access.user.id,
      groupId,
      agoraChannel,
      category: access.group.category,
      isPrivate: access.group.visibility === "private",
    }).returning();
    await tx.insert(roomParticipants).values({ roomId: created.id, userId: access.user.id, agoraUid: uidForUser(access.user.id, created.id), role: "host", isMuted: true });
    return created;
  });
  return NextResponse.json({ room }, { status: 201 });
}
