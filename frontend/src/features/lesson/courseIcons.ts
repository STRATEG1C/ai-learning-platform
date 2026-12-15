import { createLucideIcon, type LucideIcon } from 'lucide-react';
import type { Biome, CourseIcon } from '@/domain/types';
import { BIOME_ICONS } from './biomeIcons';
import { GROUP_ICONS } from './groupIcons';

/** The MySQL mascot. Drawn like a Lucide icon: 24 × 24, stroke 2, round ends. */
export const Dolphin = createLucideIcon('dolphin', [
  [
    'path',
    {
      d: 'M3 18c2-6 7-10 12.5-10 2.5 0 4.5 1.3 5.5 3l2 1-2.4.9c-1.8 2.2-5 3.1-8.6 3.1-2.8 0-5 .8-6.5 2.2',
      key: 'body',
    },
  ],
  ['path', { d: 'M4.4 17.6 1.8 15.8M4.4 17.6l-.8 3', key: 'tail' }],
  ['path', { d: 'M11.5 8.6c-.6-1.7-1.8-3-3.4-3.6.8 1.3 1 2.6.7 4.4', key: 'fin' }],
  ['path', { d: 'm13 15.6-1.2 2.9 3.2-2.9', key: 'flipper' }],
  ['circle', { cx: '17.4', cy: '11.2', r: '.7', fill: 'currentColor', key: 'eye' }],
]);

/** The PostgreSQL mascot, drawn the same way. */
export const Elephant = createLucideIcon('elephant', [
  [
    'path',
    { d: 'M8.5 6.5c3.5-1.2 8.5-1 11 1.5 1.5 1.5 1.5 4 1 6v5h-2.5v-3h-5v3h-2.5v-4.5', key: 'body' },
  ],
  ['path', { d: 'M8.5 6.5C5.5 6.5 3.5 8.7 3.5 11.5v4.8c0 1.5-1.5 1.5-1.5.4', key: 'trunk' }],
  ['path', { d: 'M5.8 13c.6 1.3 2.2 1.9 4.7 2', key: 'jaw' }],
  ['path', { d: 'M9 7c-1.2 1.6-1.2 3.6.2 4.8 1.2 1 2.4.4 2.6-1.2.2-1.6-.6-3-1.6-3.8', key: 'ear' }],
  ['path', { d: 'm20.6 10 1.4 2.4', key: 'tail' }],
  ['circle', { cx: '6.3', cy: '9.6', r: '.6', fill: 'currentColor', key: 'eye' }],
]);

/** Two snakes, head to tail, like the Python logo. */
export const PythonSnakes = createLucideIcon('python', [
  [
    'path',
    {
      d: 'M12 2.5H9.8C8 2.5 7.2 3.4 7.2 5v2.3H12V8H5.2C3.4 8 2.5 9.6 2.5 12s.9 4 2.7 4h1.9v-2.3c0-1.8 1-2.8 2.8-2.8h4.2c1.6 0 2.6-1 2.6-2.6V5c0-1.6-1-2.5-2.8-2.5z',
      key: 'top',
    },
  ],
  [
    'path',
    {
      d: 'M12 21.5h2.2c1.8 0 2.6-.9 2.6-2.5v-2.3H12V16h6.8c1.8 0 2.7-1.6 2.7-4s-.9-4-2.7-4h-1.9v2.3c0 1.8-1 2.8-2.8 2.8H9.9c-1.6 0-2.6 1-2.6 2.6V19c0 1.6 1 2.5 2.8 2.5z',
      key: 'bottom',
    },
  ],
  ['circle', { cx: '9.7', cy: '5', r: '.6', fill: 'currentColor', key: 'top-eye' }],
  ['circle', { cx: '14.3', cy: '19', r: '.6', fill: 'currentColor', key: 'bottom-eye' }],
]);

/** The Go gopher: round head, big eyes and two front teeth. */
export const Gopher = createLucideIcon('gopher', [
  ['path', { d: 'M5 10c0-4 3-6.5 7-6.5s7 2.5 7 6.5v6c0 3.2-3 5-7 5s-7-1.8-7-5z', key: 'head' }],
  ['path', { d: 'M5.6 6.4a1.5 1.5 0 1 1 1.9-1.9M18.4 6.4a1.5 1.5 0 1 0-1.9-1.9', key: 'ears' }],
  ['circle', { cx: '9', cy: '9.5', r: '2.2', key: 'left-eye' }],
  ['circle', { cx: '15', cy: '9.5', r: '2.2', key: 'right-eye' }],
  ['path', { d: 'M10.8 14h2.4v2.4h-2.4zM12 14v2.4', key: 'teeth' }],
]);

/**
 * Every icon a course can show: its own (`icon` in course.json) or its biome's. Look it up with
 * `COURSE_ICONS[course.icon ?? course.biome]`; the two sets of names don't overlap.
 */
export const COURSE_ICONS: Record<CourseIcon | Biome, LucideIcon> = {
  ...BIOME_ICONS,
  ...GROUP_ICONS,
  dolphin: Dolphin,
  elephant: Elephant,
  gopher: Gopher,
  python: PythonSnakes,
};
