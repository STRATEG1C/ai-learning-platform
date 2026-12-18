import { Link } from 'react-router';
import { useContentLocale, useCatalog } from '@/data/hooks';
import { useDevTranslation } from '@/i18n/devStrings';
import styles from './ContentPages.module.css';

/** Development-only list of every course and lesson, to check the content layer by eye. */
export function ContentInspector() {
  const { t, ready } = useDevTranslation();
  const locale = useContentLocale();
  const catalog = useCatalog();
  if (!ready) return null;

  return (
    <section aria-labelledby="content-inspector-title">
      <h2 id="content-inspector-title">{t('inspector')}</h2>
      {catalog.courses.map((course) => (
        <div key={course.id}>
          <h3>
            <Link className={styles.link} to={`/${locale}/${course.id}`}>
              {course.number}. {course.title}
            </Link>
            {course.isFallback && (
              <span className={styles.badge}>{t('content.fallbackBadge')}</span>
            )}
          </h3>
          <ul>
            {catalog.lessons
              .filter((lesson) => lesson.courseId === course.id)
              .map((lesson) => (
                <li key={lesson.id}>
                  <Link className={styles.link} to={`/${locale}/${course.id}/${lesson.slug}`}>
                    {lesson.id} · {lesson.title}
                  </Link>
                  {lesson.status === 'draft' && (
                    <span className={styles.badge}>{t('content.draftBadge')}</span>
                  )}
                  {lesson.isFallback && (
                    <span className={styles.badge}>{t('content.fallbackBadge')}</span>
                  )}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
