# Technical Specification: Python Journey

> Status: draft v1 (2026-11-12)
> Related: [course-outline.md](course-outline.md) (course structure and lesson list)

---

## 1. Overview

A web app for following a Python full-stack course. Lessons are shown as a **game-style world map**: each lesson is a point on the map, and a dashed route connects the points in order. The same lessons can also be shown as a **plain list**, and the user switches between the two views.

### 1.1 Phases

| Phase | Scope | Backend |
|---|---|---|
| **Phase 1 (this spec)** | Frontend only. Lesson content is Markdown in the repo, progress is saved in the browser. | None |
| **Phase 2** | The learner builds the backend during the course. Users, progress sync and an API replace localStorage. | FastAPI + MySQL |
| **Phase 3 (ideas)** | Run Python in the browser (Pyodide), achievements, sounds, a contributor translation tool. | — |

Phase 1 must be designed so that Phase 2 only replaces the **data-access layer** (see §5.3). UI components must not change.

### 1.2 Goals
- Lessons are easy to read and try out, with a clear sense of progress.
- A game-like look: biomes, XP, levels, a "you are here" marker, boss levels. Every lesson is open from the start; progress comes from passing quizzes.
- Built for multiple languages from day one. English is the source language.
- Lesson content is written as plain files, so an LLM can create a lesson in one prompt.

### 1.3 Out of scope (Phase 1)
User accounts, server, comments, payments, running code in the browser, admin UI.

---

## 2. Tech stack

| Concern | Choice | Notes |
|---|---|---|
| Build tool | Vite (latest stable) | `react-ts` template |
| Language | TypeScript, `strict: true` | No `any` without a comment explaining why |
| UI | React (latest stable, function components and hooks only) | |
| Routing | React Router (latest stable, data router API) | |
| i18n (UI strings) | `i18next` + `react-i18next` + `i18next-browser-languagedetector` | |
| Markdown | `react-markdown` + `remark-gfm` + `remark-directive` + `rehype-highlight` | Raw HTML in Markdown is **not** allowed |
| Frontmatter / YAML | `yaml` package | Frontmatter is split off with a small helper. No `gray-matter`, because it needs Node built-ins. |
| Validation | `zod` | Used at runtime and in the content check script |
| State (progress, settings) | `zustand` with `persist` middleware | |
| Styling | CSS Modules + CSS custom properties (design tokens) | No UI kit. The game look is custom. |
| Fonts | `@fontsource/*` (self-hosted) | See §7.2 |
| Icons | `lucide-react` | |
| Tests | Vitest + React Testing Library + `@testing-library/user-event` | |
| E2E (optional) | Playwright | |
| Lint / format | ESLint (flat config, `typescript-eslint`, `eslint-plugin-react-hooks`, `jsx-a11y`) + Prettier | |
| Package manager | npm | |

Pin exact versions in `package.json` when you scaffold the project.

---

## 3. Content model

### 3.1 Folder layout

```
content/
  sections/
    01-python-basics/
      section.json          # language-independent section data
      en.md                 # section title + intro (English)
      uk.md                 # translation (optional)
      lessons/
        01-setup/
          meta.json         # language-independent lesson data
          en.md             # lesson content (English, required)
          uk.md             # translation (optional)
        02-variables/
          ...
        99-boss-cli-todo/
          meta.json
          en.md
      side-quests/          # optional lessons that branch off the main path (§3.7)
        01-dates-and-times/
          meta.json
          en.md
    02-mysql-basics/
      ...
```

Rules:
- Folder names start with a two-digit order number so they sort in the file system. Boss levels use the prefix `99-`. Side quests live in their own `side-quests/` folder and are numbered from `01-` there (§3.7).
- The **language-independent** data (`section.json`, `meta.json`) is never duplicated per language.
- Locale files are named `<locale>.md`, where `<locale>` is a supported locale code (§6).
- `en.md` is **required** for every section and every lesson.

### 3.2 `section.json`

```json
{
  "id": "python-basics",
  "number": 1,
  "biome": "meadow",
  "mapHeight": 1400
}
```

| Field | Type | Rule |
|---|---|---|
| `id` | string | kebab-case, unique |
| `number` | int | 1..n, unique, must match the folder prefix |
| `biome` | enum | `meadow` \| `forest` \| `mines` \| `forge` \| `village` \| `sky` \| `castle` (see §7.3) |
| `mapHeight` | int | Height of this section's map area in map units. Width is always 1000. |

### 3.3 Lesson `meta.json`

```json
{
  "id": "1.03",
  "slug": "strings-and-f-strings",
  "order": 3,
  "type": "lesson",
  "xp": 50,
  "durationMin": 35,
  "map": { "x": 620, "y": 380 }
}
```

