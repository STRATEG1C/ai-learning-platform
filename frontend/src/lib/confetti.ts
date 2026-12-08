import { prefersReducedMotion } from '@/features/lesson/motion';
import styles from './confetti.module.css';
import {
  createCelebration,
  particleAlpha,
  stepParticles,
  type Intensity,
  type Particle,
} from './confettiPhysics';

/** Token names the colors come from. Canvas can't use `var()`, so they are read once per call. */
const COLOR_TOKENS = [
  '--color-accent',
  '--color-success',
  '--color-warning',
  '--biome-forge-accent',
  '--biome-sky-accent',
  '--biome-castle-accent',
  '--biome-mines-accent',
  '--biome-forest-accent',
];
/** The longest frame we simulate in one step (a slow tab shouldn't make particles jump). */
const MAX_DT = 0.05;

interface Stage {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  particles: Particle[];
  last: number;
  frame: number;
}

let stage: Stage | null = null;

function readColors(): string[] {
  const style = getComputedStyle(document.documentElement);
  return COLOR_TOKENS.map((name) => style.getPropertyValue(name).trim()).filter(Boolean);
}

function resize(canvas: HTMLCanvasElement) {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
}

function teardown() {
  if (!stage) return;
  cancelAnimationFrame(stage.frame);
  stage.canvas.remove();
  window.removeEventListener('resize', onResize);
  document.removeEventListener('visibilitychange', onVisibility);
  stage = null;
}

function onResize() {
  if (stage) resize(stage.canvas);
}

/** A hidden tab doesn't run animation frames: drop everything instead of resuming later. */
function onVisibility() {
  if (document.hidden) teardown();
}

function draw(current: Stage) {
  const { canvas, context, particles } = current;
  const ratio = window.devicePixelRatio || 1;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.scale(ratio, ratio);
  for (const p of particles) {
    context.save();
    context.globalAlpha = particleAlpha(p);
    context.translate(p.x, p.y);
    context.rotate(p.rotation);
    context.fillStyle = p.color;
    context.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    context.restore();
  }
}

function tick(time: number) {
  if (!stage) return;
  const dt = Math.min((time - stage.last) / 1000, MAX_DT);
  stage.last = time;
  stage.particles = stepParticles(stage.particles, dt);
  if (stage.particles.length === 0) {
    teardown();
    return;
  }
  draw(stage);
  stage.frame = requestAnimationFrame(tick);
}

function createStage(): Stage | null {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return null;
  canvas.className = styles.canvas ?? '';
  canvas.setAttribute('aria-hidden', 'true');
  resize(canvas);
  document.body.append(canvas);
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibility);
  return { canvas, context, particles: [], last: performance.now(), frame: 0 };
}

export interface CelebrateOptions {
  /** Where the burst starts, in viewport pixels. */
  origin: { x: number; y: number };
  intensity: Intensity;
}

/**
 * A short burst of confetti (spec §7.4). Does nothing with reduced motion or in a hidden tab.
 * Calls can overlap: they share one canvas, which is removed when the last particle is gone.
 */
export function celebrate({ origin, intensity }: CelebrateOptions): void {
  if (prefersReducedMotion() || document.hidden) return;
  const particles = createCelebration({
    origin,
    intensity,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    colors: readColors(),
    random: Math.random,
  });
  if (!stage) {
    stage = createStage();
    if (!stage) return;
    stage.frame = requestAnimationFrame(tick);
  }
  stage.particles.push(...particles);
}

/** The center of an element in viewport pixels, or the center of the screen without one. */
export function originOf(element: Element | null | undefined): { x: number; y: number } {
  if (!element) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}
