import { describe, expect, it } from 'vitest';
import { activeHeadingId, lengthToPx } from './activeHeading';

const headings = [
  { id: 'a', top: -500 },
  { id: 'b', top: 90 },
  { id: 'c', top: 600 },
];

describe('activeHeadingId', () => {
  it('is the first heading before any has reached the threshold', () => {
    expect(
      activeHeadingId(
        [
          { id: 'a', top: 300 },
          { id: 'b', top: 900 },
        ],
        100,
        false,
      ),
    ).toBe('a');
  });

  it('is the last heading above the threshold, even when several were passed', () => {
    expect(activeHeadingId(headings, 100, false)).toBe('b');
    expect(activeHeadingId(headings, 1000, false)).toBe('c');
  });

  it('counts a heading exactly at the threshold', () => {
    expect(activeHeadingId(headings, 600, false)).toBe('c');
    expect(activeHeadingId(headings, 599, false)).toBe('b');
  });

  it('is the last heading at the bottom of the page', () => {
    expect(activeHeadingId(headings, 100, true)).toBe('c');
  });

  it('is null for an empty list', () => {
    expect(activeHeadingId([], 100, false)).toBeNull();
    expect(activeHeadingId([], 100, true)).toBeNull();
  });
});

describe('lengthToPx', () => {
  it('reads rem and px', () => {
    expect(lengthToPx('1.5rem', 16)).toBe(24);
    expect(lengthToPx(' 12px ', 16)).toBe(12);
    expect(lengthToPx('', 16)).toBe(0);
  });
});
