import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { clampView, fitView, reveal, zoomAt, type Size, type View } from './geometry/view';
import type { Bounds } from './geometry/worldGeometry';

/** A drag shorter than this is still a click. */
const DRAG_THRESHOLD = 6;
const BUTTON_ZOOM = 1.4;
const REVEAL_MARGIN = 80;

/**
 * Pan and zoom for the world map: drag, wheel (around the cursor), two-finger pinch, and the
 * `zoomIn` / `zoomOut` / `fit` actions for buttons and keys. The first view fits `bounds`.
 */
export function usePanZoom(stageRef: RefObject<HTMLElement | null>, bounds: Bounds) {
  const [state, setState] = useState<{ view: View; size: Size } | null>(null);
  const dragged = useRef(false);

  const apply = useCallback(
    (next: (current: View, size: Size) => View) =>
      setState((current) =>
        current
          ? { ...current, view: clampView(next(current.view, current.size), bounds, current.size) }
          : current,
      ),
    [bounds],
  );

  // Track the stage size; the first size (and every resize) fits the whole land again.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => {
      const next = { width: stage.clientWidth, height: stage.clientHeight };
      if (next.width === 0 || next.height === 0) return;
      setState({ size: next, view: fitView(bounds, next) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [stageRef, bounds]);

  // Wheel zoom needs a non-passive listener to stop the page from scrolling.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = stage.getBoundingClientRect();
      const factor = Math.exp(-event.deltaY * 0.0015);
      apply((v) => zoomAt(v, factor, event.clientX - rect.left, event.clientY - rect.top));
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [stageRef, apply]);

  // Pointer drag and pinch. Clicks after a drag are swallowed so a zone isn't opened by mistake.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const pointers = new Map<number, { x: number; y: number }>();
    let start: { x: number; y: number } | null = null;

    const local = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      pointers.set(event.pointerId, local(event));
      if (pointers.size === 1) {
        start = local(event);
        dragged.current = false;
      }
    };
    const onMove = (event: PointerEvent) => {
      const previous = pointers.get(event.pointerId);
      if (!previous) return;
      const point = local(event);
      if (pointers.size === 1) {
        if (start && Math.hypot(point.x - start.x, point.y - start.y) > DRAG_THRESHOLD) {
          if (!dragged.current) stage.setPointerCapture(event.pointerId);
          dragged.current = true;
        }
        if (dragged.current) {
          apply((v) => ({ ...v, x: v.x + point.x - previous.x, y: v.y + point.y - previous.y }));
        }
      } else if (pointers.size === 2) {
        const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1];
        if (other) {
          const before = Math.hypot(previous.x - other.x, previous.y - other.y);
          const after = Math.hypot(point.x - other.x, point.y - other.y);
          if (before > 0) {
            dragged.current = true;
            apply((v) =>
              zoomAt(v, after / before, (point.x + other.x) / 2, (point.y + other.y) / 2),
            );
          }
        }
      }
      pointers.set(event.pointerId, point);
    };
    const onUp = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
      if (pointers.size === 0) start = null;
    };
    const onClick = (event: MouseEvent) => {
      if (!dragged.current) return;
      event.preventDefault();
      event.stopPropagation();
      dragged.current = false;
    };
    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    stage.addEventListener('click', onClick, true);
    return () => {
      stage.removeEventListener('pointerdown', onDown);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerup', onUp);
      stage.removeEventListener('pointercancel', onUp);
      stage.removeEventListener('click', onClick, true);
    };
  }, [stageRef, apply]);

  const zoomBy = useCallback(
    (factor: number) => apply((v, s) => zoomAt(v, factor, s.width / 2, s.height / 2)),
    [apply],
  );

  return {
    view: state?.view ?? null,
    zoomIn: useCallback(() => zoomBy(BUTTON_ZOOM), [zoomBy]),
    zoomOut: useCallback(() => zoomBy(1 / BUTTON_ZOOM), [zoomBy]),
    fit: useCallback(() => apply((_, s) => fitView(bounds, s)), [apply, bounds]),
    /** Brings a world point (a focused zone) into view. */
    reveal: useCallback(
      (wx: number, wy: number) => apply((v, s) => reveal(v, wx, wy, s, REVEAL_MARGIN)),
      [apply],
    ),
  };
}