| Field | Type | Rule |
|---|---|---|
| `id` | string | `<section number>.<two-digit order>`, `<n>.B` for a boss level, or `<n>.S<order>` for a side quest (`1.S1`, §3.7) |
| `slug` | string | kebab-case, unique within the section, used in URLs |
| `order` | int | Must match the folder prefix. Boss = 99. Side quests count separately, inside `side-quests/`. |
| `type` | enum | `lesson` \| `boss` \| `side` |
| `parent` | string (side quests only) | The `id` of the regular lesson in the same section that the side quest branches off. Required for `side`, not allowed otherwise. |
| `xp` | int | lesson and side quest: 30–80, boss: 150–300 |
| `durationMin` | int | Estimated minutes |
| `map` | `{x, y}` (optional) | Position inside the section's map area: x 0–1000, y 0–`mapHeight`. If it's missing, a zigzag layout is generated automatically (§4.3.4). |
| `status` | enum (optional) | `draft` \| `ready`, default `ready`. `draft` marks placeholder content; the content check lists drafts. Not shown to learners. |

### 3.4 Locale Markdown file

Frontmatter holds **only the fields that get translated**:

```markdown
---
title: Strings & f-strings
summary: Create, slice and format text, and build strings with f-strings.
---

## 🎯 Goal
...
```

Section `en.md` uses the same frontmatter (`title`, `summary`). Its body is the section intro shown on the section page.

### 3.5 Lesson body structure

Every lesson uses these level-2 headings, in this order (from the lesson template in the course outline):

1. `## 🎯 Goal`
2. `## 📖 Explanation` (may contain `###` subsections)
3. `## 🛠 Try it`
4. `## ⚠️ Common mistakes`
5. `## ❓ Quiz`
6. `## 🧾 Recap`

The content check (§8) warns if a heading is missing. It does not fail the check.

### 3.6 Markdown extensions

**Callouts** (`remark-directive` container directives):

```markdown
:::tip
Use f-strings instead of `+` to build strings.
:::

:::warning
Strings are immutable.
:::

:::note
...
:::

:::solution
​```python
print(f"Hello, {name}!")
​```
:::
```

- `tip`, `warning`, `note` → styled callout boxes.
- `solution` → a collapsed "Show solution" block (`<details>`-like, accessible). It may contain any Markdown, including code.
- Unknown directives are shown as plain content, and the content check warns about them.

**Quiz** (fenced code block with the language `quiz`, YAML body):

````markdown
```quiz
- question: What does `len("hello")` return?
  options: ["4", "5", "6"]
  answer: 1
  explanation: "`len` counts characters; \"hello\" has 5."
- question: Which line creates an f-string?
  options: ['"Hi {name}"', 'f"Hi {name}"', 'format("Hi", name)']
  answer: 1
```
````

| Field | Type | Rule |
|---|---|---|
| `question` | string | Inline Markdown allowed |
| `options` | string[] | 2–5 items, inline Markdown allowed |
| `answer` | int | 0-based index into `options` |
| `explanation` | string (optional) | Shown after the user answers |

A lesson has at most one `quiz` block. Translators translate `question`, `options` and `explanation`, but must keep `answer`.

**Code blocks:** fenced, with a language (`python`, `sql`, `bash`, `tsx`, `ts`, `json`, ...). Each has a copy button. A first-line comment like `# file: main.py` is shown as a filename label and removed from the displayed code.

### 3.7 Side quests

A **side quest** is an optional lesson that branches off the main path. It goes deeper into one topic (for example a built-in module such as `datetime`) without making the main path longer. Learners can skip side quests and still finish the course.

**Content**
- Folder: `content/sections/<NN-section>/side-quests/<NN-slug>/`, with `meta.json` and `<locale>.md` like a regular lesson.
- `meta.json`: `"type": "side"`, `"id": "<n>.S<order>"` (for example `1.S1`), `order` matching the folder prefix, and `"parent"`: the id of a **regular lesson** in the same section. The side quest may use everything taught up to and including its parent.
- The body has the same structure as a regular lesson (§3.5), including exactly **one quiz**.
- Slugs share one namespace with the section's lessons (URLs are `/:lang/:sectionId/:slug` for both).
- A parent may have more than one side quest. They are shown in `order`.

**Progress (§4.6)**
- A side quest has the same statuses as a regular lesson and is completed the same way (a perfect latest quiz attempt).
- Its XP counts toward the learner's **total XP and level**.
- It does **not** count toward section or course progress: "x / y lessons", the progress bars, the percentage and "Course completed" use main-path lessons (lessons and bosses) only.
- It is never the **current lesson** ("you are here", the Continue button), even when it isn't completed.

