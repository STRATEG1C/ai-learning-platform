import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { setViewportWidth } from '@/test/matchMedia';
import { useMediaQuery } from './useMediaQuery';

describe('useMediaQuery', () => {
  it('returns whether the query matches', () => {
    setViewportWidth(1000);
    expect(renderHook(() => useMediaQuery('(min-width: 768px)')).result.current).toBe(true);
    setViewportWidth(500);
    expect(renderHook(() => useMediaQuery('(min-width: 768px)')).result.current).toBe(false);
  });

  it('updates when the match changes', () => {
    setViewportWidth(500);
    const { result } = renderHook(() => useMediaQuery('(min-width: 768px)'));
    expect(result.current).toBe(false);
    act(() => setViewportWidth(900));
    expect(result.current).toBe(true);
    act(() => setViewportWidth(300));
    expect(result.current).toBe(false);
  });

  it('stops listening after unmount', () => {
    const { unmount, result } = renderHook(() => useMediaQuery('(min-width: 768px)'));
    unmount();
    act(() => setViewportWidth(100));
    expect(result.current).toBe(true);
  });
});
