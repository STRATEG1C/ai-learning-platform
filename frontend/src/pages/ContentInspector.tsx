import { Link } from 'react-router';
import { useContentLocale, useCourse } from '@/data/hooks';
import { useDevTranslation } from '@/i18n/devStrings';
import styles from './ContentPages.module.css';

/** Development-only list of every section and lesson, to check the content layer by eye. */
export function ContentInspector() {
  const { t, ready } = useDevTranslation();
  const locale = useContentLocale();
  const course = useCourse();
  if (!ready) return null;

  return (
    <section aria-labelledby="content-inspector-title">
      <h2 id="content-inspector-title">{t('inspector')}</h2>
      {course.sections.map((section) => (
        <div key={section.id}>
          <h3>
            <Link className={styles.link} to={`/${locale}/${section.id}`}>
              {section.number}. {section.title}
            </Link>
            {section.isFallback && (
              <span className={styles.badge}>{t('content.fallbackBadge')}</span>
            )}
          </h3>
          <ul>
            {course.lessons
              .filter((lesson) => lesson.sectionId === section.id)
              .map((lesson) => (
                <li key={lesson.id}>
                  <Link className={styles.link} to={`/${locale}/${section.id}/${lesson.slug}`}>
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
