import type { AvatarBody, AvatarLoadout, AvatarSlot } from '@/domain/avatar';
import { PixelCanvas, type Color } from './pixels';

/**
 * The avatar's pixel art. The hero is drawn on an 80 × 64 canvas, facing us, then placed in the
 * middle of a wide room (SCENE_WIDTH × SCENE_HEIGHT). On the hero's canvas:
 * head x 30–49 / y 8–27, torso y 30–43, legs down to y 61.
 * A held item (mug, laptop, blade) is in the hand on our left (x 25–29, y 43–47), the offhand item
 * on our right (x 50–54), the pet stands at the right edge. Room items are drawn in scene
 * coordinates.
 */

export const HERO_WIDTH = 80;
export const HERO_HEIGHT = 64;
export const SCENE_WIDTH = 480;
export const SCENE_HEIGHT = 80;
/** Where the hero's canvas sits in the scene: in the middle, feet on the floor. */
const HERO_X = 200;
const HERO_Y = 14;

const OUTLINE = '#1d1626';

const SKIN = '#f1c19a';
const SKIN_SHADE = '#d99a72';
const EYE = '#2b2030';
const BLUSH = '#f0a0a0';
const MOUTH = '#b5605a';
const WHITE = '#f4f4f6';
const WHITE_SHADE = '#d5d9e0';
const BLUE = '#4f7fbf';
const RED = '#d63a2f';
const GREEN = '#6fcf75';
const FRAME = '#2b2030';
const LENS = '#cfe9ff';
const SHOE = '#3a3f55';
const SHOE_LIGHT = '#545a73';
const DARK = '#25223a';
const DARK_SHADE = '#1a1829';
const CYAN = '#4ff7ff';
const PINK = '#ff4fd8';
const CHROME = '#c9ced6';
const METAL = '#9aa6b3';
const METAL_DARK = '#5d6775';
const PLASTIC = '#3a3f55';

interface Outfit {
  top: Color;
  topShade: Color;
  sleeve: Color;
  print: Color;
  lower: Color;
  lowerShade: Color;
  legs: Color;
  hair: Color;
  hairShade: Color;
  hairLight: Color;
}

const OUTFITS: Record<AvatarBody, Outfit> = {
  guy: {
    top: '#4fa37a',
    topShade: '#3d8461',
    sleeve: '#45936d',
    print: '#d8f3e5',
    lower: '#3d5a8a',
    lowerShade: '#2f4770',
    legs: '#3d5a8a',
    hair: '#6b4426',
    hairShade: '#4a2e18',
    hairLight: '#8a5a34',
  },
  girl: {
    top: '#f2b84b',
    topShade: '#d49a32',
    sleeve: '#e3a83e',
    print: '#fff3d6',
    lower: '#3d5a8a',
    lowerShade: '#2f4770',
    legs: '#4b3b5c',
    hair: '#c9672b',
    hairShade: '#9c4a1c',
    hairLight: '#e08a4a',
  },
};

// ---- the hero ----

/** Jeans for the guy, a pleated skirt and leggings for the girl. Outfits that change the legs use it too. */
function lowerBody(
  c: PixelCanvas,
  body: AvatarBody,
  color: Color,
  shade: Color,
  legs: Color,
): void {
  if (body === 'guy') {
    c.rect(30, 44, 20, 4, color);
    c.rect(47, 44, 3, 4, shade);
    c.rect(31, 48, 8, 10, color);
    c.rect(41, 48, 8, 10, color);
    c.rect(37, 48, 2, 10, shade);
    c.rect(47, 48, 2, 10, shade);
    c.rect(39, 46, 2, 2, shade);
    c.rect(31, 57, 8, 1, shade);
    c.rect(41, 57, 8, 1, shade);
  } else {
    c.rect(30, 44, 20, 2, color);
    c.rect(29, 46, 22, 2, color);
    c.rect(28, 48, 24, 4, color);
    for (const x of [33, 38, 43, 48]) c.rect(x, 47, 1, 5, shade);
    c.rect(28, 51, 24, 1, shade);
    c.rect(32, 52, 6, 6, legs);
    c.rect(42, 52, 6, 6, legs);
  }
}

