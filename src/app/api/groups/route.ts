import { NextResponse } from "next/server";
import { and, desc, eq, ilike, inArray, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { discussionGroupMembers, discussionGroups } from "@/db/schema";
import { getAuthenticatedUser, requireAuthenticatedUser } from "@/lib/auth/session";
import { groupError, slugifyGroupName } from "@/lib/discussion-groups";
import { resolveDisplayNames } from "@/lib/member-names";
import { createDownloadUrl } from "@/lib/storage";

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).default(""),
  category: z.string().trim().min(2).max(40).default("general"),
  visibility: z.enum(["public", "private"]).default("public"),
  joinPolicy: z.enum(["open", "approval", "invite_only"]).default("open"),
  rules: z.string().trim().max(2000).optional(),
  coverImageKey: z.string().max(200).optional(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim();
  const category = searchParams.get("category")?.trim();
  const db = getDb();
  const viewer = await getAuthenticatedUser();

  const myMemberships = viewer
    ? await db
        .select({
          groupId: discussionGroupMembers.groupId,
          status: discussionGroupMembers.status,
          role: discussionGroupMembers.role,
        })
        .from(discussionGroupMembers)
        .where(eq(discussionGroupMembers.userId, viewer.id))
    : [];
  const membershipByGroup = new Map(myMemberships.map((m) => [m.groupId, m]));
  const joinedIds = myMemberships.filter((m) => m.status === "active" || m.status === "pending").map((m) => m.groupId);

  const visibilityFilter = joinedIds.length
    ? or(eq(discussionGroups.visibility, "public"), inArray(discussionGroups.id, joinedIds))!
    : eq(discussionGroups.visibility, "public");
  const filters = [visibilityFilter, isNull(discussionGroups.deletedAt)];
  if (category && category.toLowerCase() !== "all") filters.push(eq(discussionGroups.category, category));
  if (query) filters.push(or(ilike(discussionGroups.name, `%${query}%`), ilike(discussionGroups.description, `%${query}%`), ilike(discussionGroups.category, `%${query}%`))!);

  const rows = await db
    .select()
    .from(discussionGroups)
    .where(and(...filters))
    .orderBy(desc(discussionGroups.updatedAt))
    .limit(50);

  const groupIds = rows.map((row) => row.id);
  const [memberCounts, ownerNames] = await Promise.all([
    groupIds.length
      ? db
          .select({
            groupId: discussionGroupMembers.groupId,
            count: sql<number>`count(*)::int`,
          })
          .from(discussionGroupMembers)
          .where(and(inArray(discussionGroupMembers.groupId, groupIds), eq(discussionGroupMembers.status, "active")))
          .groupBy(discussionGroupMembers.groupId)
      : Promise.resolve([]),
    resolveDisplayNames(rows.map((row) => row.ownerId)),
  ]);
  const countByGroup = new Map(memberCounts.map((row) => [row.groupId, row.count]));

  const groups = await Promise.all(rows.map(async (group) => {
    const mine = membershipByGroup.get(group.id);
    return {
      ...group,
      coverImageUrl: group.coverUrl ? await createDownloadUrl(group.coverUrl) : null,
      memberCount: countByGroup.get(group.id) ?? 1,
      ownerName: ownerNames[group.ownerId] ?? "Member",
      myStatus: mine?.status ?? null,
      myRole: mine?.role ?? null,
    };
  }));

  return NextResponse.json({ groups });
}

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return groupError("Please provide valid group details.", 400);
  const { coverImageKey, ...groupData } = parsed.data;
  if (coverImageKey && !isOwnedCoverKey(coverImageKey, "discussion-group-covers", auth.user.id)) {
    return groupError("Invalid group cover image.", 400);
  }
  const db = getDb();
  const baseSlug = slugifyGroupName(groupData.name);
  const slug = `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;
  const groupId = crypto.randomUUID();
  const [[group]] = await db.batch([
    db.insert(discussionGroups).values({
      id: groupId,
      ...groupData,
      slug,
      coverUrl: coverImageKey ?? null,
      ownerId: auth.user.id,
    }).returning(),
    db.insert(discussionGroupMembers).values({ groupId, userId: auth.user.id, role: "owner", status: "active", joinedAt: new Date() }),
  ]);
  return NextResponse.json({ group }, { status: 201 });
}

function isOwnedCoverKey(key: string, folder: string, userId: string) {
  return new RegExp(`^${folder}/${userId}/[0-9a-f-]+\\.(jpeg|png|webp|gif)$`).test(key);
}
