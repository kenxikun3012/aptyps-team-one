"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, Clock3, KeyRound, Lightbulb, ListOrdered, PenLine, Target } from "lucide-react";
import type { Course, Enrollment } from "./academy-types";
import type { CourseLesson } from "./lesson-data";
import { progressFor } from "./academy-storage";
import styles from "./academy.module.css";
import { LessonAudioControls } from "./lesson-audio-controls";

export function LearningPage({ course, lessons, enrollment, myanmar, onBack, onSelectLesson, onCompleteLesson }: {
  course: Course;
  lessons: CourseLesson[];
  enrollment: Enrollment;
  myanmar: boolean;
  onBack: () => void;
  onSelectLesson: (lesson: CourseLesson) => void;
  onCompleteLesson: (lesson: CourseLesson) => void;
}) {
  const current = lessons.find(lesson => lesson.id === enrollment.lastAccessedLessonId) ?? lessons[0];
  const progress = progressFor(enrollment, lessons.length);
  const completed = enrollment.completedLessonIds.includes(current.id);
  const [curriculumOpen, setCurriculumOpen] = useState(false);
  const [notice, setNotice] = useState("");

  function changeLesson(lesson: CourseLesson) {
    setNotice("");
    onSelectLesson(lesson);
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.querySelector(".workspace main")?.scrollTo({ top: 0, behavior: "smooth" });
  }

  function markComplete() {
    if (completed) return;
    onCompleteLesson(current);
    setNotice(myanmar ? "သင်ခန်းစာပြီးဆုံးမှုကို သိမ်းဆည်းပြီးပါပြီ။" : "Lesson completed and progress saved.");
  }

  return <section className={styles.learningLayout} aria-label={myanmar ? "သင်ခန်းစာဖတ်ရန်" : "Course lesson reader"}>
    <aside className={styles.curriculumPanel}>
      <button className={styles.backButton} onClick={onBack}><ArrowLeft size={16} />{myanmar ? "သင်တန်းသို့ ပြန်ရန်" : "Back to Course"}</button>
      <div className={styles.progressSummary}><div><span>{myanmar ? "သင်တန်းတိုးတက်မှု" : "Course progress"}</span><strong>{progress}%</strong></div><progress max={100} value={progress} aria-label={myanmar ? "သင်တန်းတိုးတက်မှု" : "Course progress"} /><small>{myanmar ? `သင်ခန်းစာ ${enrollment.completedLessonIds.length} ခု / ${lessons.length} ခု ပြီးဆုံး` : `${enrollment.completedLessonIds.length} of ${lessons.length} lessons completed`}</small></div>
      <div className={styles.curriculumHeading}><span>{myanmar ? "သင်ရိုးညွှန်းတမ်း" : "Course curriculum"}</span><span>{lessons.length}</span></div>
      <button className={styles.curriculumToggle} aria-expanded={curriculumOpen} onClick={() => setCurriculumOpen(value => !value)}>{myanmar ? "သင်ရိုးညွှန်းတမ်း" : "Course curriculum"}<span>{lessons.length} <span aria-hidden="true">{curriculumOpen ? "−" : "+"}</span></span></button>
      <nav className={`${styles.lessonNav} ${curriculumOpen ? styles.lessonNavOpen : ""}`} aria-label={myanmar ? "သင်ခန်းစာများ" : "Lessons"}>
        {lessons.map((lesson, index) => {
          const isDone = enrollment.completedLessonIds.includes(lesson.id);
          const isCurrent = lesson.id === current.id;
          return <div key={lesson.id} className={`${styles.lessonNavItem} ${isCurrent ? styles.lessonNavCurrent : ""}`}>
            <button type="button" className={styles.lessonNavSelect} aria-current={isCurrent ? "step" : undefined} onClick={() => changeLesson(lesson)}>
              <span className={`${styles.lessonNumber} ${isDone ? styles.lessonNumberDone : ""}`}>{isDone ? <Check size={15} /> : String(index + 1).padStart(2, "0")}</span>
              <span className={styles.lessonNavCopy}><strong lang={myanmar ? "my" : "en"}>{myanmar ? lesson.titleMy : lesson.title}</strong></span>
            </button>
          </div>;
        })}
      </nav>
    </aside>

    <article className={styles.lessonReader}>
      <div className={styles.lessonKicker}><span>{myanmar ? `သင်ခန်းစာ ${current.index + 1} / ${lessons.length}` : `LESSON ${current.index + 1} OF ${lessons.length}`}</span><span><Clock3 size={14} />{current.readingMinutes} {myanmar ? "မိနစ် ဖတ်ချိန်" : "min read"}</span></div>
      <div className={styles.lessonTitleWithAudio}><h1 lang={myanmar ? "my" : "en"}>{myanmar ? current.titleMy : current.title}</h1><LessonAudioControls courseId={course.id} lesson={current} myanmar={myanmar} /></div>
      <section className={styles.objectiveBlock}><h2><Target size={19} />{myanmar ? "သင်ယူမှုရည်ရွယ်ချက်များ" : "Learning objectives"}</h2><ul>{current.objectives.map(item => <li key={item.en}><CheckCircle2 size={16} />{myanmar ? item.my : item.en}</li>)}</ul></section>
      <section className={styles.readingSection}><h2><BookOpen size={19} />{myanmar ? "သင်ခန်းစာမိတ်ဆက်" : "Introduction"}</h2><p>{myanmar ? current.introduction.my : current.introduction.en}</p></section>
      <section className={styles.readingSection}><h2><BookOpen size={19} />{myanmar ? "အသေးစိတ်ရှင်းလင်းချက်" : "Detailed explanation"}</h2>{current.explanation.map(paragraph => <p key={paragraph.en}>{myanmar ? paragraph.my : paragraph.en}</p>)}</section>
      <section className={styles.guidanceSection}><h2><ListOrdered size={19} />{myanmar ? "လက်တွေ့လုပ်ဆောင်ရန် အဆင့်များ" : "Practical steps"}</h2><ol>{current.steps.map((item, index) => <li key={item.title.en}><span>{index + 1}</span><div><h3>{myanmar ? item.title.my : item.title.en}</h3><p>{myanmar ? item.detail.my : item.detail.en}</p></div></li>)}</ol></section>
      <section className={styles.exampleBlock}><h2><BookOpen size={19} />{myanmar ? "လက်တွေ့ဥပမာ" : "Real-world example"}</h2><p>{myanmar ? current.example.my : current.example.en}</p></section>
      <section className={styles.tipsBlock}><h2><Lightbulb size={19} />{myanmar ? "အရေးကြီးသောအချက်များ" : "Important tips"}</h2><ul>{current.tips.map(tip => <li key={tip.en}>{myanmar ? tip.my : tip.en}</li>)}</ul></section>
      <section className={styles.practiceBlock}><h2><PenLine size={19} />{myanmar ? "ကိုယ်တိုင်လေ့ကျင့်ကြည့်ပါ" : "Optional self-practice"}</h2><p>{myanmar ? current.practice.my : current.practice.en}</p></section>
      <section className={styles.takeawaysBlock}><h2><KeyRound size={19} />{myanmar ? "သင်ခန်းစာအနှစ်ချုပ်" : "Key takeaways"}</h2><ul>{current.takeaways.map(item => <li key={item.en}><Check size={16} />{myanmar ? item.my : item.en}</li>)}</ul></section>
      {notice && <p className={styles.successNotice} role="status"><CheckCircle2 size={17} />{notice}</p>}
      <div className={styles.lessonActions}>
        <button className={styles.previousButton} disabled={current.index === 0} onClick={() => changeLesson(lessons[current.index - 1])}><ArrowLeft size={17} />{myanmar ? "ယခင်သင်ခန်းစာ" : "Previous Lesson"}</button>
        <button className={`${styles.completeButton} ${completed ? styles.lessonCompletedButton : ""}`} onClick={markComplete} disabled={completed}>{completed ? <CheckCircle2 size={17} /> : <Check size={17} />}{completed ? (myanmar ? "ပြီးဆုံးပြီး" : "Completed") : (myanmar ? "သင်ခန်းစာပြီးဆုံးပြီ" : "Mark as Completed")}</button>
        <button className={styles.nextButton} disabled={current.index === lessons.length - 1} onClick={() => changeLesson(lessons[current.index + 1])}>{myanmar ? "နောက်သင်ခန်းစာ" : "Next Lesson"}<ArrowRight size={17} /></button>
      </div>
    </article>
  </section>;
}
