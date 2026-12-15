export type Biome =
  'meadow' | 'forest' | 'mines' | 'forge' | 'village' | 'sky' | 'castle' | 'prairie';
export type LessonId = string; // "1.03", "1.B"
export type LessonStatus = 'new' | 'in-progress' | 'completed';

/** Headings of the course list, in the order shown. Titles are in the app locale files. */
export const COURSE_CATEGORIES = [
  'languages',
  'frameworks',
  'practice',
  'databases',
  'platform',
  'design',
  'architecture',
  'dsa',
  'tools',
] as const;
export type CourseCategory = (typeof COURSE_CATEGORIES)[number];

export const GROUP_ICON_NAMES = [
  'book',
  'blocks',
  'boxes',
  'braces',
  'code',
  'database',
  'file',
  'globe',
  'layers',
  'microscope',
  'package',
  'rocket',
  'server',
  'wrench',
] as const;
export type GroupIcon = (typeof GROUP_ICON_NAMES)[number];

export interface CourseGroup {
  id: string;
  title: string;
  /** Shown before the title in the table of contents. Default `book`. */
  icon: GroupIcon;
  lessonIds: LessonId[];
}

export interface Course {
  id: string;
  number: number;
  biome: Biome;
  category: CourseCategory;
  mapHeight: number;
  /** A planned course has no lessons yet: its page says "Coming soon". */
  status: 'available' | 'planned';
  /** Requirements to meet before this course opens; each is met by completing any one of its course ids. */
  requires: string[][];
  /** The zone's centre and radius on the world map, in world units. */
  world: { x: number; y: number; r: number };
  title: string;
  summary: string;
  lessonIds: LessonId[];
  /** Table of contents headings, in order. Empty when the course doesn't define groups. */
  groups: CourseGroup[];
  /** True if English is shown instead of the active locale. */
  isFallback: boolean;
}

export interface LessonMeta {
  id: LessonId;
  slug: string;
  courseId: string;
  order: number;
  type: 'lesson' | 'boss';
  xp: number;
  durationMin: number;
  /** Extra material: always open, and never what the next lesson waits for. */
  optional: boolean;
  status: 'draft' | 'ready';
  title: string;
  summary: string;
  /** Number of questions in the quiz (0 for boss levels). Counted from the English file. */
  quizSize: number;
  isFallback: boolean;
}

export interface LessonContent extends LessonMeta {
  /** Markdown without frontmatter. */
  body: string;
}

export interface Catalog {
  courses: Course[];
  lessons: LessonMeta[];
}