**Map (§4.3)**
- Each side quest gets its **own row** in the zigzag, right after its parent (after the previous side quest when a parent has several), on the **same side** as the parent. The next main-path lesson continues the zigzag from the other side. So side quests add rows to the section's `mapHeight`.
- The main route skips side quests: it joins main-path nodes only, as before.
- A short **spur** joins the parent to its side quest: dotted while the side quest isn't completed, solid in the accent color when it is.
- The node is **smaller** than a lesson node (40px; the touch target is still at least 44px on phones) and uses a compass icon instead of the number. It has the same states, caption, tooltip and touch card as a lesson node. The tooltip and card say "Side quest".
- Accessible name: "Side quest 1.S1: Dates & times, new, 45 XP" (same pattern as lessons). In the DOM order, a side quest follows its parent.

**List view (§4.4) and section page**
- A side quest is a row right after its parent (and its earlier side quests), indented, with a "Side quest" badge.
- The "Not completed" filter treats it like a lesson. "All done in this section" depends on main-path lessons only; side quests that are not completed are still listed under that line.

**Lesson page (§4.5)**
- The header shows a "Side quest" badge next to the facts, and the breadcrumbs are the same as for a lesson.
- The completion card works as for a lesson.
- **Previous / Next** stay on the main path: a regular lesson's Previous / Next never point to a side quest. A side quest's Previous is its parent, and its Next is the main-path lesson after its parent.
- A regular lesson with side quests shows a **"Side quests" card** just before Previous / Next, with a link to each of them (title, duration, XP, status).

**Profile (§4.7)**
- Stats add "Side quests completed / total". "Lessons completed", "quizzes passed" and the average quiz score stay main-path only. Per-section cards keep counting main-path lessons; their "XP earned / XP available" includes side quests.

**Content check (§8)**
- Errors: a side quest without `parent`, a `parent` that isn't a regular lesson of the same section, `parent` on a lesson or boss, an id that doesn't match `<n>.S<order>`, a side quest without exactly one quiz.

---

## 4. Features

### 4.1 Routes

| Path | Page |
|---|---|
| `/` | Redirect to `/:lang`, using the detected locale (§6.3) |
| `/:lang` | **Course home**: map or list view |
| `/:lang/:sectionId` | Section intro + its lessons (list) |
| `/:lang/:sectionId/:lessonSlug` | **Lesson page** |
| `/:lang/profile` | Stats: XP, level, progress per section, completed boss levels |
| `/:lang/settings` | Language, theme, preferred view, reset progress |
| `*` | 404 page in the game style |

- If the first path segment looks like a locale code (`xx` or `xx-YY`) but is not supported, replace it with `en` (`/de/settings` → `/en/settings`). Otherwise, put `en` in front of the path (`/python-basics` → `/en/python-basics`). Keep the query string and hash.
- Lesson pages are lazy-loaded and code-split.

### 4.2 Course home and view switching

- A header shows the logo, the XP / level chip, a language switcher, and a link to the profile.
- A **view toggle** (segmented control: 🗺 Map / ☰ List) sits under the Continue card, above the view.
  - The current view is kept in the URL query (`?view=map|list`) so it can be bookmarked, and saved as a setting (`settings.preferredView`).
  - When there's no query parameter, use the saved setting. When there's no saved setting, use `list`.
  - Switching views does not reload content and keeps the "current lesson" focused.
- A **"Continue" button** always goes to the current lesson (§4.6): the first one that isn't completed.
  - It sits in a **Continue card** above the view: section, lesson ID and title, and its status.
  - Labels: "Start the journey" (no progress yet), "Continue" (some progress), and when every lesson is completed, a "Course completed" message instead of the button.
- Above the Continue card: the course progress ("12 / 80 lessons · 15%") with a progress bar.

### 4.3 Map view

#### 4.3.1 Layout
- Map coordinates use **map units**: x from 0 to 1000, and y from 0 to the section's `mapHeight`. Sections are stacked from top to bottom in order, so the total height is the sum of all `mapHeight`s.
- **Two layers, one coordinate system:**
  - **Art layer:** one `aria-hidden` SVG with the biome backgrounds, decorations and the route.
  - **Interactive layer:** HTML on top of the SVG, with the section banners and lesson nodes.
  - Both are drawn in **pixels**, from the same projection: `project({x, y}) → {px, py}`, with `sx = containerWidth / 1000` and `sy = max(sx, 0.55)`. On narrow screens, the map keeps its full width and stretches vertically, so nodes don't crowd together. All geometry (route, decorations) is computed in pixel space with this projection, so nothing is distorted.
  - Nodes, banners and tooltips have **fixed pixel sizes**, independent of the scale: lesson nodes 52px and boss nodes 68px; at least 44px on phones.
