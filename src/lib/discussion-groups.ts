import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { discussionGroupMembers, discussionGroups } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/voice-rooms";

export const groupIdSchema = z.string().uuid();
export const groupSlugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export function groupError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export function slugifyGroupName(name: string) {
  const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug || `group-${crypto.randomUUID().slice(0, 8)}`;
}

export async function getGroup(groupId: string) {
  const [group] = await getDb().select().from(discussionGroups).where(and(
    eq(discussionGroups.id, groupId),
    isNull(discussionGroups.deletedAt),
  )).limit(1);
  return group;
}

export async function getGroupMembership(groupId: string, userId: string) {
  const [membership] = await getDb().select().from(discussionGroupMembers).where(and(
    eq(discussionGroupMembers.groupId, groupId),
    eq(discussionGroupMembers.userId, userId),
  )).limit(1);
  return membership;
}

export async function requireGroupMember(groupId: string, options: { admin?: boolean } = {}) {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth;
  const group = await getGroup(groupId);
  if (!group) return { response: groupError("Group not found", 404) } as const;
  const membership = await getGroupMembership(groupId, auth.user.id);
  if (!membership || membership.status !== "active") return { response: groupError("Group membership required", 403) } as const;
  if (options.admin && membership.role !== "owner" && membership.role !== "admin") {
    return { response: groupError("Group admin permission required", 403) } as const;
  }
  return { user: auth.user, group, membership } as const;
}
