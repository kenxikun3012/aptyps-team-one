"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowRight, BriefcaseBusiness, CalendarDays, Check, MapPin, Sparkles, X } from "lucide-react";
import { burmese } from "../copy";
import { useLanguage } from "../shared";
import { localAcademyCatalog } from "../academy/academy-catalog";
import { getLegacyEnrollments } from "../academy/academy-storage";
import type { Course } from "../academy/academy-types";
import { getProfileSnapshot, parseProfile, profileKey } from "../profile/profile-storage";
import { getJobBoardSnapshot, getServerJobBoardSnapshot, parseJobBoard, saveJobBoard, subscribeJobBoard, type DemoJob, type JobApplication, type JobBoardData, type JobStatus } from "./job-storage";
import styles from "./job-openings.module.css";

type Props = { userId?: string; initialName?: string };
type JobView = "openings" | "applications";
const demoLabels = { "Social Media Assistant": "လူမှုကွန်ရက် အကူ", "Graphic Designer": "ဂရပ်ဖစ် ဒီဇိုင်နာ", "Junior Content Writer": "အငယ်တန်း အကြောင်းအရာရေးသားသူ", "Online Sales Assistant": "အွန်လိုင်းအရောင်း အကူ", "Website Design Intern": "ဝဘ်ဆိုက်ဒီဇိုင်း အလုပ်သင်", "Full-time": "အချိန်ပြည့်", "Part-time": "အချိန်ပိုင်း", Freelance: "အလွတ်တန်း", Internship: "အလုပ်သင်", Remote: "အဝေးမှ", "On-site": "လုပ်ငန်းခွင်တွင်", Hybrid: "ပေါင်းစပ်" } as Record<string, string>;
const translations = {
  en: { browse: "Browse Jobs", applications: "My Applications", demo: "Demo listings · Applications are simulated and saved on this device.", location: "Location", salary: "Pay", deadline: "Apply by", skills: "Required skills", type: "Work type", mode: "Workplace", details: "View Details", apply: "Apply Now", noJobs: "No job openings match your search.", search: "Search job titles, businesses, or skills…", noApps: "You have not applied to a job yet.", fullStory: "About this role", close: "Close", applyTitle: "Apply for this role", applicantName: "Name from your Profile", academySkills: "Skills Learned from Academy", profileSkills: "Other Profile Skills", intro: "Short introduction", introPlaceholder: "Tell the business why this role interests you.", portfolio: "CV or portfolio link (optional)", submit: "Submit Application", pending: "Pending", accepted: "Accepted", rejected: "Rejected", submitted: "Your demo application was saved on this device.", duplicate: "You have already applied to this job.", demoBadge: "DEMO", applicationDemo: "SIMULATED APPLICATION", submittedOn: "Applied", storageError: "Could not save this demo item. Check available browser storage and try again.", submitError: "Add a short introduction before submitting." },
  my: { browse: "အလုပ်များရှာရန်", applications: "ကျွန်ုပ်၏လျှောက်လွှာများ", demo: "သရုပ်ပြအလုပ်ခေါ်စာများ · လျှောက်လွှာများကို ဤစက်တွင် သိမ်းဆည်းထားသည်။", location: "တည်နေရာ", salary: "လစာ/ကြေး", deadline: "နောက်ဆုံးရက်", skills: "လိုအပ်သောကျွမ်းကျင်မှုများ", type: "အလုပ်အမျိုးအစား", mode: "လုပ်ကိုင်ရမည့်နေရာ", details: "အသေးစိတ်ကြည့်ရန်", apply: "လျှောက်ထားရန်", noJobs: "ရှာဖွေမှုနှင့် ကိုက်ညီသောအလုပ် မရှိပါ။", search: "အလုပ်အမည်၊ လုပ်ငန်း သို့မဟုတ် ကျွမ်းကျင်မှုဖြင့် ရှာရန်…", noApps: "အလုပ်လျှောက်ထားမှု မရှိသေးပါ။", fullStory: "အလုပ်အကြောင်း", close: "ပိတ်ရန်", applyTitle: "ဤအလုပ်သို့ လျှောက်ထားရန်", applicantName: "Profile မှ အမည်", academySkills: "အကယ်ဒမီမှ သင်ယူထားသောကျွမ်းကျင်မှုများ", profileSkills: "အခြားကိုယ်ရေးအချက်အလက် ကျွမ်းကျင်မှုများ", intro: "မိတ်ဆက်စာတို", introPlaceholder: "ဤအလုပ်ကို စိတ်ဝင်စားရသည့်အကြောင်း ရေးပါ။", portfolio: "CV သို့မဟုတ် Portfolio လင့်ခ် (ရွေးချယ်နိုင်သည်)", submit: "လျှောက်လွှာပို့ရန်", pending: "စောင့်ဆိုင်းဆဲ", accepted: "လက်ခံပြီး", rejected: "ငြင်းပယ်ပြီး", submitted: "သရုပ်ပြလျှောက်လွှာကို ဤစက်တွင် သိမ်းဆည်းပြီးပါပြီ။", duplicate: "ဤအလုပ်သို့ လျှောက်ထားပြီးဖြစ်သည်။", demoBadge: "သရုပ်ပြ", applicationDemo: "သရုပ်ပြလျှောက်လွှာ", submittedOn: "လျှောက်ထားသည့်ရက်", storageError: "သရုပ်ပြအချက်အလက်ကို သိမ်း၍မရပါ။ ဘရောက်ဆာသိုလှောင်မှုကို စစ်ဆေးပြီး ထပ်ကြိုးစားပါ။", submitError: "မပို့မီ မိတ်ဆက်စာတိုရေးပါ။" },
};

