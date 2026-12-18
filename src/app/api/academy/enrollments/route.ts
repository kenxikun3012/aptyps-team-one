import { and, eq, inArray, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { academyCourses, academyLessonProgress, academyLessons, userEnrollments } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { awardAcademySkills } from "@/lib/academy-data";

const importSchema = z.object({
  enrollments: z.array(z.object({
    courseId: z.string().min(1).max(100),
    completedLessonIds: z.array(z.string().min(1).max(200)).max(500),
    lastAccessedLessonId: z.string().max(200).nullable().optional(),
    lastAccessedAt: z.string().datetime().nullable().optional(),
    completed: z.boolean().optional(),
    completedAt: z.string().datetime().nullable().optional(),
    enrolledAt: z.string().datetime().optional(),
  })).max(100),
});

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const db = getDb();
  const [rows, progress] = await Promise.all([
    db.select().from(userEnrollments).where(eq(userEnrollments.userId, auth.user.id)),
    db.select({ lessonId: academyLessonProgress.lessonId, completedAt: academyLessonProgress.completedAt })
      .from(academyLessonProgress).where(eq(academyLessonProgress.userId, auth.user.id)),
  ]);
  const completedByCourse = new Map<string, string[]>();
  const lessonCourses = new Map<string, string>();
  const lessonIds = progress.map((row) => row.lessonId);
  if (lessonIds.length) {
    const lessons = await db.select({ id: academyLessons.id, courseId: academyLessons.courseId })
      .from(academyLessons).where(inArray(academyLessons.id, lessonIds));
    for (const lesson of lessons) lessonCourses.set(lesson.id, lesson.courseId);
  }
  for (const row of progress) {
    if (!row.completedAt) continue;
    const courseId = lessonCourses.get(row.lessonId);
    if (courseId) completedByCourse.set(courseId, [...(completedByCourse.get(courseId) ?? []), row.lessonId]);
  }
  return NextResponse.json({ enrollments: rows.map((row) => ({
    courseId: row.courseId,
    enrolled: true as const,
    completedLessonIds: completedByCourse.get(row.courseId) ?? [],
    lastAccessedLessonId: row.lastAccessedLessonId,
    lastAccessedAt: row.lastAccessedAt?.toISOString() ?? null,
    completed: Boolean(row.completedAt),
    completedAt: row.completedAt?.toISOString() ?? null,
    enrolledAt: row.enrolledAt.toISOString(),
  })) });
}

export async function POST(request: NextRequest) {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const body = await request.json().catch(() => null);
  const imported = importSchema.safeParse(body);
  if (imported.success) {
    const db = getDb();
    const unavailableCourseIds: string[] = [];
    for (const legacy of imported.data.enrollments) {
      const lessonRows = await db.select({ id: academyLessons.id }).from(academyLessons)
        .where(eq(academyLessons.courseId, legacy.courseId));
      if (!lessonRows.length) { unavailableCourseIds.push(legacy.courseId); continue; }
      const allowedLessons = new Set(lessonRows.map((lesson) => lesson.id));
      const completedIds = [...new Set(legacy.completedLessonIds.filter((id) => allowedLessons.has(id)))];
      const lastLessonId = legacy.lastAccessedLessonId && allowedLessons.has(legacy.lastAccessedLessonId)
        ? legacy.lastAccessedLessonId
        : null;
      const isComplete = lessonRows.length > 0 && completedIds.length === lessonRows.length;
      const now = new Date();
      await db.insert(userEnrollments).values({
        userId: auth.user.id,
        courseId: legacy.courseId,
        enrolledAt: legacy.enrolledAt ? new Date(legacy.enrolledAt) : now,
        lastAccessedLessonId: lastLessonId,
        lastAccessedAt: legacy.lastAccessedAt ? new Date(legacy.lastAccessedAt) : null,
        completedAt: isComplete ? (legacy.completedAt ? new Date(legacy.completedAt) : now) : null,
      }).onConflictDoUpdate({
        target: [userEnrollments.userId, userEnrollments.courseId],
        set: {
          lastAccessedLessonId: legacy.lastAccessedLessonId ? lastLessonId : undefined,
          lastAccessedAt: legacy.lastAccessedAt ? new Date(legacy.lastAccessedAt) : undefined,
          completedAt: sql`coalesce(${userEnrollments.completedAt}, excluded.completed_at)`,
        },
      });
      for (const lessonId of completedIds) {
        await db.insert(academyLessonProgress).values({ userId: auth.user.id, lessonId, completedAt: now, lastAccessedAt: now })
          .onConflictDoUpdate({
            target: [academyLessonProgress.userId, academyLessonProgress.lessonId],
            set: {
              completedAt: sql`coalesce(${academyLessonProgress.completedAt}, excluded.completed_at)`,
              lastAccessedAt: sql`greatest(${academyLessonProgress.lastAccessedAt}, excluded.last_accessed_at)`,
            },
          });
      }
      if (isComplete) await awardAcademySkills(auth.user.id, legacy.courseId);
    }
    if (unavailableCourseIds.length) {
      return NextResponse.json({ error: "Some saved courses are not available in this database yet.", unavailableCourseIds }, { status: 409 });
    }
    return NextResponse.json({ ok: true });
  }

  const enrollmentSchema = z.object({ courseId: z.string().min(1).max(100) });
  const parsed = enrollmentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid enrollment request." }, { status: 400 });
  const db = getDb();
  const [course] = await db.select({ id: academyCourses.id })
    .from(academyCourses)
    .where(and(eq(academyCourses.id, parsed.data.courseId), eq(academyCourses.isPublished, true)))
    .limit(1);
  if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });
  await db.insert(userEnrollments).values({ userId: auth.user.id, courseId: course.id }).onConflictDoNothing();
  return NextResponse.json({ ok: true }, { status: 201 });
}