- The map is never wider than its container (no horizontal scroll). On desktop the container is at most ~880px wide and centered.
- **Section regions:** each region has a biome background (§7.3) with a soft wavy top edge that blends into the region above, plus decorations.
- **Section banner** (HTML): the number badge, biome icon, title, "3 / 4" progress and a link to the section page. It sits in the top 140 units of each region, which are reserved for it. Nodes are placed only between `y = 220` (leaving room for the "You are here" pin under the banner) and `y = mapHeight − 80`, and node x values are kept between 80 and 920.
- **DOM order and semantics:** the interactive layer is an `<ol>` of sections. Each item has its banner (an `h3`, under a visually hidden `h2` "Course map") followed by an `<ol>` of that section's nodes, in course order. Screen readers get a proper list, and Tab follows course order.

#### 4.3.2 Route
- A single path joins all lessons in course order, **across sections**, with a smooth curve (Catmull-Rom converted to cubic Bézier).
- The route is split into segments:
  - between completed lessons: solid line in the accent color
  - everything else: **dashed** (`stroke-dasharray`), muted color
- Optional: a slow dash animation on the segment leading to the current lesson. It's turned off when `prefers-reduced-motion` is set.

#### 4.3.3 Nodes
| State | Look |
|---|---|
| `new` | Biome color outline, lesson number |
| `in-progress` | Biome color, lesson number, a partial ring showing the latest quiz score |
| `completed` | Filled, check icon, small star |
| current (any state except `completed`) | + pulsing ring + player avatar marker ("you are here") |
| boss (any state) | Larger, castle/flag icon |
| side quest (any state) | Smaller, compass icon, on a spur beside its parent (§3.7) |

Every node is clickable; nothing is locked.

- **Caption:** under every node, a small label with the lesson **title** (in the content locale), at most two lines; longer titles end with "…". The full title is in the tooltip or card. The caption always stays inside the map's width: near the left or right edge it shifts inward instead of being cut off.

- **Devices with a mouse** (`(hover: hover)`): each node is an HTML `<a>` with an accessible name (e.g. "Lesson 1.03: Strings & f-strings, in progress, 2 of 3, 33 of 50 XP") and a visible focus style. On hover or focus, a **tooltip card** shows the title, summary, duration, XP and status. Clicking or pressing Enter opens the lesson.
- **Touch devices** (`(hover: none)`): each node is a `<button aria-expanded>`. Tapping it opens a small **lesson card** next to the node (a non-modal popover) with the same details and an "Open lesson" link. It closes on outside tap, on Escape, or when another node is tapped.
- When the map opens, it scrolls the current node into view (centered; smooth unless reduced motion is set) without moving focus. If the node is already visible, it doesn't scroll.
- A floating **"You are here"** button appears when the current node is scrolled out of view, and scrolls back to it.

#### 4.3.4 Automatic layout
If a lesson has no `map` field, place it with a zigzag: x alternates between 250 and 750 with small deterministic variations (seeded by the lesson ID, so the map never jumps between renders), and y is spread evenly between `220` and `mapHeight − 160` (the extra room keeps the last node's two-line caption clear of the next section's banner). Lessons that **do** have a `map` field keep their position, clamped to the allowed area. The content check warns when `map.y < 220`, `map.y > mapHeight − 80`, or `map.x` is outside 80–920. This lives in a pure function, `computeLayout(sections, lessons) → Map<lessonId, {x, y}>` (absolute coordinates), and has unit tests.

### 4.4 List view
- Sections are collapsible groups. The header shows the number, title, biome icon, and a progress bar with "x / y lessons".
- Each row shows the status icon, ID, title, duration and XP, plus a "Boss" or "Side quest" badge where needed (side quests: §3.7). Every row is a link. In-progress rows show the latest quiz score (e.g. "2 / 3").
- A filter shows All / Not completed. Inside a section where everything is completed, the lesson list is replaced by a single "All done in this section" line.
- The filter and the expanded sections are saved in the settings store, so they survive reloads.
- By default, the section containing the current lesson is expanded and the others are collapsed. The expanded state is saved.
- It's fully keyboard accessible and uses semantic lists (`<ol>`).

### 4.5 Lesson page
- **Header:** breadcrumbs (Course › Section › Lesson), title, duration, XP. Shows a "Not translated yet, showing English" badge when the fallback is used (§6.2).
- **Body:** the rendered Markdown (§3.6).
- **Layout:** the lesson page is **wider** than the other pages.
  - The header block (breadcrumbs, title, facts), the content panel, the completion card and Previous / Next all share **one column**, as wide as the regular page content (1104px at 1280px). The lesson text fills the content panel.
  - **Wide screens (≥ 1440px):** the table of contents is a second column to the **right** of that column (≈256px + gap), spanning the whole page height. The lesson page's container grows to fit both (≈1392px), centered.
  - **Below 1440px:** there's no room beside the content, so the table of contents is the collapsible "On this page" block above the content (the same one phones use).
