"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, CheckCircle2, Download, GraduationCap, SearchX } from "lucide-react";
import { burmese } from "../copy";
import { useLanguage } from "../shared";
import type { Course, CourseCategory, Enrollment } from "./academy-types";
import { CourseCard } from "./course-card";
import { CourseDetails } from "./course-details";
import { CourseFilters } from "./course-filters";
import type { CourseLesson } from "./lesson-data";
import { LearningPage } from "./learning-page";
import { DownloadedLessons } from "./downloaded-lessons";
import { CourseCompletion } from "./course-completion";
import { academyStorageKey, getAcademySnapshot, getLegacyEnrollments, parseEnrollments, progressFor, saveEnrollments } from "./academy-storage";
import { localAcademyCatalog, mergeAcademyCatalog, mergeEnrollments } from "./academy-catalog";
import styles from "./academy.module.css";

type Tab = "all" | "learning" | "completed";
type View = "catalog" | "details" | "learning" | "completion";

export default function AcademyHome({ userId, focusCourseId }: { userId?: string; focusCourseId?: string }) {
  const t = useLanguage();
  const myanmar = t === burmese;
  const storageKey = academyStorageKey(userId);
  const initialCatalog = useMemo(() => localAcademyCatalog(), []);
  const [tab, setTab] = useState<Tab>("all");
  const [category, setCategory] = useState<"All" | CourseCategory>("All");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>(() => focusCourseId ? "learning" : "catalog");
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);
  const [notice, setNotice] = useState("");
  const [courses, setCourses] = useState<Course[]>(initialCatalog.courses);
  const [lessonCatalog, setLessonCatalog] = useState<Record<string, CourseLesson[]>>(initialCatalog.lessonsByCourse);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogFallback, setCatalogFallback] = useState(false);
  const [localProgressFallback, setLocalProgressFallback] = useState(!userId);

  const enrollmentByCourse = useMemo(() => new Map(enrollments.map(item => [item.courseId, item])), [enrollments]);

  const refreshEnrollments = useCallback(async () => {
    if (!userId) { setLocalProgressFallback(true); return parseEnrollments(getAcademySnapshot(storageKey)); }
    const pendingKey = `atu-academy-pending-sync-v1:${userId}`;
    try {
      if (localStorage.getItem(pendingKey) === "true") {
        const local = getLegacyEnrollments(userId);
        const imported = await fetch("/api/academy/enrollments", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ enrollments: local }),
        });
        if (imported.ok) localStorage.removeItem(pendingKey);
      }
      const response = await fetch("/api/academy/enrollments", { cache: "no-store" });
      if (!response.ok) throw new Error("Progress API unavailable.");
      const result = await response.json() as { enrollments: Enrollment[] };
      const pendingLocal = localStorage.getItem(pendingKey) === "true" ? getLegacyEnrollments(userId) : [];
      const merged = mergeEnrollments(result.enrollments, pendingLocal);
      setEnrollments(merged);
      saveEnrollments(merged, storageKey);
      setLocalProgressFallback(false);
      return merged;
    } catch {
      const local = getLegacyEnrollments(userId);
      setEnrollments(local);
      setLocalProgressFallback(true);
      return local;
    }
  }, [userId, storageKey]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setCatalogLoading(true);
      try {
        const response = await fetch("/api/academy/courses", { cache: "no-store" });
        if (!response.ok) throw new Error("Academy catalog API unavailable.");
        const data = await response.json() as { courses: Course[]; lessons: CourseLesson[] };
        if (cancelled) return;
        const catalog = mergeAcademyCatalog(
          Array.isArray(data.courses) ? data.courses : [],
          Array.isArray(data.lessons) ? data.lessons : [],
        );
        setCourses(catalog.courses);
        setLessonCatalog(catalog.lessonsByCourse);
        setCatalogFallback(catalog.usedFallback);
        const focusedCourse = catalog.courses.find((item) => item.id === focusCourseId);
        if (focusedCourse) { setActiveCourse(focusedCourse); setView("learning"); }
      } catch {
        if (!cancelled) {
          setCatalogFallback(true);
          const localFocus = initialCatalog.courses.find((item) => item.id === focusCourseId);
          if (localFocus) { setActiveCourse(localFocus); setView("learning"); }
        }
      } finally {
        if (!cancelled) setCatalogLoading(false);
      }

      if (cancelled) return;
      if (userId) {
        const migrationKey = `atu-academy-migrated-v1:${userId}`;
        let needsMigration = true;
        try { needsMigration = !localStorage.getItem(migrationKey); } catch { needsMigration = false; }
        if (needsMigration) {
          const legacy = getLegacyEnrollments(userId);
          const imported = !legacy.length || await fetch("/api/academy/enrollments", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ enrollments: legacy }),
          }).then((result) => result.ok).catch(() => false);
          if (imported) { try { localStorage.setItem(migrationKey, "done"); } catch { /* local storage is optional */ } }
        }
        await refreshEnrollments();
      } else {
        setEnrollments(parseEnrollments(getAcademySnapshot(storageKey)));
        setLocalProgressFallback(true);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [userId, storageKey, myanmar, refreshEnrollments, focusCourseId, initialCatalog]);

  function saveLocalEnrollment(enrollment: Enrollment) {
    const saved = parseEnrollments(getAcademySnapshot(storageKey));
    const current = saved.length ? saved : enrollments;
    const next = mergeEnrollments(current, [enrollment]);
    setEnrollments(next);
    try { saveEnrollments(next, storageKey); } catch {
      setNotice(myanmar ? "သင်ယူမှုကို လက်ရှိစာမျက်နှာတွင် သိမ်းထားသည်။ ဤစက်၏ သိုလှောင်မှု မရနိုင်ပါ။" : "Progress is available for this session, but this device could not store a local copy.");
    }
    if (userId) { try { localStorage.setItem(`atu-academy-pending-sync-v1:${userId}`, "true"); } catch { /* pending sync remains in memory for this session */ } }
    return next.find((item) => item.courseId === enrollment.courseId) ?? enrollment;
  }

  async function getOrEnroll(course: Course) {
    if (!userId || localProgressFallback) {
      const existing = enrollmentByCourse.get(course.id);
      if (!existing) {
        const now = new Date().toISOString();
        saveLocalEnrollment({ courseId: course.id, enrolled: true, completedLessonIds: [], lastAccessedLessonId: null, lastAccessedAt: null, completed: false, completedAt: null, enrolledAt: now });
      }
      return true;
    }
    try {
      const response = await fetch("/api/academy/enrollments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ courseId: course.id }),
      });
      if (!response.ok) throw new Error("Enrollment API unavailable.");
      await refreshEnrollments();
      return true;
    } catch {
      setLocalProgressFallback(true);
      setNotice(myanmar ? "ဒေတာဘေ့စ်သို့ ချိတ်ဆက်မရသဖြင့် တိုးတက်မှုကို ဤစက်တွင် သိမ်းဆည်းပါမည်။" : "Neon progress is unavailable. Your progress will be saved on this device.");
      const now = new Date().toISOString();
      saveLocalEnrollment({ courseId: course.id, enrolled: true, completedLessonIds: [], lastAccessedLessonId: null, lastAccessedAt: null, completed: false, completedAt: null, enrolledAt: now });
      return true;
    }
  }

  async function updateProgress(courseId: string, lessonId: string, action: "visit" | "complete") {
    if (!userId || localProgressFallback) {
      const current = enrollmentByCourse.get(courseId);
      const completedLessonIds = action === "complete"
        ? [...new Set([...(current?.completedLessonIds ?? []), lessonId])]
        : current?.completedLessonIds ?? [];
      const isComplete = (lessonCatalog[courseId]?.length ?? 0) > 0 && completedLessonIds.length >= (lessonCatalog[courseId]?.length ?? 0);
      const now = new Date().toISOString();
      const updated: Enrollment = {
        courseId, enrolled: true, completedLessonIds, lastAccessedLessonId: lessonId, lastAccessedAt: now,
        completed: Boolean(current?.completed || isComplete),
        completedAt: current?.completedAt ?? (isComplete ? now : null), enrolledAt: current?.enrolledAt ?? now,
      };
      saveLocalEnrollment(updated);
      return updated;
    }
    try {
      const response = await fetch(`/api/academy/courses/${encodeURIComponent(courseId)}/progress`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lessonId, action }),
      });
      if (!response.ok) throw new Error("Progress API unavailable.");
      const data = await response.json() as { enrollment: Enrollment };
      const next = mergeEnrollments(enrollments, [data.enrollment]);
      setEnrollments(next);
      saveEnrollments(next, storageKey);
      return data.enrollment;
    } catch {
      setLocalProgressFallback(true);
      setNotice(myanmar ? "ဒေတာဘေ့စ်သို့ ချိတ်ဆက်မရသဖြင့် တိုးတက်မှုကို ဤစက်တွင် သိမ်းဆည်းပါမည်။" : "Neon progress is unavailable. Your progress will be saved on this device.");
      const current = enrollmentByCourse.get(courseId);
      const completedLessonIds = action === "complete"
        ? [...new Set([...(current?.completedLessonIds ?? []), lessonId])]
        : current?.completedLessonIds ?? [];
      const count = lessonCatalog[courseId]?.length ?? 0;
      const isComplete = count > 0 && completedLessonIds.length >= count;
      const now = new Date().toISOString();
      const local: Enrollment = {
        courseId, enrolled: true, completedLessonIds, lastAccessedLessonId: lessonId, lastAccessedAt: now,
        completed: Boolean(current?.completed || isComplete), completedAt: current?.completedAt ?? (isComplete ? now : null),
        enrolledAt: current?.enrolledAt ?? now,
      };
      saveLocalEnrollment(local);
      return local;
    }
  }

  async function openLearning(course: Course) {
    const lessons = lessonCatalog[course.id] ?? [];
    const existing = enrollmentByCourse.get(course.id);
    const resumeLesson = lessons.find(lesson => lesson.id === existing?.lastAccessedLessonId) ?? lessons[0];
    if (!resumeLesson) return;
    if (!existing && !(await getOrEnroll(course))) return;
    if (!(await updateProgress(course.id, resumeLesson.id, "visit"))) return;
    setActiveCourse(course);
    setNotice("");
    setView("learning");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function selectLesson(course: Course, lesson: CourseLesson) {
    void updateProgress(course.id, lesson.id, "visit");
  }

  async function completeLesson(course: Course, lesson: CourseLesson) {
    const updated = await updateProgress(course.id, lesson.id, "complete");
    if (updated?.completed) setView("completion");
  }

  const visibleCourses = useMemo(() => courses.filter(course => {
    const enrollment = enrollmentByCourse.get(course.id);
    const progress = progressFor(enrollment, course.lessons.length);
    if (tab === "learning" && (!enrollment || progress === 100)) return false;
    if (tab === "completed" && (!enrollment || progress !== 100)) return false;
    if (category !== "All" && course.category !== category) return false;
    const terms = [course.title, course.titleMy, course.instructor, course.category, course.categoryMy, ...course.skills, ...course.skillsMy].join(" ").toLocaleLowerCase();
    return terms.includes(query.trim().toLocaleLowerCase());
  }), [category, enrollmentByCourse, query, tab, courses]);

  const activeEnrollment = activeCourse ? enrollmentByCourse.get(activeCourse.id) : undefined;
  const activeLessons = activeCourse ? lessonCatalog[activeCourse.id] ?? [] : [];
  const tabLabels: Record<Tab, string> = myanmar
    ? { all: "သင်တန်းအားလုံး", learning: "ကျွန်ုပ်၏သင်တန်းများ", completed: "ပြီးဆုံးထားသောသင်တန်းများ" }
    : { all: "All Courses", learning: "My Learning", completed: "Completed" };
  const lessonCount = (target: Course) => lessonCatalog[target.id]?.length ?? target.lessons.length;

  function openCourseCard(course: Course) {
    const enrollment = enrollmentByCourse.get(course.id);
    if (enrollment) openLearning(course);
    else {
      setActiveCourse(course);
      setNotice("");
      setView("details");
    }
  }

  function exploreCourses() {
    setView("catalog");
    setActiveCourse(null);
    setTab("all");
    setNotice("");
  }

  if (view === "learning" && activeCourse && activeEnrollment) return <section className={styles.academy}>
    <LearningPage course={activeCourse} lessons={activeLessons} enrollment={activeEnrollment} myanmar={myanmar} onBack={() => setView("details")} onSelectLesson={lesson => selectLesson(activeCourse, lesson)} onCompleteLesson={lesson => completeLesson(activeCourse, lesson)} />
  </section>;

  if (view === "completion" && activeCourse && activeEnrollment?.completed) return <section className={styles.academy}>
    <CourseCompletion course={activeCourse} enrollment={activeEnrollment} myanmar={myanmar} onExplore={exploreCourses} onReview={() => openLearning(activeCourse)} />
  </section>;

  if (view === "details" && activeCourse) {
    const enrollment = enrollmentByCourse.get(activeCourse.id);
    const progress = progressFor(enrollment, lessonCount(activeCourse));
    const status = !enrollment ? "not-started" : enrollment.completed ? "completed" : enrollment.lastAccessedLessonId ? "in-progress" : "not-started";
    return <section className={styles.academy}>
      <CourseDetails course={activeCourse} lessons={lessonCatalog[activeCourse.id] ?? []} myanmar={myanmar} enrolled={Boolean(enrollment)} status={status} progress={progress} onBack={exploreCourses} onEnroll={() => {
        void getOrEnroll(activeCourse).then((ok) => {
          if (ok) setNotice(myanmar ? "သင်တန်းတွင် စာရင်းသွင်းပြီးပါပြီ။" : "You’re enrolled. Start your first lesson when you’re ready.");
        }).catch(() => setNotice(myanmar ? "စာရင်းသွင်း၍ မရပါ။" : "Could not enroll in this course."));
      }} onStart={() => openLearning(activeCourse)} />
      {notice && <p className={styles.notice} role="status">{notice}</p>}
    </section>;
  }

  return <section className={styles.academy} aria-label={myanmar ? "အကယ်ဒမီ" : "Academy"}>
    {catalogLoading && <p className={styles.notice} role="status">{myanmar ? "အကယ်ဒမီသင်တန်းများ တင်နေသည်..." : "Loading Academy courses…"}</p>}
    {!userId && <p className={styles.notice}>{myanmar ? "တိုးတက်မှုကို ဤစက်တွင် သိမ်းထားသည်။ အခြားစက်များနှင့် ထပ်တူပြုရန် " : "Progress is saved on this device. To sync across devices, "}<a href="/auth/sign-in">{myanmar ? "အကောင့်ဝင်ပါ" : "sign in"}</a></p>}
    <div className={styles.catalogHead}><div><h2>{myanmar ? "သင်ယူမှုခရီးစဉ်ကို စတင်ပါ" : "Explore the course catalog"}</h2></div><span className={styles.courseCount}><BookOpen size={16} />{myanmar ? `သင်တန်း ${courses.length} ခု` : `${courses.length} courses`}</span></div>
    <div className={styles.tabRow}>
      <div className={styles.tabs} role="tablist" aria-label={myanmar ? "သင်တန်းစာရင်း" : "Course lists"}>
        {(["all", "learning", "completed"] as Tab[]).map((id, index) => { const Icon = index === 0 ? BookOpen : index === 1 ? GraduationCap : CheckCircle2; const count = id === "learning" ? enrollments.filter(item => !item.completed).length : id === "completed" ? enrollments.filter(item => item.completed).length : 0; return <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? styles.tabActive : styles.tab} onClick={() => setTab(id)}><Icon size={17} />{tabLabels[id]}{id !== "all" && count > 0 && <span className={styles.tabCount}>{count}</span>}</button>; })}
      </div>
      <a className={styles.offlineButton} href="/offline/index.html"><Download size={16} aria-hidden="true" />{myanmar ? "အင်တာနက်မလို သင်ခန်းစာ" : "Offline learning"}</a>
    </div>
    {tab === "learning" && <DownloadedLessons myanmar={myanmar} />}
    <CourseFilters myanmar={myanmar} query={query} setQuery={setQuery} category={category} setCategory={setCategory} />
    {notice && <p className={styles.notice} role="status">{notice}</p>}
    {visibleCourses.length ? <div className={styles.courseGrid}>{visibleCourses.map(course => {
      const enrollment = enrollmentByCourse.get(course.id);
      const progress = progressFor(enrollment, course.lessons.length);
      const completed = Boolean(enrollment?.completed || progress === 100);
      const actionLabel = !enrollment ? (myanmar ? "သင်တန်းကြည့်ရန်" : "View Course") : completed ? (myanmar ? "သင်တန်းပြန်လည်သုံးသပ်ရန်" : "Review Course") : enrollment.lastAccessedLessonId ? (myanmar ? "ဆက်လက်လေ့လာရန်" : "Continue Learning") : (myanmar ? "စတင်လေ့လာရန်" : "Start Learning");
      return <CourseCard key={course.id} course={course} myanmar={myanmar} enrolled={Boolean(enrollment)} completed={completed} progress={progress} actionLabel={actionLabel} onView={() => openCourseCard(course)} />;
    })}</div> : <div className={styles.emptyState}><span className={styles.emptyIcon}>{tab === "completed" ? <CheckCircle2 size={25} /> : tab === "learning" && !query ? <GraduationCap size={26} /> : <SearchX size={25} />}</span><h3>{tab === "learning" && !query ? (myanmar ? "သင်တန်းတစ်ခုကို စတင်လေ့လာပါ" : "Your learning journey starts here") : tab === "completed" && !query ? (myanmar ? "ပြီးဆုံးထားသော သင်တန်း မရှိသေးပါ" : "No completed courses yet") : (myanmar ? "သင်တန်းများ မတွေ့ပါ" : "No courses found")}</h3><p>{tab === "learning" && !query ? (myanmar ? "သင်တန်းကတ်တစ်ခုကို ဖွင့်ပြီး စာရင်းသွင်းလိုက်ပါ။ သင့်သင်တန်းများကို ဤနေရာတွင် တွေ့ရပါမည်။" : "Enroll in a course to see it here and keep your learning in one place.") : tab === "completed" && !query ? (myanmar ? "သင်တန်းတစ်ခု ပြီးဆုံးပါက ဤနေရာတွင် ပေါ်လာပါမည်။" : "Courses you finish will appear here.") : (myanmar ? "ရှာဖွေမှု သို့မဟုတ် အမျိုးအစားကို ပြောင်းကြည့်ပါ။" : "Try a different search or category filter.")}</p>{tab === "all" && (query || category !== "All") && <button className={styles.clearFilters} onClick={() => { setQuery(""); setCategory("All"); }}>{myanmar ? "စစ်ထုတ်မှုများ ရှင်းရန်" : "Clear filters"}</button>}</div>}
  </section>;
}
