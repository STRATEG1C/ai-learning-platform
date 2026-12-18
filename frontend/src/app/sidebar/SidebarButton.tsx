import { BookOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DESKTOP_QUERY } from '@/lib/breakpoints';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { DRAWER_ID, useDrawer } from './drawerStore';
import styles from './SidebarButton.module.css';

/** Opens the course drawer. Only below 1024px, where the sidebar isn't a column. */
export function SidebarButton() {
  const { t } = useTranslation();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const { open, openDrawer } = useDrawer();
  if (isDesktop) return null;
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={t('sidebar.open')}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={DRAWER_ID}
      onClick={openDrawer}
    >
      <BookOpen size={22} aria-hidden="true" />
    </button>
  );
}
