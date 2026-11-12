import { useEffect, type ReactNode } from 'react';
import '@/i18n';
import { appContentRepository } from '@/data/appContentRepository';
import type { ContentRepository } from '@/data/contentRepository';
import { ContentRepositoryProvider } from '@/data/ContentRepositoryProvider';
import { startStorageSync } from '@/features/progress/storageSync';
import { useApplyTheme } from '@/features/settings/useApplyTheme';

interface AppProvidersProps {
  children: ReactNode;
  /** Tests pass a fixture repository. */
  contentRepository?: ContentRepository;
}

export function AppProviders({
  children,
  contentRepository = appContentRepository,
}: AppProvidersProps) {
  useApplyTheme();
  useEffect(() => startStorageSync(), []);
  return (
    <ContentRepositoryProvider repository={contentRepository}>{children}</ContentRepositoryProvider>
  );
}
