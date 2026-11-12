# M7: Profile, celebrations, and the final quality pass

You are a senior frontend engineer finishing Phase 1 of **Python Journey**. M1–M6 are done and committed in `frontend/`: the app shell, content layer, lesson page with quiz, progress / XP / settings, course home with list view, and the world map. This is the **last frontend milestone**. After it, the app must be complete, polished and protected by automated checks.

## Before you start

1. Read `prompts/_rules.md` and follow it. **New:** `npm run e2e` is now one of the required finishing commands.
2. Read `technical-spec.md`. **This milestone covers §4.7, §7.4 and §10, plus every spec change listed below.** These sections were updated recently:
   - §4.3.1 and §4.3.4: the minimum node `y` is now **220**
   - §4.6: the new **"Quiz size changes"** rule
   - §4.7: the profile page in detail
   - §7.4: the confetti triggers
   - §10: the end-to-end tests
3. Read `prompts/_backlog.md`. **Every row marked M7 is part of this milestone.** When you finish, remove those rows from the backlog file. This milestone is the one exception to "don't touch `prompts/`": you may edit `_backlog.md` (and only that file).
4. Look at the existing code before you change it: `src/pages/ProfilePage.tsx`, `NotFoundPage.tsx`, `src/features/progress/` (hooks, `XpChip`), `src/features/lesson/quiz/`, `src/features/lesson/Toc.tsx`, `src/data/` (`frontmatter.ts`, `quiz.ts`, `localContentRepository.ts`, `contentSources.ts`), `vite/frontmatterPlugin.ts`, `src/features/map/geometry/` and `src/domain/mapBounds.ts`, `src/i18n/`, `src/pages/DevPage.tsx`.

**Allowed new dev dependencies** (exact pinned versions): `@playwright/test`, `@axe-core/playwright`. Nothing else.

Work in the order below. Run the unit tests after each part.

---

## Part A: Backlog fixes

### A1. Map: minimum node y = 220
Change the lower bound from 160 to 220 everywhere:
- `mapBounds.ts`
- the auto layout
- the clamping
- the `content:check` warning

Update the tests. Check that the sample content still has 0 warnings, and move nodes if needed.

### A2. Map: decorations under the banner
On phones, a decoration peeks out from under the first section banner. Make the decoration keep-out area cover the banner's **real pixel height** at the current width: measure it, or compute it from the same values the banner CSS uses. Prefer a computed value, so the geometry stays pure and testable. Add a test.

### A3. `Toc.tsx` → `useMediaQuery`
Replace its own `matchMedia` code and `DESKTOP_QUERY` with `useMediaQuery` and the shared breakpoint from `src/lib/breakpoints.ts`. The behavior must not change, and the existing `Toc` tests must pass.

### A4. Dev-only strings out of the production bundle
Move every `devPreview.*` key (and any other key used only by `/dev` or the settings developer tools) to a separate i18n namespace, `dev`:
- `src/locales/<locale>/dev.json`
- loaded **only** by the dev page and the developer tools, with a dynamic `import()` + `i18n.addResourceBundle`

Then check the production build: `grep` the `dist/` JS for one of the moved strings (e.g. "Design token preview"). It must not be found. Report the command and its result.

### A5. Quiz size changes (spec §4.6)
1. **Build time:** extend `vite/frontmatterPlugin.ts` so the `?frontmatter` result for a **lesson** file also contains `quizSize` (the number of questions in its quiz block; `0` for boss levels). Compute it with `extractQuizBlocks` + `parseQuiz`. A parse error throws with the file path, as frontmatter errors do.
2. **Types:** add `quizSize: number` to `LessonMeta`. Fill it in the repository from the **English** file (`content:check` already guarantees that translations have the same question count). Update the test fixtures.
3. **Domain:** in `lessonStatus`, a regular lesson whose saved `total` ≠ `lesson.quizSize` is `in-progress`, never `completed`. Add a `quizChanged(lesson, progress): boolean` helper. `lessonXp` is unchanged.
4. **UI:**
   - When `quizChanged` is true, the completion card shows "This quiz has changed since your last attempt. Take it again to complete the lesson."
   - The quiz results card shows nothing extra, because a new attempt always has the right `total`.
5. **Tests:** domain tests for the changed status; a completion-card test.

### A6. Bundle: `yaml` out of the main chunk
`yaml` is in the main bundle because `frontmatter.ts` (used by `getLesson` / `getSectionIntro` to strip frontmatter) and `quiz.ts` import it.
- At **runtime**, the frontmatter is already parsed at build time by the plugin. So the repository only needs to **strip** it from the body. Add a `stripFrontmatter(source)` helper that doesn't parse YAML (it finds the closing `---` line; it handles BOM and CRLF like `parseFrontmatter` does). Use it in the repository. `parseFrontmatter` stays for the plugin and `content:check`.
- `parseQuiz` is only used by the quiz component (lesson chunk) and `content:check`. Make sure nothing in the main chunk imports `quiz.ts` or `yaml`.
- Consider `zod/mini` for the runtime schemas **only** if it saves at least 10 KB gzipped and keeps the code clear. Otherwise leave zod as it is, and say why in the report.
- **Report** the main bundle size before and after (gzipped), and confirm with a grep of `dist/assets/index-*.js` that the `yaml` library isn't there. The lesson page must still render and the quiz must still work.

