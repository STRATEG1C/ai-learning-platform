import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DECORATION_KINDS } from '../geometry/decorationKinds';
import type { Biome } from '@/domain/types';
import { MapDecoration } from './MapDecoration';

describe('MapDecoration', () => {
  it('has art for every kind of every biome', () => {
    for (const biome of Object.keys(DECORATION_KINDS) as Biome[]) {
      for (const kind of DECORATION_KINDS[biome]) {
        const { container, unmount } = render(
          <svg>
            <MapDecoration
              biome={biome}
              decoration={{ kind, px: 10, py: 20, scale: 1, flip: false }}
            />
          </svg>,
        );
        expect(container.querySelectorAll('g > *').length, `${biome}/${kind}`).toBeGreaterThan(0);
        unmount();
      }
    }
  });

  it('every biome has at least three kinds', () => {
    for (const kinds of Object.values(DECORATION_KINDS))
      expect(kinds.length).toBeGreaterThanOrEqual(3);
  });

  it('places, scales and flips the group', () => {
    const { container } = render(
      <svg>
        <MapDecoration
          biome="mines"
          decoration={{ kind: 'rock', px: 10.04, py: 20, scale: 1.2, flip: true }}
        />
      </svg>,
    );
    const group = container.querySelector('g');
    expect(group?.getAttribute('transform')).toBe('translate(10.0 20.0) scale(-1.2 1.2)');
    expect(Number(group?.getAttribute('opacity'))).toBeLessThanOrEqual(0.6);
  });

  it('draws a forest decoration in the forest colors', () => {
    const { container } = render(
      <svg>
        <MapDecoration
          biome="forest"
          decoration={{ kind: 'pine', px: 0, py: 0, scale: 1, flip: false }}
        />
      </svg>,
    );
    const group = container.querySelector('g');
    expect(group?.getAttribute('style')).toContain('--biome-forest-accent');
    expect(group?.children.length).toBeGreaterThan(0);
  });

  it('ignores a kind it does not know', () => {
    const { container } = render(
      <svg>
        <MapDecoration
          biome="mines"
          decoration={{ kind: 'tree', px: 0, py: 0, scale: 1, flip: false }}
        />
      </svg>,
    );
    expect(container.querySelector('g')).toBeNull();
  });
});
