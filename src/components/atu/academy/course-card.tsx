import Image from "next/image";
import { ArrowRight, Award, Clock3, Play, Sparkles } from "lucide-react";
import type { Course } from "./academy-types";
import styles from "./academy.module.css";

export function CourseCard({ course, myanmar, enrolled, completed = false, progress = 0, actionLabel, onView }: { course: Course; myanmar: boolean; enrolled: boolean; completed?: boolean; progress?: number; actionLabel: string; onView: () => void }) {
  return (
    <article className={styles.courseCard}>
      <div className={styles.thumbnail}>
        <Image src={course.image} alt="" fill sizes="(max-width: 740px) 100vw, (max-width: 1100px) 50vw, 33vw" />
        <span className={styles.category}>{myanmar ? course.categoryMy : course.category}</span>
        {enrolled && !completed && <span className={styles.enrolled}><Play size={12} fill="currentColor" />{myanmar ? "တက်ရောက်နေသည်" : "Enrolled"}</span>}
        {completed && <span className={styles.completedBadge}><Award size={13} />{myanmar ? "ပြီးဆုံးပြီး" : "Completed"}</span>}
      </div>
      <div className={styles.cardBody}>
        <div className={styles.cardTitleRow}>
          <h3 lang={myanmar ? "my" : "en"}>{myanmar ? course.titleMy : course.title}</h3>
          <span className={styles.free}><Sparkles size={13} />{myanmar ? "အခမဲ့" : "Free"}</span>
        </div>
        <p className={styles.description} lang={myanmar ? "my" : "en"}>{myanmar ? course.descriptionMy : course.description}</p>
        <p className={styles.instructor}><span className={styles.avatar}>{course.instructor.slice(0, 1)}</span>{course.instructor}<span className={styles.dot}>·</span>{myanmar ? course.levelMy : course.level}</p>
        <div className={styles.cardMeta}>
          <span><Play size={14} />{myanmar ? `သင်ခန်းစာ ${course.lessons.length} ခု` : `${course.lessons.length} lessons`}</span>
          <span><Clock3 size={14} />{myanmar ? `${course.duration} မိနစ်` : `${course.duration} min`}</span>
        </div>
        {enrolled && <div className={styles.cardProgress}><div><span>{myanmar ? "တိုးတက်မှု" : "Your progress"}</span><strong>{progress}%</strong></div><progress max={100} value={progress} aria-label={myanmar ? "သင်တန်းတိုးတက်မှု" : "Course progress"} /></div>}
        <button className={`${styles.viewButton} ${completed ? styles.reviewButton : ""}`} onClick={onView}>{actionLabel}<ArrowRight size={17} /></button>
      </div>
    </article>
  );
}
