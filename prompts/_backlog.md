# Backlog from reviews

Items found in milestone reviews that haven't been scheduled yet. Each milestone prompt pulls the items marked for it.

| From      | Item                                                                                                                                                                                                                 | Planned for           |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| M2 review | Sample lesson 1.01 says "Python 3.12 or newer". Use the current stable Python version when writing real lessons.                                                                                                     | Lesson-writing prompt |
| M4 review | **Phone header is too tall:** at 375px it takes 4 rows (~205px): logo / nav / XP chip + language / theme. Make it one row: logo, XP chip, and a menu button that opens a panel with nav, language and theme.         | M5, part 0            |
| M4 review | `--color-locked` token is unused (nothing is locked any more). Replace it with `--color-muted-node` (spec §7.2), used by `new` map nodes in M6.                                                                      | M5, part 0            |
| M7.1 review | Lighthouse mobile performance on the lesson page is 85 (home page: 100). LCP ~3.9s comes from the startup chain: eager JS → lesson route chunk → lesson data, each a throttled round trip. Consider `<link rel="modulepreload">` for the lesson chunk and preloading the course index. | Deployment |
| M7.2 review | The lesson content panel has an empty band (~60px) above the first `## 🎯 Goal` heading: panel padding plus the first h2's top margin and divider. Remove the top margin of the first heading in the article. | Next frontend change |