- **Table of contents:** built from `##`/`###` headings, highlighting the section currently being read (decided from the heading positions while scrolling). In the right column (≥ 1440px), it **stays visible while the page scrolls** (sticky, a small gap below the top of the screen). If it's taller than the screen, it scrolls on its own.
- **Quiz component:**
  - One question at a time, on a card with "Question 2 of 3". The learner picks an option (radio group), presses **Check**, sees the feedback, then **Next**. After the last question: the score, 1–3 stars, and **Try again**.
  - Options are shown in a shuffled order, which stays the same during one attempt. The stored `answer` index refers to the original order.
  - After the user picks an answer, show whether it's correct and the explanation.
  - The quiz can be retaken as often as the learner likes. Every finished attempt replaces the saved result (§4.6), and the results card says what changed (XP up or down, completed or not).
- **Footer:** a completion card (see §4.6: lessons are completed by passing their quiz; boss levels have a "Complete" button), then Previous / Next links. Previous / Next are always links. Side quests: see §3.7 for the "Side quests" card and how Previous / Next skip them.
- Code blocks have a copy button with an "Copied!" confirmation for screen readers.

### 4.6 Progress and XP

Every lesson is **open from the start**. Nothing is locked. Learners collect XP by passing quizzes, in any order.

```ts
interface ProgressState {
  version: 1;
  quiz: Record<LessonId, { correct: number; total: number; at: string }>;  // LATEST attempt, replaced every time
  bosses: Record<LessonId, { completedAt: string }>;                       // boss levels (no quiz)
}
```

- **Only facts are stored.** XP, level, statuses and "current lesson" are **derived** from `ProgressState` + the course content, never stored.
- **Quiz result:** every finished attempt **replaces** the saved result for that lesson, even when it's lower.
- **Passed** = the latest attempt has **all answers correct**.
- **Lesson status** (`new` | `in-progress` | `completed`):
  - regular lesson: `new` with no attempt, `in-progress` when the latest attempt isn't perfect, `completed` when it is. A worse retry can turn a completed lesson back into `in-progress`.
  - boss level: `completed` once its "Complete" button was pressed (no undo), otherwise `new`.
- **Current lesson** ("you are here"): the first lesson in course order that isn't `completed`. When everything is done, there's none. Side quests are never the current lesson (§3.7).
- **XP follows the latest result:**
  - regular lesson: `round(meta.xp × correct / total)` of the latest attempt, so a perfect quiz gives the full `meta.xp` and partial scores give partial XP. XP **can go down** after a worse retry.
  - boss level: `meta.xp` when completed.
  - Records for lesson IDs that no longer exist in the content give no XP.
- **Quiz size changes:** the content index stores each lesson's number of quiz questions (`quizSize`). A saved result whose `total` differs from the current `quizSize` (a question was added or removed since) counts as `in-progress`, never `completed`, and the results card / completion card say "This quiz has changed since your last attempt". XP still uses `correct / total` of the saved result.
- **Course progress (100%)** = completed lessons ÷ all lessons. So every quiz must be passed and every boss completed. Side quests are not part of this (§3.7).
- **Level:** `level = floor(sqrt(xp / 100)) + 1`. Level *n* starts at `100 × (n−1)²` XP. Progress to the next level is shown as a bar. Because XP can go down, the level can too. That happens without any announcement.
- **Content rule:** every regular lesson has exactly one quiz, and boss levels have none (enforced by `content:check`).
- **Reset progress** (settings) asks for confirmation first and clears progress only, not settings.
- **Storage:** localStorage key `pj-progress`, validated with zod when loaded. Invalid data is ignored (progress starts empty) and a warning is logged. Changes made in another browser tab are picked up.
- All rules live in `src/domain/progress.ts` as **pure functions**. The zustand store only calls them.

### 4.7 Profile page
- **Level card:** a large level badge (a shield shape with the level number), total XP, and a progress bar to the next level ("50 XP to level 4").
- **Stats:** lessons completed / total, quizzes passed / total, average latest quiz score (percentage, over lessons with at least one attempt; "—" when there are none), boss levels completed / total, side quests completed / total (§3.7).
- **Sections:** one card per section in its biome colors: number, icon, title, completed / total, XP earned / XP available, and a link to the section.
- **Boss badges:** one badge per boss level. Earned badges are in full color with the completion date. Unearned ones are a muted silhouette with the boss title and "Not yet".
- **Empty state:** with no progress at all, a friendly message and a "Start the journey" button instead of the stats.

### 4.8 Settings page
Language (§6), theme (`system` | `light` | `dark`), preferred view, reset progress.

---

## 5. Architecture

### 5.1 Folder structure

The repository is a monorepo. The backend is added in Phase 2. Lesson content sits at the repository root, so the frontend and (later) the backend importer both read the same files.

