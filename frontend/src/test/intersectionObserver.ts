/**
 * An IntersectionObserver for jsdom. It never reports anything by itself: tests call
 * `setIntersection(element, ...)` to say whether (and where) an observed element is on screen.
 */
const observers = new Set<MockIntersectionObserver>();

class MockIntersectionObserver {
  private readonly targets = new Set<Element>();

  constructor(private readonly callback: IntersectionObserverCallback) {
    observers.add(this);
  }

  observe(target: Element): void {
    this.targets.add(target);
  }

  unobserve(target: Element): void {
    this.targets.delete(target);
  }

  disconnect(): void {
    this.targets.clear();
    observers.delete(this);
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  has(target: Element): boolean {
    return this.targets.has(target);
  }

  fire(entry: IntersectionObserverEntry): void {
    this.callback([entry], this as unknown as IntersectionObserver);
  }
}

export function installIntersectionObserver(): void {
  globalThis.IntersectionObserver =
    MockIntersectionObserver as unknown as typeof IntersectionObserver;
}

/** Reports to every observer of `target`. `top` is its distance from the viewport's top edge. */
export function setIntersection(
  target: Element,
  { isIntersecting, top = 0 }: { isIntersecting: boolean; top?: number },
): void {
  for (const observer of observers) {
    if (!observer.has(target)) continue;
    observer.fire({
      target,
      isIntersecting,
      intersectionRatio: isIntersecting ? 1 : 0,
      boundingClientRect: {
        top,
        bottom: top + 52,
        left: 0,
        right: 52,
        width: 52,
        height: 52,
        x: 0,
        y: top,
      } as DOMRectReadOnly,
      intersectionRect: {} as DOMRectReadOnly,
      rootBounds: null,
      time: 0,
    });
  }
}
