export type Biome = 'meadow' | 'forest' | 'mines' | 'forge' | 'village' | 'sky' | 'castle';
export type LessonId = string; // "1.03", "1.B"
export type LessonStatus = 'new' | 'in-progress' | 'completed';

export interface Section {
  id: string;
  number: number;
  biome: Biome;
  mapHeight: number;
  title: string;
  summary: string;
  lessonIds: LessonId[];
  /** True if English is shown instead of the active locale. */
  isFallback: boolean;
}

export interface LessonMeta {
  id: LessonId;
  slug: string;
  sectionId: string;
  order: number;
  type: 'lesson' | 'boss';
  xp: number;
  durationMin: number;
  map?: { x: number; y: number };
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

export interface CourseData {
  sections: Section[];
  lessons: LessonMeta[];
}
