import { NextResponse } from "next/server";
import { and, desc, eq, ilike, isNull, or } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { discussionGroupMembers, discussionGroups } from "@/db/schema";
import { groupError, slugifyGroupName } from "@/lib/discussion-groups";
import { requireAuthenticatedUser } from "@/lib/voice-rooms";

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).default(""),
  category: z.string().trim().min(2).max(40).default("general"),
  visibility: z.enum(["public", "private"]).default("public"),
  joinPolicy: z.enum(["open", "approval", "invite_only"]).default("open"),
  rules: z.string().trim().max(2000).optional(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim();
  const category = searchParams.get("category")?.trim();
  const filters = [eq(discussionGroups.visibility, "public"), isNull(discussionGroups.deletedAt)];
  if (category) filters.push(eq(discussionGroups.category, category));
  if (query) filters.push(or(ilike(discussionGroups.name, `%${query}%`), ilike(discussionGroups.description, `%${query}%`))!);
  const groups = await getDb().select().from(discussionGroups).where(and(...filters)).orderBy(desc(discussionGroups.updatedAt)).limit(50);
  return NextResponse.json({ groups });
}

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return groupError("Please provide valid group details.", 400);
  const db = getDb();
  const baseSlug = slugifyGroupName(parsed.data.name);
  const slug = `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;
  const group = await db.transaction(async (tx) => {
    const [created] = await tx.insert(discussionGroups).values({
      ...parsed.data,
      slug,
      ownerId: auth.user.id,
    }).returning();
    await tx.insert(discussionGroupMembers).values({ groupId: created.id, userId: auth.user.id, role: "owner", status: "active", joinedAt: new Date() });
    return created;
  });
  return NextResponse.json({ group }, { status: 201 });
}
