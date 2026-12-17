export type CourseCategory = "Digital Marketing" | "Entrepreneurship" | "Finance" | "Leadership" | "Design" | "Digital Safety";
export type Course = {
  id: string;
  title: string;
  titleMy: string;
  instructor: string;
  level: string;
  levelMy: string;
  duration: number;
  category: CourseCategory;
  categoryMy: string;
  skills: string[];
  skillsMy: string[];
  description: string;
  descriptionMy: string;
  details: string;
  detailsMy: string;
  objectives: string[];
  objectivesMy: string[];
  lessons: string[];
  lessonsMy: string[];
  image: string;
};

export type Enrollment = {
  courseId: string;
  enrolled: true;
  completedLessonIds: string[];
  lastAccessedLessonId: string | null;
  lastAccessedAt: string | null;
  completed: boolean;
  completedAt: string | null;
  enrolledAt: string;
};