function drawBody(c: PixelCanvas, body: AvatarBody): void {
  const o = OUTFITS[body];
  lowerBody(c, body, o.lower, o.lowerShade, o.legs);
  // plain shoes
  for (const x of [29, 41]) {
    c.round(x, 58, 10, 4, SHOE);
    c.rect(x + 1, 58, 8, 1, SHOE_LIGHT);
  }
  // arms: short sleeves, then skin
  for (const x of [25, 50]) {
    c.rect(x, 36, 5, 8, SKIN);
    c.round(x, 43, 5, 5, SKIN);
    c.rect(x, 30, 5, 6, o.sleeve);
    c.rect(x, 35, 5, 1, o.topShade);
  }
  c.rect(54, 36, 1, 11, SKIN_SHADE);
  c.set(25, 30, null);
  c.set(54, 30, null);
  // torso: a t-shirt with a "<>" print
  c.rect(30, 30, 20, 14, o.top);
  c.rect(47, 30, 3, 14, o.topShade);
  c.rect(30, 43, 20, 1, o.topShade);
  c.rect(37, 30, 6, 1, SKIN);
  c.rect(38, 31, 4, 1, SKIN);
  for (const [x, y] of [
    [34, 35],
    [33, 36],
    [34, 37],
    [37, 35],
    [38, 36],
    [37, 37],
  ] as const) {
    c.set(x, y, o.print);
  }
  c.rect(30, 44, 20, 1, '#2b2840');
  c.rect(39, 44, 2, 1, METAL);
  // neck, ears, head
  c.rect(37, 28, 6, 2, SKIN_SHADE);
  c.round(28, 16, 3, 6, SKIN);
  c.set(29, 18, SKIN_SHADE);
  c.round(49, 16, 3, 6, SKIN_SHADE);
  c.round(30, 8, 20, 20, SKIN);
  for (const [x, y] of [
    [31, 8],
    [30, 9],
    [48, 8],
    [49, 9],
    [30, 26],
    [31, 27],
    [49, 26],
    [48, 27],
  ] as const) {
    c.set(x, y, null);
  }
  c.rect(48, 10, 2, 16, SKIN_SHADE);
  c.rect(32, 27, 16, 1, SKIN_SHADE);
  // face
  c.rect(33, 14, 4, 1, o.hairShade);
  c.rect(43, 14, 4, 1, o.hairShade);
  for (const x of [34, 43]) {
    c.rect(x, 16, 3, 4, EYE);
    c.set(x, 16, '#ffffff');
  }
  c.rect(32, 21, 3, 2, BLUSH);
  c.rect(45, 21, 3, 2, BLUSH);
  c.set(40, 21, SKIN_SHADE);
  c.rect(38, 24, 4, 1, MOUTH);
  c.set(37, 23, MOUTH);
  c.set(42, 23, MOUTH);
}

/** The girl's long hair behind her head and shoulders. */
function drawHairBack(c: PixelCanvas, body: AvatarBody): void {
  if (body !== 'girl') return;
  c.round(26, 6, 28, 34, OUTFITS.girl.hairShade);
}

function drawHair(c: PixelCanvas, body: AvatarBody): void {
  const { hair, hairShade, hairLight } = OUTFITS[body];
  c.rect(34, 3, 12, 1, hair);
  c.rect(31, 4, 18, 1, hair);
  c.rect(29, 5, 22, 2, hair);
  c.rect(28, 7, 24, 3, hair);
  c.rect(34, 4, 5, 1, hairLight);
  c.rect(32, 5, 4, 1, hairLight);
  c.rect(31, 6, 2, 1, hairLight);
  if (body === 'guy') {
    c.rect(28, 10, 9, 1, hair);
    c.rect(41, 10, 11, 1, hair);
    c.rect(28, 11, 6, 1, hairShade);
    c.rect(44, 11, 8, 1, hair);
    c.rect(28, 12, 3, 3, hairShade);
    c.rect(47, 12, 5, 1, hairShade);
    c.rect(49, 13, 3, 2, hairShade);
  } else {
    c.rect(28, 10, 24, 1, hair);
    c.rect(28, 11, 24, 1, hair);
    c.rect(35, 11, 2, 1, SKIN);
    c.rect(42, 11, 2, 1, SKIN);
    c.rect(28, 12, 6, 1, hairShade);
    c.rect(38, 12, 4, 1, hairShade);
    c.rect(46, 12, 6, 1, hairShade);
    // locks over the shoulders
    c.rect(27, 13, 4, 23, hair);
    c.rect(49, 13, 4, 23, hair);
    c.rect(30, 13, 1, 23, hairShade);
    c.rect(52, 13, 1, 23, hairShade);
    c.rect(28, 36, 2, 1, hair);
    c.rect(50, 36, 2, 1, hair);
    c.rect(44, 5, 3, 3, '#ffd166');
    c.set(45, 6, '#fff1b8');
  }
}

// ---- items the hero wears or holds ----

interface ItemArt {
  /** Drawn in the item's place among the hero's layers; it gets the outline. */
  draw(c: PixelCanvas, body: AvatarBody): void;
  /** Drawn after the outfit, for the parts of a back item that show in front. */
  front?(c: PixelCanvas, body: AvatarBody): void;
  /** Glow, drawn last and without an outline. */
  fx?(c: PixelCanvas): void;
  /** For items with nothing to show on their own (the aura). */
  icon?(c: PixelCanvas): void;
}

const DOG_ROWS = [
  '...oooooooo.....',
  '..oooooooooo....',
  'bboohoooohoobb..',
  'bbooeooooeoobb..',
  'bbowwwwwwwwobb..',
  'bbowwwnnwwwobb..',
  'bb.owwttwwo.bb..',
  '...cccccccc.....',
  '...owwwwwwo..oo.',
  '..oowwwwwwoo.oo.',
  '..oowwwwwwooooo.',
  '..oowwwwwwoooo..',
  '..ooww..wwoo....',
  '..www....www....',
];

function hexagon(c: PixelCanvas, x: number, y: number, edge: Color, fill: Color): void {
  const width = 15;
  const height = 22;
  for (let row = 0; row < height; row++) {
    const inset = Math.max(0, 4 - row, row - (height - 5));
    const left = x + inset;
    const right = x + width - 1 - inset;
    const border = row === 0 || row === height - 1 || inset > 0;
    c.rect(left, y + row, right - left + 1, 1, border ? edge : fill);
    c.set(left, y + row, edge);
    c.set(right, y + row, edge);
  }
}

