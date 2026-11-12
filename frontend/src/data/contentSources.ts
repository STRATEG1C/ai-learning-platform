import type { ContentSources } from './localContentRepository';

/** The only file that calls import.meta.glob. Bodies stay lazy so each lesson is its own chunk. */
export const contentSources: ContentSources = {
  sectionMeta: import.meta.glob('@content/sections/*/section.json', {
    eager: true,
    import: 'default',
  }),
  lessonMeta: import.meta.glob('@content/sections/*/lessons/*/meta.json', {
    eager: true,
    import: 'default',
  }),
  frontmatter: import.meta.glob(
    ['@content/sections/*/*.md', '@content/sections/*/lessons/*/*.md'],
    { eager: true, query: '?frontmatter', import: 'default' },
  ),
  bodies: import.meta.glob<string>(
    ['@content/sections/*/*.md', '@content/sections/*/lessons/*/*.md'],
    {
      query: '?raw',
      import: 'default',
    },
  ),
};
