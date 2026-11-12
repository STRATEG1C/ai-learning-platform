/** The pure part of the confetti: creating and moving particles. No DOM, no canvas. */

export interface Particle {
  x: number;
  y: number;
  /** Pixels per second. */
  vx: number;
  vy: number;
  /** Radians. */
  rotation: number;
  /** Radians per second. */
  spin: number;
  size: number;
  color: string;
  /** Seconds lived and seconds to live. */
  age: number;
  life: number;
}

export type Intensity = 'small' | 'big';

export interface BurstPlan {
  count: number;
  /** Seconds a particle lives. */
  life: number;
}

export const INTENSITY: Record<Intensity, BurstPlan> = {
  small: { count: 40, life: 1.2 },
  big: { count: 140, life: 2.5 },
};
/** A big celebration adds two bursts from the sides of the screen. */
export const SIDE_BURST_COUNT = 40;

export const GRAVITY = 900;
/** Air drag: the share of speed kept after one second. */
const DRAG_PER_SECOND = 0.35;

export interface BurstOptions {
  origin: { x: number; y: number };
  /** The direction in radians (-π/2 is straight up) and the width of the cone. */
  angle: number;
  spread: number;
  count: number;
  life: number;
  colors: readonly string[];
  random: () => number;
}

/** One burst: particles leave `origin` inside a cone, at different speeds. */
export function createBurst({
  origin,
  angle,
  spread,
  count,
  life,
  colors,
  random,
}: BurstOptions): Particle[] {
  const palette = colors.length > 0 ? colors : ['currentColor'];
  return Array.from({ length: count }, () => {
    const direction = angle + (random() - 0.5) * spread;
    const speed = 350 + random() * 450;
    return {
      x: origin.x,
      y: origin.y,
      vx: Math.cos(direction) * speed,
      vy: Math.sin(direction) * speed,
      rotation: random() * Math.PI * 2,
      spin: (random() - 0.5) * 14,
      size: 6 + random() * 6,
      color: palette[Math.floor(random() * palette.length)] ?? 'currentColor',
      age: 0,
      life: life * (0.7 + random() * 0.3),
    };
  });
}

export interface CelebrationOptions {
  origin: { x: number; y: number };
  intensity: Intensity;
  viewport: { width: number; height: number };
  colors: readonly string[];
  random: () => number;
}

/** Everything a call to `celebrate` launches. */
export function createCelebration({
  origin,
  intensity,
  viewport,
  colors,
  random,
}: CelebrationOptions): Particle[] {
  const { count, life } = INTENSITY[intensity];
  const up = -Math.PI / 2;
  const particles = createBurst({
    origin,
    angle: up,
    spread: Math.PI * 0.9,
    count,
    life,
    colors,
    random,
  });
  if (intensity === 'big') {
    const y = viewport.height * 0.75;
    const side = { count: SIDE_BURST_COUNT, life, colors, random, spread: Math.PI / 4 };
    particles.push(
      ...createBurst({ ...side, origin: { x: 0, y }, angle: up + Math.PI / 4 }),
      ...createBurst({ ...side, origin: { x: viewport.width, y }, angle: up - Math.PI / 4 }),
    );
  }
  return particles;
}

/** Moves every particle by `dt` seconds and drops the ones that have lived long enough. */
export function stepParticles(particles: readonly Particle[], dt: number): Particle[] {
  const keep = DRAG_PER_SECOND ** dt;
  const next: Particle[] = [];
  for (const p of particles) {
    const age = p.age + dt;
    if (age >= p.life) continue;
    const vx = p.vx * keep;
    const vy = p.vy * keep + GRAVITY * dt;
    next.push({
      ...p,
      x: p.x + vx * dt,
      y: p.y + vy * dt,
      vx,
      vy,
      rotation: p.rotation + p.spin * dt,
      age,
    });
  }
  return next;
}

/** 1 while young, then fading to 0 over the last third of the life. */
export function particleAlpha(p: Pick<Particle, 'age' | 'life'>): number {
  const left = 1 - p.age / p.life;
  return Math.min(1, Math.max(0, left * 3));
}
