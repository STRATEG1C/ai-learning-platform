export type Biome = 'meadow' | 'forest' | 'mines' | 'forge' | 'village' | 'sky' | 'castle';
export type LessonId = string; // "1.03", "1.B"
export type LessonStatus = 'new' | 'in-progress' | 'completed';

export interface CourseGroup {
  id: string;
  title: string;
  lessonIds: LessonId[];
}

export interface Course {
  id: string;
  number: number;
  biome: Biome;
  mapHeight: number;
  /** A planned course has no lessons yet and can't be opened. */
  status: 'available' | 'planned';
  /** Ids of earlier courses that must be completed before this one opens. */
  requires: string[];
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