export default function JobOpenings({ userId, initialName = "" }: Props) {
  const language = useLanguage();
  const my = language === burmese;
  const text = my ? translations.my : translations.en;
  const subscriber = useCallback((listener: () => void) => subscribeJobBoard(listener), []);
  const snapshot = useCallback(() => getJobBoardSnapshot(), []);
  const boardData = useSyncExternalStore(subscriber, snapshot, getServerJobBoardSnapshot);
  const board = useMemo(() => parseJobBoard(boardData), [boardData]);
  const accountId = userId || "demo-current-user";
  const localProfile = useMemo(() => parseProfile(getProfileSnapshot(profileKey(userId))), [userId]);
  const [name, setName] = useState(localProfile.displayName || initialName || "Learner");
  const [introduction, setIntroduction] = useState(localProfile.biography || "");
  const [profileSkills, setProfileSkills] = useState(localProfile.existingSkills);
  const [academySkills, setAcademySkills] = useState<string[]>([]);
  const [view, setView] = useState<JobView>("openings");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedJob, setSelectedJob] = useState<DemoJob | null>(null);
  const [applyJob, setApplyJob] = useState<DemoJob | null>(null);
  const [introDraft, setIntroDraft] = useState("");
  const [portfolioDraft, setPortfolioDraft] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadProfileAndLearning() {
      const [profileResult, courseResult, enrollmentResult] = await Promise.allSettled([
        fetch("/api/profile", { cache: "no-store" }),
        fetch("/api/academy/courses", { cache: "no-store" }),
        fetch("/api/academy/enrollments", { cache: "no-store" }),
      ]);
      if (cancelled) return;
      const localCourseCatalog = localAcademyCatalog().courses;
      let completedCourses = new Set(getLegacyEnrollments(userId).filter(item => item.completed).map(item => item.courseId));
      let courses = localCourseCatalog;
      if (courseResult.status === "fulfilled" && courseResult.value.ok) {
        try { courses = ((await courseResult.value.json()) as { courses: Course[] }).courses; } catch { /* Use the built-in Academy catalog. */ }
      }
      if (enrollmentResult.status === "fulfilled" && enrollmentResult.value.ok) {
        try {
          const remoteEnrollments = ((await enrollmentResult.value.json()) as { enrollments: Array<{ courseId: string; completed: boolean }> }).enrollments;
          completedCourses = new Set([...completedCourses, ...remoteEnrollments.filter(item => item.completed).map(item => item.courseId)]);
        } catch { /* Use local course progress when remote progress is unavailable. */ }
      }
      const skillsFromCompletedCourses = courses.filter(course => completedCourses.has(course.id)).flatMap(course => my ? course.skillsMy : course.skills);
      let remoteAcademySkills: string[] = [];
      if (profileResult.status === "fulfilled" && profileResult.value.ok) {
        try {
          const data = (await profileResult.value.json()) as {
            profile: { displayName?: string; biography?: string } | null;
            manualSkills: string[];
            academySkills: Array<{ name: string; nameMy?: string }>;
          };
          setName(data.profile?.displayName || localProfile.displayName || initialName || "Learner");
          setIntroduction(data.profile?.biography || localProfile.biography || "");
          setProfileSkills(data.manualSkills ?? localProfile.existingSkills);
          remoteAcademySkills = (data.academySkills ?? []).map(skill => my ? skill.nameMy || skill.name : skill.name);
        } catch { /* Keep profile information from this device. */ }
      }
      setAcademySkills(uniqueSkills([...skillsFromCompletedCourses, ...remoteAcademySkills]));
    }
    void loadProfileAndLearning();
    return () => { cancelled = true; };
  }, [userId, initialName, my, localProfile]);

  const visibleJobs = board.jobs.filter(job => {
    const term = search.trim().toLocaleLowerCase();
    return !term || [job.title, job.business, job.location, ...job.skills].join(" ").toLocaleLowerCase().includes(term);
  });
  const myApplications = board.applications.filter(application => application.applicantId === accountId);
  function commit(next: JobBoardData) {
    try { saveJobBoard(next); setNotice(""); return true; }
    catch { setNotice(text.storageError); return false; }
  }

  function openApplication(job: DemoJob) {
    setSelectedJob(null);
    setIntroDraft(introduction);
    setPortfolioDraft("");
    setApplyJob(job);
  }

  function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!applyJob) return;
    if (board.applications.some(application => application.jobId === applyJob.id && application.applicantId === accountId)) {
      setApplyJob(null); setNotice(text.duplicate); return;
    }
    if (!introDraft.trim()) { setNotice(text.submitError); return; }
    const application: JobApplication = {
      id: createId("application"), jobId: applyJob.id, applicantId: accountId, applicantName: name,
      skills: uniqueSkills([...academySkills, ...profileSkills]), introduction: introDraft.trim(), portfolio: portfolioDraft.trim(), submittedAt: new Date().toISOString(), status: "Pending",
    };
    if (commit({ ...board, applications: [...board.applications, application] })) { setApplyJob(null); setView("applications"); setNotice(text.submitted); }
  }

  return <section className={styles.jobs}>
    <div className={styles.subTabs} role="tablist" aria-label={my ? "အလုပ်အကိုင်ကဏ္ဍများ" : "Job sections"}>
      <button role="tab" aria-selected={view === "openings"} onClick={() => setView("openings")}>{text.browse}<span>{visibleJobs.length}</span></button>
      <button role="tab" aria-selected={view === "applications"} onClick={() => setView("applications")}>{text.applications}<span>{myApplications.length}</span></button>
    </div>
    {notice && <p className={styles.notice} role="status">{notice}<button aria-label={text.close} onClick={() => setNotice("")}><X size={14} /></button></p>}
    {view === "openings" && <>
      <label className={styles.search}><span aria-hidden="true">⌕</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder={text.search} /></label>
      {visibleJobs.length ? <div className={styles.grid}>{visibleJobs.map(job => <JobCard key={job.id} job={job} my={my} text={text} onDetails={() => setSelectedJob(job)} onApply={() => openApplication(job)} />)}</div> : <div className={styles.empty}><BriefcaseBusiness size={24} /><p>{text.noJobs}</p></div>}
    </>}
    {view === "applications" && <section className={styles.listPanel}><h3>{text.applications}</h3>{myApplications.length ? <div className={styles.applicationList}>{myApplications.map(application => {
      const job = board.jobs.find(item => item.id === application.jobId);
      return <article className={styles.applicationRow} key={application.id}><div className={styles.companyLogo}>{job?.logo ?? "AH"}</div><div className={styles.applicationMain}><div><strong>{job?.title ?? "Job Opening"}</strong><span>{job?.business ?? "Atu Hlan"}</span></div><div className={styles.statusLine}><small>{text.applicationDemo} · {text.submittedOn} {formatDate(application.submittedAt, my)}</small><StatusBadge status={application.status} my={my} text={text} /></div></div></article>;
    })}</div> : <Empty icon={<BriefcaseBusiness size={22} />} message={text.noApps} action={text.browse} onClick={() => setView("openings")} />}</section>}
    {selectedJob && <Dialog title={text.fullStory} closeLabel={text.close} onClose={() => setSelectedJob(null)}><JobDetails job={selectedJob} my={my} text={text} onApply={() => openApplication(selectedJob)} /></Dialog>}
    {applyJob && <Dialog title={text.applyTitle} closeLabel={text.close} onClose={() => setApplyJob(null)}><form className={styles.form} onSubmit={submitApplication}>
      <p className={styles.simulatedTag}><Sparkles size={14} />{text.applicationDemo}</p><label>{text.applicantName}<input value={name} readOnly /></label>
      <SkillGroup title={text.academySkills} skills={academySkills} empty={my ? "သင်ယူရရှိထားသော အကယ်ဒမီကျွမ်းကျင်မှု မရှိသေးပါ။" : "No Academy skills yet."} />
      {profileSkills.length > 0 && <SkillGroup title={text.profileSkills} skills={profileSkills} />}
      <label>{text.intro}<textarea value={introDraft} onChange={event => setIntroDraft(event.target.value)} rows={4} maxLength={500} placeholder={text.introPlaceholder} required /></label>
      <label>{text.portfolio}<input type="url" value={portfolioDraft} onChange={event => setPortfolioDraft(event.target.value)} placeholder="https://…" /></label>
      <div className={styles.formActions}><button type="button" className={styles.secondaryButton} onClick={() => setApplyJob(null)}>{text.close}</button><button type="submit" className={styles.primaryButton}><Check size={15} />{text.submit}</button></div>
    </form></Dialog>}
  </section>;
}

