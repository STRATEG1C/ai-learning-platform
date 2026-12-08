# M10: Side quests

Read `prompts/_rules.md` first and follow it.

## What changes

The course gets **side quests**: optional lessons that branch off a main-path lesson and go deeper into one topic (the first ones will cover popular built-in modules: math & statistics, random, command-line tools, dates & times). They give XP, but they don't count toward section or course progress.

The spec has the full design in **`technical-spec.md` §3.7**, with short pointers in §3.1, §3.3, §4.3.3, §4.4, §4.5, §4.6, §4.7, §5.2 and §8. Read §3.7 carefully: it is the source of truth for this milestone. Where this prompt adds detail, the prompt wins.

There is **no real side-quest content yet**: it will be written after this milestone. Build and test everything with fixture content (`src/test/fixtureContent.ts` and the content-check test fixtures). Don't add files under `content/`.

## Requirements

### 1. Content layer

- **Schema** (`src/data/schemas.ts`): `type` accepts `"side"`. A `parent` field is required for `side` and not allowed for `lesson` / `boss`. `xp` for a side quest is 30–80. The id must match `<section number>.S<order>` (e.g. `1.S1`), and `order` must match the folder prefix inside `side-quests/`.
- **Loading** (`src/data/contentSources.ts`, `paths.ts`, `localContentRepository.ts`): load `content/sections/*/side-quests/*/meta.json` and their Markdown files the same way as lessons, with bodies still lazy (one chunk per lesson).
- **Domain types** (§5.2): `LessonMeta.type` gains `'side'` and an optional `parent`. `Section.lessonIds` stays the **main path** (lessons and boss) in order; `Section.sideQuestIds` lists the side quests in `order`.
- Looking up a lesson by section and slug works for side quests too. Slugs are unique across lessons and side quests of a section.
- Add a small pure helper, such as `isMainPath(lesson)`, and use it everywhere below instead of repeating `type !== 'side'`.

### 2. Content check (§8)

Errors, each with a fixture test:
- a side quest without `parent`
- a `parent` that doesn't exist, isn't a regular lesson (`type: "lesson"`), or is in another section
- `parent` on a lesson or a boss
- a side-quest id that doesn't match `<n>.S<order>`
- a side quest without exactly one quiz
- a slug used by both a lesson and a side quest of the same section

The template-heading warning applies to side quests like regular lessons. The coverage table for translations includes side quests.

### 3. Progress (§4.6, §3.7)

All in `src/domain/progress.ts` / `profile.ts` as pure functions, with unit tests:
- A side quest's status and XP work like a regular lesson's (quiz-based).
- Total XP and the level include side-quest XP.
- **Main path only:** course progress (count, percentage, "Course completed"), section progress ("x / y"), the current lesson, `isUntouched` as used by "Start the journey" (decide and document: a learner who has only done a side quest has made progress, so it should say "Continue"), lessons completed, quizzes passed and the average quiz score.
- Section XP earned / available includes side quests.
- New: side quests completed / total.
- Go through every caller of these functions (Continue card, section banner, list header, profile, settings dev tools, celebrations) and check it uses the right set. A side quest completed with a perfect quiz gets the small lesson celebration, never the "course completed" one.

### 4. Map (§3.7 "Map", §4.3)

- **Layout** (`geometry/layout.ts`): a side quest gets its own row right after its parent (after the previous side quest when a parent has several), on the parent's side. The next main-path node continues the zigzag from the other side, as if the side-quest rows weren't there. Rows are spread over the section's height as today, so every node (lesson, boss, side quest) is one row. A side quest with a `map` field keeps its hand-placed position, like lessons. Unit tests: one side quest, two side quests on one parent, a side quest on the last lesson before the boss, and the zigzag of the following main lessons.
- **Route** (`geometry/route.ts`): the main route joins main-path nodes only, unchanged. Add a **spur** for each side quest: a short line from the parent to the side quest (a straight line or a gentle curve, your choice; say which). Dotted while the side quest isn't completed, solid accent color when it is. Draw spurs in the art layer, under the nodes, like the route.
- **Node** (`MapNode.tsx`, `NodeMarker.tsx`): 40px, a compass icon instead of the number, the same states (new / in progress with the score ring / completed). The touch target is at least 44px on phones. Caption, tooltip and touch card as for lessons; the tooltip and card show "Side quest". A side quest is never "you are here".
- **Accessible name:** "Side quest 1.S1: Dates & times, new, 45 XP", following the existing lesson pattern. In the DOM, a side quest's list item comes right after its parent's.
- Check that captions don't overlap nodes or other captions (M9 rules) with fixture content that has side quests at 375px, 768px and 1280px.

### 5. List view and section page (§4.4)

- A side quest is a row right after its parent (and after the parent's earlier side quests), indented, with a "Side quest" badge next to the id.
- The "Not completed" filter treats a side quest like a lesson.
- "All done in this section" depends on main-path lessons. If side quests in that section are not completed, they are still listed below that line.
- The section header's "x / y lessons" and progress bar use the main path.
- The section page (`/:lang/:sectionId`) lists side quests the same way.

### 6. Lesson page (§4.5, §3.7)

- A side quest shows a "Side quest" badge next to the duration and XP in the header.
- **Previous / Next** stay on the main path: a regular lesson's links never point to a side quest. A side quest's Previous is its parent, and its Next is the main-path lesson after its parent (or none after the last one, as today).
- A regular lesson with side quests shows a **"Side quests" card** just before Previous / Next: one link per side quest with title, duration, XP and status icon. Lessons without side quests don't show it.

### 7. Profile (§4.7)

- Stats add "Side quests completed / total". Show the stat only when the course has side quests.
- Per-section cards: lessons stay main path; XP earned / available includes side quests.

### 8. i18n

All new strings in `en` and `uk` (`common.json`): "Side quest", "Side quests", the accessible name pattern, the profile stat, and the card heading. The Ukrainian strings can be simple; the owner will review them.

### 9. Tests

- Unit tests for the schema, content check, progress rules and layout, as listed above.
- Component tests: the map shows a side-quest node with the right accessible name after its parent; the list shows the row with the badge; the lesson page shows the badge, the "Side quests" card on the parent, and the right Previous / Next on both pages; the profile shows the new stat.
- All existing tests keep passing. Existing e2e tests must pass unchanged (real content has no side quests yet).
- **Don't** add an e2e test for side quests now. It will be added once the real side-quest lessons exist.

## Checking it

Run the full command list from `_rules.md`.

There's no real side-quest content, so for a manual check, add a temporary side quest under `content/sections/01-python-basics/side-quests/` (parent `1.20`), look at it in the browser on port 5288 or 5289 (not 5173, that's the owner's server), and **delete it again** before you finish. `git status` must show no changes under `content/`.

1. The map shows the side quest as a smaller compass node beside 1.20, joined by a dotted spur. The main route still goes 1.20 → 1.21.
2. Passing its quiz turns the spur solid, adds XP to the chip, and doesn't change "x / 23 lessons" or the percentage.
3. The Continue button never points to the side quest.
4. The list shows it under 1.20 with the badge; 1.20's page shows the "Side quests" card; the side quest's Previous is 1.20 and its Next is 1.21.
5. The profile shows "Side quests 1 / 1".
6. At 375px there's no horizontal scroll, and captions don't overlap.

In the report, describe the map with side quests at the three widths, how you drew the spur, and every place where you had to choose between main-path-only and all lessons.
