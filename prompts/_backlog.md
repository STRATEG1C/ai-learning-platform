# Backlog from reviews

Items found in milestone reviews that haven't been scheduled yet. Each milestone prompt pulls the items marked for it.

| From      | Item                                                                                                                                                                                                                 | Planned for           |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| M2 review | Main bundle grew from 83 to 141 KB gzipped (zod + yaml). Within the 250 KB budget. Consider lazy-loading `yaml` (it's only needed when a lesson body is parsed) or `zod/mini`.                                       | M7                    |
| M2 review | Sample lesson 1.01 says "Python 3.12 or newer". Use the current stable Python version when writing real lessons.                                                                                                     | Lesson-writing prompt |
| M4 review | **Phone header is too tall:** at 375px it takes 4 rows (~205px): logo / nav / XP chip + language / theme. Make it one row: logo, XP chip, and a menu button that opens a panel with nav, language and theme.         | M5, part 0            |
| M4 review | `--color-locked` token is unused (nothing is locked any more). Replace it with `--color-muted-node` (spec §7.2), used by `new` map nodes in M6.                                                                      | M5, part 0            |
| M4 review | A saved quiz result (e.g. 3 of 3) still counts as perfect if a question is later added to that lesson's quiz. Consider storing the quiz size in the frontmatter index and treating a size mismatch as `in-progress`. | M7                    |
