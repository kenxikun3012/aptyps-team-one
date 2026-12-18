import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { academyCourseSkills, userSkills } from "@/db/schema";

export async function awardAcademySkills(userId: string, courseId: string) {
  const db = getDb();
  const awarded = await db.select({ skillId: academyCourseSkills.skillId })
    .from(academyCourseSkills).where(eq(academyCourseSkills.courseId, courseId));
  for (const { skillId } of awarded) {
    await db.insert(userSkills).values({ userId, skillId, source: "academy", sourceCourseId: courseId })
      .onConflictDoNothing();
  }
}
