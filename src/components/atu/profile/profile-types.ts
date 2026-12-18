export type AcademyProfileRecord = {
  displayName: string;
  professionalTitle: string;
  biography: string;
  interests: string[];
  existingSkills: string[];
  avatarDataUrl: string;
  gender?: "female" | "male";
  phone?: string;
  publicAchievementCourseIds: string[];
  skillProfile?: SkillProfileSettings;
};

export type WorkSample = {
  id: string;
  title: string;
  description: string;
  imageDataUrl: string;
  relatedSkillKeys: string[];
  selectedForPublication: boolean;
};

export type SkillProfileSettings = {
  published: boolean;
  selectedSkillKeys: string[];
  selectedCourseIds: string[];
  includeName: boolean;
  includePhoto: boolean;
  includeTitle: boolean;
  includeBio: boolean;
  includeAvailability: boolean;
  availability: "available" | "limited" | "unavailable";
  workSamples: WorkSample[];
  publishedAt: string | null;
};

export type PublicSkillProfile = {
  userId: string;
  displayName?: string;
  avatarDataUrl?: string;
  professionalTitle?: string;
  biography?: string;
  availability?: SkillProfileSettings["availability"];
  skills: Array<{ key: string; label: string; labelMy?: string; source: "profile" | "academy" }>;
  completedCourses: Array<{ id: string; title: string; completedAt: string | null }>;
  workSamples: Array<Pick<WorkSample, "id" | "title" | "description" | "imageDataUrl" | "relatedSkillKeys">>;
  publishedAt: string;
};

export type PortfolioAchievementSelection = {
  courseId: string;
  selectedForPublicPortfolio: boolean;
};

export const emptyProfile: AcademyProfileRecord = {
  displayName: "",
  professionalTitle: "",
  biography: "",
  interests: [],
  existingSkills: [],
  avatarDataUrl: "",
  gender: undefined,
  phone: "",
  publicAchievementCourseIds: [],
  skillProfile: undefined,
};
