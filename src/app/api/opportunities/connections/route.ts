import { and, asc, eq, or } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { profiles, userConnections } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth/session";

const createSchema = z.object({ memberId: z.string().uuid() });

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const rows = await getDb().select().from(userConnections)
    .where(or(eq(userConnections.userAId, auth.user.id), eq(userConnections.userBId, auth.user.id)))
    .orderBy(asc(userConnections.createdAt));
  return NextResponse.json({ connections: rows.map((row) => ({
    id: row.id,
    memberId: row.userAId === auth.user.id ? row.userBId : row.userAId,
    requestedById: row.requestedById,
    status: row.status,
  })) });
}

export async function POST(request: NextRequest) {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || parsed.data.memberId === auth.user.id) {
    return NextResponse.json({ error: "Choose a valid member." }, { status: 400 });
  }
  const db = getDb();
  const [target] = await db.select({ userId: profiles.userId, skillProfile: profiles.skillProfile }).from(profiles)
    .where(and(
      eq(profiles.userId, parsed.data.memberId),
      or(eq(profiles.visibility, "members_only"), eq(profiles.visibility, "public")),
    )).limit(1);
  if (!target || (target.skillProfile && target.skillProfile.published !== true)) {
    return NextResponse.json({ error: "Member not found." }, { status: 404 });
  }

  const [userAId, userBId] = [auth.user.id, target.userId].sort();
  const [existing] = await db.select().from(userConnections)
    .where(and(eq(userConnections.userAId, userAId), eq(userConnections.userBId, userBId))).limit(1);
  if (existing?.status === "accepted") return NextResponse.json({ connection: { id: existing.id, status: existing.status } });
  if (existing?.status === "blocked") return NextResponse.json({ error: "This connection is unavailable." }, { status: 403 });
  if (existing?.status === "pending") return NextResponse.json({ connection: { id: existing.id, status: existing.status }, ok: true });

  const [connection] = existing
    ? await db.update(userConnections).set({ requestedById: auth.user.id, status: "pending", updatedAt: new Date() })
      .where(eq(userConnections.id, existing.id)).returning()
    : await db.insert(userConnections).values({ userAId, userBId, requestedById: auth.user.id, status: "pending" }).returning();
  return NextResponse.json({ connection: { id: connection.id, status: connection.status } }, { status: 201 });
}
