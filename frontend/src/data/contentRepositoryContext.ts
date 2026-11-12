import { createContext, useContext } from 'react';
import type { ContentRepository } from './contentRepository';

export const ContentRepositoryContext = createContext<ContentRepository | null>(null);

export function useContentRepository(): ContentRepository {
  const repository = useContext(ContentRepositoryContext);
  if (!repository) throw new Error('useContentRepository needs a ContentRepositoryProvider');
  return repository;
}
