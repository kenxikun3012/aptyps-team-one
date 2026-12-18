import { and, eq, isNotNull } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { profiles, skills, userEnrollments, userSkills } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth/session";

const skillProfileSchema = z.record(z.string(), z.unknown()).nullable().optional();
const profileSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
  professionalTitle: z.string().trim().max(100).default(""),
  biography: z.string().trim().max(500).default(""),
  interests: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
  existingSkills: z.array(z.string().trim().min(1).max(50)).max(50).default([]),
  avatarDataUrl: z.string().max(3_000_000).default(""),
  publicAchievementCourseIds: z.array(z.string().max(100)).max(100).default([]),
  skillProfile: skillProfileSchema,
});
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { mainProfileUpdateSchema } from "@/lib/profile-identity";
import { getOwnProfiles } from "@/lib/profile-service";
import { createDownloadUrl } from "@/lib/storage";
import { isPresetAllowedForGender } from "@/lib/profile-identity";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const db = getDb();
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, auth.user.id)).limit(1);
  const [manualRows, academyRows, completedRows] = await Promise.all([
    db.select({ name: skills.name, nameMy: skills.nameMy }).from(userSkills)
      .innerJoin(skills, eq(userSkills.skillId, skills.id))
      .where(and(eq(userSkills.userId, auth.user.id), eq(userSkills.source, "manual"))),
    db.select({ id: skills.id, name: skills.name, nameMy: skills.nameMy }).from(userSkills)
      .innerJoin(skills, eq(userSkills.skillId, skills.id))
      .where(and(eq(userSkills.userId, auth.user.id), eq(userSkills.source, "academy"))),
    db.select({ courseId: userEnrollments.courseId, completedAt: userEnrollments.completedAt }).from(userEnrollments)
      .where(and(eq(userEnrollments.userId, auth.user.id), isNotNull(userEnrollments.completedAt))),
  ]);
  return NextResponse.json({
    profile: profile ? {
      displayName: profile.displayName,
      professionalTitle: profile.professionalTitle,
      biography: profile.bio ?? "",
      interests: profile.interests,
      avatarDataUrl: profile.avatarDataUrl ?? "",
      publicAchievementCourseIds: profile.publicAchievementCourseIds,
      skillProfile: profile.skillProfile,
    } : null,
    manualSkills: manualRows.map((row) => row.name),
    academySkills: academyRows.map((row) => ({ id: row.id, name: row.name, nameMy: row.nameMy ?? row.name })),
    completedCourses: completedRows.map((row) => ({ id: row.courseId, completedAt: row.completedAt?.toISOString() ?? null })),
  });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the profile fields and try again." }, { status: 400 });

  const input = parsed.data;
  const manualSkills = [...new Map(input.existingSkills.map((name) => [name.toLocaleLowerCase(), name])).values()];
  const db = getDb();
  await db.insert(profiles).values({
    userId: auth.user.id,
    displayName: input.displayName,
    professionalTitle: input.professionalTitle,
    bio: input.biography,
    interests: input.interests,
    avatarDataUrl: input.avatarDataUrl || null,
    publicAchievementCourseIds: input.publicAchievementCourseIds,
    skillProfile: input.skillProfile ?? null,
    visibility: input.skillProfile?.published === true || !input.skillProfile ? "members_only" : "private",
  }).onConflictDoUpdate({
    target: profiles.userId,
    set: {
      displayName: input.displayName,
      professionalTitle: input.professionalTitle,
      bio: input.biography,
      interests: input.interests,
      avatarDataUrl: input.avatarDataUrl || null,
      publicAchievementCourseIds: input.publicAchievementCourseIds,
      skillProfile: input.skillProfile ?? null,
      visibility: input.skillProfile?.published === true || !input.skillProfile ? "members_only" : "private",
      updatedAt: new Date(),
    },
  });

  const existingManualRows = await db.select({ id: userSkills.id, name: skills.name }).from(userSkills)
    .innerJoin(skills, eq(userSkills.skillId, skills.id))
    .where(and(eq(userSkills.userId, auth.user.id), eq(userSkills.source, "manual")));
  const desired = new Set(manualSkills.map((name) => name.toLocaleLowerCase()));
  for (const row of existingManualRows) {
    if (!desired.has(row.name.toLocaleLowerCase())) {
      await db.delete(userSkills).where(and(eq(userSkills.id, row.id), eq(userSkills.userId, auth.user.id)));
    }
  }
  for (const name of manualSkills) {
    await db.insert(skills).values({ name, category: "professional" }).onConflictDoNothing();
    const [skill] = await db.select({ id: skills.id }).from(skills).where(eq(skills.name, name)).limit(1);
    if (skill) await db.insert(userSkills).values({ userId: auth.user.id, skillId: skill.id, source: "manual" }).onConflictDoNothing();
  }

  return NextResponse.json({ ok: true });
  const { profile, secondary } = await getOwnProfiles(auth.user.id);
  if (!profile) return NextResponse.json({ error: "Profile unavailable" }, { status: 404 });
  return NextResponse.json({
    profile: { ...profile, avatarUrl: profile.avatarKey ? await createDownloadUrl(profile.avatarKey) : null },
    secondary,
  });
}

export async function PATCH(request: Request) {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const parsed = mainProfileUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid profile" }, { status: 400 });
  if (parsed.data.gender) {
    const current = await getOwnProfiles(auth.user.id);
    if (current.secondary && !isPresetAllowedForGender(parsed.data.gender, current.secondary.avatarPreset)) return NextResponse.json({ error: "Update or remove your secondary profile avatar before changing gender." }, { status: 400 });
  }
  const values = { ...parsed.data, updatedAt: new Date(), bio: parsed.data.bio ?? null, professionalTitle: parsed.data.professionalTitle ?? null, phone: parsed.data.phone ?? null };
  const [profile] = await getDb().update(profiles).set(values).where(eq(profiles.userId, auth.user.id)).returning();
  if (!profile) return NextResponse.json({ error: "Profile unavailable" }, { status: 404 });
  return NextResponse.json({ profile: { ...profile, avatarUrl: profile.avatarKey ? await createDownloadUrl(profile.avatarKey) : null } });
}
