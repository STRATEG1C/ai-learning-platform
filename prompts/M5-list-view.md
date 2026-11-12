# M5: Course home, list view and the compact phone header

You are a senior frontend engineer continuing work on **Python Journey**. M1–M4 are done and committed in `frontend/`: the app shell, the content layer, the lesson page with the quiz, and progress / XP / settings.

## Before you start

1. Read `prompts/_rules.md` and follow it.
2. Read `technical-spec.md`. **This milestone covers §4.2 and §4.4.** Both were updated recently. Also re-read §4.6 (statuses, current lesson, XP) and §7.5 (responsive).
   - Remember that **nothing is locked**. Every lesson row is a link.
3. Read `prompts/_backlog.md`: the rows marked **M5, part 0** are part of this milestone.
4. Look at the existing code:
   - `src/app/Header.tsx` (+ CSS), `XpChip`, `LanguageSwitcher`, `ThemeSwitcher`
   - `src/pages/CourseHomePage.tsx`, `SectionPage.tsx`, `ContentInspector.tsx`, `TokenPreview.tsx`
   - `src/features/progress/` (hooks, `StatusIcon`, `StatusBadge`)
   - `src/components/` (`SegmentedControl`, `ProgressBar`, `Panel`, `Button`)
   - `src/features/settings/settingsStore.ts`

## Goal of M5

The course home page becomes the real start screen:
- the course progress
- a **Continue** card that takes you to your current lesson
- a **Map / List** switch
- the **list view**, with sections that open and close, lesson statuses and a filter

The map itself is M6. Until then, the map view shows a friendly placeholder.

Also, the header gets a **compact one-row layout on phones**.

---

## 0. Carry-over from the M4 review

### 0.1 Compact phone header
At 375px the header takes 4 rows (~205px). Make it one row on narrow screens.

**Below 768px:**
```
┌──────────────────────────────────────────┐
│ ◆ Python Journey      ⭐ 450 · Lv 3   ☰ │
└──────────────────────────────────────────┘
```
- On the left, the logo. Below 400px, show only the logo mark, with "Python Journey" visually hidden but still in the link's accessible name.
- On the right, the XP chip (compact variant from M4) and a **menu button**:
  - an icon (`Menu` / `X` from lucide)
  - a translated `aria-label` ("Menu")
  - `aria-expanded` and `aria-controls`
- **The menu** is a panel that slides down under the header (a disclosure, **not** a modal dialog). It contains:
  - the nav links (Profile, Settings)
  - the language select
  - the theme switcher
- **Behavior:**
  - Opening moves focus to the first link.
  - **Escape** closes it and returns focus to the menu button.
  - A click outside closes it.
  - **Navigating** (route change) closes it.
  - When the screen grows past 768px while it's open, it closes.
- Respect reduced motion: no slide, just show it.

**768px and up:** keep the current one-row desktop header. Make sure it still fits between 768 and 1023px. If needed, the theme switcher can show icons only there.

**Implementation:**
- Add a `useMediaQuery(query)` hook in `src/lib/` (`matchMedia` + `useSyncExternalStore`).
- Render **either** the phone header **or** the desktop header, not both hidden with CSS, so there's never a duplicate control in the accessibility tree.
- The breakpoint value lives in one constant, shared by the hook and the CSS (a comment in the CSS file pointing to the constant is enough).
- In tests, mock `matchMedia` in `src/test/setup.ts` with a helper that lets a test choose the width.

### 0.2 Token rename
Replace `--color-locked` with `--color-muted-node` (light and dark values), as in spec §7.2. M6 uses it for `new` map nodes. Nothing should use `--color-locked` any more.

---

## 1. Course home page (`/:lang`)

Replace the placeholder. Layout, top to bottom:

```
Your journey                                      (h1)
12 / 80 lessons · 15%   [▓▓▓░░░░░░░░░░░░░]

┌ Continue card ─────────────────────────────────────┐
│ 🌱 Python Basics                                   │
│ 1.04  Numbers & operators        In progress · 1/3 │
│                               [ Continue → ]       │
└────────────────────────────────────────────────────┘

[ 🗺 Map | ☰ List ]                                  (SegmentedControl)

<MapView placeholder>  or  <ListView />
```

