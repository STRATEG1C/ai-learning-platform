import { useParams } from 'react-router';
import { PlaceholderPage } from '@/pages/PlaceholderPage';

export function SectionPage() {
  const { sectionId } = useParams();
  return (
    <PlaceholderPage
      titleKey="pages.section.title"
      placeholderKey="pages.section.placeholder"
      values={{ sectionId }}
    />
  );
}