```
python-journey/                 # repository root (this folder)
  course-outline.md
  technical-spec.md
  prompts/                      # Sonnet prompts, one per milestone
  content/                      # lesson content (§3), shared
  frontend/                     # the React app (Phase 1)
  backend/                      # Phase 2, not created yet
```

The frontend reads `../content` through `import.meta.glob`. `vite.config.ts` sets `server.fs.allow` to include the repository root.

Inside `frontend/`:

```
src/
  app/                  # app shell, router, providers
  pages/                # route components (CourseHome, SectionPage, LessonPage, Profile, Settings, NotFound)
  features/
    map/                # MapView, MapNode, MapRoute, layout.ts, biomes
    list/               # ListView, SectionGroup, LessonRow
    lesson/             # LessonContent, markdown components, Quiz, Callout, CodeBlock, Toc
    progress/           # store, hooks, XpChip, LevelBar
    settings/
  domain/               # pure TS: types, progress rules, course ordering, layout math
  data/
    contentRepository.ts      # interface
    localContentRepository.ts # Phase 1 implementation (Vite import.meta.glob)
    schemas.ts                # zod schemas for section.json, meta.json, frontmatter, quiz
  i18n/                 # i18next setup, supported locales
  locales/
    <locale>/common.json   # en, uk, ...
  styles/
    tokens.css          # design tokens
    global.css
  components/           # shared UI: Button, Badge, Tooltip, ProgressBar, SegmentedControl, Modal
scripts/
  check-content.ts      # content validation (§8), reads ../content
```

### 5.2 Domain types

```ts
type Locale = 'en' | 'uk';          // extend as translations are added
type LessonId = string;             // "1.03", "1.B", "1.S1"
type LessonStatus = 'new' | 'in-progress' | 'completed';   // "current" is a separate flag (§4.6)

interface Section {
  id: string; number: number; biome: Biome; mapHeight: number;
  title: string; summary: string;      // resolved for the active locale
  lessonIds: LessonId[];               // main path, in order
  sideQuestIds: LessonId[];            // side quests, in order (§3.7)
  isFallback: boolean;                 // true if English shown instead of the active locale
}

interface LessonMeta {
  id: LessonId; slug: string; sectionId: string; order: number;
  type: 'lesson' | 'boss' | 'side'; xp: number; durationMin: number;
  parent?: LessonId;                   // side quests only (§3.7)
  map?: { x: number; y: number };
  title: string; summary: string; isFallback: boolean;
}

interface LessonContent extends LessonMeta {
  body: string;                        // Markdown without frontmatter
}
```

### 5.3 Data access layer (swappable)

```ts
interface ContentRepository {
  getCourse(locale: Locale): Promise<{ sections: Section[]; lessons: LessonMeta[] }>;
  getSectionIntro(sectionId: string, locale: Locale): Promise<{ body: string; isFallback: boolean }>;
  getLesson(sectionId: string, slug: string, locale: Locale): Promise<LessonContent>;
  getCoverage(): Promise<Record<Locale, number>>;   // 0–100, share of section + lesson files translated
}
```