### 1.1 Course progress
`useCourseProgress()` → "12 / 80 lessons · 15%" (plural-aware) + `ProgressBar`. The percentage is rounded down, so it only shows 100% when truly finished.

### 1.2 Continue card
Uses `useCurrentLesson()`. Card states (spec §4.2):

| State | Content |
|---|---|
| no progress at all | The first lesson + a primary button "Start the journey" |
| some progress | The current lesson (section with biome icon, ID, title, status badge if in progress) + a primary button "Continue" |
| everything completed | No lesson. A celebratory message "You completed the whole course! 🎉" + a link to the profile |

The button is a link (`<Link>` styled as a button) to the lesson page.

### 1.3 View switch
- A `SegmentedControl` with **Map** and **List** (icons `Map` / `List` from lucide, translated labels). Give it a visible heading or an `aria-label` "Course view".
- **Which view is shown:**
  1. the `?view=map|list` URL parameter, if it's valid
  2. otherwise `settings.preferredView`
  3. otherwise `map`
- **Switching:**
  - Update the URL with `setSearchParams(..., { replace: true })` (switching views shouldn't fill the browser history) and save `preferredView`.
  - Keep other search params.
- An invalid `?view=` value is ignored (use the preference) and replaced in the URL with the one actually shown.
- Content is not reloaded when switching (the course data is already cached).
- **Map view for now:** a `Panel` with a map illustration placeholder (a simple inline SVG of a dashed path with three dots is enough), the text "The world map is being drawn. Use the list for now.", and a button "Show list" that switches the view. Put it in `src/features/map/MapView.tsx`, so M6 replaces only that component.

### 1.4 Move the developer panels
Move `TokenPreview` and `ContentInspector` from the home page to a new **dev-only** route `/:lang/dev`:
- It's registered only when `import.meta.env.DEV`, so it isn't in the production build.
- In development, add a small "Dev" link in the footer that goes there.

---

## 2. List view: `src/features/list/`

### 2.1 Structure
```html
<section aria-labelledby="list-title">
  <h2 id="list-title" class="visually-hidden">All lessons</h2>
  toolbar: [ All | Not completed ]   [Expand all] [Collapse all]
  <ol> (sections)
    <li>
      <h3><button aria-expanded aria-controls="section-python-basics-lessons">…section header…</button></h3>
      <ol id="section-python-basics-lessons"> (lessons) … </ol>
    </li>
  </ol>
</section>
```

### 2.2 Section header (`SectionGroup`)
The whole header is the toggle button. It contains:
- **section number badge** in the biome color (`--biome-<biome>-accent`)
- **biome icon** (lucide): `meadow` → Sprout, `mines` → Pickaxe, `forge` → Hammer, `village` → House, `sky` → Cloud, `castle` → Castle. Put the map in one `biomeIcons.ts`; M6 reuses it.
- **title** and **summary** (summary hidden below 640px)
- `ProgressBar` + "3 / 4" (with a visually hidden "lessons completed")
- **chevron** that rotates when open

Also:
- A link "Open section page" (to `/:lang/:sectionId`) sits **inside the expanded panel** at the top, not inside the button. Nested interactive elements are invalid.
- A subtle left border in the biome color, so sections are easy to tell apart.

### 2.3 Lesson row (`LessonRow`)
Each row is **one link** to the lesson. It contains:
- `StatusIcon` (new / in progress / completed), with the status in visually hidden text
- ID badge (biome tint)
- title
- **XP:**
  - `new` → "50 XP"
  - `in-progress` → "33 / 50 XP" plus "2 / 3" (the latest score)
  - `completed` → "✓ 50 XP" in the success color
- duration ("35 min"), hidden below 400px
- **boss** rows: castle icon, translated "Boss" badge, slightly larger and with a stronger tint
- **current** lesson: a "You are here" pill and an accent outline. Exactly one row, or none when everything is done.

Also:
- Hover and focus: lift slightly (no layout shift), with a visible focus ring.
- Use `LessonRow` on the **section page** too, replacing its current cards, so both pages look the same. The section page doesn't collapse or filter.

### 2.4 Open / closed sections
- **Default** (nothing saved yet): only the section that contains the current lesson is open. If everything is done, only the first section is open.
- **Saved** in the settings store: add `expandedSections: string[] | null` (`null` = use the default), with a persist `version` bump and a `migrate`.
- **Expand all / Collapse all** buttons. Each is disabled when it would do nothing.
- When the view opens, scroll the current lesson's row into view (`block: 'center'`, instant with reduced motion), **without** moving focus. Do this only if the row is outside the viewport.

### 2.5 Filter
- `SegmentedControl`: **All** / **Not completed**. Saved in settings as `listFilter: 'all' | 'open'` (same migration).
- With **Not completed**:
  - Completed rows are hidden.
  - A section with nothing left shows a single line "✓ All done in this section" instead of the lesson list. It still shows its header and progress.
  - Expand all / collapse all still work.
- Announce the result in a polite live region, e.g. "Showing 68 lessons".

---

## 3. i18n

Every new string goes into **both** `en` and `uk` `common.json`:
- home title, course progress, Continue card states
- view switch labels, map placeholder
- list labels: All lessons, filter, expand all / collapse all, Open section page, You are here, Boss, All done in this section, Showing N lessons, lessons completed
- menu / close menu
- the Dev link

Use plurals for counts.

---

## 4. Tests (minimum)

| Test file | Checks |
|---|---|
| `useMediaQuery.test.ts` | returns the match state and updates when it changes |
| `Header.test.tsx` | narrow: one menu button, no inline nav; the menu opens with `aria-expanded`, focuses the first link, closes on Escape (focus back to the button), on outside click and on route change; wide: no menu button, inline nav; no duplicate language selects in either layout |
| `CourseHomePage.test.tsx` | progress text; Continue card in all three states; view switch: URL param wins, then preference, then `map`; switching updates the URL (replace) and saves the preference; invalid `?view=` is corrected; Show list in the map placeholder switches the view |
| `ListView.test.tsx` | default open section = the one with the current lesson; toggling a section; expand / collapse all and their disabled states; the open state is saved and restored; filter hides completed rows and shows "All done in this section" where needed; the live region count; exactly one "You are here" |
| `LessonRow.test.tsx` | the XP text for each status; the boss badge; the row is a single link with an accessible name that includes the ID, title and status |
| `settingsStore.test.ts` | migration adds `expandedSections: null` and `listFilter: 'all'` |
| `routing.test.tsx` | `/en/dev` exists in dev (in tests); the section page uses `LessonRow` |

Use the M2 fixture repository and the M4 `seedProgress` helper.

---

## 5. Done when

- [ ] `/en` shows the course progress, the Continue card, and the Map / List switch. Map shows the placeholder; List shows all sections.
- [ ] Fresh progress: "Start the journey" goes to 1.01. After passing some quizzes (developer tools), "Continue" goes to the first uncompleted lesson. With everything passed, the completed message appears.
- [ ] `?view=list` opens the list directly. Switching views doesn't add browser history entries, and the choice is remembered after a reload.
- [ ] The section with the current lesson is open by default, and its row is scrolled into view. Opened and closed sections and the filter survive a reload.
- [ ] The "Not completed" filter hides completed lessons and shows "All done" for finished sections.
- [ ] At 375px: the header is **one row** with the logo, XP chip and menu button; the menu works with keyboard and touch; no horizontal scroll anywhere on the home page.
- [ ] Between 768 and 1023px, the desktop header fits on one row.
- [ ] The section page uses the same lesson rows.
- [ ] The token preview and content inspector are only at `/:lang/dev`, and not in the production build.
- [ ] Keyboard only: switch, section toggles, filter, rows and the menu all work, with visible focus.
- [ ] `--color-locked` is gone.
- [ ] `lint`, `typecheck`, `test -- --run`, `build` and `content:check` all pass.

Finish with the report from `prompts/_rules.md`.
