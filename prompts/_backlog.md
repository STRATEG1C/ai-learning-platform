# Backlog from reviews

Items found in milestone reviews that haven't been scheduled yet. Each milestone prompt pulls the items marked for it.

| From      | Item                                                                                                                                                                                                                 | Planned for           |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| M2 review | Main bundle grew from 83 to 141 KB gzipped (zod + yaml). Within the 250 KB budget. Consider lazy-loading `yaml` (it's only needed when a lesson body is parsed) or `zod/mini`.                                       | M7                    |
| M2 review | Sample lesson 1.01 says "Python 3.12 or newer". Use the current stable Python version when writing real lessons.                                                                                                     | Lesson-writing prompt |
| M4 review | **Phone header is too tall:** at 375px it takes 4 rows (~205px): logo / nav / XP chip + language / theme. Make it one row: logo, XP chip, and a menu button that opens a panel with nav, language and theme.         | M5, part 0            |
| M4 review | `--color-locked` token is unused (nothing is locked any more). Replace it with `--color-muted-node` (spec §7.2), used by `new` map nodes in M6.                                                                      | M5, part 0            |
| M4 review | A saved quiz result (e.g. 3 of 3) still counts as perfect if a question is later added to that lesson's quiz. Consider storing the quiz size in the frontmatter index and treating a size mismatch as `in-progress`. | M7                    |
| M5 review | `Toc.tsx` has its own `matchMedia` code and `DESKTOP_QUERY`. Switch it to `useMediaQuery` and the shared breakpoints. | M7 |
| M5 review | The desktop header has only ~8–15px to spare at 768px. Re-check it when the profile page or new header items are added. | M7 |
| M5 review | `devPreview.*` strings are in the production locale bundle. Move them to a separate i18n namespace loaded only by the dev page. | M7 |
| M5 review | Horizontal overflow at phone widths happened twice and was only caught by manual screenshots. Add a Playwright smoke test that opens the main routes at 320px and 375px (with and without progress) and fails if `scrollWidth > innerWidth`. | M7 |
| M6 review | The "You are here" pin is ~50px tall, so a current lesson at the minimum `y = 160` puts the pin under the section banner on phones. Raise the minimum node y to 220 (spec §4.3.1 and §4.3.4, `mapBounds.ts`, `content:check`, auto layout). | M7 |
| M6 review | On phones a decoration (grass tuft) peeks out from under the first banner. Make the decoration keep-out area cover the banner's real pixel height. | M7 |
