import { courses } from "./course-data";
import { lessonContent } from "./lesson-content";
import { moreLessonContent } from "./lesson-content-more";
import type { LessonContent } from "./lesson-content";

const contentByCourse: Record<string, LessonContent[]> = { ...lessonContent, ...moreLessonContent };

export type CourseLesson = LessonContent & {
  id: string;
  courseId: string;
  index: number;
  title: string;
  titleMy: string;
  readingMinutes: number;
};

export const lessonsByCourse: Record<string, CourseLesson[]> = Object.fromEntries(courses.map(course => {
  const content = contentByCourse[course.id] ?? [];
  if (content.length !== course.lessons.length) throw new Error(`Expected ${course.lessons.length} lessons for ${course.id}, received ${content.length}`);
  return [course.id, content.map((lesson, index) => ({
    ...lesson,
    id: `${course.id}:lesson:${index + 1}`,
    courseId: course.id,
    index,
    title: course.lessons[index],
    titleMy: course.lessonsMy[index],
    readingMinutes: Math.max(4, Math.round((lesson.explanation.reduce((sum, item) => sum + item.en.split(/\s+/).length, 0) + lesson.steps.reduce((sum, item) => sum + item.detail.en.split(/\s+/).length, 0)) / 80)),
  }))];
}));

export function courseLessons(courseId: string) { return lessonsByCourse[courseId] ?? []; }
