import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { discussionGroupMembers } from "@/db/schema";
import { getGroup, getGroupMembership, groupError, groupIdSchema } from "@/lib/discussion-groups";
import { requireAuthenticatedUser } from "@/lib/voice-rooms";
import { resolveOwnedSelection } from "@/lib/profile-service";

export async function POST(request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const group = await getGroup(groupId);
  if (!group) return groupError("Group not found", 404);
  const existing = await getGroupMembership(groupId, auth.user.id);
  if (existing?.status === "active") return NextResponse.json({ membership: existing });
  if (existing?.status === "blocked") return groupError("You cannot join this group", 403);
  const status = group.joinPolicy === "open" ? "active" : group.joinPolicy === "approval" ? "pending" : "invited";
  const selection = await resolveOwnedSelection(auth.user.id, await request.json().catch(() => ({})));
  if (!selection) return groupError("Invalid profile selection", 400);
  const [membership] = existing
    ? await getDb().update(discussionGroupMembers).set({ status, profileType: selection.profileType, secondaryProfileId: selection.secondaryProfileId, updatedAt: new Date(), joinedAt: status === "active" ? new Date() : null }).where(and(eq(discussionGroupMembers.groupId, groupId), eq(discussionGroupMembers.userId, auth.user.id))).returning()
    : await getDb().insert(discussionGroupMembers).values({ groupId, userId: auth.user.id, status, profileType: selection.profileType, secondaryProfileId: selection.secondaryProfileId, joinedAt: status === "active" ? new Date() : null }).returning();
  return NextResponse.json({ membership }, { status: status === "active" ? 200 : 202 });
}
