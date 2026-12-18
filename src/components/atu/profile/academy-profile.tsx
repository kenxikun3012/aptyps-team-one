"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Award, BookOpen, Camera, Check, CheckCircle2, GraduationCap, Plus, Sparkles, UserRound, X } from "lucide-react";
import { useLanguage } from "../shared";
import { burmese } from "../copy";
import { courses } from "../academy/course-data";
import { academyStorageKey, getAcademySnapshot, getServerAcademySnapshot, parseEnrollments, progressFor, subscribeAcademy } from "../academy/academy-storage";
import type { Enrollment } from "../academy/academy-types";
import { emptyProfile, type AcademyProfileRecord } from "./profile-types";
import { getProfileSnapshot, getServerProfileSnapshot, parseProfile, profileKey, saveProfile, subscribeProfile } from "./profile-storage";
import styles from "./profile.module.css";

type ServerProfile = { displayName: string; bio: string | null; professionalTitle: string | null; phone: string | null; gender: "female" | "male" | null; avatarUrl: string | null };
type SecondaryProfile = { id: string; displayName: string; avatarPreset: string };
const secondaryPresets = { female: ["female-01", "female-02", "female-03"], male: ["male-01", "male-02"] } as const;

function uniqueSkills(skills: string[]) {
  const seen = new Set<string>();
  return skills.filter(skill => {
    const key = skill.trim().toLocaleLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

type Props = {
  userId?: string;
  initialName: string;
  signedIn: boolean;
  signOutError: boolean;
  onSignOut: () => void;
  onExploreAcademy: () => void;
  onCourseAction: (courseId: string) => void;
};

export default function AcademyProfile({ userId, initialName, signedIn, signOutError, onSignOut, onExploreAcademy, onCourseAction }: Props) {
  const t = useLanguage();
  const my = t === burmese;
  const key = profileKey(userId);
  const academyKey = academyStorageKey(userId);
  const subscribeAcademyStore = useCallback((listener: () => void) => subscribeAcademy(listener), []);
  const academySnapshot = useCallback(() => getAcademySnapshot(academyKey), [academyKey]);
  const academyData = useSyncExternalStore(subscribeAcademyStore, academySnapshot, getServerAcademySnapshot);
  const enrollments = useMemo(() => parseEnrollments(academyData), [academyData]);
  const subscribeUserProfile = useCallback((listener: () => void) => subscribeProfile(listener), []);
  const profileSnapshot = useCallback(() => getProfileSnapshot(key), [key]);
  const savedProfile = useSyncExternalStore(subscribeUserProfile, profileSnapshot, getServerProfileSnapshot);
  const [serverProfile, setServerProfile] = useState<ServerProfile | null>(null);
  const [secondary, setSecondary] = useState<SecondaryProfile | null>(null);
  const [secondaryName, setSecondaryName] = useState("");
  const [secondaryPreset, setSecondaryPreset] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [serverBusy, setServerBusy] = useState(false);
  const profile = useMemo(() => {
    const parsed = parseProfile(savedProfile);
    return { ...parsed, displayName: serverProfile?.displayName || parsed.displayName || initialName || (my ? "သင်ယူသူ" : "Learner"), professionalTitle: serverProfile?.professionalTitle ?? parsed.professionalTitle, biography: serverProfile?.bio ?? parsed.biography, avatarDataUrl: serverProfile?.avatarUrl ?? parsed.avatarDataUrl, gender: serverProfile?.gender ?? parsed.gender, phone: serverProfile?.phone ?? parsed.phone };
  }, [savedProfile, initialName, my, serverProfile]);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<AcademyProfileRecord>(emptyProfile);
  const [newSkill, setNewSkill] = useState("");
  const [saveError, setSaveError] = useState("");
  useEffect(() => {
    if (!signedIn || !userId) return;
    const timer = window.setTimeout(() => {
      void fetch("/api/profile", { cache: "no-store" }).then(async response => {
        if (!response.ok) return;
        const data = await response.json();
        const gender = data.profile.gender as "female" | "male" | null;
        setServerProfile(data.profile);
        setSecondary(data.secondary ?? null);
        setSecondaryName(data.secondary?.displayName ?? "");
        setSecondaryPreset(data.secondary?.avatarPreset ?? (gender ? secondaryPresets[gender][0] : ""));
      }).catch(() => undefined);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [signedIn, userId]);

  const courseState = useMemo(() => {
    const byId = new Map(enrollments.map(item => [item.courseId, item]));
    return courses.flatMap(course => {
      const enrollment = byId.get(course.id);
      if (!enrollment) return [];
      const percent = progressFor(enrollment, course.lessons.length);
      return [{ course, enrollment, percent }];
    });
  }, [enrollments]);
  const completed = courseState.filter(item => item.percent === 100 && item.enrollment.completed);
  const continuing = courseState.filter(item => item.percent < 100);
  const acquiredSkills = uniqueSkills(completed.flatMap(item => my ? item.course.skillsMy : item.course.skills));

  const labels = my ? {
    profile: "ကျွန်ုပ်၏ကိုယ်ရေးအချက်အလက်", demo: "သရုပ်ပြမုဒ် · အချက်အလက်များကို ဤစက်တွင် သိမ်းဆည်းထားသည်", edit: "ကိုယ်ရေးအချက်အလက် ပြင်ဆင်ရန်", courses: "သင်တန်းတက်ရောက်မှု", completedCourses: "ပြီးဆုံးထားသော သင်တန်းများ", skillsAcquiredStat: "သင်ယူရရှိထားသော ကျွမ်းကျင်မှုများ", mySkills: "ကျွန်ုပ်၏ကျွမ်းကျင်မှုများ", acquired: "အကယ်ဒမီမှ သင်ယူရရှိထားသော ကျွမ်းကျင်မှုများ", noSkills: "သင်တန်းတစ်ခု ပြီးဆုံးပါက ကျွမ်းကျင်မှုအသစ်များကို သိရှိနိုင်ပါမည်။", addSkill: "ကျွမ်းကျင်မှု ထည့်ရန်", skillPlaceholder: "ကျွမ်းကျင်မှုအသစ်", noCompleted: "ပြီးဆုံးထားသော သင်တန်း မရှိသေးပါ။ ပထမဆုံးအောင်မြင်မှုရရှိရန် စတင်လေ့လာပါ။", explore: "အကယ်ဒမီသို့ သွားရန်", continue: "ဆက်လက်လေ့လာရန်", noLearning: "လက်ရှိဆက်လက်သင်ယူနေသော သင်တန်း မရှိပါ။", review: "သင်တန်းပြန်လည်လေ့လာရန်", lessons: "သင်ခန်းစာ", instructor: "သင်ကြားသူ", completedOn: "ပြီးဆုံးသည့်ရက်", existing: "ရှိပြီးသား ကျွမ်းကျင်မှုများ", interests: "စိတ်ဝင်စားမှုများ", title: "အလုပ်အကိုင်ခေါင်းစဉ်", bio: "ကိုယ်ရေးအကျဉ်း", name: "ဖော်ပြမည့်အမည်", photo: "ပရိုဖိုင်ဓာတ်ပုံ", save: "သိမ်းဆည်းရန်", cancel: "မလုပ်တော့ပါ", skillsNote: "သင်တန်းပြီးဆုံးမှုအပေါ် အခြေခံ၍ ပြသထားပြီး သီးခြားစစ်ဆေးအတည်ပြုထားသော အရည်အချင်းများ မဟုတ်ပါ။", empty: "မထည့်ရသေးပါ", signOut: "ထွက်ရန်", signOutError: "ထွက်၍မရပါ။ ထပ်ကြိုးစားပါ။", saveError: "သိမ်းဆည်း၍မရပါ။ ပုံအရွယ်အစားကို လျှော့ချပြီး ထပ်ကြိုးစားပါ。",
  } : {
    profile: "My Profile", demo: "Demo mode · Profile and learning data are saved on this device", edit: "Edit Profile", courses: "Enrolled Courses", completedCourses: "Completed Courses", skillsAcquiredStat: "Skills Acquired", mySkills: "My Skills", acquired: "Skills Acquired from Academy", noSkills: "Complete a course to discover your new skills.", addSkill: "Add skill", skillPlaceholder: "Add an existing skill", noCompleted: "No completed courses yet. Start learning to earn your first achievement.", explore: "Explore Academy", continue: "Continue Learning", noLearning: "You have no unfinished courses right now.", review: "Review Course", lessons: "lessons", instructor: "Instructor", completedOn: "Completed", existing: "Existing Skills", interests: "Interests", title: "Professional title", bio: "Short biography", name: "Display name", photo: "Profile picture", save: "Save Changes", cancel: "Cancel", skillsNote: "Based on course completion and not independently verified professional qualifications.", empty: "Nothing added yet", signOut: "Sign out", signOutError: "Could not sign out. Please try again.", saveError: "Could not save. Try a smaller image or remove the picture.",
  };

  function beginEdit() { setDraft({ ...profile }); setPhotoFile(null); setSaveError(""); setEditing(true); }
  function persistProfile(next: AcademyProfileRecord) {
    try {
      saveProfile(key, next);
      setSaveError("");
      return true;
    } catch { setSaveError(labels.saveError); return false; }
  }
  function addExistingSkill(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const skill = newSkill.trim();
    if (!skill || profile.existingSkills.some(item => item.toLocaleLowerCase() === skill.toLocaleLowerCase())) { setNewSkill(""); return; }
    persistProfile({ ...profile, existingSkills: [...profile.existingSkills, skill] });
    setNewSkill("");
  }
  function removeExistingSkill(skill: string) { persistProfile({ ...profile, existingSkills: profile.existingSkills.filter(item => item !== skill) }); }
  async function setPhoto(file?: File) {
    if (!file) return;
    if (!file.type.match(/^image\/(jpeg|png|webp)$/) || file.size > 5_000_000) { setSaveError(my ? "JPG၊ PNG သို့မဟုတ် WEBP ပုံ 5 MB အောက်သာ ခွင့်ပြုပါသည်။" : "Use a JPG, PNG, or WEBP image up to 5 MB."); return; }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setDraft(current => ({ ...current, avatarDataUrl: String(reader.result || "") }));
    reader.onerror = () => setSaveError(labels.saveError);
    reader.readAsDataURL(file);
  }

  async function saveMainProfile(next: AcademyProfileRecord) {
    setServerBusy(true);
    try {
      if (signedIn) {
        const response = await fetch("/api/profile", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ displayName: next.displayName, professionalTitle: next.professionalTitle || null, bio: next.biography || null, phone: next.phone || null, gender: next.gender }) });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || labels.saveError);
        setServerProfile(data.profile);
        if (photoFile) {
          const body = new FormData(); body.set("file", photoFile);
          const photoResponse = await fetch("/api/profile/photo", { method: "POST", body });
          const photoData = await photoResponse.json().catch(() => ({}));
          if (!photoResponse.ok) throw new Error(photoData.error || labels.saveError);
          setServerProfile(current => current ? { ...current, avatarUrl: photoData.avatarUrl } : current);
        }
      }
      persistProfile(next);
      setPhotoFile(null);
      setEditing(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : labels.saveError);
    } finally { setServerBusy(false); }
  }

  async function saveSecondaryProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!secondaryName.trim() || !secondaryPreset) return;
    setServerBusy(true); setSaveError("");
    try {
      const response = await fetch("/api/secondary-profile", { method: secondary ? "PATCH" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ displayName: secondaryName.trim(), avatarPreset: secondaryPreset }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || labels.saveError);
      setSecondary(data.secondary);
    } catch (error) { setSaveError(error instanceof Error ? error.message : labels.saveError); }
    finally { setServerBusy(false); }
  }

  return <section className={styles.profile} aria-label={labels.profile}>
    <div className={styles.topLine}><div><p className={styles.eyebrow}><UserRound size={15} />{labels.profile}</p><p className={styles.demo}>{labels.demo}</p></div></div>
    <section className={styles.hero}>
      <div className={styles.avatarWrap}>{profile.avatarDataUrl ? <Image className={styles.avatar} src={profile.avatarDataUrl} alt={profile.displayName} width={102} height={102} unoptimized /> : <span className={styles.avatarFallback}><UserRound size={40} /></span>}</div>
      <div className={styles.identity}><h1>{profile.displayName}</h1><p className={styles.professionalTitle}>{profile.professionalTitle || (my ? "ခေါင်းစဉ် မထည့်ရသေးပါ" : "Professional title not added")}</p><p className={styles.bio}>{profile.biography || (my ? "ကိုယ်ရေးအကျဉ်း မထည့်ရသေးပါ။ ကိုယ်တိုင်နှင့် သင့်ရည်မှန်းချက်များကို မိတ်ဆက်ပါ။" : "Add a short introduction about yourself and your goals.")}</p>
        <div className={styles.tags}>{profile.interests.length ? profile.interests.map(value => <span key={value}>{value}</span>) : <span className={styles.mutedTag}>{my ? "စိတ်ဝင်စားမှုများ ထည့်ရန်" : "Add your interests"}</span>}</div></div>
      <div className={styles.heroActions}><button className={styles.primaryButton} onClick={beginEdit}>{<UserRound size={17} />}{labels.edit}</button></div>
    </section>

    {signedIn && <section className={styles.identityPanel} aria-label={my ? "ဒုတိယပရိုဖိုင်" : "Secondary profile"}>
      <div className={styles.sectionTitle}><div><h2>{my ? "ဒုတိယပရိုဖိုင်" : "Secondary profile"}</h2><p>{my ? "အဖွဲ့များ၊ မက်ဆေ့ချ်များနှင့် အသံခန်းများတွင် ပြသမည့်အမည်နှင့် avatar သီးခြားသုံးနိုင်ပါသည်။" : "Use a separate display name and preset avatar in groups, messages, and voice rooms."}</p></div><span className={styles.sectionIcon}><UserRound size={19} /></span></div>
      {secondary ? <div className={styles.secondaryRow}><span className={styles.secondaryAvatar}>{secondary.avatarPreset.slice(-2)}</span><div><strong>{secondary.displayName}</strong><small>{secondary.avatarPreset}</small></div></div> : <p className={styles.emptyInline}>{my ? "မဖန်တီးရသေးပါ။" : "Not created yet."}</p>}
      {profile.gender ? <form className={styles.secondaryForm} onSubmit={saveSecondaryProfile}><input aria-label={my ? "ဒုတိယပရိုဖိုင်အမည်" : "Secondary display name"} required minLength={2} maxLength={80} value={secondaryName} onChange={event => setSecondaryName(event.target.value)} placeholder={my ? "ပြသမည့်အမည်" : "Display name"} /><select aria-label={my ? "Avatar preset" : "Avatar preset"} required value={secondaryPreset} onChange={event => setSecondaryPreset(event.target.value)}>{secondaryPresets[profile.gender as "female" | "male"].map(preset => <option key={preset} value={preset}>{preset}</option>)}</select><button className={styles.primaryButton} type="submit" disabled={serverBusy}>{secondary ? (my ? "သိမ်းဆည်းရန်" : "Save") : (my ? "ဖန်တီးရန်" : "Create")}</button></form> : <p className={styles.emptyInline}>{my ? "ဒုတိယပရိုဖိုင်ဖန်တီးရန် main profile gender ကို အရင်ရွေးပါ။" : "Choose a main profile gender before creating a secondary profile."}</p>}
      {saveError && <p className={styles.modalError} role="alert">{saveError}</p>}
    </section>}

    <section className={styles.stats} aria-label={labels.courses}>
      <article className={styles.statCard}><span className={styles.statIcon}><BookOpen size={20} /></span><strong>{courseState.length}</strong><span>{labels.courses}</span></article>
      <article className={styles.statCard}><span className={`${styles.statIcon} ${styles.greenIcon}`}><CheckCircle2 size={20} /></span><strong>{completed.length}</strong><span>{labels.completedCourses}</span></article>
      <article className={styles.statCard}><span className={styles.statIcon}><Sparkles size={20} /></span><strong>{acquiredSkills.length}</strong><span>{labels.skillsAcquiredStat}</span></article>
    </section>

    <div className={styles.sectionGrid}>
      <section className={styles.panel}><div className={styles.sectionTitle}><div><h2>{labels.mySkills}</h2><p>{labels.existing}</p></div><span className={styles.sectionIcon}><Sparkles size={19} /></span></div>
        <div className={styles.skills}>{profile.existingSkills.map(skill => <span className={styles.skillTag} key={skill}>{skill}<button aria-label={`${my ? "ဖယ်ရှားရန်" : "Remove"} ${skill}`} onClick={() => removeExistingSkill(skill)}><X size={14} /></button></span>)}{!profile.existingSkills.length && <span className={styles.emptyInline}>{labels.empty}</span>}</div>
        <form className={styles.addSkill} onSubmit={addExistingSkill}><input value={newSkill} onChange={event => setNewSkill(event.target.value)} placeholder={labels.skillPlaceholder} aria-label={labels.skillPlaceholder} maxLength={50} /><button type="submit" aria-label={labels.addSkill}><Plus size={17} />{labels.addSkill}</button></form>
      </section>
      <section className={styles.panel}><div className={styles.sectionTitle}><div><h2>{labels.acquired}</h2><p>{labels.skillsNote}</p></div><span className={`${styles.sectionIcon} ${styles.academyIcon}`}><GraduationCap size={20} /></span></div>
        <div className={styles.skills}>{acquiredSkills.map(skill => <span className={`${styles.skillTag} ${styles.acquiredTag}`} key={skill}><BookOpen size={13} />{skill}</span>)}{!acquiredSkills.length && <span className={styles.emptyInline}>{labels.noSkills}</span>}</div>
      </section>
    </div>

    <section className={styles.courseSection}><div className={styles.sectionHeading}><div><h2>{labels.completedCourses}</h2><p>{my ? "သင်ယူမှုအောင်မြင်မှုများကို ကြည့်ရှုပြီး သင်ခန်းစာများ ပြန်လည်လေ့လာပါ။" : "Celebrate your learning progress and revisit completed lessons."}</p></div><Award size={21} /></div>
      {completed.length ? <div className={styles.courseGrid}>{completed.map(({ course, enrollment }) => <CompletedCourse key={course.id} course={course} enrollment={enrollment} my={my} labels={labels} onReview={() => onCourseAction(course.id)} />)}</div> : <div className={styles.emptyCard}><span><GraduationCap size={23} /></span><p>{labels.noCompleted}</p><button className={styles.primaryButton} onClick={onExploreAcademy}>{labels.explore}</button></div>}
    </section>

    <section className={styles.courseSection}><div className={styles.sectionHeading}><div><h2>{my ? "ဆက်လက်လေ့လာရန်" : "Continue Learning"}</h2><p>{my ? "မပြီးဆုံးသေးသော သင်တန်းများမှ နောက်ဆုံးဖတ်ထားသည့် သင်ခန်းစာသို့ ပြန်သွားပါ။" : "Pick up where you left off in your unfinished courses."}</p></div><BookOpen size={21} /></div>
      {continuing.length ? <div className={styles.courseGrid}>{continuing.map(({ course, enrollment, percent }) => <ContinuingCourse key={course.id} course={course} enrollment={enrollment} percent={percent} my={my} labels={labels} onContinue={() => onCourseAction(course.id)} />)}</div> : <div className={styles.emptyCard}><span><CheckCircle2 size={23} /></span><p>{labels.noLearning}</p></div>}
    </section>

    {signedIn && <div className={styles.accountActions}><button onClick={onSignOut}><X size={16} />{labels.signOut}</button>{signOutError && <p role="alert">{labels.signOutError}</p>}</div>}

    {editing && <div className={styles.modalBackdrop} role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setEditing(false); }}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="profile-edit-title"><header><div><h2 id="profile-edit-title">{labels.edit}</h2><p>{my ? "ကိုယ်ရေးအချက်အလက်များကို အချိန်မရွေး ပြင်ဆင်နိုင်ပါသည်။" : "Update the information shown on your profile."}</p></div><button className={styles.closeButton} aria-label={labels.cancel} onClick={() => setEditing(false)}><X size={19} /></button></header>
      <form onSubmit={event => { event.preventDefault(); const next = { ...draft, displayName: draft.displayName.trim(), interests: uniqueSkills(draft.interests), existingSkills: uniqueSkills(draft.existingSkills) }; void saveMainProfile(next); }}>
        <label className={styles.photoField}>{labels.photo}<span><Camera size={16} />{my ? "ဓာတ်ပုံရွေးရန်" : "Choose image"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => void setPhoto(event.target.files?.[0])} /></span><small>{my ? "JPG၊ PNG၊ WEBP · 5 MB အောက်" : "JPG, PNG, or WEBP · up to 5 MB"}</small></label>
        <label>{labels.name}<input required maxLength={80} value={draft.displayName} onChange={event => setDraft({ ...draft, displayName: event.target.value })} /></label>
        <label>{labels.title}<input maxLength={100} value={draft.professionalTitle} onChange={event => setDraft({ ...draft, professionalTitle: event.target.value })} /></label>
        <label>{my ? "လိင်အမျိုးအစား" : "Gender"}<select required value={draft.gender || ""} onChange={event => setDraft({ ...draft, gender: event.target.value as "female" | "male" })}><option value="" disabled>{my ? "ရွေးချယ်ပါ" : "Choose gender"}</option><option value="female">Female</option><option value="male">Male</option></select></label>
        <label>{my ? "ဖုန်းနံပါတ်" : "Phone number"}<input maxLength={30} value={draft.phone || ""} onChange={event => setDraft({ ...draft, phone: event.target.value })} /></label>
        <label>{labels.bio}<textarea maxLength={500} rows={3} value={draft.biography} onChange={event => setDraft({ ...draft, biography: event.target.value })} /></label>
        <label>{labels.interests}<input value={draft.interests.join(", ")} onChange={event => setDraft({ ...draft, interests: event.target.value.split(",").map(value => value.trim()).filter(Boolean) })} placeholder={my ? "စီးပွားရေး၊ ဒီဇိုင်း..." : "Small business, design..."} /></label>
        <label>{labels.existing}<input value={draft.existingSkills.join(", ")} onChange={event => setDraft({ ...draft, existingSkills: event.target.value.split(",").map(value => value.trim()).filter(Boolean) })} placeholder={my ? "အပ်ချုပ်ခြင်း၊ စာရင်းကိုင်..." : "Sewing, bookkeeping..."} /></label>
        <div className={styles.modalError} role="alert">{saveError}</div>
        <footer><button type="button" className={styles.cancelButton} onClick={() => setEditing(false)}>{labels.cancel}</button><button className={styles.primaryButton} type="submit"><Check size={16} />{labels.save}</button></footer>
      </form></section></div>}
  </section>;
}

