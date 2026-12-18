# Technical Specification: Engineer Journey

> Status: draft v1 (2026-11-12)
> Related: [course-outline.md](course-outline.md) (course catalog and lesson list)

---

## 1. Overview

A web app for following a Python full-stack program made of several courses. Lessons are shown as a **game-style world map**: each lesson is a point on the map, and a dashed route connects the points in order. The same lessons can also be shown as a **plain list**, and the user switches between the two views.

### 1.1 Phases

| Phase | Scope | Backend |
|---|---|---|
| **Phase 1 (this spec)** | Frontend only. Lesson content is Markdown in the repo, progress is saved in the browser. | None |
| **Phase 2** | The learner builds the backend during the program. Users, progress sync and an API replace localStorage. | FastAPI + MySQL |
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
  categories/
    01-languages/
      category.json         # id, number, icon
      en.md                 # title (English, required)
      uk.md                 # translation (optional)
  courses/
    01-python-basics/
      course.json           # language-independent course data
      en.md                 # course title + intro (English)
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
    02-mysql-basics/
      ...
```

Rules:
- Folder names start with a two-digit order number so they sort in the file system. Boss levels use the prefix `99-`.
- The **language-independent** data (`course.json`, `meta.json`) is never duplicated per language.
- Locale files are named `<locale>.md`, where `<locale>` is a supported locale code (§6).
- `en.md` is **required** for every course and every lesson.

### 3.2 `course.json`

```json
{
  "id": "python-basics",
  "number": 1,
  "biome": "meadow",
  "category": "languages",
  "mapHeight": 1400,
  "world": { "x": 420, "y": 1180, "r": 240 },
  "groups": [
    { "id": "setup", "lessons": ["installing-python", "venv-and-pip", "hello-world"] }
  ]
}
```

| Field | Type | Rule |
|---|---|---|
| `id` | string | kebab-case, unique |
| `number` | int | 1..n, unique, must match the folder prefix |
| `biome` | enum | `meadow` \| `forest` \| `mines` \| `forge` \| `village` \| `sky` \| `castle` \| `prairie` (see §7.3) |
| `icon` | enum, optional | Shown instead of the biome's icon wherever the course appears (course list, table of contents, world map, course page, Continue card, profile): one of the group icons, or one of the icons drawn in the Lucide style for languages and databases: `python` (two snakes, like its logo), `gopher` (Go), `dolphin` (MySQL) or `elephant` (PostgreSQL). |
| `category` | string | Id of the category (§3.2.1) the course is listed under in the course list (§4.4). |
| `mapHeight` | int | Height of this course's map area in map units. Width is always 1000. |
| `status` | enum, optional | `available` (default) or `planned`. A planned course has no lessons yet: it shows as a locked "Coming soon" zone, and its page says what it will require (§4.2.1). |
| `requires` | array, optional | Courses that must be finished first: every required lesson has a quiz result, whatever the score, and the boss level is completed. Each entry is a course id, or a list of ids of which **any one** is enough: `[["python-intermediate", "golang-intermediate"], "mysql-basics"]`. Until every entry is met the course is **locked** (§4.2.1). Default `[]`. Requirements may point to later courses but must not form a cycle. Courses without them are free to start (MySQL Basics, Learn React). |
| `world` | object | The course's zone on the world map (§4.2): centre `x` (0–4000), `y` (0–2200) and radius `r` (80–600), in world units. Placed by hand. |
| `groups` | array, optional | Headings of the course's table of contents (§4.4) and its zones on the course map (§4.3.5): `id` (kebab-case), `icon` (optional, one of `book` (default), `blocks`, `boxes`, `braces`, `code`, `database`, `compass`, `file`, `globe`, `hammer`, `landmark`, `layers`, `microscope`, `network`, `package`, `rocket`, `server`, `wrench`) and `lessons` (lesson **slugs**, which stay stable when ids are renumbered). Every regular lesson is in exactly one group; the boss is in none (it is always listed last). |

Group titles are translatable, so they live in the course's locale files, in a `groups` map in the frontmatter (`groups: { setup: "Setup & first steps" }`). A missing translation falls back to English.

### 3.2.1 `category.json`

A category is a heading of the course list (§4.4). Its folder is `content/categories/NN-id/`.

```json
{ "id": "languages", "number": 1, "icon": "code" }
```

| Field | Type | Rule |
|---|---|---|
| `id` | string | kebab-case, unique; courses name it in `category` |
| `number` | int | Order of the headings; unique, must match the folder prefix |
| `icon` | enum | One of the group icons (§3.2) |

The locale files have only a `title` in the frontmatter (at most 60 characters) and no body. A missing translation falls back to English. `content:check` reports an unknown category in a `course.json`, and warns about a category without courses.

### 3.3 Lesson `meta.json`

```json
{
  "id": "1.03",
  "slug": "strings-and-f-strings",
  "order": 3,
  "type": "lesson",
  "xp": 50,
  "durationMin": 35
}
```

| Field | Type | Rule |
|---|---|---|
| `id` | string | `<course number>.<two-digit order>`, or `<n>.B` for a boss level |
| `slug` | string | kebab-case, unique within the course, used in URLs |
| `order` | int | Must match the folder prefix. Boss = 99. |
| `type` | enum | `lesson` \| `boss` |
| `xp` | int | lesson: 30–80, boss: 150–300 |
| `durationMin` | int | Estimated minutes |
| `optional` | bool (optional) | Default `false`. Extra material: always open, and the lessons after it don't wait for it (§4.6.1). Not for a boss level. Positions on the map are always computed (§4.3.4). |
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

Course `en.md` uses the same frontmatter (`title`, `summary`). Its body is the course intro shown on the course page.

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

**Lesson blocks** (fenced code blocks with a YAML body, like the quiz) make the explanation more visual and interactive. They are drawn in the course's biome colors. `content:check` validates each one and reports errors with their line; in the app an invalid block shows a short "This block couldn't be loaded" note.

| Language | Body | Shows |
|---|---|---|
| `scene` | `biome`, `caption` | A strip of the biome's map art with a caption (the art is hidden from screen readers) |
| `timeline` | 2–12 items: `when` (year or text), `title`, `text?`, `icon?` | Events on a vertical line |
| `facts` | 2–6 items: `value`, `label`, `icon?` | Big figures in cards |
| `flow` | 2–6 items: `icon`, `title`, `text?` | Steps joined by arrows: across on wide screens, down on narrow ones |
| `tabs` | `label` (name of the tab list), 2–6 `tabs`: `title`, `body` (Markdown) | One panel at a time; arrow keys, Home and End switch tabs |
| `check` | One quiz question (same fields as above) | A "Quick check" with instant feedback and Try again. Not scored |

`icon` is one of: book, calendar, cloud, code, cpu, file, flag, gauge, globe, laptop, layers, package, rocket, server, shield, sparkles, terminal, timer, users, wrench, zap. Timeline, facts and flow items rise into view while scrolling where the browser supports scroll-driven animations, and never with reduced motion.

**Code blocks:** fenced, with a language (`python`, `sql`, `bash`, `tsx`, `ts`, `json`, ...). Each has a copy button. A first-line comment like `# file: main.py` is shown as a filename label and removed from the displayed code.

