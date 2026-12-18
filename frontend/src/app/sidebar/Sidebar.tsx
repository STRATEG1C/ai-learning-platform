import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { Suspense, useEffect, useRef, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { SilentErrorBoundary } from '@/components/SilentErrorBoundary';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { DESKTOP_QUERY } from '@/lib/breakpoints';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { CourseList } from './CourseList';
import { CourseToc } from './CourseToc';
import { DRAWER_ID, useDrawer } from './drawerStore';
import styles from './Sidebar.module.css';
import { useOpenCourse } from './useOpenCourse';
import { useVisibleTop } from './useVisibleTop';

/** A column from 1024px up, a drawer below. Only one is rendered, so no link appears twice. */
export function Sidebar() {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  return isDesktop ? <DesktopSidebar /> : <DrawerSidebar />;
}

function SidebarContent() {
  return (
    <SilentErrorBoundary>
      <Suspense fallback={null}>
        <SidebarNav />
      </Suspense>
    </SilentErrorBoundary>
  );
}

function SidebarNav() {
  const course = useOpenCourse();
  return course ? <CourseToc course={course} /> : <CourseList />;
}

function DesktopSidebar() {
  const { t } = useTranslation();
  const collapsed = useSettingsStore((state) => state.sidebarCollapsed);
  const setCollapsed = useSettingsStore((state) => state.setSidebarCollapsed);
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const stickyRef = useRef<HTMLDivElement>(null);
  useVisibleTop(stickyRef);
  return (
    <aside
      className={styles.sidebar}
      data-collapsed={collapsed || undefined}
      aria-label={t('sidebar.label')}
    >
      <div ref={stickyRef} className={styles.sticky} data-sidebar-scroll="">
        <div className={styles.toolbar}>
          <button
            type="button"
            className={styles.iconButton}
            aria-label={collapsed ? t('sidebar.expand') : t('sidebar.collapse')}
            aria-expanded={!collapsed}
            aria-controls="sidebar-content"
            onClick={() => setCollapsed(!collapsed)}
          >
            <Icon size={20} aria-hidden="true" />
          </button>
        </div>
        <div id="sidebar-content" className={styles.content} hidden={collapsed}>
          <SidebarContent />
        </div>
      </div>
    </aside>
  );
}

function DrawerSidebar() {
  const { t } = useTranslation();
  const { open, closeDrawer } = useDrawer();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) closeDrawer();
  }

  return (
    // The native dialog is the modal; the click handler only closes on a backdrop click.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/click-events-have-key-events
    <dialog
      ref={dialogRef}
      id={DRAWER_ID}
      className={styles.drawer}
      aria-label={t('sidebar.label')}
      onClose={closeDrawer}
      onClick={handleClick}
    >
      <div className={styles.drawerPanel} data-sidebar-scroll="">
        <div className={styles.toolbar}>
          <button
            type="button"
            className={styles.iconButton}
            aria-label={t('sidebar.close')}
            onClick={closeDrawer}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className={styles.content}>{open && <SidebarContent />}</div>
      </div>
    </dialog>
  );
}