function JobCard({ job, my, text, onDetails, onApply }: { job: DemoJob; my: boolean; text: typeof translations.en; onDetails: () => void; onApply: () => void }) {
  return <article className={styles.jobCard}><div className={styles.cardTop}><div className={styles.companyLogo}>{job.logo}</div><div className={styles.company}><strong>{job.business}</strong><span><MapPin size={13} />{job.location}</span></div><span className={styles.demoBadge}>{text.demoBadge}</span></div>
    <h3>{my ? demoLabels[job.title] ?? job.title : job.title}</h3><div className={styles.jobPills}><span>{my ? demoLabels[job.type] : job.type}</span><span>{my ? demoLabels[job.mode] : job.mode}</span></div>
    <div className={styles.pay}><strong>{job.salary}</strong><span><CalendarDays size={13} />{text.deadline} {formatDate(job.deadline, my, true)}</span></div>
    <div className={styles.cardSkills}><span>{text.skills}</span><div>{job.skills.map(skill => <i key={skill}>{skill}</i>)}</div></div>
    <footer><button className={styles.secondaryButton} onClick={onDetails}>{text.details}<ArrowRight size={14} /></button><button className={styles.primaryButton} onClick={onApply}>{text.apply}</button></footer>
  </article>;
}

function JobDetails({ job, my, text, onApply }: { job: DemoJob; my: boolean; text: typeof translations.en; onApply: () => void }) {
  return <div className={styles.details}><div className={styles.detailBrand}><div className={styles.companyLogo}>{job.logo}</div><div><strong>{job.business}</strong><span><MapPin size={13} />{job.location}</span></div></div><h3>{my ? demoLabels[job.title] ?? job.title : job.title}</h3><p>{my ? text.fullStory : `${job.title} at ${job.business}`}. {my ? "သင့်ကျွမ်းကျင်မှုများကို အသုံးချပြီး အဖွဲ့နှင့်အတူ တိုးတက်နိုင်သော သရုပ်ပြအခွင့်အလမ်းဖြစ်သည်။" : "A demo opportunity to apply your skills and grow with a supportive team."}</p><div className={styles.detailGrid}><span><small>{text.salary}</small><strong>{job.salary}</strong></span><span><small>{text.type}</small><strong>{my ? demoLabels[job.type] : job.type}</strong></span><span><small>{text.mode}</small><strong>{my ? demoLabels[job.mode] : job.mode}</strong></span><span><small>{text.deadline}</small><strong>{formatDate(job.deadline, my, true)}</strong></span></div><div className={styles.cardSkills}><span>{text.skills}</span><div>{job.skills.map(skill => <i key={skill}>{skill}</i>)}</div></div><button className={styles.primaryButton} onClick={onApply}>{text.apply}</button></div>;
}

