# M4: Progress, XP and settings

You are a senior frontend engineer continuing work on **Python Journey**. M1–M3 are done and committed in `frontend/`: the app shell, the content layer, and the lesson page with the interactive quiz.

## Before you start

1. Read `prompts/_rules.md` and follow it.
2. Read `technical-spec.md`. **This milestone covers §4.5 (the completion card), §4.6 and §4.8.**
   - §4.6 was rewritten recently and is the source of truth for every rule. Key points:
     - **nothing is locked**
     - lessons are completed by **passing their quiz** (all answers correct)
     - the **latest** quiz attempt always replaces the saved one
     - **XP follows the latest result**, and can go down
   - If any older text in the spec or the code mentions locking, unlocking, `unlockAll`, a quiz bonus or the "first attempt", it's outdated. Follow §4.6.
3. Look at the existing code:
   - `src/features/settings/settingsStore.ts` (the safe-storage pattern to reuse)
   - `src/features/lesson/` (`LessonNav`, the quiz, `QuizFinishContext`, `QuizResults`)
   - `src/pages/LessonPage.tsx`, `SectionPage.tsx`, `SettingsPage.tsx`
   - `src/app/Header.tsx`
   - `src/data/hooks.ts`
   - `src/domain/types.ts`
4. Search for `TODO(M4)`. Every one must be resolved by the end of this milestone. The "lock Next" TODO is resolved by **removing** it: Next is never locked.

## Goal of M4

The course becomes a game:
- Learners can open any lesson.
- Passing a quiz completes the lesson and earns XP; partial scores earn partial XP.
- Levels go up, with an XP chip in the header.
- Everything is saved in the browser.
- The settings page works.

**Not in M4:** the list view and Continue button (M5), the map (M6), the profile page and confetti (M7).

---

## 0. Content rule (do this first)

Spec §8 has a new **error**: a regular lesson (`type: lesson`) without exactly one quiz block, or a boss level with a quiz block.
- Add it to `checkContent`, with tests.
- The sample content should already follow it. Confirm that `content:check` passes.

## 1. Types and domain logic

### 1.1 `src/domain/types.ts`
Change `LessonStatus` to `'new' | 'in-progress' | 'completed'`. Update every existing use.

### 1.2 `src/domain/progress.ts`
**Pure** TypeScript: no React, no zustand, no storage. Functions return new objects and never mutate.

```ts
interface ProgressState {                       // exactly as spec §4.6
  version: 1;
  quiz: Record<LessonId, { correct: number; total: number; at: string }>;
  bosses: Record<LessonId, { completedAt: string }>;
}

const EMPTY_PROGRESS: ProgressState;

// facts
recordQuizAttempt(p, id, result: { correct: number; total: number }, now: Date): ProgressState  // always replaces
completeBoss(p, id, now: Date): ProgressState                                                      // no-op if already completed

// derived
lessonStatus(lesson: LessonMeta, p): LessonStatus
lessonStatuses(lessons: LessonMeta[], p): Map<LessonId, LessonStatus>
currentLessonId(lessons, p): LessonId | null       // first lesson in course order that isn't completed
lessonXp(lesson, p): number                        // regular: round(xp * correct / total) of the latest attempt; boss: xp if completed; else 0
totalXp(lessons, p): number                        // sum of lessonXp; IDs not in `lessons` are ignored
levelInfo(xp: number): { level: number; levelStartXp: number; nextLevelXp: number; fraction: number }  // fraction 0..1
courseProgress(lessons, p): { completed: number; total: number }
sectionProgress(section: Section, lessons, p): { completed: number; total: number }
```

- `lessons` is always the flat **course order** from `useCourse().lessons`.
- `now` is passed in, never read inside, so tests are deterministic.
- A quiz result with `total === 0` is invalid data. Ignore it (treat the lesson as `new`).

---

## 2. Progress store: `src/features/progress/`

### 2.1 Storage
- **Move** `createSafeStorage` from `settingsStore.ts` to `src/lib/safeStorage.ts` and use it in both stores. Don't duplicate it.
- `progressStore.ts`: zustand + `persist`, key `pj-progress`, `version: 1`.
  - State: `progress: ProgressState`.
  - Actions: `recordQuiz(id, result)`, `completeBoss(id)`, `reset()`. Each one calls the domain functions with `new Date()`.
- **Validate on load** with a zod schema (`progressSchema`, next to the store). If the stored data is invalid, start from `EMPTY_PROGRESS` and `console.warn` once.
- **Tab sync:** listen to the `storage` event for `pj-progress` and `pj-settings` and call `persist.rehydrate()` on the matching store. Set this up once, in `AppProviders`, and clean it up on unmount.
- **Phase 2 seam:** a short comment at the top of `progressStore.ts` saying that Phase 2 replaces the storage with an API-backed adapter, and that components must only use the hooks below.

