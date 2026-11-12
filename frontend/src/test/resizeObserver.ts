/** A ResizeObserver for jsdom, which has no layout. Every element is `observedWidth` wide. */
let observedWidth = 880;
const observers = new Set<MockResizeObserver>();

class MockResizeObserver {
  private readonly targets = new Set<Element>();

  constructor(private readonly callback: ResizeObserverCallback) {
    observers.add(this);
  }

  observe(target: Element): void {
    this.targets.add(target);
    this.report([target]);
  }

  unobserve(target: Element): void {
    this.targets.delete(target);
  }

  disconnect(): void {
    this.targets.clear();
    observers.delete(this);
  }

  report(only: Element[] = [...this.targets]): void {
    const entries = only.map(
      (target) =>
        ({
          target,
          contentRect: {
            width: observedWidth,
            height: 0,
            top: 0,
            left: 0,
            right: observedWidth,
            bottom: 0,
            x: 0,
            y: 0,
          },
        }) as unknown as ResizeObserverEntry,
    );
    if (entries.length > 0) this.callback(entries, this as unknown as ResizeObserver);
  }
}

export function installResizeObserver(): void {
  globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
}

/** Sets the width every observed element reports and tells the observers. Wrap in `act()`. */
export function setObservedWidth(width: number): void {
  observedWidth = width;
  for (const observer of observers) observer.report();
}

export function resetObservedWidth(): void {
  observedWidth = 880;
}