const ITEM_ART: Record<string, ItemArt> = {
  sneakers: {
    draw(c) {
      for (const x of [29, 41]) {
        c.round(x, 57, 10, 5, WHITE);
        c.rect(x + 9, 58, 1, 3, WHITE_SHADE);
        c.rect(x + 2, 59, 5, 1, BLUE);
        c.set(x + 6, 58, BLUE);
        c.rect(x, 61, 10, 1, '#9aa3ad');
        c.set(x + 3, 57, WHITE_SHADE);
        c.set(x + 5, 57, WHITE_SHADE);
      }
    },
  },
  coffeeMug: {
    draw(c) {
      c.round(17, 40, 8, 9, WHITE);
      c.rect(23, 41, 1, 7, WHITE_SHADE);
      c.rect(18, 40, 6, 1, '#6b4226');
      c.rect(15, 42, 2, 1, WHITE);
      c.rect(14, 43, 1, 3, WHITE);
      c.rect(15, 46, 2, 1, WHITE);
      c.set(19, 43, RED);
      c.set(21, 43, RED);
      c.rect(19, 44, 3, 1, RED);
      c.set(20, 45, RED);
    },
    fx(c) {
      c.set(19, 37, '#ffffffaa');
      c.set(20, 36, '#ffffff88');
      c.set(20, 35, '#ffffff66');
      c.set(19, 34, '#ffffff44');
      c.set(22, 36, '#ffffff66');
      c.set(22, 34, '#ffffff44');
    },
  },
  hoodie: {
    draw(c) {
      c.rect(30, 30, 20, 14, '#8d96a0');
      c.rect(47, 30, 3, 14, '#6b7480');
      c.rect(25, 30, 5, 13, '#7a838e');
      c.rect(50, 30, 5, 13, '#7a838e');
      c.rect(25, 41, 5, 2, '#6b7480');
      c.rect(50, 41, 5, 2, '#6b7480');
      c.set(25, 30, null);
      c.set(54, 30, null);
      c.rect(32, 28, 16, 3, '#7a838e');
      c.rect(36, 28, 8, 2, '#5d6670');
      c.rect(37, 31, 1, 6, WHITE);
      c.rect(42, 31, 1, 6, WHITE);
      c.set(37, 36, CHROME);
      c.set(42, 36, CHROME);
      c.rect(33, 38, 14, 5, '#7a838e');
      c.rect(33, 38, 14, 1, '#6b7480');
      c.rect(30, 43, 20, 1, '#6b7480');
    },
  },
  dog: {
    draw(c) {
      c.grid(62, 48, DOG_ROWS, {
        o: '#c8874a',
        b: '#7a4a26',
        w: '#fff1dc',
        e: EYE,
        h: '#ffffff',
        n: EYE,
        t: '#f08f8f',
        c: RED,
      });
    },
  },
  glasses: {
    draw(c) {
      for (const x of [32, 41]) {
        c.rect(x, 15, 7, 1, FRAME);
        c.rect(x, 20, 7, 1, FRAME);
        c.rect(x, 16, 1, 4, FRAME);
        c.rect(x + 6, 16, 1, 4, FRAME);
        c.rect(x + 1, 16, 5, 4, LENS);
        // a smaller eye than usual, so the light lens shows around it
        c.rect(x + 2, 17, 2, 3, EYE);
        c.set(x + 2, 17, '#ffffff');
        c.set(x + 5, 16, '#ffffff');
      }
      c.rect(39, 16, 2, 1, FRAME);
      c.rect(29, 16, 3, 1, FRAME);
      c.rect(48, 16, 3, 1, FRAME);
    },
  },
  headphones: {
    draw(c) {
      c.rect(33, 1, 14, 2, '#2b2840');
      c.rect(34, 1, 6, 1, '#4a4560');
      c.rect(30, 3, 3, 2, '#2b2840');
      c.rect(47, 3, 3, 2, '#2b2840');
      c.rect(28, 5, 2, 9, '#2b2840');
      c.rect(50, 5, 2, 9, '#2b2840');
      c.round(24, 13, 7, 11, '#3a3656');
      c.rect(29, 14, 2, 9, '#2b2840');
      c.rect(26, 16, 2, 5, RED);
      c.round(49, 13, 7, 11, '#3a3656');
      c.rect(49, 14, 2, 9, '#2b2840');
      c.rect(52, 16, 2, 5, RED);
    },
  },
  laptop: {
    draw(c) {
      c.round(4, 24, 20, 16, PLASTIC);
      c.rect(6, 26, 16, 12, '#1f2b47');
      c.rect(8, 28, 5, 1, GREEN);
      c.rect(8, 30, 9, 1, '#7fb2e5');
      c.rect(10, 32, 6, 1, '#f0b24a');
      c.rect(10, 34, 4, 1, '#ff8fb1');
      c.set(15, 34, WHITE);
      c.rect(8, 36, 7, 1, '#7fb2e5');
      c.set(13, 25, METAL_DARK);
      c.rect(2, 40, 24, 2, CHROME);
      c.rect(3, 42, 22, 1, '#9aa3ad');
    },
  },
  backpack: {
    draw(c) {
      c.round(22, 29, 36, 19, '#d26b2c');
      c.rect(22, 44, 36, 1, '#a4521f');
    },
    front(c) {
      c.rect(33, 30, 2, 13, '#a4521f');
      c.rect(45, 30, 2, 13, '#a4521f');
      c.rect(33, 36, 2, 1, CHROME);
      c.rect(45, 36, 2, 1, CHROME);
    },
  },
  rubberDuck: {
    draw(c) {
      c.grid(
        52,
        35,
        [
          '....yyyy....',
          '...yyyyyy...',
          '...yyhyyy...',
          '...yyeyyyoo.',
          '...yyyyyyooo',
          '....yyyyy...',
          'yy..yyyyyy..',
          'yyyyyyyyyyy.',
          'yyyyyyyyyYY.',
          '.yyyyyyyYY..',
          '..YYYYYYY...',
        ],
        { y: '#ffd23f', Y: '#e0a91c', e: EYE, h: '#ffffff', o: '#f08a24' },
      );
    },
  },
  blazer: {
    draw(c, body) {
      lowerBody(c, body, '#3a3f55', '#2b2f40', '#2b2f40');
      c.rect(30, 30, 20, 14, '#2a3a5e');
      c.rect(47, 30, 3, 14, '#1f2b47');
      c.rect(36, 30, 8, 14, WHITE);
      for (let step = 0; step < 6; step++) {
        c.set(35 + Math.floor(step / 2), 30 + step, '#1f2b47');
        c.set(44 - Math.floor(step / 2), 30 + step, '#1f2b47');
      }
      c.rect(38, 30, 4, 2, BLUE);
      c.rect(39, 32, 2, 10, BLUE);
      c.set(39, 35, '#3d6aa8');
      c.set(40, 38, '#3d6aa8');
      c.set(35, 39, '#0f1626');
      c.set(35, 42, '#0f1626');
      c.rect(45, 33, 3, 2, WHITE);
      c.rect(25, 30, 5, 13, '#24324f');
      c.rect(50, 30, 5, 13, '#24324f');
      c.rect(25, 42, 5, 1, WHITE);
      c.rect(50, 42, 5, 1, WHITE);
      c.set(25, 30, null);
      c.set(54, 30, null);
      c.rect(30, 44, 20, 1, '#1f1d30');
    },
  },
  vrHeadset: {
    draw(c) {
      c.rect(28, 11, 24, 2, '#3a3656');
      c.round(27, 13, 26, 11, '#e9edf2');
      c.rect(28, 23, 24, 1, '#aab4c0');
      c.rect(51, 14, 1, 9, '#aab4c0');
      c.round(30, 15, 20, 6, '#2b2840');
      c.rect(32, 16, 6, 1, '#4a4560');
      c.set(48, 14, CYAN);
    },
  },
  cyberVisor: {
    draw(c) {
      c.rect(28, 15, 24, 6, DARK);
      c.rect(29, 17, 22, 2, CYAN);
      c.round(50, 13, 5, 10, '#3a3656');
      c.rect(53, 3, 1, 10, METAL);
      c.rect(52, 2, 3, 2, PINK);
    },
    fx(c) {
      c.rect(29, 16, 22, 1, '#4ff7ff66');
      c.rect(29, 19, 22, 1, '#4ff7ff66');
    },
  },
  neonJacket: {
    draw(c, body) {
      lowerBody(c, body, '#2b2840', '#1f1d30', '#1f1d30');
      c.rect(30, 30, 20, 14, DARK);
      c.rect(47, 30, 3, 14, DARK_SHADE);
      c.rect(39, 30, 2, 14, PINK);
      for (let step = 0; step < 6; step++) c.set(31 + step, 41 - step, CYAN);
      c.rect(25, 30, 5, 13, DARK_SHADE);
      c.rect(50, 30, 5, 13, DARK_SHADE);
      c.rect(25, 34, 5, 1, PINK);
      c.rect(50, 34, 5, 1, PINK);
      c.rect(25, 42, 5, 1, CYAN);
      c.rect(50, 42, 5, 1, CYAN);
      c.set(25, 30, null);
      c.set(54, 30, null);
      c.rect(31, 27, 6, 4, '#3a3656');
      c.rect(43, 27, 6, 4, '#3a3656');
      c.rect(30, 43, 20, 1, CYAN);
    },
    fx(c) {
      c.rect(38, 30, 1, 14, '#ff4fd844');
      c.rect(41, 30, 1, 14, '#ff4fd844');
    },
  },
  cyberArm: {
    draw(c) {
      c.rect(25, 30, 5, 13, CHROME);
      c.rect(28, 30, 2, 13, '#8d96a0');
      c.rect(25, 36, 5, 1, CYAN);
      c.rect(25, 41, 5, 1, METAL_DARK);
      c.set(26, 32, METAL_DARK);
      c.round(25, 43, 5, 5, METAL);
      c.set(26, 46, METAL_DARK);
      c.set(28, 46, METAL_DARK);
    },
  },
  energyBlade: {
    draw(c) {
      c.rect(17, 41, 10, 2, PLASTIC);
      c.rect(20, 43, 4, 8, '#2a2d3a');
      c.rect(20, 45, 4, 1, METAL_DARK);
      c.rect(20, 48, 4, 1, METAL_DARK);
      c.rect(20, 51, 4, 1, CYAN);
      c.rect(20, 6, 4, 35, CYAN);
      c.rect(21, 7, 2, 34, '#e8ffff');
      c.rect(21, 5, 2, 1, CYAN);
    },
    fx(c) {
      c.rect(18, 6, 2, 35, '#4ff7ff44');
      c.rect(24, 6, 2, 35, '#4ff7ff44');
      c.rect(20, 3, 4, 2, '#4ff7ff44');
    },
  },
  robotDog: {
    draw(c) {
      c.grid(62, 48, DOG_ROWS, {
        o: METAL,
        b: METAL_DARK,
        w: '#e3e8ee',
        e: CYAN,
        h: '#ffffff',
        n: '#2b2840',
        t: CYAN,
        c: PINK,
      });
      c.rect(68, 45, 1, 3, METAL);
      c.rect(67, 44, 3, 1, PINK);
      c.set(65, 58, METAL_DARK);
      c.set(71, 58, METAL_DARK);
    },
    fx(c) {
      c.rect(65, 55, 8, 1, '#ff4fd855');
      c.rect(66, 43, 5, 1, '#ff4fd855');
    },
  },
  hoverboard: {
    draw(c) {
      c.round(22, 60, 36, 2, PINK);
      c.rect(23, 62, 34, 1, DARK);
      c.rect(26, 60, 4, 1, CYAN);
      c.rect(50, 60, 4, 1, CYAN);
    },
    fx(c) {
      c.rect(26, 63, 28, 1, '#4ff7ff88');
    },
  },
  holoShield: {
    draw() {},
    fx(c) {
      hexagon(c, 50, 26, '#4ff7ffcc', '#4ff7ff44');
      for (const y of [32, 38, 44]) c.rect(53, y, 9, 1, '#4ff7ff66');
    },
  },
  neonAura: {
    draw() {},
    icon(c) {
      c.grid(
        0,
        0,
        ['....p....', '...pcp...', '..pcwcp..', 'ppcwwwcpp', '..pcwcp..', '...pcp...', '....p....'],
        { p: PINK, c: CYAN, w: '#ffffff' },
      );
    },
  },
  powerArmor: {
    draw(c) {
      lowerBody(c, 'guy', '#2a2d3a', '#1f2230', '#2a2d3a');
      for (const x of [31, 41]) {
        c.round(x, 48, 8, 5, '#e9edf2');
        c.rect(x + 3, 53, 2, 1, CYAN);
        c.round(x, 54, 8, 4, '#e9edf2');
        c.rect(x + 6, 48, 2, 10, '#aab4c0');
      }
      c.rect(30, 30, 20, 14, '#e9edf2');
      c.rect(47, 30, 3, 14, '#aab4c0');
      c.rect(32, 38, 15, 1, '#aab4c0');
      c.rect(32, 41, 15, 1, '#aab4c0');
      c.round(37, 32, 6, 6, '#2a2d3a');
      c.rect(38, 33, 4, 4, CYAN);
      c.rect(39, 34, 2, 2, '#e8ffff');
      c.rect(35, 28, 10, 2, '#aab4c0');
      c.rect(25, 33, 5, 10, '#2a2d3a');
      c.rect(50, 33, 5, 10, '#2a2d3a');
      c.rect(25, 38, 5, 4, '#e9edf2');
      c.rect(50, 38, 5, 4, '#e9edf2');
      c.round(25, 43, 5, 5, '#2a2d3a');
      c.round(50, 43, 5, 5, '#2a2d3a');
      c.round(21, 27, 10, 7, '#e9edf2');
      c.rect(21, 32, 10, 1, PINK);
      c.round(49, 27, 10, 7, '#e9edf2');
      c.rect(56, 28, 2, 4, '#aab4c0');
      c.rect(49, 32, 10, 1, PINK);
      c.rect(30, 44, 20, 1, '#2a2d3a');
    },
    fx(c) {
      c.round(35, 30, 10, 10, '#4ff7ff33');
    },
  },
};

