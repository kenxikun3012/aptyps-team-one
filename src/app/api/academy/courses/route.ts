import { asc, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { academyCourseSkills, academyCourses, academyLessons, skills } from "@/db/schema";
import type { LessonContent } from "@/components/atu/academy/lesson-content";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const catalog = await db.select().from(academyCourses)
    .where(eq(academyCourses.isPublished, true))
    .orderBy(asc(academyCourses.category), asc(academyCourses.title));
  if (!catalog.length) return NextResponse.json({ courses: [], lessons: [] });

  const ids = catalog.map((course) => course.id);
  const [lessonRows, skillRows] = await Promise.all([
    db.select().from(academyLessons).where(inArray(academyLessons.courseId, ids))
      .orderBy(asc(academyLessons.courseId), asc(academyLessons.position)),
    db.select({ courseId: academyCourseSkills.courseId, position: academyCourseSkills.position, name: skills.name, nameMy: skills.nameMy })
      .from(academyCourseSkills).innerJoin(skills, eq(academyCourseSkills.skillId, skills.id))
      .where(inArray(academyCourseSkills.courseId, ids))
      .orderBy(asc(academyCourseSkills.courseId), asc(academyCourseSkills.position)),
  ]);

  const lessonsByCourse = new Map<string, typeof lessonRows>();
  for (const lesson of lessonRows) lessonsByCourse.set(lesson.courseId, [...(lessonsByCourse.get(lesson.courseId) ?? []), lesson]);
  const skillsByCourse = new Map<string, typeof skillRows>();
  for (const skill of skillRows) skillsByCourse.set(skill.courseId, [...(skillsByCourse.get(skill.courseId) ?? []), skill]);

  return NextResponse.json({
    courses: catalog.map((course) => {
      const courseLessons = lessonsByCourse.get(course.id) ?? [];
      const courseSkills = skillsByCourse.get(course.id) ?? [];
      return {
        id: course.id,
        title: course.title,
        titleMy: course.titleMy,
        instructor: course.instructor,
        level: course.level,
        levelMy: course.levelMy,
        duration: course.duration,
        category: course.category,
        categoryMy: course.categoryMy,
        description: course.description,
        descriptionMy: course.descriptionMy,
        details: course.details,
        detailsMy: course.detailsMy,
        objectives: course.objectives,
        objectivesMy: course.objectivesMy,
        image: course.image,
        skills: courseSkills.map((skill) => skill.name),
        skillsMy: courseSkills.map((skill) => skill.nameMy ?? skill.name),
        lessons: courseLessons.map((lesson) => lesson.title),
        lessonsMy: courseLessons.map((lesson) => lesson.titleMy),
      };
    }),
    lessons: lessonRows.map((lesson) => ({
      ...lesson.content as LessonContent,
      id: lesson.id,
      courseId: lesson.courseId,
      index: lesson.position,
      title: lesson.title,
      titleMy: lesson.titleMy,
      readingMinutes: lesson.readingMinutes,
    })),
  });
}