### A7. Desktop header at 768px
Nothing in this milestone adds to the header, but re-measure it anyway: at 768px and 1023px, in `en` and `uk`, with a 5-digit XP value (seed enough progress, or temporarily stub it in a test page you don't commit). If anything overflows or wraps, fix it.

---

## Part B: Profile page (spec §4.7)

Replace the placeholder. Layout:

```
Your profile                                            (h1)

┌ Level card ──────────────────────────────────────────┐
│  [🛡 3]   450 XP                                      │
│           [▓▓▓▓▓▓░░░░] 50 XP to level 4               │
└──────────────────────────────────────────────────────┘
[ 12 / 80 lessons ] [ 11 / 74 quizzes passed ] [ 84% avg score ] [ 1 / 6 bosses ]

Sections                                                (h2)
┌ 1 🌱 Python Basics ────────┐ ┌ 2 ⛏ MySQL Basics ─────────┐
│ 4 / 19 lessons · 210/950 XP│ │ 0 / 14 lessons · 0/700 XP │
│ [▓▓▓░░░░░░]   Open section │ │ [░░░░░░░░░]  Open section │
└────────────────────────────┘ └───────────────────────────┘

Boss badges                                             (h2)
 [🏰 earned, 12 Nov 2026]  [silhouette, Not yet] …
```

### Level badge
An inline SVG shield in `--color-accent` with the level number in the heading font. It has a short shine animation on mount, turned off with reduced motion.

### Stats
A row of four stat tiles: a `<dl>` with `<dt>` / `<dd>` pairs, wrapping to 2×2 on phones.
- **lessons completed:** `useCourseProgress`
- **quizzes passed:** regular lessons that are completed, out of all regular lessons
- **average latest score:** over regular lessons with a saved attempt, the mean of `correct / total`, as a rounded percentage, or "—" when there are none
- **bosses completed / total**

Put the stat calculations in `src/domain/progress.ts` as pure functions, with tests.

### Section cards
A grid of cards: 1 column on phones, 2 from 640px, 3 from 1024px. Each card is tinted with its section's biome (`biomeStyle`) and shows:
- the number, icon and title
- completed / total lessons and earned / available XP (a new pure function, `sectionXp`)
- a `ProgressBar`
- an "Open section" link

### Boss badges
One per boss level, in course order:
- **earned:** a colorful badge (castle icon in the biome accent) + the boss title + "Completed on {date}"
- **unearned:** a muted silhouette (`--color-muted-node`) + the title + "Not yet"

Each badge links to its boss lesson.

### Empty state
With no progress at all, show the level card (level 1, 0 XP), then a friendly panel ("Your journey hasn't started yet") with a "Start the journey" `ButtonLink` to the first lesson, instead of the stats, sections and badges.

**Tab title:** "Your profile · Python Journey".

---

## Part C: Celebrations (spec §7.4)

### C1. `src/lib/confetti.ts`
A small, dependency-free canvas confetti:
```ts
celebrate(opts: { origin: { x: number; y: number }; intensity: 'small' | 'big' }): void
```
- One fixed, full-viewport `<canvas>`, created lazily, `aria-hidden`, `pointer-events: none`, above content and below dialogs. It's removed when the last particle is gone.
- **Particles:** colors from the CSS tokens (`--color-accent`, `--color-success`, `--color-warning` and a few biome accents, read with `getComputedStyle`), simple gravity and drift, rotation, and fading out.
  - `small`: ~40 particles, about 1.2s
  - `big`: ~140 particles from the origin plus two side bursts, about 2.5s
- Uses `requestAnimationFrame`. Several calls can overlap. It stops cleanly if the tab is hidden.
- **Reduced motion:** does nothing.
- Keep the physics in a pure `stepParticles(particles, dt)` function, with tests. The canvas drawing itself doesn't need unit tests.

### C2. Triggers
Celebrations fire **only after the user's own action in this tab**: never on page load, on reset, or for changes from another tab. Reuse the change tracking the XP chip already has (`useLocalChangeCount` or similar).
| Event | Celebration |
|---|---|
| A quiz attempt makes the lesson **completed** (it wasn't before) | `small` from the quiz results card |
| A boss level is completed | `big` from the completion card |
| Level up | `big` from the XP chip |
| The whole course becomes completed | `big` from the center of the viewport, plus the Continue card's completed message the next time the home page shows |

The existing live-region announcements stay, so screen-reader users get the same news.

---

## Part D: 404 page in the game style

Replace the plain panel with a small scene:
- an inline SVG of a dashed trail that ends at the edge of a cliff, with a lost map pin and a question mark, drawn in the meadow biome tokens
- the title "You wandered off the map"
- the existing text
- two actions: a primary `ButtonLink` to the course map, and a secondary "Continue your lesson" link to the current lesson (if there is one)

It must still work inside the shell (for unknown content) and outside it (for unknown top-level paths).

---

## Part E: End-to-end tests (Playwright)

### E1. Setup
- Put the tests in `frontend/e2e/`, and the config in `frontend/playwright.config.ts`.
- **Browser:** use the **installed Google Chrome**, with `projects: [{ name: 'chrome', use: { channel: 'chrome' } }]`. Don't run `npx playwright install`, and don't download browsers.
- **Server:** `webServer` runs `npm run build && npm run preview -- --port 4180 --strictPort`, with `reuseExistingServer: false`. Tests run against the **production build**.
- **Script:** `"e2e": "playwright test"`.
- **Housekeeping:**
  - Add `playwright-report/` and `test-results/` to `.gitignore`.
  - Keep `e2e/` out of Vitest (`test.exclude`).
  - Lint and typecheck `e2e/` (add it to a tsconfig and to the ESLint config).
- **Helper:** `seedProgress(page, progress)` writes `pj-progress` before the app loads, using `page.addInitScript`.

### E2. `overflow.spec.ts`
For each width in **320, 375, 768, 1280**, and for each route:
- `/en` (map)
- `/en?view=list`
- `/en/python-basics`
- `/en/python-basics/strings-and-f-strings`
- `/en/settings`
- `/en/profile`
- `/uk/python-basics/setup`
- an unknown path (404)

Check both **with and without** seeded progress. Use `page.setViewportSize`; Playwright's default desktop context isn't a mobile emulation, which is what we want. Assert that `document.documentElement.scrollWidth <= window.innerWidth`. Generate the tests in a loop, with readable names.

### E3. `a11y.spec.ts`
Run `@axe-core/playwright` on `/en` (map), `/en?view=list`, a lesson page, `/en/settings` and `/en/profile`, in **light and dark** (`page.emulateMedia({ colorScheme })`).
- Fail on any violation with impact `serious` or `critical`.
- Print the rule IDs and targets on failure.
- If a rule is genuinely not applicable (e.g. a known false positive), disable it **only** with a comment explaining why. Fix real problems instead of disabling rules.

### E4. `learner-flow.spec.ts`
1. With no progress, go to `/en`. It shows "Start the journey".
2. Open 1.03 from the **list** view.
3. Pass the quiz. The test learns the right answers by reading `content/sections/01-python-basics/lessons/03-strings/en.md` from disk with `parseQuiz` / `extractQuizBlocks` from `src/data/quiz.ts`, then clicks the option whose text matches. That's stable even though options are shuffled.
4. Expect "Lesson completed!", the completed card, and the XP chip showing 50 XP.
5. Retry the quiz with one wrong answer. Expect the updated-result message and the lesson back in progress.
6. Reload. The progress is kept.
7. Open `/en?view=map`. Node 1.03 is in progress, with the "You are here" marker on it.

### E5. Results
All e2e tests must pass. Report how many tests ran and how long they took.

---

## Part F: Lighthouse (report only)

Build and run `npm run preview -- --port 4181`. Then run Lighthouse **once** against `/en` (desktop preset) and `/en/python-basics/strings-and-f-strings` (mobile preset), with the installed Chrome:
```bash
npx --yes lighthouse@<pinned version> <url> --chrome-flags="--headless=new" --only-categories=performance,accessibility,best-practices --output=json --quiet
```
Don't add Lighthouse to `package.json`.
- Report the three scores for each page.
- If any score is below 90, fix the cause if it's within this milestone's scope (e.g. missing `<meta name="description">`, image sizes, render-blocking fonts). Otherwise explain it.
- Stop the preview server afterwards.

---

## i18n
Every new string goes into **both** `en` and `uk` (`common.json`, or `dev.json` for dev-only strings):
- the profile page (all labels, empty state, "Not yet", "Completed on")
- the quiz-changed message
- 404 texts
- level badge alt text

Use plurals for counts.

---

## Done when
- [ ] Every backlog row marked **M7** is done and removed from `prompts/_backlog.md`.
- [ ] Map nodes start at y ≥ 220; no decoration shows under the banners on phones.
- [ ] A changed quiz makes a completed lesson in-progress, with the message.
- [ ] `yaml` and the dev strings are **not** in the main chunk (grep results in the report); the main bundle is smaller than before (numbers in the report).
- [ ] The profile page matches §4.7, including the empty state, on phone and desktop.
- [ ] Confetti fires for the four events, never on load, reset or another tab's change, and never with reduced motion.
- [ ] The 404 page is the new scene, inside and outside the shell.
- [ ] The desktop header fits at 768 and 1023px in both languages with a 5-digit XP value.
- [ ] `npm run e2e` passes: overflow, axe and learner flow.
- [ ] The Lighthouse scores are reported; any score below 90 is fixed or explained.
- [ ] `lint`, `typecheck`, `test -- --run`, `build`, `content:check` and `e2e` all pass.

Finish with the report from `prompts/_rules.md`, plus: the bundle numbers, the grep results, the e2e summary and the Lighthouse scores.
