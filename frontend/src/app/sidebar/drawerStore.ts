import { useLocation } from 'react-router';
import { create } from 'zustand';

const useDrawerStore = create<{ openAt: string | null; setOpenAt(key: string | null): void }>()(
  (set) => ({ openAt: null, setOpenAt: (openAt) => set({ openAt }) }),
);

export const DRAWER_ID = 'sidebar-drawer';

/** The phone and tablet drawer is open for one location only, so navigating closes it. */
export function useDrawer() {
  const { key } = useLocation();
  const openAt = useDrawerStore((state) => state.openAt);
  const setOpenAt = useDrawerStore((state) => state.setOpenAt);
  return {
    open: openAt === key,
    openDrawer: () => setOpenAt(key),
    closeDrawer: () => setOpenAt(null),
  };
}
