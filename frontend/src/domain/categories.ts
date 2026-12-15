import { COURSE_CATEGORIES, type Course, type CourseCategory } from './types';

export interface CategoryCourses {
  category: CourseCategory;
  courses: Course[];
}

/** Courses under their category headings, in `COURSE_CATEGORIES` order. Empty categories are left out. */
export function coursesByCategory(courses: Course[]): CategoryCourses[] {
  return COURSE_CATEGORIES.flatMap((category) => {
    const inCategory = courses.filter((course) => course.category === category);
    return inCategory.length > 0 ? [{ category, courses: inCategory }] : [];
  });
}
