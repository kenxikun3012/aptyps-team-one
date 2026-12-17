"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { BookOpen, CheckCircle2, GraduationCap, SearchX } from "lucide-react";
import { burmese } from "../copy";
import { useLanguage } from "../shared";
import { courses } from "./course-data";
import type { Course, CourseCategory, Enrollment } from "./academy-types";
import { CourseCard } from "./course-card";
import { CourseDetails } from "./course-details";
import { CourseFilters } from "./course-filters";
import { courseLessons, type CourseLesson } from "./lesson-data";
import { LearningPage } from "./learning-page";
import { CourseCompletion } from "./course-completion";
import { academyStorageKey, getAcademySnapshot, getServerAcademySnapshot, parseEnrollments, progressFor, saveEnrollments, subscribeAcademy } from "./academy-storage";
import styles from "./academy.module.css";

type Tab = "all" | "learning" | "completed";
type View = "catalog" | "details" | "learning" | "completion";

export default function AcademyHome({ userId, focusCourseId }: { userId?: string; focusCourseId?: string }) {
  const t = useLanguage();
  const myanmar = t === burmese;
  const storageKey = academyStorageKey(userId);
  const [tab, setTab] = useState<Tab>("all");
  const [category, setCategory] = useState<"All" | CourseCategory>("All");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>(() => focusCourseId ? "learning" : "catalog");
  const [activeCourse, setActiveCourse] = useState<Course | null>(() => courses.find(course => course.id === focusCourseId) ?? null);
  const [notice, setNotice] = useState("");
  const [fallbackEnrollments, setFallbackEnrollments] = useState<Enrollment[] | null>(null);
  const subscribe = useCallback((listener: () => void) => subscribeAcademy(listener), []);
  const getSnapshot = useCallback(() => getAcademySnapshot(storageKey), [storageKey]);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerAcademySnapshot);
  const storedEnrollments = useMemo(() => parseEnrollments(snapshot), [snapshot]);
  const enrollments = fallbackEnrollments ?? storedEnrollments;

  const enrollmentByCourse = useMemo(() => new Map(enrollments.map(item => [item.courseId, item])), [enrollments]);

  function persist(next: Enrollment[]) {
    try {
      saveEnrollments(next, storageKey);
      setFallbackEnrollments(null);
    } catch {
      setFallbackEnrollments(next);
    }
  }

  function getOrEnroll(course: Course) {
    const existing = enrollmentByCourse.get(course.id);
    if (existing) return existing;
    const created: Enrollment = {
      courseId: course.id,
      enrolled: true,
      completedLessonIds: [],
      lastAccessedLessonId: null,
      lastAccessedAt: null,
      completed: false,
      completedAt: null,
      enrolledAt: new Date().toISOString(),
    };
    persist([...enrollments, created]);
    return created;
  }

  function updateEnrollment(courseId: string, update: (current: Enrollment) => Enrollment) {
    const current = enrollmentByCourse.get(courseId);
    if (!current) return;
    persist(enrollments.map(item => item.courseId === courseId ? update(current) : item));
  }

  function openLearning(course: Course) {
    const lessons = courseLessons(course.id);
    const existing = enrollmentByCourse.get(course.id);
    const resumeLesson = lessons.find(lesson => lesson.id === existing?.lastAccessedLessonId) ?? lessons[0];
    if (!resumeLesson) return;
    const now = new Date().toISOString();
    const enrollment: Enrollment = existing ? { ...existing, lastAccessedLessonId: resumeLesson.id, lastAccessedAt: now } : {
      courseId: course.id,
      enrolled: true,
      completedLessonIds: [],
      lastAccessedLessonId: resumeLesson.id,
      lastAccessedAt: now,
      completed: false,
      completedAt: null,
      enrolledAt: now,
    };
    persist([...enrollments.filter(item => item.courseId !== course.id), enrollment]);
    setActiveCourse(course);
    setNotice("");
    setView("learning");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function selectLesson(course: Course, lesson: CourseLesson) {
    updateEnrollment(course.id, current => ({ ...current, lastAccessedLessonId: lesson.id, lastAccessedAt: new Date().toISOString() }));
  }

  function completeLesson(course: Course, lesson: CourseLesson) {
    const allLessons = courseLessons(course.id);
    const current = enrollmentByCourse.get(course.id);
    if (!current || current.completedLessonIds.includes(lesson.id)) return;
    const completedLessonIds = [...current.completedLessonIds, lesson.id];
    const isCourseComplete = completedLessonIds.length >= allLessons.length;
    const now = new Date().toISOString();
    persist(enrollments.map(item => item.courseId === course.id ? {
      ...current,
      completedLessonIds,
      lastAccessedLessonId: lesson.id,
      lastAccessedAt: now,
      completed: isCourseComplete,
      completedAt: isCourseComplete ? (current.completedAt ?? now) : null,
    } : item));
    if (isCourseComplete) setView("completion");
  }

  const visibleCourses = useMemo(() => courses.filter(course => {
    const enrollment = enrollmentByCourse.get(course.id);
    const progress = progressFor(enrollment, course.lessons.length);
    if (tab === "learning" && (!enrollment || progress === 100)) return false;
    if (tab === "completed" && (!enrollment || progress !== 100)) return false;
    if (category !== "All" && course.category !== category) return false;
    const terms = [course.title, course.titleMy, course.instructor, course.category, course.categoryMy, ...course.skills, ...course.skillsMy].join(" ").toLocaleLowerCase();
    return terms.includes(query.trim().toLocaleLowerCase());
  }), [category, enrollmentByCourse, query, tab]);

  const activeEnrollment = activeCourse ? enrollmentByCourse.get(activeCourse.id) : undefined;
  const activeLessons = activeCourse ? courseLessons(activeCourse.id) : [];
  const tabLabels: Record<Tab, string> = myanmar
    ? { all: "သင်တန်းအားလုံး", learning: "ကျွန်ုပ်၏သင်တန်းများ", completed: "ပြီးဆုံးထားသောသင်တန်းများ" }
    : { all: "All Courses", learning: "My Learning", completed: "Completed" };
  const lessonCount = (target: Course) => courseLessons(target.id).length;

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
      <CourseDetails course={activeCourse} myanmar={myanmar} enrolled={Boolean(enrollment)} status={status} progress={progress} onBack={exploreCourses} onEnroll={() => {
        getOrEnroll(activeCourse);
        setNotice(myanmar ? "သင်တန်းတွင် စာရင်းသွင်းပြီးပါပြီ။" : "You’re enrolled. Start your first lesson when you’re ready.");
      }} onStart={() => openLearning(activeCourse)} />
      {notice && <p className={styles.notice} role="status">{notice}</p>}
    </section>;
  }

  return <section className={styles.academy} aria-label={myanmar ? "အကယ်ဒမီ" : "Academy"}>
    <div className={styles.catalogHead}><div><h2>{myanmar ? "သင်ယူမှုခရီးစဉ်ကို စတင်ပါ" : "Explore the course catalog"}</h2></div><span className={styles.courseCount}><BookOpen size={16} />{myanmar ? `သင်တန်း ${courses.length} ခု` : `${courses.length} courses`}</span></div>
    <div className={styles.tabs} role="tablist" aria-label={myanmar ? "သင်တန်းစာရင်း" : "Course lists"}>
      {(["all", "learning", "completed"] as Tab[]).map((id, index) => { const Icon = index === 0 ? BookOpen : index === 1 ? GraduationCap : CheckCircle2; const count = id === "learning" ? enrollments.filter(item => !item.completed).length : id === "completed" ? enrollments.filter(item => item.completed).length : 0; return <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? styles.tabActive : styles.tab} onClick={() => setTab(id)}><Icon size={17} />{tabLabels[id]}{id !== "all" && count > 0 && <span className={styles.tabCount}>{count}</span>}</button>; })}
    </div>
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
