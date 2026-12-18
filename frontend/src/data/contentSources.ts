import type { ContentSources } from './localContentRepository';

/** The only file that calls import.meta.glob. Bodies stay lazy so each lesson is its own chunk. */
export const contentSources: ContentSources = {
  categoryMeta: import.meta.glob('@content/categories/*/category.json', {
    eager: true,
    import: 'default',
  }),
  categoryFrontmatter: import.meta.glob('@content/categories/*/*.md', {
    eager: true,
    query: '?frontmatter',
    import: 'default',
  }),
  courseMeta: import.meta.glob('@content/courses/*/course.json', {
    eager: true,
    import: 'default',
  }),
  lessonMeta: import.meta.glob('@content/courses/*/lessons/*/meta.json', {
    eager: true,
    import: 'default',
  }),
  frontmatter: import.meta.glob(['@content/courses/*/*.md', '@content/courses/*/lessons/*/*.md'], {
    eager: true,
    query: '?frontmatter',
    import: 'default',
  }),
  bodies: import.meta.glob<string>(
    ['@content/courses/*/*.md', '@content/courses/*/lessons/*/*.md'],
    {
      query: '?raw',
      import: 'default',
    },
  ),
};