### 2.2 Hooks (`src/features/progress/hooks.ts`)
Components use only these, never the store directly:

```ts
useLessonStatuses(): Map<LessonId, LessonStatus>
useLessonProgress(id: LessonId): { status: LessonStatus; xp: number; maxXp: number; quiz: { correct; total; at } | null; bossCompletedAt: string | null }
useCurrentLesson(): LessonMeta | null
useXp(): { xp: number } & ReturnType<typeof levelInfo>
useCourseProgress(): { completed: number; total: number }
useSectionProgress(sectionId: string): { completed: number; total: number }
useProgressActions(): { recordQuiz; completeBoss; reset }
```

- They combine `useCourse()` with the store.
- Memoize the derived values.
- Select only the zustand slices you need.

---

## 3. XP chip in the header

`XpChip` (in `src/features/progress/`), in the header before the language switcher:

```
 ⭐ 450 XP  ·  Lv 3  [▓▓▓▓░░░]
```

- **Content:** a star icon, the XP number, the level, and a small progress bar (`role="progressbar"`, `aria-valuenow/min/max`, and a translated `aria-valuetext`).
- **Link:** the chip links to `/:lang/profile`. Its accessible name is translated, e.g. "Level 3, 450 XP. 50 XP to level 4."
- **XP changes while the app is open:**
  - XP goes **up** → a short "+50" floats up and fades out next to the chip, in the accent color.
  - XP goes **down** → a short "−17" fades out in the muted color (no bounce). Keep it calm, not alarming.
  - The level goes **up** → the chip bounces briefly, and a polite live region announces "Level up! You reached level 4."
  - The level goes **down** → no announcement.
  - Nothing animates on first load, on reset, or when another tab's change arrives. Respect reduced motion: show the number without movement.
- **Phone width:** only the star, the XP and the level (the bar is hidden). The header still fits with no horizontal scroll.

Add a reusable `ProgressBar` component to `src/components/`; M5 uses it too.

---

## 4. Lesson page

### 4.1 Quiz → progress
- Wire the quiz's `onFinish` to `recordQuiz(id, result)` for **every** finished attempt.
- Change the `QuizFinishContext` callback so it returns what changed:
  ```ts
  { xpBefore: number; xpAfter: number; previous: { correct: number; total: number } | null; completed: boolean }
  ```
- **The quiz results card** uses that return value, below the stars:

| Case | Message |
|---|---|
| perfect | "Lesson completed! +50 XP" (or "+17 XP" if they already had partial XP; show the real difference) |
| perfect, was already perfect | "Still perfect. Lesson completed." |
| not perfect, first attempt | "You earned 33 of 50 XP. Get every answer right to complete the lesson." |
| not perfect, better than before | "Better! +17 XP. Get every answer right to complete the lesson." |
| not perfect, worse than before | "Your result was updated to 1 of 3 (was 3 of 3). −33 XP. Try again to get it back." Also show "This lesson is no longer completed" if it was completed before. |
| same score as before | "Same result as last time: 2 of 3." |

- Announce the message in the existing polite live region.

### 4.2 Completion card
At the end of the lesson content, **above** Previous / Next:

**Regular lessons** (no button: the quiz is the action):

