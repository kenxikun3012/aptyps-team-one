export type JobType = "Full-time" | "Part-time" | "Freelance" | "Internship";
export type WorkMode = "Remote" | "On-site" | "Hybrid";
export type JobStatus = "Pending" | "Accepted" | "Rejected";

export type DemoJob = {
  id: string;
  title: string;
  business: string;
  location: string;
  salary: string;
  type: JobType;
  mode: WorkMode;
  skills: string[];
  deadline: string;
  ownerId: string;
  logo: string;
};

export type JobApplication = {
  id: string;
  jobId: string;
  applicantId: string;
  applicantName: string;
  skills: string[];
  introduction: string;
  portfolio: string;
  submittedAt: string;
  status: JobStatus;
};

export type JobBoardData = { jobs: DemoJob[]; applications: JobApplication[] };

const STORAGE_KEY = "atu-job-board-demo-v1";

export const demoJobs: DemoJob[] = [
  { id: "demo-job-social-media", title: "Social Media Assistant", business: "Bloom Boutique", location: "Yangon", salary: "200,000 MMK/month", type: "Part-time", mode: "Remote", skills: ["Digital Marketing", "Canva"], deadline: "2027-01-15", ownerId: "demo-business-bloom", logo: "BB" },
  { id: "demo-job-graphic-designer", title: "Graphic Designer", business: "Creative Studio", location: "Mandalay", salary: "50,000 MMK/project", type: "Freelance", mode: "Remote", skills: ["Graphic Design", "Branding"], deadline: "2027-01-20", ownerId: "demo-business-creative", logo: "CS" },
  { id: "demo-job-content-writer", title: "Junior Content Writer", business: "Bright Words Agency", location: "Yangon", salary: "350,000 MMK/month", type: "Full-time", mode: "Remote", skills: ["Content Creation", "Writing", "SEO"], deadline: "2027-01-18", ownerId: "demo-business-bright-words", logo: "BW" },
  { id: "demo-job-sales-assistant", title: "Online Sales Assistant", business: "Shwe Handmade Shop", location: "Taunggyi", salary: "180,000 MMK/month", type: "Part-time", mode: "On-site", skills: ["Sales", "Customer Service"], deadline: "2027-01-22", ownerId: "demo-business-shwe", logo: "SH" },
  { id: "demo-job-website-intern", title: "Website Design Intern", business: "Future Digital Studio", location: "Yangon", salary: "150,000 MMK/month", type: "Internship", mode: "Hybrid", skills: ["UI Design", "Figma"], deadline: "2027-01-25", ownerId: "demo-business-future-digital", logo: "FD" },
];

export function initialJobBoard(): JobBoardData { return { jobs: demoJobs, applications: [] }; }

export function parseJobBoard(snapshot: string): JobBoardData {
  try {
    const value = JSON.parse(snapshot) as Partial<JobBoardData>;
    const storedJobs = Array.isArray(value.jobs) ? value.jobs.filter(isJob) : [];
    const jobs = [...demoJobs];
    for (const job of storedJobs) if (!jobs.some(item => item.id === job.id)) jobs.push(job);
    const applications = Array.isArray(value.applications) ? value.applications.filter(isApplication) : [];
    return { jobs, applications };
  } catch { return initialJobBoard(); }
}

function isJob(value: unknown): value is DemoJob {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<DemoJob>;
  return typeof item.id === "string" && typeof item.title === "string" && typeof item.business === "string" && typeof item.ownerId === "string" && Array.isArray(item.skills);
}

function isApplication(value: unknown): value is JobApplication {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<JobApplication>;
  return typeof item.id === "string" && typeof item.jobId === "string" && typeof item.applicantId === "string" && typeof item.applicantName === "string" && Array.isArray(item.skills) && ["Pending", "Accepted", "Rejected"].includes(item.status ?? "");
}

export function getJobBoardSnapshot() {
  try { return localStorage.getItem(STORAGE_KEY) ?? JSON.stringify(initialJobBoard()); }
  catch { return JSON.stringify(initialJobBoard()); }
}

export function getServerJobBoardSnapshot() { return JSON.stringify(initialJobBoard()); }

export function subscribeJobBoard(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("atu-job-board-update", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("atu-job-board-update", listener);
  };
}

export function saveJobBoard(data: JobBoardData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  window.dispatchEvent(new Event("atu-job-board-update"));
  window.dispatchEvent(new Event("storage"));
}