- **Phase 1:** `LocalContentRepository` uses `import.meta.glob`:
  - `section.json`, `meta.json` and the **frontmatter** of every locale file are loaded eagerly (they're small, and the map needs them). A small Vite plugin handles a `?frontmatter` import query: it returns only the parsed frontmatter, so the bodies don't end up in the main bundle.
  - Lesson **bodies** are loaded lazily (`?raw`, `eager: false`), so each lesson is its own chunk.
  - Every file is validated with zod. An invalid file throws a clear error naming the file path.
  - Missing content (unknown section or slug) rejects with a `ContentNotFoundError`, which pages show as the 404 page.
- **Phase 2:** `ApiContentRepository` uses the same interface and calls the backend (§9).
- Components only use the repository through hooks (`useCourse()`, `useLesson()`), never directly. The repository instance is provided with React context.

Progress also goes through an interface (`ProgressRepository`, with `load()` / `save()`), so Phase 2 can sync it to the server.

---

## 6. Internationalization

### 6.1 UI strings
- Use `react-i18next`, with namespace `common` (add more namespaces only if needed).
- Files: `src/locales/<locale>/common.json`. English is the reference file. Keys are hierarchical (`map.youAreHere`, `lesson.complete`, `settings.resetConfirm`).
- **No hard-coded user-facing strings** in components. This includes `aria-label`s and tooltips.
- Use i18next pluralization for counts (`lesson_one`, `lesson_other`).
- Format numbers and dates with `Intl`, using the active locale.

### 6.2 Lesson content
- Load `<locale>.md` when it exists, otherwise `en.md`, and set `isFallback: true`.
- Fallback works **per lesson**: a partly translated course still works.
- The language switcher shows each locale's translation coverage (e.g. "Українська, 35%"), calculated from the files that exist.

### 6.3 Locale resolution
1. The `:lang` URL parameter, if supported
2. A previously saved choice (settings)
3. The browser language (`i18next-browser-languagedetector`)
4. `en`

When the language changes, the URL `:lang` and `<html lang>` update.

### 6.4 Adding a new language (must stay this simple)
1. Add the code to `SUPPORTED_LOCALES` in `src/i18n/locales.ts`, with its native name.
2. Add `src/locales/<code>/common.json`.
3. Add `<code>.md` files next to the English ones, one at a time if needed.

The content check reports missing UI keys and untranslated lessons for each locale.

### 6.5 Future-proofing
- Use CSS logical properties (`margin-inline-start`, etc.), so a right-to-left language would only need `dir="rtl"`.
- Avoid text inside SVG artwork. All map labels (banners, node numbers, tooltips) are HTML in the interactive layer, filled from i18n.

---

## 7. Visual design

### 7.1 Style direction
A friendly adventure-game look: a hand-drawn map with soft shadows, rounded "chunky" buttons that press down when clicked, and bright biome colors on a parchment-like background. It should feel playful, but long lessons must stay easy to read: the lesson page uses a calm reading layout (comfortable font size and line height, generous spacing), with the text filling the content panel.

### 7.2 Design tokens (`src/styles/tokens.css`)
- Colors are defined only as CSS custom properties: `--color-bg`, `--color-surface`, `--color-text`, `--color-text-muted`, `--color-accent`, `--color-success`, `--color-warning`, `--color-muted-node`, `--color-route`, `--color-route-done`, plus a `--biome-<name>-*` set for each biome.
- **Light and dark themes:** tokens are redefined under `[data-theme="dark"]` and `@media (prefers-color-scheme: dark)` (when the theme is `system`).
- Fonts:
  - headings: **Nunito** (rounded, playful, has Cyrillic). Every font must support Latin and Cyrillic.
  - body: **Inter**
  - code: **JetBrains Mono**
- Spacing scale (4px base), radius scale, shadow scale (including the "chunky" bottom shadow for buttons).
- Contrast: body text meets WCAG AA in both themes.

### 7.3 Biomes (one per section)

| # | Section | Biome | Mood |
|---|---|---|---|
| 1 | Python Basics | `meadow` | green fields, a winding path, trees |
| 2 | Python Intermediate | `forest` | a dense old forest: tall pines, mushrooms, ferns, a stream |
| 3 | MySQL Basics | `mines` | caves, crystals, mine carts (tables = cart rows) |
| 4 | Python Framework | `forge` | mountains, an anvil, smoke |
| 5 | Developing Application | `village` | houses, a workshop, scaffolding |
| 6 | Learn React | `sky` | floating islands, clouds, ⚛ shaped stars |
| 7 | Full Stack | `castle` | the final castle, banners, the end goal |

Biome art is built from **inline SVG shapes made in code** (no image files are needed for Phase 1), so it scales cleanly and supports both themes. Each biome is one component: `<Biome name="meadow" width={1000} height={mapHeight} />`.

### 7.4 Motion
- Node pulse, button press, and the XP "+50" pop.
- **Confetti** (a small hand-written canvas effect, no library): a small burst from the quiz card when a lesson becomes completed; a bigger burst when a boss level is completed, on level up (from the XP chip), and when the whole course is completed. Never on page load, on reset, or for changes from another tab.
- All non-essential motion is turned off under `prefers-reduced-motion: reduce`.

### 7.5 Responsive
- Breakpoints: `<640` (phone), `640–1023` (tablet), `≥1024` (desktop). Two extra ones for the header only: below `768` it becomes one row with a menu button; below `400` the logo shows only its mark. The lesson page adds one more: at `1440` and up, the table of contents moves beside the content. All values live in `src/lib/breakpoints.ts`.
- Phone: 16px side padding, no horizontal scroll, the table of contents moves to a collapsible "On this page" block, and tooltips open on tap.

---

## 8. Content validation (`npm run content:check`)

A Node script (run with `tsx`) that reuses the zod schemas from `src/data/schemas.ts`.

**Errors** (exit code 1):
- `section.json` / `meta.json` fails its schema
- a section or lesson is missing `en.md`
- a frontmatter field is missing
- duplicate section IDs, lesson IDs or slugs within a section
- the folder prefix doesn't match `number` / `order`
- an invalid `quiz` block (YAML or schema), or more than one quiz block
- a regular lesson without a quiz block, or a boss level with one
- a side-quest rule is broken (§3.7)
- a `map` coordinate outside the section bounds
- a locale file with an unsupported locale code

**Warnings:**
- a lesson template heading is missing (§3.5). Checked in `en.md` only, because translations use translated headings. Boss levels don't need the Quiz heading.
- every question in a quiz uses the same `answer` index (learners could guess the pattern)
- an unknown directive
- a code block without a language
- missing translations: a per-locale coverage table for lessons and UI keys

It runs in CI and as a pre-commit check (optional: `lint-staged`).

---

## 9. Phase 2 preview (backend contract)

This doesn't depend on the framework choice. It will be detailed when Phase 2 starts (FastAPI).

### 9.1 API (REST, JSON, `/api/v1`)

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/register` | Create a user |
| POST | `/auth/login` | Get an access token (JWT) |
| GET | `/me` | Current user |
| GET | `/course?locale=uk` | Sections + lesson metadata (the `getCourse` shape) |
| GET | `/sections/{sectionId}/lessons/{slug}?locale=uk` | Lesson content (the `getLesson` shape) |
| GET | `/me/progress` | Progress state |
| PUT | `/me/progress/bosses/{lessonId}` | Mark a boss level complete |
| PUT | `/me/progress/quizzes/{lessonId}` | Save the latest quiz attempt (replaces the previous one) |

The response shapes match the TypeScript interfaces in §5.2–5.3, so the frontend only swaps the repository implementation.

### 9.2 Database (MySQL), first draft
`users`, `sections`, `section_translations (section_id, locale, title, summary, body)`, `lessons`, `lesson_translations (lesson_id, locale, title, summary, body)`, `boss_completions (user_id, lesson_id, completed_at)`, `quiz_attempts (user_id, lesson_id, correct, total, created_at)` (all attempts kept for statistics; the latest one counts).

The Markdown files stay the source of truth. An import command loads them into the database.

---

## 10. Quality requirements

| Area | Requirement |
|---|---|
| Accessibility | WCAG 2.2 AA; full keyboard navigation of the map and the list; visible focus; screen-reader labels on all nodes; `jsx-a11y` lint passes |
| Performance | Lighthouse ≥ 90 (Performance, Accessibility, Best Practices) on the home page; lesson bodies lazy-loaded; initial JS ≤ 250 KB gzipped |
| Browser support | Latest 2 versions of Chrome, Firefox, Safari, Edge |
| Testing | Unit tests for every function in `domain/` and for `computeLayout`; component tests for the view toggle, quiz, lesson completion and locale fallback; coverage ≥ 80% for `domain/`. **End-to-end** (Playwright, system Chrome, production build): no horizontal overflow at 320 / 375 / 768 / 1280px on the main routes, no serious or critical axe violations in light and dark themes, and a learner flow (open a lesson, pass its quiz, see XP and completion). |
| Code quality | `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run content:check` and (from M7 on) `npm run e2e` all pass before a milestone is accepted |

---

## 11. Milestones (each one becomes a Sonnet prompt)

| # | Milestone | Done when |
|---|---|---|
| **M1** | Scaffold: Vite + TS + ESLint/Prettier + Vitest, folder structure, design tokens, fonts, theme switching, i18n setup, router with `/:lang` | The app runs; there are empty pages for each route; the language and theme switches work; lint, typecheck and tests pass |
| **M2** | Content layer: schemas, `LocalContentRepository`, hooks, `content:check` script, **two sample sections with 3 lessons each + 1 boss** (placeholder content, with one `uk.md` to test the fallback) | `content:check` passes; the hooks return typed data; the fallback flag works; tests pass |
| **M3** | Lesson page: Markdown rendering, callouts, solution blocks, code blocks with copy, interactive quiz, table of contents, previous / next. Section intros rendered too. | Matches §3.6 and §4.5, except the parts that need progress |
| **M4** | Progress domain + store: quiz results, statuses, XP, levels, persistence, XP chip, settings page; the lesson page gets the completion card and boss "Complete" button | Unit tests cover all rules; reset works; matches §4.6 and §4.8 |
| **M5** | List view + view toggle (URL + saved setting) + Continue button | Matches §4.2 and §4.4 |
| **M6** | Map view: layout function, biomes, route segments, nodes, tooltips, auto-scroll, keyboard access | Matches §4.3; it works on phone width |
| **M7** | Profile page, celebrations, 404 page, final accessibility and performance pass, optional Playwright smoke test | Matches §4.7 and §10 |
| **M10** | Side quests (§3.7): content schema and check, progress rules, map spur and node, list rows, lesson page card and Previous / Next, profile stat | Matches §3.7; unit tests cover the progress and layout rules; an e2e test covers a side quest once real side-quest content exists |

After M7, lessons are created section by section from [course-outline.md](course-outline.md) using the lesson-generation prompt.

---

## 12. Open decisions

- [x] Backend framework for Phase 2: FastAPI
- [ ] Second language and its code (the spec assumes `uk` as an example)
- [x] App name: **Python Journey**
- [x] Hosting: localhost only for now (`npm run dev` / `npm run preview`). Keep the build static so it can be deployed later without changes.