| Status | Card |
|---|---|
| `new` | "Pass the quiz to complete this lesson · up to 50 XP", with a link "Go to the quiz" (to the quiz heading's id) |
| `in-progress` | "Latest quiz result: 2 of 3 · 33 / 50 XP. Get every answer right to complete the lesson." + "Go to the quiz" |
| `completed` | A success-styled card: "✓ Completed on 12 Nov 2026 · 50 XP" (the date of the latest attempt, `Intl.DateTimeFormat` in the active locale) |

**Boss levels:**
- `new` → a large primary `Button`, "Complete boss level · +250 XP". On click: `completeBoss(id)`, announce "Boss level completed! +250 XP", the chip shows "+250", and focus moves to the completed card.
- `completed` → the success card "✓ Completed on …". There's no undo.

**Page header:** a small status badge next to the ID badge: "In progress · 2/3" or "Completed". Nothing for `new`.

### 4.3 Previous / Next
Always links. Remove the "lock Next" TODO and any locking code.

---

## 5. Section page

Add status to the existing lesson cards (keep them simple, M5 builds the real list):
- a status icon (empty circle / half circle / check), with the status text visually hidden
- in-progress cards show the latest score ("2 / 3")
- the **current** lesson's card has a "You are here" highlight
- the section header shows "3 / 4 completed" with a `ProgressBar`
- every card is a link

---

## 6. Settings page

Replace the placeholder with a real page, in `Panel` groups:

| Group | Controls |
|---|---|
| **Appearance** | Theme (the existing `SegmentedControl`); Language (a `<select>` with coverage, the same as the header; reuse the component or its logic) |
| **Course** | Preferred view: Map / List (`SegmentedControl`, saved; used in M5) |
| **Progress** | A summary ("5 of 80 lessons completed · 450 XP · level 3") and a **Reset progress** button (danger style) |

**Reset confirmation:**
- A `ConfirmDialog` component in `src/components/`, built on the native `<dialog>` with `showModal()`.
- It has a title, a description ("This deletes your quiz results, completed boss levels and XP. Settings are kept. This can't be undone."), and the buttons Cancel and "Reset progress" (danger).
- Focus starts on **Cancel**. Escape closes it. Focus returns to the trigger button.
- After a reset, a polite announcement says "Progress reset".
- jsdom doesn't fully support `<dialog>`. Add a minimal `showModal` / `close` polyfill in `src/test/setup.ts`.

**Dev-only tools** (`import.meta.env.DEV`, at the bottom, labelled "Developer tools"). They use the normal store actions:
- "Pass all quizzes in section…" (a select + button): records a perfect result for every regular lesson and completes the boss level
- "Pass everything up to lesson…" (a select + button)
- "Set a quiz result…" (a lesson select + a `correct` number input + button), for testing partial XP and the in-progress status

---

## 7. i18n

Every new string goes into **both** `en` and `uk` `common.json`:
- XP chip labels, level up, "+{{xp}} XP" / "−{{xp}} XP"
- all quiz result messages from §4.1
- the completion card texts
- status badges
- "You are here"
- section progress
- the settings labels and descriptions
- the dialog texts
- progress reset
- the developer tools labels (they still go through `t()`)

Use plurals for counts.

---

## 8. Tests (minimum)

| Test file | Checks |
|---|---|
| `progress.test.ts` | `recordQuizAttempt` always replaces, even with a lower score, and doesn't mutate; `completeBoss` no-op the second time; statuses `new` / `in-progress` / `completed` for regular lessons and bosses; a worse retry turns `completed` into `in-progress`; `currentLessonId` skips completed lessons, with gaps (1 and 3 completed → 2 is current), and is null when everything is done; `lessonXp` rounding (1/3 of 50 → 17) and `total: 0` ignored; `totalXp` ignores unknown IDs; `levelInfo` at 0, 99, 100, 399, 400 and 10 000; course and section progress |
| `contentCheck.test.ts` | a lesson without a quiz → error; a boss with a quiz → error |
| `progressStore.test.ts` | invalid stored JSON → empty progress + one warning; valid data loads; `reset` clears progress but not settings; a `storage` event triggers rehydration |
| `XpChip.test.tsx` | shows XP and level; accessible name; "+N" after XP goes up and "−N" after it goes down, neither on first render; level-up announcement; no announcement on level down |
| `LessonPage.progress.test.tsx` | completion card for each status; a perfect quiz → "Lesson completed! +50 XP", completed card and badge; a worse retry → the updated-result message and back to in-progress; a boss Complete → the completed card, announcement and focus; the completed date in `uk` format |
| `SettingsPage.test.tsx` | theme and view controls save their values; reset: Cancel keeps progress, confirm clears it and announces it; dialog focus starts on Cancel |
| `SectionPage.test.tsx` | status icons; the in-progress score; the "You are here" highlight; section progress text; every card is a link |

Use the M2 fixture repository. Add a helper that seeds the progress store with given quiz results and boss completions, and resets the stores between tests.

---

## 9. Done when

- [ ] On a fresh browser: every lesson opens; 1.01 is "You are here"; the XP chip shows 0 XP, level 1.
- [ ] Passing the 1.03 quiz perfectly (in any order) gives +50 XP, shows "Lesson completed!", the completed card and badge, and the chip's "+50".
- [ ] Retrying the same quiz with 1 of 3 updates the result, takes XP away (chip shows "−33"), and the lesson goes back to in-progress.
- [ ] Partial results give partial XP (2 of 3 → 33 of 50).
- [ ] A boss level's Complete button works once and gives its XP.
- [ ] A reload keeps everything. A change in a second tab updates the first tab without animations.
- [ ] Settings: theme, language and preferred view work; reset asks first and clears only progress.
- [ ] Corrupting `pj-progress` in DevTools (e.g. `{"x":1}`) and reloading gives an empty course without crashing.
- [ ] Keyboard only: the chip, quiz, completion card, boss button, settings controls and dialog all work; focus is always visible.
- [ ] At 375px, the header with the XP chip fits without horizontal scroll.
- [ ] No `TODO(M4)` is left, and no locking code or `unlockAll` exists anywhere.
- [ ] `lint`, `typecheck`, `test -- --run`, `build` and `content:check` all pass.

Finish with the report from `prompts/_rules.md`.