---

## 4. Features

### 4.1 Routes

| Path | Page |
|---|---|
| `/` | Redirect to `/:lang`, using the detected locale (§6.3) |
| `/:lang` | **Home**: overall progress, the Continue card and the **world map** of all courses |
| `/:lang/:courseId` | **Course page**: progress row, header with the summary and "More details", and the course map |
| `/:lang/:courseId/:lessonSlug` | **Lesson page** |
| `/:lang/profile` | Stats: XP, level, progress per course, completed boss levels |
| `/:lang/settings` | Language, theme, reset progress |
| `*` | 404 page in the game style |

- If the first path segment looks like a locale code (`xx` or `xx-YY`) but is not supported, replace it with `en` (`/de/settings` → `/en/settings`). Otherwise, put `en` in front of the path (`/python-basics` → `/en/python-basics`). Keep the query string and hash.
- Lesson pages are lazy-loaded and code-split.

### 4.2 App layout, home and world map

- **App frame:** full screen width, no centred column. The header runs across the top (logo, Profile / Settings, XP / level chip, language and theme) and the footer across the bottom. Between them, the **sidebar** (§4.4) on the left and the **main area** on the right. The main area has only a small padding; pages that are read (lesson, profile, settings) keep a readable maximum width inside it.
- **Home (`/:lang`):**
  - The overall progress ("12 / 80 lessons · 15%") as one full-width row at the top, the text followed by the bar. The page's `h1` ("Your journey") is for screen readers only.
  - A **"Continue" button** goes to the current lesson (§4.6) of the course the learner worked in **last** (the same course as the "You are here" pin); once that course is completed, to the first lesson without a result in any course. It sits in a **Continue card**, one thin row: course, lesson ID and title, and its status, with the button at the end (it wraps on narrow screens). Labels: "Start the journey" (no progress yet), "Continue" (some progress), and when every lesson is completed, a "You completed every course!" message instead of the button.
  - The **world map**.