// ---- the room ----

interface RoomPalette {
  band: Color;
  bandLight: Color;
  bandJoint: Color;
  wall: Color;
  brick: Color;
  speck: Color;
  rail: Color;
  railShade: Color;
  panel: Color;
  panelLight: Color;
  panelLine: Color;
  floor: Color;
  floorLine: Color;
  floorLight: Color;
  floorShadow: Color;
}

/** Colors after the reference room: grey stone walls, dark red wood panels and floor. */
const ROOMS: Record<'day' | 'neon', RoomPalette> = {
  day: {
    band: '#a8a198',
    bandLight: '#bdb6ac',
    bandJoint: '#77706a',
    wall: '#8c857c',
    brick: '#7f786f',
    speck: '#979087',
    rail: '#a85438',
    railShade: '#6b2e20',
    panel: '#7a3626',
    panelLight: '#86402d',
    panelLine: '#5e2a1e',
    floor: '#6e2f22',
    floorLine: '#521f16',
    floorLight: '#82392a',
    floorShadow: '#4a1b13',
  },
  neon: {
    band: '#3a3260',
    bandLight: '#4a4078',
    bandJoint: '#231d3d',
    wall: '#2a2445',
    brick: '#241f3c',
    speck: '#342c55',
    rail: PINK,
    railShade: '#8a2a78',
    panel: '#1f1a36',
    panelLight: '#272042',
    panelLine: '#2f2850',
    floor: '#1a1530',
    floorLine: '#4ff7ff44',
    floorLight: '#241e40',
    floorShadow: '#0f0c1e',
  },
};

