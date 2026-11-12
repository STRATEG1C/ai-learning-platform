import { describe, expect, it } from 'vitest';
import {
  createBurst,
  createCelebration,
  GRAVITY,
  INTENSITY,
  particleAlpha,
  SIDE_BURST_COUNT,
  stepParticles,
  type Particle,
} from './confettiPhysics';

/** A tiny seeded generator, so tests are repeatable. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}

const colors = ['#f00', '#0f0', '#00f'];
const viewport = { width: 800, height: 600 };
const origin = { x: 400, y: 300 };

const particle = (overrides: Partial<Particle> = {}): Particle => ({
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  rotation: 0,
  spin: 0,
  size: 8,
  color: '#fff',
  age: 0,
  life: 1,
  ...overrides,
});

describe('createCelebration', () => {
  it('launches about 40 particles for a small burst, living about 1.2 seconds', () => {
    const particles = createCelebration({
      origin,
      intensity: 'small',
      viewport,
      colors,
      random: seeded(1),
    });
    expect(particles).toHaveLength(INTENSITY.small.count);
    expect(particles).toHaveLength(40);
    for (const p of particles) {
      expect(p.life).toBeGreaterThan(1.2 * 0.7 - 1e-9);
      expect(p.life).toBeLessThanOrEqual(1.2);
      expect(p.x).toBe(400);
      expect(p.y).toBe(300);
    }
  });

  it('adds two side bursts to a big one, which live about 2.5 seconds', () => {
    const particles = createCelebration({
      origin,
      intensity: 'big',
      viewport,
      colors,
      random: seeded(2),
    });
    expect(particles).toHaveLength(140 + 2 * SIDE_BURST_COUNT);
    const fromLeft = particles.filter((p) => p.x === 0);
    const fromRight = particles.filter((p) => p.x === viewport.width);
    expect(fromLeft).toHaveLength(SIDE_BURST_COUNT);
    expect(fromRight).toHaveLength(SIDE_BURST_COUNT);
    // The side bursts fly inwards.
    expect(fromLeft.every((p) => p.vx > 0)).toBe(true);
    expect(fromRight.every((p) => p.vx < 0)).toBe(true);
    expect(Math.max(...particles.map((p) => p.life))).toBeLessThanOrEqual(2.5);
  });

  it('only uses the given colors, and is the same for the same random numbers', () => {
    const make = () =>
      createCelebration({ origin, intensity: 'big', viewport, colors, random: seeded(3) });
    expect(make()).toEqual(make());
    expect(make().every((p) => colors.includes(p.color))).toBe(true);
  });

  it('survives an empty palette', () => {
    const particles = createBurst({
      origin,
      angle: 0,
      spread: 1,
      count: 3,
      life: 1,
      colors: [],
      random: seeded(4),
    });
    expect(particles.every((p) => p.color.length > 0)).toBe(true);
  });
});

describe('stepParticles', () => {
  it('pulls particles down and moves them by their speed', () => {
    const [moved] = stepParticles([particle({ vx: 100, vy: 0 })], 0.1);
    expect(moved?.vy).toBeCloseTo(GRAVITY * 0.1, 6);
    expect(moved?.x).toBeGreaterThan(0);
    expect(moved?.y).toBeGreaterThan(0);
  });

  it('slows particles down with air drag', () => {
    const [moved] = stepParticles([particle({ vx: 500 })], 0.5);
    expect(moved?.vx).toBeLessThan(500);
    expect(moved?.vx).toBeGreaterThan(0);
  });

  it('turns particles by their spin and ages them', () => {
    const [moved] = stepParticles([particle({ spin: 4 })], 0.25);
    expect(moved?.rotation).toBeCloseTo(1, 6);
    expect(moved?.age).toBeCloseTo(0.25, 6);
  });

  it('removes particles that have lived long enough', () => {
    const list = [particle({ life: 0.5 }), particle({ life: 2 })];
    expect(stepParticles(list, 0.6)).toHaveLength(1);
    expect(stepParticles(stepParticles(list, 0.6), 2)).toEqual([]);
  });

  it('does not change its input', () => {
    const input = [particle({ vx: 10 })];
    stepParticles(input, 0.1);
    expect(input[0]).toEqual(particle({ vx: 10 }));
  });
});

describe('particleAlpha', () => {
  it('is fully visible while young and fades out at the end', () => {
    expect(particleAlpha({ age: 0, life: 1 })).toBe(1);
    expect(particleAlpha({ age: 0.5, life: 1 })).toBe(1);
    expect(particleAlpha({ age: 0.9, life: 1 })).toBeCloseTo(0.3, 6);
    expect(particleAlpha({ age: 1, life: 1 })).toBe(0);
  });
});
