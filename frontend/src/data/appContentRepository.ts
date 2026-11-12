import { contentSources } from './contentSources';
import { createLocalContentRepository } from './localContentRepository';

/** The repository the real app uses (Phase 1: local files). */
export const appContentRepository = createLocalContentRepository(contentSources);