function drawRoom(c: PixelCanvas, p: RoomPalette): void {
  const W = SCENE_WIDTH;
  // stone band along the top
  c.rect(0, 0, W, 10, p.band);
  c.rect(0, 0, W, 2, p.bandLight);
  c.rect(0, 9, W, 1, p.bandJoint);
  for (let x = 0; x < W; x += 20) c.rect(x, 1, 1, 8, p.bandJoint);
  // plastered brick wall
  c.rect(0, 10, W, 30, p.wall);
  for (let row = 0; row < 5; row++) {
    const y = 10 + row * 6;
    c.rect(0, y + 5, W, 1, p.brick);
    for (let x = row % 2 === 0 ? 0 : 8; x < W; x += 16) c.rect(x, y, 1, 5, p.brick);
  }
  for (let x = 5; x < W; x += 11) c.rect(x, 11 + ((x * 7) % 27), 2, 1, p.speck);
  // wooden panels
  c.rect(0, 40, W, 2, p.rail);
  c.rect(0, 42, W, 1, p.railShade);
  c.rect(0, 43, W, 17, p.panel);
  for (let x = 4; x < W; x += 12) {
    c.rect(x, 43, 1, 14, p.panelLine);
    c.rect(x + 1, 43, 1, 14, p.panelLight);
  }
  c.rect(0, 57, W, 3, p.railShade);
  // plank floor
  c.rect(0, 60, W, 20, p.floor);
  c.rect(0, 60, W, 2, p.floorShadow);
  for (const [index, y] of [65, 70, 75].entries()) {
    c.rect(0, y, W, 1, p.floorLine);
    for (let x = index * 10; x < W; x += 30) c.rect(x, y - 4, 1, 4, p.floorLine);
    for (let x = 7 + index * 13; x < W; x += 23) c.rect(x, y - 2, 3, 1, p.floorLight);
  }
}

