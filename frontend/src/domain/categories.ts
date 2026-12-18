import type { Category, Course } from './types';

export interface CategoryCourses {
  category: Category;
  courses: Course[];
}

/** Courses under their category headings, in category order. Empty categories are left out. */
export function coursesByCategory(categories: Category[], courses: Course[]): CategoryCourses[] {
  return categories.flatMap((category) => {
    const inCategory = courses.filter((course) => course.category === category.id);
    return inCategory.length > 0 ? [{ category, courses: inCategory }] : [];
  });
}
