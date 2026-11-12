import { useParams } from 'react-router';
import { PlaceholderPage } from '@/pages/PlaceholderPage';

export function LessonPage() {
  const { sectionId, lessonSlug } = useParams();
  return (
    <PlaceholderPage
      titleKey="pages.lesson.title"
      placeholderKey="pages.lesson.placeholder"
      values={{ sectionId, lessonSlug }}
    />
  );
}
