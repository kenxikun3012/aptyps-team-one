import type { AcademyProfileRecord, SkillProfileSettings } from "../profile/profile-types";
import type { Enrollment } from "../academy/academy-types";
import { courses } from "../academy/course-data";
import { progressFor } from "../academy/academy-storage";

export type Member = {
  id: string;
  name: string;
  title: string;
  titleMy?: string;
  bio: string;
  bioMy?: string;
  avatar?: string;
  skills: string[];
  skillsMy?: string[];
  completedCourses: number;
  available: boolean;
  isSelf?: boolean;
  isDemo?: boolean;
};

export const demoMembers: Member[] = [
  { id: "demo-su-mon", name: "Su Mon", title: "Web Developer", titleMy: "ဝဘ်ဆိုက် ဖန်တီးသူ", bio: "I build useful websites and enjoy helping small businesses get started online.", bioMy: "အသုံးဝင်သော ဝဘ်ဆိုက်များ ဖန်တီးပြီး အသေးစားလုပ်ငန်းများ အွန်လိုင်းပေါ် စတင်နိုင်ရန် ကူညီပေးရတာကို နှစ်သက်ပါတယ်။", avatar: "/members/su-mon.svg", skills: ["HTML", "CSS", "JavaScript"], skillsMy: ["HTML", "CSS", "JavaScript"], completedCourses: 2, available: true, isDemo: true },
  { id: "demo-may-thu", name: "May Thu", title: "Digital Marketer", titleMy: "ဒစ်ဂျစ်တယ်ဈေးကွက်မြှင့်တင်သူ", bio: "I help local shops tell their story and reach customers through social media.", bioMy: "ဒေသတွင်းဆိုင်ငယ်များ၏ အကြောင်းအရာကို လူမှုကွန်ရက်မှတစ်ဆင့် ဖောက်သည်များထံ ရောက်ရှိအောင် ကူညီပေးပါတယ်။", avatar: "/members/may-thu.svg", skills: ["Digital Marketing", "Branding", "Content Creation"], skillsMy: ["ဒစ်ဂျစ်တယ်ဈေးကွက်မြှင့်တင်ရေး", "အမှတ်တံဆိပ်တည်ဆောက်ခြင်း", "အကြောင်းအရာဖန်တီးခြင်း"], completedCourses: 3, available: true, isDemo: true },
  { id: "demo-nandar-hlaing", name: "Nandar Hlaing", title: "UX Designer", titleMy: "အသုံးပြုသူအတွေ့အကြုံ ဒီဇိုင်နာ", bio: "Curious about making everyday digital experiences feel clear and welcoming.", bioMy: "နေ့စဉ်သုံး ဒစ်ဂျစ်တယ်ဝန်ဆောင်မှုများကို ရှင်းလင်းလွယ်ကူပြီး သက်တောင့်သက်သာရှိစေရန် စိတ်ဝင်စားပါတယ်။", avatar: "/members/nandar-hlaing.svg", skills: ["UI Design", "UX Research", "Figma"], skillsMy: ["UI ဒီဇိုင်း", "UX သုတေသန", "Figma"], completedCourses: 4, available: false, isDemo: true },
  { id: "demo-khin-myat", name: "Khin Myat", title: "Entrepreneur", titleMy: "စွန့်ဦးတီထွင်သူ", bio: "Growing a handmade accessories business and learning from other founders.", bioMy: "လက်လုပ်အသုံးအဆောင်လုပ်ငန်းကို တိုးချဲ့နေပြီး အခြားလုပ်ငန်းရှင်များထံမှလည်း လေ့လာနေပါတယ်။", avatar: "/members/khin-myat.svg", skills: ["Business Planning", "Sales", "Leadership"], skillsMy: ["လုပ်ငန်းအစီအစဉ်ရေးဆွဲခြင်း", "အရောင်း", "ခေါင်းဆောင်မှု"], completedCourses: 1, available: true, isDemo: true },
];

export function getCurrentMember(profile: AcademyProfileRecord, enrollments: Enrollment[], userId?: string, initialName = "", my = false): Member | null {
  const privacy: SkillProfileSettings | undefined = profile.skillProfile;
  if (!privacy?.published) return null;
  const completed = courses.flatMap(course => {
    const enrollment = enrollments.find(item => item.courseId === course.id);
    return enrollment?.completed && progressFor(enrollment, course.lessons.length) === 100 ? [{ course }] : [];
  });
  const seen = new Set<string>();
  const skills: string[] = [];
  for (const { course } of completed) course.skills.forEach((skill, index) => {
    const key = `skill:${skill.trim().toLocaleLowerCase().replace(/\s+/g, " ")}`;
    if (!seen.has(key)) {
      seen.add(key);
      skills.push(my ? course.skillsMy[index] ?? skill : skill);
    }
  });
  const name = privacy.includeName ? profile.displayName || initialName : "";
  return {
    id: userId || "demo-current-user",
    name: name || (my ? "အမည်မဖော်လိုသော အဖွဲ့ဝင်" : "Private member"),
    title: privacy.includeTitle ? profile.professionalTitle : "",
    bio: privacy.includeBio ? profile.biography : "",
    avatar: privacy.includeName && privacy.includePhoto ? profile.avatarDataUrl : undefined,
    skills,
    completedCourses: completed.filter(item => privacy.selectedCourseIds.includes(item.course.id)).length,
    available: privacy.includeAvailability && privacy.availability !== "unavailable",
    isSelf: true,
  };
}
