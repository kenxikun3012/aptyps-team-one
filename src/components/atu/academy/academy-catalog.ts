import type { Course, Enrollment } from "./academy-types";
import { courses as originalCourses } from "./course-data";
import { lessonsByCourse as originalLessonsByCourse, type CourseLesson } from "./lesson-data";

export type AcademyCatalog = {
  courses: Course[];
  lessonsByCourse: Record<string, CourseLesson[]>;
  usedFallback: boolean;
};

export function localAcademyCatalog(): AcademyCatalog {
  return {
    courses: originalCourses,
    lessonsByCourse: originalLessonsByCourse,
    usedFallback: false,
  };
}

export function mergeAcademyCatalog(remoteCourses: Course[], remoteLessons: CourseLesson[]): AcademyCatalog {
  const remoteById = new Map(remoteCourses.map((course) => [course.id, course]));
  const remoteLessonsByCourse = new Map<string, CourseLesson[]>();
  for (const lesson of remoteLessons) {
    remoteLessonsByCourse.set(lesson.courseId, [...(remoteLessonsByCourse.get(lesson.courseId) ?? []), lesson]);
  }

  let usedFallback = remoteCourses.length === 0;
  const courses = originalCourses.map((localCourse) => {
    const remoteCourse = remoteById.get(localCourse.id);
    const remoteCourseLessons = remoteLessonsByCourse.get(localCourse.id) ?? [];
    if (!remoteCourse) usedFallback = true;
    if (remoteCourseLessons.length !== localCourse.lessons.length) usedFallback = true;
    if (!remoteCourse?.skills.length) usedFallback = true;

    return {
      ...localCourse,
      ...(remoteCourse ?? {}),
      image: localCourse.image,
      lessons: remoteCourse?.lessons.length === localCourse.lessons.length ? remoteCourse.lessons : localCourse.lessons,
      lessonsMy: remoteCourse?.lessonsMy.length === localCourse.lessonsMy.length ? remoteCourse.lessonsMy : localCourse.lessonsMy,
      skills: remoteCourse?.skills.length ? remoteCourse.skills : localCourse.skills,
      skillsMy: remoteCourse?.skillsMy.length ? remoteCourse.skillsMy : localCourse.skillsMy,
    };
  });

  const localIds = new Set(originalCourses.map((course) => course.id));
  courses.push(...remoteCourses.filter((course) => !localIds.has(course.id)));

  const lessonsByCourse: Record<string, CourseLesson[]> = { ...originalLessonsByCourse };
  for (const course of courses) {
    const remoteRows = remoteLessonsByCourse.get(course.id) ?? [];
    const localRows = lessonsByCourse[course.id] ?? [];
    if (remoteRows.length && (!localRows.length || remoteRows.length === course.lessons.length)) {
      lessonsByCourse[course.id] = remoteRows;
    }
  }

  return { courses, lessonsByCourse, usedFallback };
}

export function mergeEnrollments(remote: Enrollment[], local: Enrollment[]) {
  const merged = new Map(remote.map((enrollment) => [enrollment.courseId, enrollment]));
  for (const item of local) {
    const previous = merged.get(item.courseId);
    if (!previous) { merged.set(item.courseId, item); continue; }
    const itemIsNewer = Boolean(item.lastAccessedAt && (!previous.lastAccessedAt || item.lastAccessedAt > previous.lastAccessedAt));
    merged.set(item.courseId, {
      ...(itemIsNewer ? item : previous),
      completedLessonIds: [...new Set([...previous.completedLessonIds, ...item.completedLessonIds])],
      completed: previous.completed || item.completed,
      completedAt: previous.completedAt ?? item.completedAt,
      enrolledAt: previous.enrolledAt < item.enrolledAt ? previous.enrolledAt : item.enrolledAt,
    });
  }
  return [...merged.values()];
}
