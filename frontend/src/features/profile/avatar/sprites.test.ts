import { describe, expect, it } from 'vitest';
import { AVATAR_ITEMS, avatarLoadout } from '@/domain/avatar';
import { drawAvatar, drawItemIcon, ITEMS_WITH_ART, SCENE_HEIGHT, SCENE_WIDTH } from './sprites';

describe('avatar sprites', () => {
  it('has art for exactly the items of the list', () => {
    expect([...ITEMS_WITH_ART].sort()).toEqual(AVATAR_ITEMS.map((item) => item.id).sort());
  });

  it('draws a full scene at every stage, for both bodies', () => {
    for (const body of ['guy', 'girl'] as const) {
      for (let count = 0; count <= AVATAR_ITEMS.length; count++) {
        const scene = drawAvatar(body, avatarLoadout(count));
        expect(scene.width).toBe(SCENE_WIDTH);
        expect(scene.height).toBe(SCENE_HEIGHT);
        expect(scene.pixels.every((pixel) => pixel !== null)).toBe(true);
      }
    }
  });

  it('gives every item a visible icon', () => {
    for (const item of AVATAR_ITEMS) {
      const icon = drawItemIcon(item.id, 'guy');
      expect(icon.runs().length, item.id).toBeGreaterThan(0);
    }
  });
});