- **World map:**
  - One solid land with no sea; each course is a **zone** in its biome (§7.3), placed by hand with `world` in `course.json` (§3.2) inside a fixed box of 4000 × 2200 world units. Zones have no gaps between them: each point goes to the nearest zone (power distance, measured through a few overlapping waves so borders meander instead of running straight), so neighbours share one border, while the outer edges stay wavy. Where several zones meet around a spot that none of them reaches, the spot is land too (it goes to the nearest zone), so the land has no holes; a bay that opens to the outside stays open. Open zones are slightly muted and light up, with a soft transition, while the pointer is over the zone or its label; a click on any zone opens its course too. Around the zones the land goes on: hills, woods and rocks laid out on a fixed grid of the world (never from the course list), under **mist**. The mist lifts around available courses and between neighbouring ones; planned courses show faintly through it. So a new course, planned or available, clears mist off land that was already there instead of appearing from nowhere. There is no road between zones: the journey is not a fixed order. Shapes and decorations are seeded by the course id, so they never jump between renders. All of this is pure geometry in `features/world/geometry/`, with unit tests.
  - Each available zone has a label that is a **link** to the course: biome icon in a progress ring, "Python Basics" and "x / y lessons". Course numbers are never shown; `number` only orders the courses. The zone of the course the learner worked in **last** (the latest quiz attempt or completed boss level, by its saved date) shows a "You are here" pin; with no progress yet, the zone of the current lesson does. **Planned** courses lie under the mist with a muted "Coming soon" label and a clock icon; while a planned zone is small on screen (radius under 110px) its label shrinks to the icon, and the title shows on hover or focus (it stays in the link name). Every label keeps its own size until it would be wider than 70% of its zone's drawn width; then it shrinks with the map. Hover or focus shows it at full size, above the others. **Locked** courses are greyed out (outside the mist), with "Complete Python Basics first" (a choice reads "Complete Python Intermediate or Golang Intermediate, MySQL Basics and Course Backend first"). Both labels are links to the course page, which says what to complete (§4.2.1).
  - **Pan and zoom:** drag to move, the wheel zooms around the cursor, two fingers pinch. Buttons zoom in, zoom out and show the whole map; with the map focused, `+`, `−` and `0` do the same. The zoom stays between 0.75× and 5× of "fit everything", and the centre of the screen can't leave the land. A click at the end of a drag doesn't open a zone. Focusing a zone by keyboard brings it into view. The first view fits the whole land.
  - DOM: a visually hidden `h2` "World map", then an `<ol>` of zone labels in course order, positioned over an `aria-hidden` SVG.

#### 4.2.1 Locked courses
- A course with `requires` (§3.2) is locked while any requirement isn't met; a choice is met by finishing any one of its courses. A course is **finished** when each of its required lessons has a result (any quiz score, or a completed boss level); the notice says so under the list. A required course without lessons (planned) never counts as finished.
- Locked and planned courses are links in the course list and on the world map, with a lock and what to complete first (or "Coming soon").
- The course page of a locked course shows the progress row, the header (with "More details") and a "This course is locked" notice: "To open it, complete:", then every requirement with a check mark when met (alternatives joined by "or", each course a link), a button to the first course still to complete and a secondary "Back to the world map" button, but no map. A planned course shows the header without progress or "More details", and a "Coming soon" notice with the same list when it has requirements. A lesson URL shows the lesson header and the same notice instead of the lesson. The sidebar shows the course list, not its table of contents.
- The current lesson is the first required lesson without a result, in course order (§4.6). While every available course only requires earlier ones it is always in an open course; otherwise Continue leads to the lock notice, which says what to finish.

### 4.3 Course map

#### 4.3.1 Layout
- **Course page (`/:lang/:courseId`):** the course progress ("5 / 27 completed") as one full-width row at the top, the text followed by the bar, like the home page. Then the header, plain on the page background: biome icon, title (`h1`), the short summary and a **"More details"** button (`aria-expanded`, `aria-controls`) that shows or hides the course intro (§3.3) below it; its label turns into "Fewer details". Then the map of that one course, as wide as the main area, without a course banner (the header already has the title and the progress row): its road starts at `y = 140`, which leaves room for the "You are here" pin.
- The map component can also stack several courses, which is how its tests use it. (The component can also stack several courses, which is how its tests use it.)
- Map coordinates use **map units**: x from 0 to 1000, and y from 0 to the course's `mapHeight`. When several courses are shown, they are stacked from top to bottom in order, so the total height is the sum of their `mapHeight`s.
- **Two layers, one coordinate system:**
  - **Art layer:** one `aria-hidden` SVG with the biome backgrounds, decorations and the route.
  - **Interactive layer:** HTML on top of the SVG, with the course banners and lesson nodes.
  - Both are drawn in **pixels**, from the same projection: `project({x, y}) → {px, py}`, with `sx = containerWidth / 1000` and `sy = min(max(sx, 0.55), 0.8)`. The upper cap keeps a full-width map on a wide screen from growing too tall. On narrow screens, the map keeps its full width and stretches vertically, so nodes don't crowd together. All geometry (route, decorations) is computed in pixel space with this projection, so nothing is distorted.
  - Nodes, banners and tooltips have **fixed pixel sizes**, independent of the scale: lesson nodes 52px and boss nodes 68px; at least 44px on phones.
