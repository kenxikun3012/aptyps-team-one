import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { roomParticipants, voiceRooms } from "@/db/schema";
import { groupError, groupIdSchema, requireGroupMember } from "@/lib/discussion-groups";
import { uidForUser } from "@/lib/voice-rooms";
import { resolveOwnedSelection } from "@/lib/profile-service";

export async function POST(request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  if (!("group" in access)) return groupError("Group membership required", 403);
  const selection = await resolveOwnedSelection(access.user.id, await request.json().catch(() => ({})));
  if (!selection) return groupError("Invalid profile selection", 400);
  const db = getDb();
  const roomId = crypto.randomUUID();
  const agoraChannel = `heridea-group-${groupId.replaceAll("-", "").slice(0, 24)}-${crypto.randomUUID().slice(0, 8)}`;
  const [[room]] = await db.batch([
    db.insert(voiceRooms).values({
      id: roomId,
      name: `${access.group.name} voice room`,
      description: access.group.description,
      hostId: access.user.id,
      groupId,
      agoraChannel,
      category: access.group.category,
      isPrivate: access.group.visibility === "private",
    }).returning(),
    db.insert(roomParticipants).values({ roomId, userId: access.user.id, agoraUid: uidForUser(access.user.id, roomId), role: "host", isMuted: true, profileType: selection.profileType, secondaryProfileId: selection.secondaryProfileId }),
  ]);
  return NextResponse.json({ room }, { status: 201 });
}
