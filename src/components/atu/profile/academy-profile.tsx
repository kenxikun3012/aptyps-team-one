"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { BookOpen, Camera, Check, CheckCircle2, GraduationCap, Sparkles, UserRound, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Award, BookOpen, Camera, Check, CheckCircle2, GraduationCap, Plus, Sparkles, UserRound, X } from "lucide-react";
import { useLanguage } from "../shared";
import { burmese } from "../copy";
import type { Course } from "../academy/academy-types";
import { getLegacyEnrollments, progressFor } from "../academy/academy-storage";
import { localAcademyCatalog, mergeEnrollments } from "../academy/academy-catalog";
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
  const savedProfile = useSyncExternalStore(subscribeProfile, () => getProfileSnapshot(key), getServerProfileSnapshot);
  const [remoteProfile, setRemoteProfile] = useState<AcademyProfileRecord | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [academySkills, setAcademySkills] = useState<Array<{ name: string; nameMy: string }>>([]);
  const [profileLoading, setProfileLoading] = useState(signedIn);
  const profile = useMemo(() => {
    const parsed = remoteProfile ?? parseProfile(savedProfile);
    const displayName = parsed.displayName || initialName || (my ? "သင်ယူသူ" : "Learner");
    const hayIntro = my
      ? "မင်္ဂလာပါ၊ ကျွန်မ Hay ပါ။ ကျွမ်းကျင်မှုအသစ်များ သင်ယူခြင်း၊ နည်းပညာကို လေ့လာစူးစမ်းခြင်းနှင့် အမျိုးသမီးများနှင့်အတူ တိုးတက်ကြီးထွားခြင်းကို စိတ်အားထက်သန်ပါတယ်။ အောင်မြင်သော အသက်မွေးဝမ်းကျောင်းတစ်ခု တည်ဆောက်ပြီး အခြားသူများကိုလည်း အားပေးလှုံ့ဆော်နိုင်ဖို့ ရည်မှန်းထားပါတယ်။"
      : "Hi, I'm Hay! I'm passionate about learning new skills, exploring technology, and growing alongside other women. My goal is to build a successful career and inspire others.";
    return { ...parsed, displayName, biography: parsed.biography || (displayName.toLocaleLowerCase() === "hay" ? hayIntro : "") };
  }, [remoteProfile, savedProfile, initialName, my]);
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

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setCourses(localAcademyCatalog().courses);
      setEnrollments(getLegacyEnrollments(userId));
      try {
        try {
          const catalogResponse = await fetch("/api/academy/courses", { cache: "no-store" });
          if (catalogResponse.ok) {
            const catalog = await catalogResponse.json() as { courses: Course[] };
            if (!cancelled) setCourses(catalog.courses);
          }
        } catch { /* Keep the built-in catalog available offline. */ }
        if (!signedIn || !userId) return;
        const academyMigrationKey = `atu-academy-migrated-v1:${userId}`;
        if (!localStorage.getItem(academyMigrationKey)) {
          const legacyEnrollments = getLegacyEnrollments(userId);
          const imported = !legacyEnrollments.length || await fetch("/api/academy/enrollments", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ enrollments: legacyEnrollments }),
          }).then((result) => result.ok).catch(() => false);
          if (imported) localStorage.setItem(academyMigrationKey, "done");
        }
        const [profileResponse, enrollmentResponse] = await Promise.all([
          fetch("/api/profile", { cache: "no-store" }),
          fetch("/api/academy/enrollments", { cache: "no-store" }),
        ]);
        if (!profileResponse.ok || !enrollmentResponse.ok) throw new Error("Could not load your Neon profile and learning progress.");
        const profileData = await profileResponse.json() as {
          profile: Omit<AcademyProfileRecord, "existingSkills"> | null;
          manualSkills: string[];
          academySkills: Array<{ name: string; nameMy: string }>;
        };
        const learningData = await enrollmentResponse.json() as { enrollments: Enrollment[] };
        if (cancelled) return;
        const mergedEnrollments = mergeEnrollments(learningData.enrollments, getLegacyEnrollments(userId));
        setEnrollments(mergedEnrollments);
        setAcademySkills(profileData.academySkills);

        const legacySnapshot = getProfileSnapshot(key);
        const legacy = parseProfile(legacySnapshot);
        const databaseProfile = profileData.profile
          ? parseProfile(JSON.stringify({ ...profileData.profile, existingSkills: profileData.manualSkills }))
          : null;
        const migrationKey = `atu-profile-migrated-v1:${userId}`;
        const shouldImportLegacy = !localStorage.getItem(migrationKey) && Boolean(legacySnapshot);
        const merged = databaseProfile ? {
          ...databaseProfile,
          displayName: databaseProfile.displayName || legacy.displayName || initialName,
          professionalTitle: databaseProfile.professionalTitle || legacy.professionalTitle,
          biography: databaseProfile.biography || legacy.biography,
          interests: databaseProfile.interests.length ? databaseProfile.interests : legacy.interests,
          avatarDataUrl: databaseProfile.avatarDataUrl || legacy.avatarDataUrl,
          existingSkills: uniqueSkills([...databaseProfile.existingSkills, ...(shouldImportLegacy ? legacy.existingSkills : [])]),
          publicAchievementCourseIds: databaseProfile.publicAchievementCourseIds.length ? databaseProfile.publicAchievementCourseIds : legacy.publicAchievementCourseIds,
          skillProfile: databaseProfile.skillProfile ?? legacy.skillProfile,
        } : { ...legacy, displayName: legacy.displayName || initialName };

        if (shouldImportLegacy || !databaseProfile) {
          const result = await fetch("/api/profile", {
            method: "PUT",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(merged),
          });
          if (!result.ok) throw new Error("Could not migrate your saved profile to Neon.");
          localStorage.setItem(migrationKey, "done");
        }
        setRemoteProfile(merged);
        saveProfile(key, merged);
      } catch {
        if (!cancelled) {
          setEnrollments(getLegacyEnrollments(userId));
          setAcademySkills([]);
        }
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [signedIn, userId, key, initialName]);

  const courseState = useMemo(() => {
    const byId = new Map(enrollments.map(item => [item.courseId, item]));
    return courses.flatMap(course => {
      const enrollment = byId.get(course.id);
      if (!enrollment) return [];
      const percent = progressFor(enrollment, course.lessons.length);
      return [{ course, enrollment, percent }];
    });
  }, [courses, enrollments]);
  const completed = courseState.filter(item => item.percent === 100 && item.enrollment.completed);
  const acquiredSkills = uniqueSkills([
    ...completed.flatMap(({ course }) => my ? course.skillsMy : course.skills),
    ...academySkills.map(skill => my ? skill.nameMy : skill.name),
  ]);

  const labels = my ? {
    profile: "ကျွန်ုပ်၏ကိုယ်ရေးအချက်အလက်", demo: "သရုပ်ပြမုဒ် · အချက်အလက်များကို ဤစက်တွင် သိမ်းဆည်းထားသည်", edit: "ကိုယ်ရေးအချက်အလက် ပြင်ဆင်ရန်", courses: "သင်တန်းတက်ရောက်မှု", completedCourses: "ပြီးဆုံးထားသော သင်တန်းများ", skillsAcquiredStat: "သင်ယူရရှိထားသော ကျွမ်းကျင်မှုများ", mySkills: "ကျွန်ုပ်၏ကျွမ်းကျင်မှုများ", acquired: "အကယ်ဒမီမှ သင်ယူရရှိထားသော ကျွမ်းကျင်မှုများ", noSkills: "သင်တန်းတစ်ခု ပြီးဆုံးပါက ကျွမ်းကျင်မှုအသစ်များကို သိရှိနိုင်ပါမည်။", addSkill: "ကျွမ်းကျင်မှု ထည့်ရန်", skillPlaceholder: "ကျွမ်းကျင်မှုအသစ်", noCompleted: "ပြီးဆုံးထားသော သင်တန်း မရှိသေးပါ။ ပထမဆုံးအောင်မြင်မှုရရှိရန် စတင်လေ့လာပါ။", explore: "အကယ်ဒမီသို့ သွားရန်", continue: "ဆက်လက်လေ့လာရန်", noLearning: "လက်ရှိဆက်လက်သင်ယူနေသော သင်တန်း မရှိပါ။", review: "သင်တန်းပြန်လည်လေ့လာရန်", lessons: "သင်ခန်းစာ", instructor: "သင်ကြားသူ", completedOn: "ပြီးဆုံးသည့်ရက်", existing: "ရှိပြီးသား ကျွမ်းကျင်မှုများ", interests: "စိတ်ဝင်စားမှုများ", title: "အလုပ်အကိုင်ခေါင်းစဉ်", bio: "ကိုယ်ရေးအကျဉ်း", name: "ဖော်ပြမည့်အမည်", photo: "ပရိုဖိုင်ဓာတ်ပုံ", save: "သိမ်းဆည်းရန်", cancel: "မလုပ်တော့ပါ", skillsNote: "သင်တန်းပြီးဆုံးမှုအပေါ် အခြေခံ၍ ပြသထားပြီး သီးခြားစစ်ဆေးအတည်ပြုထားသော အရည်အချင်းများ မဟုတ်ပါ။", empty: "မထည့်ရသေးပါ", signOut: "ထွက်ရန်", signOutError: "ထွက်၍မရပါ။ ထပ်ကြိုးစားပါ။", saveError: "သိမ်းဆည်း၍မရပါ။ ပုံအရွယ်အစားကို လျှော့ချပြီး ထပ်ကြိုးစားပါ。",
  } : {
    profile: "My Profile", demo: "Demo mode · Profile and learning data are saved on this device", edit: "Edit Profile", courses: "Enrolled Courses", completedCourses: "Completed Courses", skillsAcquiredStat: "Skills Acquired", mySkills: "My Skills", acquired: "Skills Acquired from Academy", noSkills: "Complete a course to discover your new skills.", addSkill: "Add skill", skillPlaceholder: "Add an existing skill", noCompleted: "No completed courses yet. Start learning to earn your first achievement.", explore: "Explore Academy", continue: "Continue Learning", noLearning: "You have no unfinished courses right now.", review: "Review Course", lessons: "lessons", instructor: "Instructor", completedOn: "Completed", existing: "Existing Skills", interests: "Interests", title: "Professional title", bio: "Short biography", name: "Display name", photo: "Profile picture", save: "Save Changes", cancel: "Cancel", skillsNote: "Based on course completion and not independently verified professional qualifications.", empty: "Nothing added yet", signOut: "Sign out", signOutError: "Could not sign out. Please try again.", saveError: "Could not save. Try a smaller image or remove the picture.",
  };

  function beginEdit() { setDraft({ ...profile }); setSaveError(""); setEditing(true); }
  async function persistProfile(next: AcademyProfileRecord) {
  function beginEdit() { setDraft({ ...profile }); setPhotoFile(null); setSaveError(""); setEditing(true); }
  function persistProfile(next: AcademyProfileRecord) {
    try {
      if (signedIn) {
        const response = await fetch("/api/profile", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(next),
        });
        if (!response.ok) throw new Error("profile update failed");
        setRemoteProfile(next);
      }
      saveProfile(key, next);
      setSaveError("");
      return true;
    } catch { setSaveError(labels.saveError); return false; }
  }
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
    <div className={styles.topLine}><p className={styles.eyebrow}><UserRound size={15} />{labels.profile}</p></div>
    {profileLoading && <p role="status" className={styles.emptyInline}>{my ? "တင်နေသည်..." : "Loading your profile…"}</p>}
    {saveError && !editing && <p role="alert" className={styles.emptyInline}>{saveError}</p>}
    <section className={styles.hero}>
      <div className={styles.avatarWrap}><Image className={styles.avatar} src={profile.avatarDataUrl || "/images/profile-default-avatar.png"} alt={profile.displayName} width={102} height={102} unoptimized /></div>
      <div className={styles.identity}><h1>{profile.displayName}</h1><p className={styles.bio}>{profile.biography || (my ? "ကိုယ်ရေးအကျဉ်း မထည့်ရသေးပါ။ ကိုယ်တိုင်နှင့် သင့်ရည်မှန်းချက်များကို မိတ်ဆက်ပါ။" : "Add a short introduction about yourself and your goals.")}</p></div>
      <div className={styles.heroActions}><button className={styles.primaryButton} onClick={beginEdit}>{<UserRound size={17} />}{labels.edit}</button></div>
    </section>

    <section className={`${styles.panel} ${styles.skillsPanel}`}><div className={styles.sectionTitle}><div><h2>{my ? "သင်ယူရရှိထားသော ကျွမ်းကျင်မှုများ" : "Skills Learned"}</h2></div><span className={`${styles.sectionIcon} ${styles.academyIcon}`}><Sparkles size={19} /></span></div>
      <div className={styles.skills}>{acquiredSkills.map(skill => <span className={`${styles.skillTag} ${styles.acquiredTag}`} key={skill}><CheckCircle2 size={13} />{skill}</span>)}{!acquiredSkills.length && <span className={styles.emptyInline}>{labels.noSkills}</span>}</div>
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

    <section className={`${styles.panel} ${styles.completedPanel}`}><div className={styles.sectionTitle}><div><h2>{labels.completedCourses}</h2></div><GraduationCap size={19} /></div>
      {completed.length ? <ul className={styles.completedList}>{completed.map(({ course, enrollment }) => <li key={course.id}><button type="button" onClick={() => onCourseAction(course.id)}><span><strong lang={my ? "my" : "en"}>{my ? course.titleMy : course.title}</strong><small>{enrollment.completedAt ? new Date(enrollment.completedAt).toLocaleDateString(my ? "my-MM" : "en-US", { year: "numeric", month: "short", day: "numeric" }) : labels.completedOn}</small></span><BookOpen size={16} /></button></li>)}</ul> : <div className={styles.emptyCard}><p>{labels.noCompleted}</p><button className={styles.primaryButton} onClick={onExploreAcademy}>{labels.explore}</button></div>}
    </section>

    {signedIn && <div className={styles.accountActions}><button onClick={onSignOut}><X size={16} />{labels.signOut}</button>{signOutError && <p role="alert">{labels.signOutError}</p>}</div>}

    {editing && <div className={styles.modalBackdrop} role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setEditing(false); }}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="profile-edit-title"><header><div><h2 id="profile-edit-title">{labels.edit}</h2><p>{my ? "ကိုယ်ရေးအချက်အလက်များကို အချိန်မရွေး ပြင်ဆင်နိုင်ပါသည်။" : "Update the information shown on your profile."}</p></div><button className={styles.closeButton} aria-label={labels.cancel} onClick={() => setEditing(false)}><X size={19} /></button></header>
      <form onSubmit={event => { event.preventDefault(); const next = { ...draft, displayName: draft.displayName.trim(), interests: uniqueSkills(draft.interests), existingSkills: uniqueSkills(draft.existingSkills) }; void persistProfile(next).then(saved => { if (saved) setEditing(false); }); }}>
        <label className={styles.photoField}>{labels.photo}<span><Camera size={16} />{my ? "ဓာတ်ပုံရွေးရန်" : "Choose image"}<input type="file" accept="image/*" onChange={event => void setPhoto(event.target.files?.[0])} /></span><small>{my ? "ပုံအရွယ်အစား 2 MB အောက်" : "Image up to 2 MB"}</small></label>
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
