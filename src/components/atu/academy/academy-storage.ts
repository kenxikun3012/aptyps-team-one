import type { Enrollment } from "./academy-types";

export const ACADEMY_STORAGE_KEY = "atu-academy-enrollments-v1";

export function subscribeAcademy(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("atu-academy-update", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("atu-academy-update", listener);
  };
}

export function academyStorageKey(userId?: string) {
  return userId ? `${ACADEMY_STORAGE_KEY}:${userId}` : ACADEMY_STORAGE_KEY;
}

export function getAcademySnapshot(key = ACADEMY_STORAGE_KEY) {
  try { return localStorage.getItem(key) ?? ""; } catch { return ""; }
}

export function getServerAcademySnapshot() { return ""; }

function normalizeEnrollment(value: unknown): Enrollment | null {
  if (!value || typeof value !== "object") return null;
  const entry = value as Record<string, unknown>;
  if (typeof entry.courseId !== "string") return null;
  const completedLessonIds = Array.isArray(entry.completedLessonIds)
    ? entry.completedLessonIds.filter((id): id is string => typeof id === "string")
    : [];
  return {
    courseId: entry.courseId,
    enrolled: true,
    completedLessonIds,
    lastAccessedLessonId: typeof entry.lastAccessedLessonId === "string" ? entry.lastAccessedLessonId : null,
    lastAccessedAt: typeof entry.lastAccessedAt === "string" ? entry.lastAccessedAt : null,
    completed: entry.completed === true,
    completedAt: typeof entry.completedAt === "string" ? entry.completedAt : null,
    enrolledAt: typeof entry.enrolledAt === "string" ? entry.enrolledAt : new Date(0).toISOString(),
  };
}

export function parseEnrollments(snapshot: string): Enrollment[] {
  try {
    const values: unknown = JSON.parse(snapshot || "[]");
    if (!Array.isArray(values)) return [];
    return values.map(normalizeEnrollment).filter((item): item is Enrollment => item !== null);
  } catch { return []; }
}

export function getLegacyEnrollments(userId?: string): Enrollment[] {
  const byCourse = new Map<string, Enrollment>();
  const snapshots = [getAcademySnapshot(ACADEMY_STORAGE_KEY), ...(userId ? [getAcademySnapshot(academyStorageKey(userId))] : [])];
  for (const item of snapshots.flatMap(parseEnrollments)) {
    const previous = byCourse.get(item.courseId);
    if (!previous) { byCourse.set(item.courseId, item); continue; }
    const itemIsNewer = Boolean(item.lastAccessedAt && (!previous.lastAccessedAt || item.lastAccessedAt > previous.lastAccessedAt));
    byCourse.set(item.courseId, {
      ...(itemIsNewer ? item : previous),
      completedLessonIds: [...new Set([...previous.completedLessonIds, ...item.completedLessonIds])],
      completed: previous.completed || item.completed,
      completedAt: previous.completedAt ?? item.completedAt,
      enrolledAt: previous.enrolledAt < item.enrolledAt ? previous.enrolledAt : item.enrolledAt,
    });
  }
  return [...byCourse.values()];
}

export function progressFor(enrollment: Enrollment | undefined, lessonCount: number) {
  if (!enrollment || lessonCount === 0) return 0;
  return Math.round(Math.min(enrollment.completedLessonIds.length, lessonCount) / lessonCount * 100);
}

export function saveEnrollments(enrollments: Enrollment[], key = ACADEMY_STORAGE_KEY) {
  localStorage.setItem(key, JSON.stringify(enrollments));
  window.dispatchEvent(new Event("atu-academy-update"));
  window.dispatchEvent(new Event("storage"));
}

export function enrollmentFor(enrollments: Enrollment[], courseId: string) {
  return enrollments.find(item => item.courseId === courseId);
}

export function progressInPercent(enrollment: Enrollment | undefined, lessonCount: number) {
  return progressFor(enrollment, lessonCount);
}
