import type { ReactNode } from 'react';
import type { ContentRepository } from '@/data/contentRepository';
import { ContentRepositoryContext } from '@/data/contentRepositoryContext';

export function ContentRepositoryProvider({
  repository,
  children,
}: {
  repository: ContentRepository;
  children: ReactNode;
}) {
  return (
    <ContentRepositoryContext.Provider value={repository}>
      {children}
    </ContentRepositoryContext.Provider>
  );
}
