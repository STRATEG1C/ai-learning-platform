import { ArrowLeft, Castle, Lock, Map as MapIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation, useParams } from 'react-router';
import { useCatalog } from '@/data/hooks';
import type { Course, GroupIcon, LessonMeta } from '@/domain/types';
import { BIOME_ICONS } from '@/features/lesson/biomeIcons';
import { GROUP_ICONS } from '@/features/lesson/groupIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { useLessonLock, useLessonProgress } from '@/features/progress/hooks';
import { StatusIcon } from '@/features/progress/StatusIcon';
import styles from './SidebarNav.module.css';

/** The open course: back to all courses, its map, then its lessons under their group headings. */
export function CourseToc({ course }: { course: Course }) {
  const { t } = useTranslation();
  const { lang } = useParams();
  const { pathname } = useLocation();
  const { lessons } = useCatalog();
  const navRef = useRef<HTMLElement>(null);
  const Icon = BIOME_ICONS[course.biome];

  const own = lessons.filter((l) => l.courseId === course.id);
  const byId = new Map(own.map((l) => [l.id, l]));
  const regular = own.filter((l) => l.type !== 'boss');
  const boss = own.find((l) => l.type === 'boss');
  const groups =
    course.groups.length > 0
      ? course.groups.map((g) => ({
          ...g,
          lessons: g.lessonIds.flatMap((id) => byId.get(id) ?? []),
        }))
      : [{ id: 'all', title: null, icon: null, lessons: regular }];

  // Scrolls the sidebar only: scrollIntoView would also move the page.
  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    const box = nav?.closest<HTMLElement>('[data-sidebar-scroll]');
    if (!link || !box) return;
    const item = link.getBoundingClientRect();
    const view = box.getBoundingClientRect();
    if (item.top < view.top || item.bottom > view.bottom) {
      box.scrollTop += item.top - view.top - (view.height - item.height) / 2;
    }
  }, [pathname]);

  return (
    <nav
      ref={navRef}
      aria-labelledby="sidebar-course"
      className={styles.nav}
      style={biomeStyle(course.biome)}
    >
      <Link to={`/${lang}`} className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" />
        {t('sidebar.allCourses')}
      </Link>
      <h2 id="sidebar-course" className={styles.tocTitle}>
        <span className={styles.courseIcon} aria-hidden="true">
          <Icon size={18} />
        </span>
        <span>
          {course.number}. {course.title}
        </span>
      </h2>
      <NavLink end to={`/${lang}/${course.id}`} className={styles.item}>
        <MapIcon size={16} aria-hidden="true" className={styles.itemIcon} />
        <span className={styles.itemTitle}>{t('sidebar.map')}</span>
      </NavLink>
      {groups.map((group) => (
        <div key={group.id} className={styles.group}>
          {group.title && <GroupTitle title={group.title} icon={group.icon} />}
          <ol className={styles.list}>
            {group.lessons.map((lesson) => (
              <li key={lesson.id}>
                <LessonItem lesson={lesson} />
              </li>
            ))}
          </ol>
        </div>
      ))}
      {boss && (
        <ol className={styles.list}>
          <li>
            <LessonItem lesson={boss} />
          </li>
        </ol>
      )}
    </nav>
  );
}

function GroupTitle({ title, icon }: { title: string; icon: GroupIcon | null }) {
  const Icon = GROUP_ICONS[icon ?? 'book'];
  return (
    <h3 className={styles.groupTitle}>
      <span className={styles.groupIcon} aria-hidden="true">
        <Icon size={16} />
      </span>
      {title}
    </h3>
  );
}

/** A lesson in the table of contents: title, time and XP, and its status (or a lock). */
function LessonItem({ lesson }: { lesson: LessonMeta }) {
  const { t } = useTranslation();
  const { lang } = useParams();
  const { status } = useLessonProgress(lesson.id);
  const before = useLessonLock(lesson.id);
  const isBoss = lesson.type === 'boss';
  const body = (
    <>
      <span className={styles.itemText}>
        <span className={styles.itemTitle}>
          {isBoss && <Castle size={14} aria-hidden="true" className={styles.bossIcon} />}
          {lesson.title}
        </span>
        <span className={styles.itemFacts}>
          {lesson.optional && <span className={styles.optional}>{t('sidebar.optional')}</span>}
          {t('sidebar.facts', { minutes: lesson.durationMin, xp: lesson.xp })}
        </span>
      </span>
    </>
  );
  if (before) {
    return (
      <span
        className={styles.item}
        data-boss={isBoss || undefined}
        data-locked=""
        aria-disabled="true"
      >
        {body}
        <span className={styles.lock}>
          <Lock size={14} aria-hidden="true" />
          <VisuallyHidden>{t('status.locked')}</VisuallyHidden>
        </span>
      </span>
    );
  }
  return (
    <NavLink
      to={`/${lang}/${lesson.courseId}/${lesson.slug}`}
      className={styles.item}
      data-boss={isBoss || undefined}
    >
      {body}
      <StatusIcon status={status} />
    </NavLink>
  );
}