function SkillGroup({ title, skills, empty }: { title: string; skills: string[]; empty?: string }) {
  return <div className={styles.skillGroup}><strong>{title}</strong>{skills.length ? <div className={styles.skills}>{uniqueSkills(skills).map(skill => <span key={skill}>{skill}</span>)}</div> : <small>{empty}</small>}</div>;
}

function StatusBadge({ status, my, text }: { status: JobStatus; my: boolean; text: typeof translations.en }) {
  const label = status === "Pending" ? text.pending : status === "Accepted" ? text.accepted : text.rejected;
  return <span className={`${styles.statusBadge} ${styles[status.toLowerCase()]}`}>{my ? demoLabels[status] ?? label : label}</span>;
}

function Empty({ icon, message, action, onClick }: { icon: React.ReactNode; message: string; action: string; onClick: () => void }) {
  return <div className={styles.empty}>{icon}<p>{message}</p><button className={styles.secondaryButton} onClick={onClick}>{action}<ArrowRight size={14} /></button></div>;
}

function Dialog({ title, closeLabel, onClose, children }: { title: string; closeLabel: string; onClose: () => void; children: React.ReactNode }) {
  return <div className={styles.backdrop} role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><section className={styles.dialog} role="dialog" aria-modal="true" aria-label={title}><header><h2>{title}</h2><button type="button" aria-label={closeLabel} onClick={onClose}><X size={18} /></button></header>{children}</section></div>;
}

function uniqueSkills(skills: string[]) {
  const seen = new Set<string>();
  return skills.filter(skill => { const value = skill.trim(); const key = value.toLocaleLowerCase(); if (!key || seen.has(key)) return false; seen.add(key); return true; });
}

function formatDate(value: string, my: boolean, sourceIsDate = false) {
  try { return new Date(sourceIsDate ? `${value}T12:00:00` : value).toLocaleDateString(my ? "my-MM" : "en-US", { month: "short", day: "numeric", year: "numeric" }); }
  catch { return value; }
}

function createId(prefix: string) { return `${prefix}-${typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`}`; }
