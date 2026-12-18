import { and, asc, eq, inArray, isNotNull, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { profiles, skills, userEnrollments, userSkills } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const db = getDb();
  const rows = await db.select().from(profiles)
    .where(and(ne(profiles.userId, auth.user.id), ne(profiles.visibility, "private")))
    .orderBy(asc(profiles.displayName)).limit(100);
  if (!rows.length) return NextResponse.json({ members: [] });

  const ids = rows.map((profile) => profile.userId);
  const [skillRows, completedRows] = await Promise.all([
    db.select({ userId: userSkills.userId, id: skills.id, name: skills.name, nameMy: skills.nameMy })
      .from(userSkills).innerJoin(skills, eq(userSkills.skillId, skills.id))
      .where(and(inArray(userSkills.userId, ids), eq(userSkills.source, "academy")))
      .orderBy(asc(skills.name)),
    db.select({ userId: userEnrollments.userId, courseId: userEnrollments.courseId })
      .from(userEnrollments).where(and(inArray(userEnrollments.userId, ids), isNotNull(userEnrollments.completedAt))),
  ]);
  const skillsByUser = new Map<string, typeof skillRows>();
  for (const skill of skillRows) skillsByUser.set(skill.userId, [...(skillsByUser.get(skill.userId) ?? []), skill]);
  const coursesByUser = new Map<string, Set<string>>();
  for (const course of completedRows) {
    const selected = coursesByUser.get(course.userId) ?? new Set<string>();
    selected.add(course.courseId);
    coursesByUser.set(course.userId, selected);
  }

  return NextResponse.json({ members: rows.flatMap((profile) => {
    const settings = profile.skillProfile;
    if (settings && settings.published !== true) return [];
    const includeName = settings ? settings.includeName === true : true;
    const includeTitle = settings?.includeTitle === true;
    const includeBio = settings?.includeBio === true;
    const includePhoto = settings?.includePhoto === true;
    const acquired = skillsByUser.get(profile.userId) ?? [];
    const selectedSkillKeys = Array.isArray(settings?.selectedSkillKeys) ? new Set(settings.selectedSkillKeys.filter((key): key is string => typeof key === "string")) : new Set<string>();
    const visibleSkills = selectedSkillKeys.size
      ? acquired.filter((skill) => selectedSkillKeys.has(skill.id) || selectedSkillKeys.has(skill.name) || selectedSkillKeys.has(`academy:${skill.id}`))
      : acquired;
    const uniqueSkills = [...new Map(visibleSkills.map((skill) => [skill.id, skill])).values()];
    const completedIds = coursesByUser.get(profile.userId) ?? new Set<string>();
    const selectedCourseIds = settings
      ? new Set(Array.isArray(settings.selectedCourseIds) ? settings.selectedCourseIds.filter((id): id is string => typeof id === "string") : [])
      : new Set(profile.publicAchievementCourseIds);
    const completedCourses = [...completedIds].filter((id) => selectedCourseIds.has(id)).length;
    return [{
      id: profile.userId,
      name: includeName ? profile.displayName : "Private member",
      title: includeTitle ? profile.professionalTitle : "",
      bio: includeBio ? profile.bio ?? "" : "",
      avatar: includePhoto ? profile.avatarDataUrl ?? undefined : undefined,
      skills: uniqueSkills.map((skill) => skill.name),
      skillsMy: uniqueSkills.map((skill) => skill.nameMy ?? skill.name),
      completedCourses,
      available: settings?.includeAvailability === true && settings.availability !== "unavailable",
    }];
  }) });
}
