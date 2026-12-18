import { and, count, eq, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { academyLessonProgress, academyLessons, userEnrollments } from "@/db/schema";
import { awardAcademySkills } from "@/lib/academy-data";
import { requireAuthenticatedUser } from "@/lib/auth/session";

const progressSchema = z.object({
  lessonId: z.string().min(1).max(200),
  action: z.enum(["visit", "complete"]),
});

export async function POST(request: NextRequest, context: { params: Promise<{ courseId: string }> }) {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const { courseId } = await context.params;
  const parsed = progressSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid lesson progress update." }, { status: 400 });

  const db = getDb();
  const [lesson] = await db.select({ id: academyLessons.id }).from(academyLessons)
    .where(and(eq(academyLessons.id, parsed.data.lessonId), eq(academyLessons.courseId, courseId)))
    .limit(1);
  if (!lesson) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });

  const now = new Date();
  await db.insert(userEnrollments).values({
    userId: auth.user.id,
    courseId,
    lastAccessedLessonId: lesson.id,
    lastAccessedAt: now,
  }).onConflictDoUpdate({
    target: [userEnrollments.userId, userEnrollments.courseId],
    set: { lastAccessedLessonId: lesson.id, lastAccessedAt: now },
  });

  await db.insert(academyLessonProgress).values({
    userId: auth.user.id,
    lessonId: lesson.id,
    completedAt: parsed.data.action === "complete" ? now : null,
    lastAccessedAt: now,
  }).onConflictDoUpdate({
    target: [academyLessonProgress.userId, academyLessonProgress.lessonId],
    set: {
      lastAccessedAt: now,
      ...(parsed.data.action === "complete" ? { completedAt: sql`coalesce(${academyLessonProgress.completedAt}, ${now})` } : {}),
    },
  });

  if (parsed.data.action === "complete") {
    const [{ totalLessons }] = await db.select({ totalLessons: count() }).from(academyLessons)
      .where(eq(academyLessons.courseId, courseId));
    const [{ completedLessons }] = await db.select({ completedLessons: count() })
      .from(academyLessonProgress)
      .innerJoin(academyLessons, eq(academyLessonProgress.lessonId, academyLessons.id))
      .where(and(
        eq(academyLessonProgress.userId, auth.user.id),
        eq(academyLessons.courseId, courseId),
        sql`${academyLessonProgress.completedAt} is not null`,
      ));
    if (totalLessons > 0 && completedLessons >= totalLessons) {
      await db.update(userEnrollments).set({ completedAt: now }).where(and(
        eq(userEnrollments.userId, auth.user.id), eq(userEnrollments.courseId, courseId),
      ));
      await awardAcademySkills(auth.user.id, courseId);
    }
  }

  const [enrollment] = await db.select().from(userEnrollments).where(and(
    eq(userEnrollments.userId, auth.user.id), eq(userEnrollments.courseId, courseId),
  )).limit(1);
  const completedRows = await db.select({ lessonId: academyLessonProgress.lessonId }).from(academyLessonProgress)
    .innerJoin(academyLessons, eq(academyLessonProgress.lessonId, academyLessons.id))
    .where(and(
      eq(academyLessonProgress.userId, auth.user.id),
      eq(academyLessons.courseId, courseId),
      sql`${academyLessonProgress.completedAt} is not null`,
    ));
  return NextResponse.json({ enrollment: {
    courseId,
    enrolled: true,
    completedLessonIds: completedRows.map((row) => row.lessonId),
    lastAccessedLessonId: enrollment?.lastAccessedLessonId ?? lesson.id,
    lastAccessedAt: enrollment?.lastAccessedAt?.toISOString() ?? now.toISOString(),
    completed: Boolean(enrollment?.completedAt),
    completedAt: enrollment?.completedAt?.toISOString() ?? null,
    enrolledAt: enrollment?.enrolledAt.toISOString() ?? now.toISOString(),
  } });
}
