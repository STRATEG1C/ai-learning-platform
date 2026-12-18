import { courseProgress, type ProgressState } from './progress';
import type { Course, LessonMeta } from './types';

/**
 * The profile avatar. Every finished course gives the next item of one fixed list, whichever
 * course it is, so the hero grows from a simple person into an IT person and then into a cyberpunk.
 * The next item stays a secret until it is earned.
 */

export type AvatarBody = 'guy' | 'girl';

export type AvatarSlot =
  | 'head'
  | 'face'
  | 'body'
  | 'hands'
  | 'feet'
  | 'held'
  | 'offhand'
  | 'back'
  | 'pet'
  | 'ground'
  | 'aura'
  /** Furniture and gadgets for the room: they all stay once earned. */
  | 'room';

/** A simple person, then an IT person, then a cyberpunk. */
export type AvatarStage = 'casual' | 'office' | 'cyber';

export interface AvatarItem {
  id: string;
  slot: AvatarSlot;
  stage: AvatarStage;
}

const item = (id: string, slot: AvatarSlot, stage: AvatarStage): AvatarItem => ({
  id,
  slot,
  stage,
});

/** In the order they are earned. A later item replaces an earlier one in the same slot, except in the room. */
export const AVATAR_ITEMS: readonly AvatarItem[] = [
  item('sneakers', 'feet', 'casual'),
  item('coffeeMug', 'held', 'casual'),
  item('plant', 'room', 'casual'),
  item('hoodie', 'body', 'casual'),
  item('dog', 'pet', 'casual'),
  item('coffeeMachine', 'room', 'casual'),
  item('glasses', 'face', 'office'),
  item('headphones', 'head', 'office'),
  item('monitor', 'room', 'office'),
  item('laptop', 'held', 'office'),
  item('backpack', 'back', 'office'),
  item('whiteboard', 'room', 'office'),
  item('rubberDuck', 'offhand', 'office'),
  item('blazer', 'body', 'office'),
  item('bookshelf', 'room', 'office'),
  item('vrHeadset', 'head', 'office'),
  item('neonSign', 'room', 'cyber'),
  item('cyberVisor', 'head', 'cyber'),
  item('neonJacket', 'body', 'cyber'),
  item('robotDog', 'pet', 'cyber'),
  item('serverRack', 'room', 'cyber'),
  item('cyberArm', 'hands', 'cyber'),
  item('energyBlade', 'held', 'cyber'),
  item('hoverboard', 'ground', 'cyber'),
  item('drone', 'room', 'cyber'),
  item('holoShield', 'offhand', 'cyber'),
  item('neonAura', 'aura', 'cyber'),
  item('powerArmor', 'body', 'cyber'),
];

export interface AvatarLoadout {
  /** Earned items, oldest first. */
  earned: AvatarItem[];
  /** What the hero wears now: the newest earned item of each slot (the room is in `room`). */
  equipped: Partial<Record<Exclude<AvatarSlot, 'room'>, string>>;
  /** Every earned room item. */
  room: string[];
  /** The stage of the newest item; a hero with no items is casual. */
  stage: AvatarStage;
  /** The item the next finished course gives, or null when every item is earned. */
  next: AvatarItem | null;
}

export function avatarLoadout(finishedCourses: number): AvatarLoadout {
  const count = Math.min(Math.max(0, Math.floor(finishedCourses)), AVATAR_ITEMS.length);
  const earned = AVATAR_ITEMS.slice(0, count);
  const equipped: AvatarLoadout['equipped'] = {};
  const room: string[] = [];
  for (const owned of earned) {
    if (owned.slot === 'room') room.push(owned.id);
    else equipped[owned.slot] = owned.id;
  }
  return {
    earned,
    equipped,
    room,
    stage: earned.at(-1)?.stage ?? 'casual',
    next: AVATAR_ITEMS[count] ?? null,
  };
}

/** Courses whose every lesson (the boss included) is completed. A course with no lessons doesn't count. */
export function finishedCourses(
  courses: Course[],
  lessons: LessonMeta[],
  progress: ProgressState,
): number {
  return courses.filter((course) => {
    const { completed, total } = courseProgress(course, lessons, progress);
    return total > 0 && completed === total;
  }).length;
}
