import Image from "next/image";
import { ArrowLeft, ArrowRight, Check, Clock3, Play, Sparkles, UserRound } from "lucide-react";
import type { Course } from "./academy-types";
import styles from "./academy.module.css";
import type { CourseLesson } from "./lesson-data";
import { LessonAudioControls } from "./lesson-audio-controls";

export function CourseDetails({ course, lessons, myanmar, enrolled, status, progress, onBack, onEnroll, onStart }: { course: Course; lessons: CourseLesson[]; myanmar: boolean; enrolled: boolean; status: "not-started" | "in-progress" | "completed"; progress: number; onBack: () => void; onEnroll: () => void; onStart: () => void }) {
  const title = myanmar ? course.titleMy : course.title;
  return <section className={styles.details}>
    <button className={styles.backButton} onClick={onBack}><ArrowLeft size={17} />{myanmar ? "သင်တန်းများသို့ ပြန်သွားရန်" : "Back to Academy"}</button>
    <div className={styles.detailHero}>
      <div className={styles.detailImage}><Image src={course.image} alt="" fill priority sizes="(max-width: 740px) 100vw, 42vw" /></div>
      <div className={styles.detailIntro}>
        <span className={styles.detailCategory}>{myanmar ? course.categoryMy : course.category}</span>
        <h2 lang={myanmar ? "my" : "en"}>{title}</h2>
        <p>{myanmar ? course.detailsMy : course.details}</p>
        <div className={styles.detailInstructor}><span className={styles.avatar}><UserRound size={18} /></span><span><small>{myanmar ? "သင်ကြားပေးသူ" : "Instructor"}</small><strong>{course.instructor}</strong></span></div>
        <div className={styles.detailMeta}><span><Play size={15} />{myanmar ? `သင်ခန်းစာ ${course.lessons.length} ခု` : `${course.lessons.length} lessons`}</span><span><Clock3 size={15} />{myanmar ? `${course.duration} မိနစ်` : `${course.duration} minutes`}</span><span>{myanmar ? course.levelMy : course.level}</span></div>
        <div className={styles.enrollRow}><span className={styles.free}><Sparkles size={14} />{myanmar ? "အခမဲ့သင်တန်း" : "Free enrollment"}</span>
          {enrolled ? <button className={styles.enrollButton} onClick={onStart}>{status === "completed" ? (myanmar ? "ပြန်လည်လေ့လာရန်" : "Review Course") : status === "in-progress" ? (myanmar ? "ဆက်လက်လေ့လာရန်" : "Continue Learning") : (myanmar ? "စတင်လေ့လာရန်" : "Start Learning")}<ArrowRight size={17} /></button> : <button className={styles.enrollButton} onClick={onEnroll}>{myanmar ? "ယခုပဲ စာရင်းသွင်းရန်" : "Enroll Now"}<ArrowRight size={17} /></button>}
        </div>
        {enrolled && <div className={styles.detailProgress}><span>{myanmar ? "တိုးတက်မှု" : "Progress"}</span><strong>{progress}%</strong><progress max={100} value={progress} aria-label={myanmar ? "သင်တန်းတိုးတက်မှု" : "Course progress"} /></div>}
      </div>
    </div>
    <div className={styles.detailColumns}>
      <section className={styles.detailPanel}><h3>{myanmar ? "သင်ယူရမည့် ရည်မှန်းချက်များ" : "What you’ll learn"}</h3><ul className={styles.objectives}>{(myanmar ? course.objectivesMy : course.objectives).map(item => <li key={item}><Check size={16} />{item}</li>)}</ul>
        <h3 className={styles.skillHeading}>{myanmar ? "ရရှိမည့် ကျွမ်းကျင်မှုများ" : "Skills you’ll gain"}</h3><div className={styles.skills}>{(myanmar ? course.skillsMy : course.skills).map(skill => <span key={skill}>{skill}</span>)}</div></section>
      <section className={styles.detailPanel}><h3>{myanmar ? "သင်ခန်းစာများ" : "Course lessons"}</h3><ol className={styles.lessonList}>{lessons.map((lesson, i) => <li key={lesson.id}><span>{String(i + 1).padStart(2, "0")}</span><div className={styles.lessonListCopy}><strong lang={myanmar ? "my" : "en"}>{myanmar ? lesson.titleMy : lesson.title}</strong><LessonAudioControls courseId={course.id} lesson={lesson} myanmar={myanmar} /></div><small>{myanmar ? "သင်ခန်းစာ" : "Lesson"}</small></li>)}</ol></section>
    </div>
  </section>;
}