- The map fills the width of the main area and is never wider than it (no horizontal scroll).
- **Course regions:** each region has a biome background (§7.3) with a soft wavy top edge that blends into the region above, plus decorations.
- **Course banner** (HTML): the number badge, biome icon, title and "3 / 4" progress (plus a link to the course page when several courses are shown). It sits in the top 140 units of each region, which are reserved for it. Nodes are placed only between `y = 220` (leaving room for the "You are here" pin under the banner) and `y = mapHeight − 160`.
- **DOM order and semantics:** the interactive layer is an `<ol>` of courses. Each item has its banner (an `h3`, under a visually hidden `h2` "Course map") followed by an `<ol>` of that course's nodes, in lesson order. Screen readers get a proper list, and Tab follows lesson order.

#### 4.3.2 Route
- A single path joins all lessons in catalog order, **across courses**. Inside a course it follows the road of §4.3.4; between courses it is a smooth curve (Catmull-Rom converted to cubic Bézier).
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

A **locked** lesson (§4.6.1) is not a link or button: its node shows a lock on a dashed outline, and its name ends with ", Locked". Every other node is clickable.

- **Caption:** under every node, a small label with the lesson **title** (in the content locale), at most two lines; longer titles end with "…". The full title is in the tooltip or card. The caption always stays inside the map's width: near the left or right edge it shifts inward instead of being cut off.

- **Devices with a mouse** (`(hover: hover)`): each node is an HTML `<a>` with an accessible name (e.g. "Lesson 1.03: Strings & f-strings, in progress, 2 of 3, 33 of 50 XP") and a visible focus style. On hover or focus, a **tooltip card** shows the title, summary, duration, XP and status. Clicking or pressing Enter opens the lesson.
- **Touch devices** (`(hover: none)`): each node is a `<button aria-expanded>`. Tapping it opens a small **lesson card** next to the node (a non-modal popover) with the same details and an "Open lesson" link. It closes on outside tap, on Escape, or when another node is tapped.
- When the map opens, it scrolls the current node into view (centered; smooth unless reduced motion is set) without moving focus. If the node is already visible, it doesn't scroll.
- A floating **"You are here"** button appears when the current node is scrolled out of view, and scrolls back to it.

#### 4.3.4 Automatic layout
Positions are always computed; lessons have no position in their content. Each course gets a **serpentine road**: horizontal runs between x = 170 and x = 830, from `y = 220` down to `mapHeight − 160`, one run for about every 4 lessons (at least 2 runs). Runs bow gently up and down, and each turn is rounded: a quarter circle, a short straight part and another quarter circle (radius up to 165 units, never more than half the gap between runs). The lessons sit at **equal distances along the road**, so most of them are on the runs, not on the turns. A single lesson sits at (500, 220). This lives in a pure function, `computeLayout(courses, lessons) → { positions, regions, legs }` (absolute coordinates; `legs` are the road points between consecutive lessons, which the route draws), with unit tests. Everything is deterministic, so the map never jumps between renders.

#### 4.3.5 Group zones
When a course has `groups` (§3.2), its map is split into one zone per group:
- A **divider** crosses the road halfway (by length) between the last lesson of one group and the first lesson of the next. Where they meet on a run, it runs between that run and the ones above and below it, and drops across the run at that point. Where they meet in a turn, it runs between the two runs into the turn, then crosses the road at right angles. So every lesson lies in its group's zone. Dividers go from one edge of the map to another, with rounded corners and a gentle wave (seeded), drawn as a faint dashed line.
- **Tones:** the zones get darker step by step towards the boss: the first group has the biome background, and each next one is mixed with a little more black, up to `--map-zone-shade` for the last group (40% in the light theme, 65% in the dark one, where the background is already dark).
- This is pure geometry (`geometry/groupZones.ts`), in map units, with unit tests: every lesson is in its own group's zone and clear of every divider, wherever two groups meet.

### 4.4 Sidebar

