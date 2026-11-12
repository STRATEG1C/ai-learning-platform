import { useCallback, useEffect, useState } from 'react';

export interface NodePopover {
  /** The lesson whose tooltip or card is open, if any. */
  activeId: string | null;
  /** Mouse: pointer entered or left a node. */
  hover(id: string, over: boolean): void;
  /** Keyboard: a node got or lost focus. */
  focus(id: string, focused: boolean): void;
  /** Touch: a tap on a node opens its card, or closes it if it is already open. */
  toggle(id: string): void;
  close(): void;
}

/**
 * Which node shows its tooltip (mouse) or card (touch). Only one is open at a time.
 * Escape closes it. On touch, a tap outside closes it and Escape moves focus back to the node.
 */
export function useNodePopover(
  touch: boolean,
  focusNode: (id: string) => void,
  isInside: (target: EventTarget | null) => boolean,
): NodePopover {
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const activeId = touch ? openId : (hoverId ?? focusId);

  // Another kind of device (e.g. a screen that is now docked): start clean.
  const [previousTouch, setPreviousTouch] = useState(touch);
  if (previousTouch !== touch) {
    setPreviousTouch(touch);
    setHoverId(null);
    setFocusId(null);
    setOpenId(null);
  }

  const close = useCallback(() => {
    setHoverId(null);
    setFocusId(null);
    setOpenId(null);
  }, []);

  useEffect(() => {
    if (activeId === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      close();
      if (touch) focusNode(activeId);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (touch && !isInside(event.target)) close();
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [activeId, touch, close, focusNode, isInside]);

  const hover = useCallback((id: string, over: boolean) => {
    setHoverId((current) => (over ? id : current === id ? null : current));
  }, []);
  const focus = useCallback((id: string, focused: boolean) => {
    setFocusId((current) => (focused ? id : current === id ? null : current));
  }, []);
  const toggle = useCallback((id: string) => {
    setOpenId((current) => (current === id ? null : id));
  }, []);

  return { activeId, hover, focus, toggle, close };
}
