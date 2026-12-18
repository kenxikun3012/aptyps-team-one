import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import { academyCourseSkills, academyCourses, academyLessons, skills } from "@/db/schema";
import * as schema from "@/db/schema";
import { courses } from "@/components/atu/academy/course-data";
import { lessonsByCourse } from "@/components/atu/academy/lesson-data";

dotenv.config({ path: ".env.local" });
dotenv.config();

const branch = process.env.NEON_BRANCH?.trim().toLowerCase();
if (!branch || /^(main|master|prod|production|default)$/.test(branch)) {
  throw new Error("Academy catalog seeding is blocked unless NEON_BRANCH identifies a non-production branch.");
}
if (process.env.ALLOW_DEV_ACADEMY_SEED !== "true") {
  throw new Error("Set ALLOW_DEV_ACADEMY_SEED=true only after confirming this is a disposable development branch.");
}

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL_DIRECT;
if (!url) throw new Error("Set DATABASE_URL_UNPOOLED or DATABASE_URL_DIRECT for Academy catalog seeding.");

const db = drizzle(neon(url), { schema });

for (const course of courses) {
  await db.insert(academyCourses).values({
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
    isPublished: true,
  }).onConflictDoUpdate({
    target: academyCourses.id,
    set: {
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
      isPublished: true,
      updatedAt: new Date(),
    },
  });

  const lessons = lessonsByCourse[course.id] ?? [];
  for (const lesson of lessons) {
    const { id, courseId, index, title, titleMy, readingMinutes, ...content } = lesson;
    await db.insert(academyLessons).values({
      id,
      courseId,
      position: index,
      title,
      titleMy,
      readingMinutes,
      content,
    }).onConflictDoUpdate({
      target: academyLessons.id,
      set: { courseId, position: index, title, titleMy, readingMinutes, content, },
    });
  }

  for (const [position, name] of course.skills.entries()) {
    const nameMy = course.skillsMy[position] ?? name;
    await db.insert(skills).values({ name, nameMy, category: course.category, isActive: true })
      .onConflictDoUpdate({ target: skills.name, set: { nameMy, category: course.category, isActive: true } });
    const [skill] = await db.select({ id: skills.id }).from(skills).where(eq(skills.name, name)).limit(1);
    if (skill) await db.insert(academyCourseSkills).values({ courseId: course.id, skillId: skill.id, position })
      .onConflictDoUpdate({
        target: [academyCourseSkills.courseId, academyCourseSkills.skillId],
        set: { position },
      });
  }
}

process.stdout.write(`Loaded ${courses.length} Academy courses into the configured non-production branch.\n`);