- **What it shows follows the URL:** under `/:lang/:courseId/*` (an available course that is not locked) it is that course's **table of contents**; on every other page (home, profile, settings, 404) it is the **course list**. Nothing about it is stored except the collapsed state.
- **Course list:** every course under its category heading (§3.2.1), by number inside a heading. A heading (`h3`) shows the category icon in an accent square and the title; it is not interactive. Each course: biome icon, "Python Basics", "x / y lessons" and a small progress bar. Planned and locked courses are muted: a planned one has a clock icon and "Coming soon", a locked one a lock and "Complete … first"; they link to the course page (§4.2.1).
- **Table of contents:** "← All courses" (to `/:lang`), the course title (`h2`), a "Course map" item (to `/:lang/:courseId`), then the group headings (`h3`, not links, in the text colour, each after its icon in a small square in the biome colours, like the course title) with their lessons, and the boss last. Without `groups`, the lessons are one flat list. Each lesson item shows the title (no ID) and, under it, the duration and XP ("45 min · 50 XP", with an "Optional" tag for optional lessons), and a status icon (the status is read out). A locked lesson is not a link: it shows a lock icon (read out as "Locked"); the open page has `aria-current="page"`, and the sidebar scrolls itself (never the page) to keep it in view.
- **From 1024px:** a column on the left, sticky under the header and scrolling on its own. A button collapses it to a thin rail and back; the choice is saved in the settings store (`sidebarCollapsed`).
- **Below 1024px:** a modal drawer (native `<dialog>`) from the left, opened by a button in the header. It closes with its close button, Escape, a click on the backdrop, or by navigating.

### 4.5 Lesson page
- **Header:** breadcrumbs (World map › Course › Lesson), title, duration, XP. Shows a "Not translated yet, showing English" badge when the fallback is used (§6.2).
- **Body:** the rendered Markdown (§3.6).
- **Layout:** the lesson page is **wider** than the other pages.
  - The header block (breadcrumbs, title, facts), the content panel, the completion card and Previous / Next all share **one column**, at most 72rem wide and centred in the main area. The lesson text fills the content panel.
  - **Wide screens (≥ 1440px):** the table of contents is a second column to the **right** of that column (≈256px + gap), spanning the whole page height. The page grows to fit both.
  - **Below 1440px:** there's no room beside the content, so the table of contents is the collapsible "On this page" block above the content (the same one phones use).
- **Table of contents:** built from `##`/`###` headings, highlighting the section currently being read (decided from the heading positions while scrolling). In the right column (≥ 1440px), it **stays visible while the page scrolls** (sticky, a small gap below the top of the screen). If it's taller than the screen, it scrolls on its own.
- **Quiz component:**
  - One question at a time, on a card with "Question 2 of 3". The learner picks an option (radio group), presses **Check**, sees the feedback, then **Next**. After the last question: the score, 1–3 stars, and **Try again**.
  - Questions are asked in a shuffled order, and the options of each question are shuffled too. Both orders stay the same during one attempt and change on "Try again". "Question 2 of 5" counts the questions as they are asked. The stored `answer` index refers to the original order, and the score doesn't depend on the order.
  - After the user picks an answer, show whether it's correct and the explanation.
  - The quiz can be retaken as often as the learner likes. Every finished attempt replaces the saved result (§4.6), and the results card says what changed (XP up or down, completed or not).
- **Footer:** a completion card (see §4.6: lessons are completed by passing their quiz; boss levels have a "Complete" button), then Previous / Next links within the course (no Previous on its first lesson, no Next after its last). Previous is always a link. Next is a link unless that lesson is locked (§4.6.1): then it is a muted card with a lock and "Locked".
- Code blocks have a copy button with an "Copied!" confirmation for screen readers.

### 4.6 Progress and XP

Learners collect XP by passing quizzes. Inside a course, lessons open one after another (§4.6.1).

```ts
interface ProgressState {
  version: 1;
  quiz: Record<LessonId, { correct: number; total: number; at: string }>;  // LATEST attempt, replaced every time
  bosses: Record<LessonId, { completedAt: string }>;                       // boss levels (no quiz)
}
```

- **Only facts are stored.** XP, level, statuses and "current lesson" are **derived** from `ProgressState` + the content of all courses, never stored.
- **Quiz result:** every finished attempt **replaces** the saved result for that lesson, even when it's lower.
- **Passed** = the latest attempt has **all answers correct**.
- **Lesson status** (`new` | `in-progress` | `completed`):
  - regular lesson: `new` with no attempt, `in-progress` when the latest attempt isn't perfect, `completed` when it is. A worse retry can turn a completed lesson back into `in-progress`.
  - boss level: `completed` once its "Complete" button was pressed (no undo), otherwise `new`.
- **Current lesson** ("you are here"): the first lesson in catalog order that isn't `optional` and has no result yet (status `new`), so any quiz result, even 0 correct, moves it on. Once every required lesson has a result, the first required one that isn't `completed` (to get it right), then the first optional one left. When everything is done, there's none.
- **XP follows the latest result:**
  - regular lesson: `round(meta.xp × correct / total)` of the latest attempt, so a perfect quiz gives the full `meta.xp` and partial scores give partial XP. XP **can go down** after a worse retry.
  - boss level: `meta.xp` when completed.
  - Records for lesson IDs that no longer exist in the content give no XP.