const DESK = '#8a3f2a';
const DESK_SHADE = '#6b2e20';
const DESK_LIGHT = '#a85438';
const CHAIR = '#2b2a33';
const CHAIR_LIGHT = '#3d3c48';

/** The room always has a desk with a laptop on it and an office chair, on the left of the hero. */
function drawFurniture(c: PixelCanvas, neon: boolean): void {
  // desk
  c.rect(126, 44, 58, 2, DESK_LIGHT);
  c.rect(126, 46, 58, 2, DESK);
  c.rect(128, 48, 4, 16, DESK_SHADE);
  c.rect(160, 48, 22, 16, DESK);
  c.rect(180, 48, 2, 16, DESK_SHADE);
  c.rect(160, 53, 22, 1, DESK_SHADE);
  c.rect(160, 58, 22, 1, DESK_SHADE);
  for (const y of [50, 55, 60]) c.rect(169, y, 4, 1, DESK_LIGHT);
  // laptop
  c.round(138, 26, 20, 16, PLASTIC);
  c.rect(140, 28, 16, 12, neon ? '#2a1660' : '#1f2b47');
  c.rect(142, 30, 6, 1, neon ? PINK : GREEN);
  c.rect(142, 32, 10, 1, neon ? CYAN : '#7fb2e5');
  c.rect(144, 34, 7, 1, '#f0b24a');
  c.rect(144, 36, 4, 1, neon ? CYAN : '#7fb2e5');
  c.rect(136, 42, 24, 2, CHROME);
  // chair, pulled out in front of the desk
  c.round(140, 48, 16, 16, CHAIR_LIGHT);
  c.rect(153, 49, 3, 14, CHAIR);
  c.rect(142, 50, 12, 1, '#4a4957');
  c.rect(137, 60, 3, 6, CHAIR);
  c.rect(156, 60, 3, 6, CHAIR);
  c.round(137, 64, 22, 4, CHAIR_LIGHT);
  c.rect(137, 67, 22, 1, CHAIR);
  c.rect(147, 68, 2, 6, METAL_DARK);
  c.rect(138, 74, 20, 2, CHAIR);
  for (const x of [137, 147, 156]) c.rect(x, 76, 3, 2, METAL_DARK);
}

interface RoomArt {
  draw(c: PixelCanvas, neon: boolean): void;
  fx?(c: PixelCanvas): void;
}

const NEON_LT = [
  '......pp',
  '....pp..',
  '..pp....',
  'pp......',
  '..pp....',
  '....pp..',
  '......pp',
];
const NEON_SLASH = [
  '......cc',
  '.....cc.',
  '....cc..',
  '...cc...',
  '..cc....',
  '.cc.....',
  'cc......',
];

