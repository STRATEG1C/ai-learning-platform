import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { useSettingsStore, type ViewSetting } from '@/features/settings/settingsStore';

function parseView(value: string | null): ViewSetting | null {
  return value === 'map' || value === 'list' ? value : null;
}

/**
 * The view to show: `?view=` if valid, else the saved preference, else `list`.
 * Switching updates the URL (without a new history entry) and saves the preference.
 */
export function useCourseView(): { view: ViewSetting; setView: (view: ViewSetting) => void } {
  const [searchParams, setSearchParams] = useSearchParams();
  const preferred = useSettingsStore((state) => state.preferredView);
  const setPreferred = useSettingsStore((state) => state.setPreferredView);

  const param = searchParams.get('view');
  const view = parseView(param) ?? parseView(preferred) ?? 'list';

  // A bad value in the URL is replaced with the view that is actually shown.
  useEffect(() => {
    if (param === null || parseView(param) !== null) return;
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.set('view', view);
        return next;
      },
      { replace: true },
    );
  }, [param, view, setSearchParams]);

  function setView(next: ViewSetting) {
    setSearchParams(
      (previous) => {
        const params = new URLSearchParams(previous);
        params.set('view', next);
        return params;
      },
      { replace: true },
    );
    setPreferred(next);
  }

  return { view, setView };
}
