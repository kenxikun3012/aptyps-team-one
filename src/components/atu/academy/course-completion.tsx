import { ArrowLeft, ArrowRight, Award, CalendarDays, Check, CheckCircle2, Sparkles } from "lucide-react";
import type { Course, Enrollment } from "./academy-types";
import styles from "./academy.module.css";

export function CourseCompletion({ course, enrollment, myanmar, onExplore, onReview }: { course: Course; enrollment: Enrollment; myanmar: boolean; onExplore: () => void; onReview: () => void }) {
  const completedDate = enrollment.completedAt ? new Date(enrollment.completedAt).toLocaleDateString(myanmar ? "my-MM" : "en-US", { year: "numeric", month: "long", day: "numeric" }) : "—";
  return <section className={styles.completionPage}>
    <button className={styles.backButton} onClick={onExplore}><ArrowLeft size={16} />{myanmar ? "သင်တန်းများသို့ ပြန်ရန်" : "Back to Academy"}</button>
    <div className={styles.completionCard}>
      <div className={styles.achievementArt}><div className={styles.achievementHalo}></div><span className={styles.achievementSpark}><Sparkles size={20} /></span><div className={styles.achievementMedal}><Award size={54} /><Check size={22} /></div><span className={styles.achievementDot}></span></div>
      <span className={styles.completionEyebrow}><CheckCircle2 size={16} />{myanmar ? "သင်တန်းပြီးဆုံးမှု အတည်ပြုပြီး" : "COURSE COMPLETION CONFIRMED"}</span>
      <h1>{myanmar ? "ဂုဏ်ယူပါတယ်။ သင်တန်းကို အောင်မြင်စွာ ပြီးဆုံးခဲ့ပါပြီ။" : "Congratulations! You have successfully completed this course."}</h1>
      <p className={styles.completedCourseTitle}>{myanmar ? course.titleMy : course.title}</p>
      <div className={styles.completionStats}><div><strong>100%</strong><span>{myanmar ? "တိုးတက်မှု" : "Progress"}</span></div><div><strong>5 / 5</strong><span>{myanmar ? "သင်ခန်းစာများ ပြီးဆုံး" : "Lessons completed"}</span></div><div><strong><CalendarDays size={18} />{completedDate}</strong><span>{myanmar ? "ပြီးဆုံးသည့်ရက်" : "Completion date"}</span></div></div>
      <div className={styles.badge}><Award size={19} /><span>{myanmar ? "သင်ယူမှုအောင်မြင်မှု တံဆိပ်" : "Learning achievement badge"}</span><CheckCircle2 size={17} /></div>
      <div className={styles.completionSkills}><h2>{myanmar ? "ရရှိခဲ့သော ကျွမ်းကျင်မှုများ" : "Skills you developed"}</h2><div>{(myanmar ? course.skillsMy : course.skills).map(skill => <span key={skill}>{skill}</span>)}</div></div>
      <div className={styles.completionActions}><button className={styles.nextButton} onClick={onExplore}>{myanmar ? "အခြားသင်တန်းများ ကြည့်ရန်" : "Explore More Courses"}<ArrowRight size={17} /></button><button className={styles.previousButton} onClick={onReview}>{myanmar ? "သင်တန်း ပြန်လည်လေ့လာရန်" : "Review Course"}</button></div>
    </div>
  </section>;
}
