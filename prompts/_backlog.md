# Backlog from reviews

Items found in milestone reviews that haven't been scheduled yet. Each milestone prompt pulls the items marked for it.

| From | Item | Planned for |
|---|---|---|
| M2 review | `content:check` warning: every question in a quiz uses the same `answer` index (spec §8) | M3, part 0 |
| M2 review | Sample quizzes: 15 of 18 answers are index 1. Rebalance them so answers are spread across positions (keep `uk.md` for 1.01 in sync). | M3, part 0 |
| M2 review | Quiz options are shown shuffled, with the order fixed for one attempt (spec §4.5) | M3 |
| M2 review | Main bundle grew from 83 to 141 KB gzipped (zod + yaml). Within the 250 KB budget. Consider lazy-loading `yaml` (it's only needed when a lesson body is parsed) or `zod/mini`. | M7 |
| M2 review | `cachedPromise` keeps rejected promises forever. Fine for local files; with the Phase 2 API, failed requests must be removable from the cache so they can be retried. | Phase 2 |
| M2 review | Sample lesson 1.01 says "Python 3.12 or newer". Use the current stable Python version when writing real lessons. | Lesson-writing prompt |