const ROOM_ART: Record<string, RoomArt> = {
  plant: {
    draw(c) {
      for (const [x, y, w, h, color] of [
        [280, 48, 8, 6, '#3d8461'],
        [292, 44, 8, 7, '#4fa37a'],
        [284, 42, 9, 8, '#6fc08f'],
        [278, 55, 9, 5, '#4fa37a'],
        [294, 52, 9, 6, '#3d8461'],
      ] as const) {
        c.round(x, y, w, h, color);
      }
      c.rect(289, 50, 1, 14, '#2f6b4c');
      c.rect(286, 56, 1, 8, '#2f6b4c');
      c.rect(294, 56, 1, 8, '#2f6b4c');
      c.rect(283, 64, 14, 2, '#e07b3a');
      c.round(284, 66, 12, 9, '#d26b2c');
      c.rect(293, 66, 3, 8, '#a4521f');
    },
  },
  coffeeMachine: {
    draw(c) {
      // cabinet
      c.rect(304, 57, 26, 2, DESK_LIGHT);
      c.rect(304, 59, 26, 16, DESK);
      c.rect(328, 59, 2, 16, DESK_SHADE);
      c.rect(316, 59, 1, 16, DESK_SHADE);
      c.rect(313, 66, 2, 1, DESK_LIGHT);
      c.rect(318, 66, 2, 1, DESK_LIGHT);
      // machine
      c.round(308, 39, 18, 18, PLASTIC);
      c.rect(308, 39, 18, 3, METAL_DARK);
      c.rect(323, 42, 3, 15, '#2b2f40');
      c.rect(311, 44, 6, 3, GREEN);
      c.set(319, 45, RED);
      c.set(321, 45, WHITE);
      c.rect(315, 48, 4, 2, '#2b2840');
      c.rect(314, 52, 6, 4, WHITE);
      c.rect(315, 52, 4, 1, '#6b4226');
      c.rect(311, 56, 12, 1, '#9aa3ad');
    },
    fx(c) {
      c.set(316, 50, '#6b4226cc');
      c.set(316, 51, '#6b4226aa');
      c.set(315, 37, '#ffffff66');
      c.set(316, 36, '#ffffff44');
    },
  },
  monitor: {
    draw(c, neon) {
      c.round(162, 22, 20, 15, '#2b2840');
      c.rect(164, 24, 16, 11, neon ? '#2a1660' : '#1f2b47');
      for (const [x, h] of [
        [166, 3],
        [169, 6],
        [172, 4],
        [175, 8],
      ] as const) {
        c.rect(x, 33 - h, 2, h, neon ? PINK : GREEN);
      }
      c.rect(170, 37, 4, 5, METAL_DARK);
      c.rect(166, 42, 12, 2, METAL_DARK);
    },
  },
  whiteboard: {
    draw(c) {
      c.rect(296, 13, 40, 24, CHROME);
      c.rect(298, 15, 36, 20, WHITE);
      c.rect(301, 18, 8, 5, '#7fb2e5');
      c.rect(302, 19, 6, 3, WHITE);
      c.rect(309, 20, 6, 1, '#2b2840');
      c.rect(315, 18, 8, 5, '#7fb2e5');
      c.rect(316, 19, 6, 3, WHITE);
      c.rect(301, 27, 12, 1, '#2b2840');
      c.rect(301, 30, 8, 1, '#2b2840');
      c.rect(326, 17, 5, 5, '#ffd23f');
      c.rect(326, 24, 5, 5, '#ff8fb1');
      c.rect(318, 28, 5, 5, GREEN);
      c.rect(300, 37, 32, 2, '#9aa3ad');
      c.rect(304, 36, 4, 1, RED);
      c.rect(310, 36, 4, 1, BLUE);
    },
  },
  bookshelf: {
    draw(c) {
      c.rect(344, 16, 32, 60, DESK);
      c.rect(346, 18, 28, 56, DESK_SHADE);
      const colors = ['#4f7fbf', '#d63a2f', '#f0b24a', '#4fa37a', '#8a5cc2', '#e9edf2'];
      for (const [shelf, top] of [18, 32, 46, 60].entries()) {
        c.rect(344, top + 12, 32, 2, DESK_LIGHT);
        let x = 347;
        let index = shelf;
        while (x < 372) {
          const width = 2 + (index % 2);
          const height = 8 + ((index * 5) % 4);
          if (x + width > 373) break;
          c.rect(x, top + 12 - height, width, height, colors[index % colors.length] ?? WHITE);
          x += width + (index % 3 === 0 ? 2 : 0);
          index++;
        }
      }
    },
  },
  neonSign: {
    draw(c) {
      c.round(136, 10, 40, 13, '#2b2840');
      const palette = { p: PINK, c: CYAN };
      c.grid(140, 13, NEON_LT, palette);
      c.grid(152, 13, NEON_SLASH, palette);
      c.gridFlipped(164, 13, NEON_LT, palette);
    },
    fx(c) {
      const glow = new PixelCanvas(SCENE_WIDTH, SCENE_HEIGHT);
      glow.grid(140, 13, NEON_LT, { p: PINK });
      glow.gridFlipped(164, 13, NEON_LT, { p: PINK });
      glow.grid(152, 13, NEON_SLASH, { c: CYAN });
      glow.halo(1, '#ff4fd855');
      c.stamp(glow);
    },
  },
  serverRack: {
    draw(c) {
      c.rect(96, 22, 24, 54, '#2b2840');
      c.rect(118, 22, 2, 54, '#1f1d30');
      for (let unit = 0; unit < 8; unit++) {
        const y = 24 + unit * 6;
        c.rect(98, y, 19, 5, PLASTIC);
        c.rect(106, y + 2, 9, 1, '#2b2f40');
        c.set(100, y + 2, unit % 3 === 0 ? GREEN : CYAN);
        c.set(102, y + 2, unit % 2 === 0 ? PINK : GREEN);
      }
    },
    fx(c) {
      for (let unit = 0; unit < 8; unit++) c.rect(99, 25 + unit * 6, 5, 3, '#4ff7ff22');
    },
  },
  drone: {
    draw(c) {
      c.rect(270, 23, 8, 1, CHROME);
      c.rect(286, 23, 8, 1, CHROME);
      c.rect(273, 24, 2, 2, METAL_DARK);
      c.rect(289, 24, 2, 2, METAL_DARK);
      c.rect(274, 26, 16, 1, METAL_DARK);
      c.round(276, 25, 12, 6, PLASTIC);
      c.rect(280, 28, 4, 2, CYAN);
    },
    fx(c) {
      c.rect(279, 31, 6, 2, '#4ff7ff44');
    },
  },
};

