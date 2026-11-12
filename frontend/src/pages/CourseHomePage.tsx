import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { TokenPreview } from '@/pages/TokenPreview';

export function CourseHomePage() {
  return (
    <PlaceholderPage titleKey="pages.home.title" placeholderKey="pages.home.placeholder">
      {import.meta.env.DEV && <TokenPreview />}
    </PlaceholderPage>
  );
}
