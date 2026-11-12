import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { celebrate, originOf } from './confetti';

const reduced = vi.hoisted(() => ({ value: false }));
vi.mock('@/features/lesson/motion', () => ({ prefersReducedMotion: () => reduced.value }));

let frames: Array<(time: number) => void> = [];
const context = {
  setTransform: vi.fn(),
  clearRect: vi.fn(),
  scale: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  translate: vi.fn(),
  rotate: vi.fn(),
  fillRect: vi.fn(),
  fillStyle: '',
  globalAlpha: 1,
};

/** Runs the queued animation frames, `ms` apart, until `count` frames have run or none are left. */
function runFrames(count: number, ms = 16) {
  let time = 0;
  for (let i = 0; i < count; i += 1) {
    const queued = frames;
    frames = [];
    if (queued.length === 0) return;
    time += ms;
    for (const frame of queued) frame(time);
  }
}

beforeEach(() => {
  reduced.value = false;
  frames = [];
  vi.stubGlobal('requestAnimationFrame', (callback: (time: number) => void) => {
    frames.push(callback);
    return frames.length;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    frames = [];
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(performance, 'now').mockReturnValue(0);
  Object.defineProperty(document, 'hidden', { configurable: true, value: false });
});

afterEach(() => {
  // Let any running celebration finish so the next test starts without a canvas.
  runFrames(1000, 100);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const canvases = () => document.querySelectorAll('canvas');

describe('celebrate', () => {
  it('draws on one fixed canvas that is hidden from assistive technology', () => {
    celebrate({ origin: { x: 100, y: 100 }, intensity: 'small' });
    expect(canvases()).toHaveLength(1);
    expect(canvases()[0]).toHaveAttribute('aria-hidden', 'true');
    runFrames(2);
    expect(context.fillRect).toHaveBeenCalled();
  });

  it('shares the canvas between overlapping calls, and removes it when the last particle is gone', () => {
    celebrate({ origin: { x: 100, y: 100 }, intensity: 'small' });
    celebrate({ origin: { x: 300, y: 100 }, intensity: 'big' });
    expect(canvases()).toHaveLength(1);
    runFrames(1000, 100);
    expect(canvases()).toHaveLength(0);
    expect(frames).toHaveLength(0);
  });

  it('does nothing with reduced motion', () => {
    reduced.value = true;
    celebrate({ origin: { x: 100, y: 100 }, intensity: 'big' });
    expect(canvases()).toHaveLength(0);
    expect(frames).toHaveLength(0);
  });

  it('does nothing in a hidden tab, and stops cleanly when the tab gets hidden', () => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    celebrate({ origin: { x: 100, y: 100 }, intensity: 'small' });
    expect(canvases()).toHaveLength(0);

    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    celebrate({ origin: { x: 100, y: 100 }, intensity: 'small' });
    expect(canvases()).toHaveLength(1);
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(canvases()).toHaveLength(0);
    expect(frames).toHaveLength(0);
  });
});

describe('originOf', () => {
  it('is the center of the element', () => {
    const element = document.createElement('div');
    element.getBoundingClientRect = () =>
      ({ left: 10, top: 20, width: 100, height: 40 }) as DOMRect;
    expect(originOf(element)).toEqual({ x: 60, y: 40 });
  });

  it('is the center of the screen without an element', () => {
    expect(originOf(null)).toEqual({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  });
});