// ---- putting it together ----

/** The order of the hero's layers, back to front, by slot. */
const BEHIND = ['back'] as const;
const OUTFIT = ['feet', 'body', 'hands'] as const;
const HEAD = ['face', 'head'] as const;
const HELD = ['offhand', 'held'] as const;
type HeroSlot = Exclude<AvatarSlot, 'room'>;

export function drawAvatar(body: AvatarBody, loadout: AvatarLoadout): PixelCanvas {
  const art = (slot: HeroSlot): ItemArt | undefined => {
    const id = loadout.equipped[slot];
    return id ? ITEM_ART[id] : undefined;
  };
  const neon = loadout.stage === 'cyber';
  const scene = new PixelCanvas(SCENE_WIDTH, SCENE_HEIGHT);
  drawRoom(scene, ROOMS[neon ? 'neon' : 'day']);

  const props = new PixelCanvas(SCENE_WIDTH, SCENE_HEIGHT);
  const roomGlow = new PixelCanvas(SCENE_WIDTH, SCENE_HEIGHT);
  drawFurniture(props, neon);
  for (const id of loadout.room) {
    ROOM_ART[id]?.draw(props, neon);
    ROOM_ART[id]?.fx?.(roomGlow);
  }
  props.outline(OUTLINE);
  scene.stamp(props);
  scene.stamp(roomGlow);

  const hero = new PixelCanvas(HERO_WIDTH, HERO_HEIGHT);
  const fx = new PixelCanvas(HERO_WIDTH, HERO_HEIGHT);
  // On a hoverboard the hero floats a little.
  const lift = loadout.equipped.ground ? -2 : 0;
  hero.dy = lift;
  fx.dy = lift;
  for (const slot of BEHIND) art(slot)?.draw(hero, body);
  drawHairBack(hero, body);
  drawBody(hero, body);
  for (const slot of OUTFIT) art(slot)?.draw(hero, body);
  art('back')?.front?.(hero, body);
  drawHair(hero, body);
  for (const slot of HEAD) art(slot)?.draw(hero, body);
  for (const slot of HELD) art(slot)?.draw(hero, body);
  for (const slot of [...BEHIND, ...OUTFIT, ...HEAD, ...HELD]) art(slot)?.fx?.(fx);

  fx.dy = 0;
  // The pet and the hoverboard stay on the ground and don't share the hero's aura.
  const company = new PixelCanvas(HERO_WIDTH, HERO_HEIGHT);
  for (const slot of ['ground', 'pet'] as const) {
    art(slot)?.draw(company, body);
    art(slot)?.fx?.(fx);
  }
  hero.outline(OUTLINE);
  company.outline(OUTLINE);

  if (loadout.equipped.aura) {
    const glow = new PixelCanvas(HERO_WIDTH, HERO_HEIGHT);
    glow.stamp(hero);
    glow.halo(2, '#ff4fd855');
    glow.halo(1, '#4ff7ff33');
    scene.stamp(glow, HERO_X, HERO_Y);
  }
  scene.stamp(hero, HERO_X, HERO_Y);
  scene.stamp(company, HERO_X, HERO_Y);
  scene.stamp(fx, HERO_X, HERO_Y);
  return scene;
}

/** One item alone, cropped, for the list of earned items. */
export function drawItemIcon(id: string, body: AvatarBody): PixelCanvas {
  const room = ROOM_ART[id];
  const item = ITEM_ART[id];
  const canvas = room
    ? new PixelCanvas(SCENE_WIDTH, SCENE_HEIGHT)
    : new PixelCanvas(HERO_WIDTH, HERO_HEIGHT);
  const fx = new PixelCanvas(canvas.width, canvas.height);
  if (room) {
    room.draw(canvas, false);
    room.fx?.(fx);
  } else if (item?.icon) item.icon(canvas);
  else {
    item?.draw(canvas, body);
    item?.front?.(canvas, body);
    item?.fx?.(fx);
  }
  canvas.outline(OUTLINE);
  // The box is taken before the glow, so a glow far from the item (a shadow) is cut off.
  const solidBox = canvas.bounds();
  canvas.stamp(fx);
  // An item made only of glow (the holo shield) is boxed by its glow.
  const box = solidBox ?? canvas.bounds();
  return box ? canvas.crop(box) : new PixelCanvas(1, 1);
}

/** Every item id must have art; the test checks the list against this. */
export const ITEMS_WITH_ART = [...Object.keys(ITEM_ART), ...Object.keys(ROOM_ART)];