- **Quiz size changes:** the content index stores each lesson's number of quiz questions (`quizSize`). A saved result whose `total` differs from the current `quizSize` (a question was added or removed since) counts as `in-progress`, never `completed`, and the results card / completion card say "This quiz has changed since your last attempt". XP still uses `correct / total` of the saved result.
- **Overall progress (100%)** = completed lessons ÷ all lessons. So every quiz must be passed and every boss completed.
- **Level:** `level = floor(sqrt(xp / 100)) + 1`. Level *n* starts at `100 × (n−1)²` XP. Progress to the next level is shown as a bar. Because XP can go down, the level can too. That happens without any announcement.
- **Content rule:** every regular lesson has exactly one quiz, and boss levels have none (enforced by `content:check`).
- **Reset progress** (settings) asks for confirmation first and clears progress only, not settings.
- **Storage:** localStorage key `pj-progress`, validated with zod when loaded. Invalid data is ignored (progress starts empty) and a warning is logged. When lessons get new ids, a storage version bump moves the saved results to them (version 2: 3.14–3.24 became 10.01–10.11). Changes made in another browser tab are picked up.
- All rules live in `src/domain/progress.ts` as **pure functions**. The zustand store only calls them.

#### 4.6.1 Lesson locks
- Inside a course, a lesson is **locked** until the nearest required lesson before it has a **result** (`hasResult`, `lessonLocks`): any quiz attempt, whatever the score, or a completed boss level. A perfect score is still needed to complete a lesson and earn its full XP, but not to move on. The first lesson of a course is never locked by this rule; locks never cross courses (that's `requires`, §4.2.1).
- **Optional** lessons (`optional` in `meta.json`, §3.2) are never locked, and the lessons after them don't wait for them: they wait for the required lesson before the optional one. Optional lessons still count in the course progress.
- A lesson that already has progress (a saved attempt) stays open, even if a retry turned the lesson before it back into `in-progress`.
- A locked lesson is shown, but can't be opened from the map, the sidebar or Next. Its URL still works: the page shows the lesson header and a "This lesson is locked" notice, "Take the quiz in 1.05 Numbers to open it. Any score is enough.", with a link to that lesson, instead of the content.
- The current lesson is never locked: it is the first required lesson without a result.

### 4.7 Profile page
- **Level card:** a large level badge (a shield shape with the level number), total XP, and a progress bar to the next level ("50 XP to level 4").
- **Hero:** the first card, a full-width banner (about 320 px high) with a pixel-art avatar standing in an empty office: grey stone wall, dark red wood panels and floor, a desk with a laptop and an office chair. On narrow screens the sides of the scene are cut off, so the hero in the middle stays the same size. The learner picks a guy or a girl (saved in settings). Every finished course (all its lessons, the boss included) gives the next item of one fixed list of 28, whichever course it is. Some items are worn or held, some furnish the room. A simple person gets sneakers, a mug, a plant, a hoodie, a dog and a coffee machine; an IT person gets glasses, headphones, a second monitor, a laptop, a whiteboard, a rubber duck, a blazer, a bookshelf and a VR headset; a cyberpunk gets a neon sign, a visor, a neon jacket, a robot dog in place of the dog, a server rack, an energy blade, a hoverboard, a drone, a holo shield, an aura and power armor, and the room turns dark with neon trim. A newer worn item replaces an older one in the same slot; room items all stay. The card lists the earned items and one "Secret item" for the next one, which stays hidden until it is earned. The art is drawn in code at a small pixel size (`features/profile/avatar/`), not loaded from image files.
- **Stats:** lessons completed / total, quizzes passed / total, average latest quiz score (percentage, over lessons with at least one attempt; "—" when there are none), boss levels completed / total.
- **Courses:** one card per course that is not planned, in its biome colors: number, icon, title, completed / total, XP earned / XP available, and a link to the course.
- **Boss badges:** one badge per boss level. Earned badges are in full color with the completion date. Unearned ones are a muted silhouette with the boss title and "Not yet".
- **Empty state:** with no progress at all, a friendly message and a "Start the journey" button instead of the stats.

### 4.8 Settings page
Language (§6), theme (`system` | `light` | `dark`), reset progress.

---

## 5. Architecture

### 5.1 Folder structure

The repository is a monorepo. The backend is added in Phase 2. Lesson content sits at the repository root, so the frontend and (later) the backend importer both read the same files.

```
engineer-journey/                 # repository root (this folder)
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
  app/                  # app shell, router, providers, sidebar/ (course list, table of contents, drawer)
  pages/                # route components (WorldPage, CoursePage, LessonPage, Profile, Settings, NotFound)
  features/
    map/                # MapView, MapNode, MapRoute, layout.ts, biomes
    world/              # WorldMap, usePanZoom, geometry/ (land, zones, mist, view math)
    lesson/             # LessonContent, markdown components, Quiz, Callout, CodeBlock, Toc
    progress/           # store, hooks, XpChip, LevelBar
    settings/
  domain/               # pure TS: types, progress rules, lesson ordering, layout math
  data/
    contentRepository.ts      # interface
    localContentRepository.ts # Phase 1 implementation (Vite import.meta.glob)
    schemas.ts                # zod schemas for course.json, meta.json, frontmatter, quiz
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
type LessonId = string;             // "1.03", "1.B"
type LessonStatus = 'new' | 'in-progress' | 'completed';   // "current" is a separate flag (§4.6)

interface Course {
  id: string; number: number; biome: Biome; mapHeight: number;
  status: 'available' | 'planned';     // planned: no lessons yet, a locked zone
  requires: string[][];                // each entry: complete any one of these course ids
  world: { x: number; y: number; r: number };   // zone on the world map (§4.2)
  title: string; summary: string;      // resolved for the active locale
  lessonIds: LessonId[];               // in order
  groups: CourseGroup[];               // table of contents headings (§4.4); empty without groups
  isFallback: boolean;                 // true if English shown instead of the active locale
}

interface CourseGroup {
  id: string; title: string;           // title resolved for the active locale, English fallback
  lessonIds: LessonId[];
}

interface LessonMeta {
  id: LessonId; slug: string; courseId: string; order: number;
  type: 'lesson' | 'boss'; xp: number; durationMin: number;
  optional: boolean;                   // extra material: never locked, never waited for
  title: string; summary: string; isFallback: boolean;
}

interface LessonContent extends LessonMeta {
  body: string;                        // Markdown without frontmatter
}
```

### 5.3 Data access layer (swappable)

```ts
interface ContentRepository {
  getCatalog(locale: Locale): Promise<{ courses: Course[]; lessons: LessonMeta[] }>;
  getCourseIntro(courseId: string, locale: Locale): Promise<{ body: string; isFallback: boolean }>;
  getLesson(courseId: string, slug: string, locale: Locale): Promise<LessonContent>;
  getCoverage(): Promise<Record<Locale, number>>;   // 0–100, share of course + lesson files translated
}
```

- **Phase 1:** `LocalContentRepository` uses `import.meta.glob`:
  - `course.json`, `meta.json` and the **frontmatter** of every locale file are loaded eagerly (they're small, and the map needs them). A small Vite plugin handles a `?frontmatter` import query: it returns only the parsed frontmatter, so the bodies don't end up in the main bundle.
  - Lesson **bodies** are loaded lazily (`?raw`, `eager: false`), so each lesson is its own chunk.
  - Every file is validated with zod. An invalid file throws a clear error naming the file path.
  - Missing content (unknown course or slug) rejects with a `ContentNotFoundError`, which pages show as the 404 page.
- **Phase 2:** `ApiContentRepository` uses the same interface and calls the backend (§9).
- Components only use the repository through hooks (`useCatalog()`, `useLesson()`), never directly. The repository instance is provided with React context.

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
- Fallback works **per lesson**: a partly translated catalog still works.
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

### 7.3 Biomes (one per course; the Go courses share one)

| # | Course | Biome | Mood |
|---|---|---|---|
| 1 | Python Basics | `meadow` | green fields, a winding path, trees |
| 2 | Python Intermediate | `forest` | a dense old forest: tall pines, mushrooms, ferns, a stream |
| 3 | MySQL Basics | `mines` | caves, crystals, mine carts (tables = cart rows) |
| 4 | Python Framework | `forge` | mountains, an anvil, smoke |
| 5 | Developing Application | `village` | houses, a workshop, scaffolding |
| 6 | Learn React | `sky` | floating islands, clouds, ⚛ shaped stars |
| 7 | Full Stack | `castle` | the final castle, banners, the end goal |
| 8 | Golang Basics | `prairie` | the gopher's home (Go's mascot): golden grass, burrows, cacti and mesas of North and Central America; the accent is Go's cyan |
| 9 | Golang Intermediate | `prairie` | shares the gopher's prairie with Golang Basics (planned) |

Biome art is built from **inline SVG shapes made in code** (no image files are needed for Phase 1), so it scales cleanly and supports both themes. Each biome is one component: `<Biome name="meadow" width={1000} height={mapHeight} />`.

### 7.4 Motion
- Node pulse, button press, and the XP "+50" pop.
- **Confetti** (a small hand-written canvas effect, no library): a small burst from the quiz card when a lesson becomes completed; a bigger burst when a boss level is completed, on level up (from the XP chip), and when every course is completed. Never on page load, on reset, or for changes from another tab.
- All non-essential motion is turned off under `prefers-reduced-motion: reduce`.

### 7.5 Responsive
- Breakpoints: `<640` (phone), `640–1023` (tablet), `≥1024` (desktop). Two extra ones for the header only: below `768` it becomes one row with a menu button; below `400` the logo shows only its mark. At `1024` the sidebar switches between a drawer (below) and a column (§4.4). The lesson page adds one more: at `1440` and up, the table of contents moves beside the content. All values live in `src/lib/breakpoints.ts`.
- Phone: 16px side padding, no horizontal scroll, the table of contents moves to a collapsible "On this page" block, and tooltips open on tap.

---

## 8. Content validation (`npm run content:check`)

A Node script (run with `tsx`) that reuses the zod schemas from `src/data/schemas.ts`.

**Errors** (exit code 1):
- `course.json` / `meta.json` fails its schema
- a course or lesson is missing `en.md`
- a frontmatter field is missing
- duplicate course IDs, lesson IDs or slugs within a course
- the folder prefix doesn't match `number` / `order`
- an invalid `quiz` block (YAML or schema), or more than one quiz block
- a regular lesson without a quiz block, or a boss level with one
- an `optional` boss level
- a locale file with an unsupported locale code
- `requires` (§3.2): an unknown course, the same course twice, or requirements that form a cycle
- groups (§3.2): a regular lesson in no group or in two, an unknown lesson slug, the boss in a group, a duplicate group id, a group without an English title, a title for an unknown group, or group titles without `groups` in `course.json`
- a planned course that has lessons

**Warnings:**
- a lesson template heading is missing (§3.5). Checked in `en.md` only, because translations use translated headings. Boss levels don't need the Quiz heading.
- every question in a quiz uses the same `answer` index (learners could guess the pattern)
- an unknown directive
- a code block without a language
- missing translations: a per-locale coverage table for lessons and UI keys
- an available course with no lessons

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
| GET | `/catalog?locale=uk` | Courses + lesson metadata (the `getCatalog` shape) |
| GET | `/courses/{courseId}/lessons/{slug}?locale=uk` | Lesson content (the `getLesson` shape) |
| GET | `/me/progress` | Progress state |
| PUT | `/me/progress/bosses/{lessonId}` | Mark a boss level complete |
| PUT | `/me/progress/quizzes/{lessonId}` | Save the latest quiz attempt (replaces the previous one) |

The response shapes match the TypeScript interfaces in §5.2–5.3, so the frontend only swaps the repository implementation.

### 9.2 Database (MySQL), first draft
`users`, `courses`, `course_translations (course_id, locale, title, summary, body)`, `lessons`, `lesson_translations (lesson_id, locale, title, summary, body)`, `boss_completions (user_id, lesson_id, completed_at)`, `quiz_attempts (user_id, lesson_id, correct, total, created_at)` (all attempts kept for statistics; the latest one counts).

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
| **M2** | Content layer: schemas, `LocalContentRepository`, hooks, `content:check` script, **two sample courses with 3 lessons each + 1 boss** (placeholder content, with one `uk.md` to test the fallback) | `content:check` passes; the hooks return typed data; the fallback flag works; tests pass |
| **M3** | Lesson page: Markdown rendering, callouts, solution blocks, code blocks with copy, interactive quiz, table of contents, previous / next. Course intros rendered too. | Matches §3.6 and §4.5, except the parts that need progress |
| **M4** | Progress domain + store: quiz results, statuses, XP, levels, persistence, XP chip, settings page; the lesson page gets the completion card and boss "Complete" button | Unit tests cover all rules; reset works; matches §4.6 and §4.8 |
| **M5** | List view + view toggle (URL + saved setting) + Continue button | Matches §4.2 and §4.4 |
| **M6** | Map view: layout function, biomes, route segments, nodes, tooltips, auto-scroll, keyboard access | Matches §4.3; it works on phone width |
| **M7** | Profile page, celebrations, 404 page, final accessibility and performance pass, optional Playwright smoke test | Matches §4.7 and §10 |

After M7, lessons are created course by course from [course-outline.md](course-outline.md) using the lesson-generation prompt.

---

## 12. Open decisions

- [x] Backend framework for Phase 2: FastAPI
- [ ] Second language and its code (the spec assumes `uk` as an example)
- [x] App name: **Engineer Journey**
- [x] Hosting: localhost only for now (`npm run dev` / `npm run preview`). Keep the build static so it can be deployed later without changes.