function CompletedCourse({ course, enrollment, my, labels, onReview }: { course: (typeof courses)[number]; enrollment: Enrollment; my: boolean; labels: Record<string, string>; onReview: () => void }) {
  const date = enrollment.completedAt ? new Date(enrollment.completedAt).toLocaleDateString(my ? "my-MM" : "en-US", { year: "numeric", month: "short", day: "numeric" }) : "—";
  return <article className={styles.courseCard}><div className={styles.courseImage}><Image src={course.image} alt="" fill sizes="(max-width: 700px) 100vw, 45vw" /><span className={styles.completionBadge}><CheckCircle2 size={14} />100%</span></div><div className={styles.courseBody}><h3 lang={my ? "my" : "en"}>{my ? course.titleMy : course.title}</h3><p>{labels.instructor} · {course.instructor}</p><p className={styles.date}>{labels.completedOn} · {date}</p><div className={styles.cardSkills}>{(my ? course.skillsMy : course.skills).map(skill => <span key={skill}>{skill}</span>)}</div><button className={styles.courseButton} onClick={onReview}><BookOpen size={16} />{labels.review}</button></div></article>;
}

function ContinuingCourse({ course, enrollment, percent, my, labels, onContinue }: { course: (typeof courses)[number]; enrollment: Enrollment; percent: number; my: boolean; labels: Record<string, string>; onContinue: () => void }) {
  return <article className={styles.courseCard}><div className={styles.courseImage}><Image src={course.image} alt="" fill sizes="(max-width: 700px) 100vw, 45vw" /><span className={styles.progressPill}>{percent}%</span></div><div className={styles.courseBody}><h3 lang={my ? "my" : "en"}>{my ? course.titleMy : course.title}</h3><p>{enrollment.completedLessonIds.length} / {course.lessons.length} {labels.lessons}</p><div className={styles.progressTrack} aria-label={`${percent}%`}><span style={{ width: `${percent}%` }} /></div><button className={styles.courseButton} onClick={onContinue}><BookOpen size={16} />{labels.continue}</button></div></article>;
}
