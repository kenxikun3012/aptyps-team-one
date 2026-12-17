import { emptyProfile, type AcademyProfileRecord, type SkillProfileSettings, type WorkSample } from "./profile-types";

const profilePrefix = "atu-profile-v1";

export function profileKey(userId?: string) {
  return `${profilePrefix}:${userId || "demo"}`;
}

export function subscribeProfile(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("atu-profile-update", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("atu-profile-update", listener);
  };
}

export function getProfileSnapshot(key: string) {
  try { return localStorage.getItem(key) ?? ""; } catch { return ""; }
}

export function getServerProfileSnapshot() { return ""; }

function normalizeWorkSample(value: unknown): WorkSample | null {
  if (!value || typeof value !== "object") return null;
  const sample = value as Record<string, unknown>;
  if (typeof sample.id !== "string" || typeof sample.title !== "string") return null;
  return {
    id: sample.id,
    title: sample.title,
    description: typeof sample.description === "string" ? sample.description : "",
    imageDataUrl: typeof sample.imageDataUrl === "string" ? sample.imageDataUrl : "",
    relatedSkillKeys: Array.isArray(sample.relatedSkillKeys) ? sample.relatedSkillKeys.filter((item): item is string => typeof item === "string") : [],
    selectedForPublication: sample.selectedForPublication === true,
  };
}

function normalizeSkillProfile(value: unknown): SkillProfileSettings | undefined {
  if (!value || typeof value !== "object") return undefined;
  const settings = value as Record<string, unknown>;
  const samples = Array.isArray(settings.workSamples) ? settings.workSamples.map(normalizeWorkSample).filter((item): item is WorkSample => item !== null) : [];
  const availability = settings.availability === "limited" || settings.availability === "unavailable" ? settings.availability : "available";
  return {
    published: settings.published === true,
    selectedSkillKeys: Array.isArray(settings.selectedSkillKeys) ? settings.selectedSkillKeys.filter((item): item is string => typeof item === "string") : [],
    selectedCourseIds: Array.isArray(settings.selectedCourseIds) ? settings.selectedCourseIds.filter((item): item is string => typeof item === "string") : [],
    includeName: settings.includeName === true,
    includePhoto: settings.includePhoto === true,
    includeTitle: settings.includeTitle === true,
    includeBio: settings.includeBio === true,
    includeAvailability: settings.includeAvailability === true,
    availability,
    workSamples: samples,
    publishedAt: typeof settings.publishedAt === "string" ? settings.publishedAt : null,
  };
}

export function defaultSkillProfile(): SkillProfileSettings {
  return {
    published: false,
    selectedSkillKeys: [],
    selectedCourseIds: [],
    includeName: false,
    includePhoto: false,
    includeTitle: false,
    includeBio: false,
    includeAvailability: false,
    availability: "available",
    workSamples: [],
    publishedAt: null,
  };
}

export function parseProfile(snapshot: string): AcademyProfileRecord {
  try {
    const parsed = JSON.parse(snapshot) as Partial<AcademyProfileRecord>;
    return {
      ...emptyProfile,
      ...parsed,
      interests: Array.isArray(parsed.interests) ? parsed.interests.filter((item): item is string => typeof item === "string") : [],
      existingSkills: Array.isArray(parsed.existingSkills) ? parsed.existingSkills.filter((item): item is string => typeof item === "string") : [],
      publicAchievementCourseIds: Array.isArray(parsed.publicAchievementCourseIds) ? parsed.publicAchievementCourseIds.filter((item): item is string => typeof item === "string") : [],
      skillProfile: normalizeSkillProfile(parsed.skillProfile),
    };
  } catch { return emptyProfile; }
}

export function saveProfile(key: string, profile: AcademyProfileRecord) {
  localStorage.setItem(key, JSON.stringify(profile));
  window.dispatchEvent(new Event("atu-profile-update"));
  window.dispatchEvent(new Event("storage"));
}
