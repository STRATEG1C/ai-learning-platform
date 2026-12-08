# M8: Split Python Basics into two sections

Read `prompts/_rules.md` first and follow it. Then read the new structure in `course-outline.md` (status **draft v2**) and §3 and §7.3 of `technical-spec.md`.

## What changed

The course outline has been reorganised:

- The old Section 1 (Python Basics) is now **two sections**:
  - **Section 1: Python Basics**
  - **Section 2: Python Intermediate**
- Every later section moves down one number. **MySQL Basics is now Section 3.**
- The `async / await` lesson moves to **Section 4** (Python Framework), as lesson 4.02.
- Section 2 gets a **new biome, `forest`**. It is already in the spec (§3 enum, §7.3 table).

The content folders and the app still follow the old structure. This milestone brings them in line with the outline.

**This milestone moves and renumbers existing content. It doesn't write new lessons.** Lessons the outline lists with no draft ("—") stay missing for now. Don't create placeholders for them.

## Part 1: Move the content

### 1.1 Lesson moves

Use `git mv`, so history follows the files. Apply each row of this table:
- Set `id` and `order` in `meta.json` to the new values.
- Keep `slug`, `xp`, `durationMin` and `status` unchanged.

| Old folder | New folder | New id |
|---|---|---|
| `01-python-basics/lessons/01-setup` | `01-python-basics/lessons/02-setup` | 1.02 |
| `01-python-basics/lessons/02-variables` | `01-python-basics/lessons/06-variables` | 1.06 |
| `01-python-basics/lessons/03-strings` | `01-python-basics/lessons/07-strings` | 1.07 |
| `01-python-basics/lessons/04-numbers` | `01-python-basics/lessons/08-numbers` | 1.08 |
| `01-python-basics/lessons/05-lists-tuples` | `01-python-basics/lessons/10-lists-tuples` | 1.10 |
| `01-python-basics/lessons/06-dicts-sets` | `01-python-basics/lessons/11-dicts-sets` | 1.11 |
| `01-python-basics/lessons/07-conditionals` | `01-python-basics/lessons/13-conditionals` | 1.13 |
| `01-python-basics/lessons/08-loops` | `01-python-basics/lessons/14-loops` | 1.14 |
| `01-python-basics/lessons/09-functions` | `01-python-basics/lessons/15-functions` | 1.15 |
| `01-python-basics/lessons/10-comprehensions` | `01-python-basics/lessons/18-comprehensions` | 1.18 |
| `01-python-basics/lessons/11-modules-packages` | `01-python-basics/lessons/19-modules-packages` | 1.19 |
| `01-python-basics/lessons/12-files-json` | `02-python-intermediate/lessons/02-files-json` | 2.02 |
| `01-python-basics/lessons/13-exceptions` | `02-python-intermediate/lessons/03-exceptions` | 2.03 |
| `01-python-basics/lessons/14-classes` | `02-python-intermediate/lessons/05-classes` | 2.05 |
| `01-python-basics/lessons/15-type-hints-dataclasses` | `02-python-intermediate/lessons/08-type-hints-dataclasses` | 2.08 |
| `01-python-basics/lessons/16-iterators-decorators` | `02-python-intermediate/lessons/10-iterators-decorators` | 2.10 |
| `01-python-basics/lessons/18-testing-pytest` | `02-python-intermediate/lessons/15-testing-pytest` | 2.15 |
| `01-python-basics/lessons/99-boss-cli-todo` | `02-python-intermediate/lessons/99-boss-cli-todo` | 2.B |
| `01-python-basics/lessons/17-async-basics` | `drafts/04-python-framework/lessons/02-async-basics` (repo root, **outside** `content/`) | 4.02 |
| `02-mysql-basics/` (whole section) | `03-mysql-basics/` | 3.xx / 3.B |

Notes:
- **Combined drafts.**
  - `08-type-hints-dataclasses` covers outline lessons 2.08 and 2.09.
  - `10-iterators-decorators` covers 2.10, 2.11 and 2.12.

  They are split in a later content milestone. For now, move them as they are and leave the gaps in the order.
- **MySQL.** Set `number: 3` in `section.json`, and change every lesson id from `2.xx` to `3.xx` (the boss becomes `3.B`). Keep the `map` positions.
- **Async draft.** Section 4 has no content yet, so park the draft in `drafts/`.
  - Add `drafts/README.md`, two or three lines long. It should say this folder holds lessons whose section doesn't exist yet, that the content check and the app don't read it, and that each lesson moves into `content/` when its section is created.
  - Make sure nothing in the build or the content loader reads `drafts/`.

### 1.2 Section files

- **`01-python-basics/section.json`:** keep the id, number and biome. Set `mapHeight` so each node gets the same vertical space as it does today. Today that is 3000 for 19 nodes, plus the banner area (§4.3).
- **`02-python-intermediate/section.json` (new):** id `python-intermediate`, number 2, biome `forest`, and `mapHeight` worked out the same way.
- **`01-python-basics/en.md`:** rewrite the intro so it describes the new Section 1 from the outline, not the old one. Keep the tone, length and structure of the current text.
  - It must no longer mention topics that moved out: classes, files, async, tests.
  - It mentions the boss level the outline plans (a command-line quiz game), described as the section's final challenge.
- **`02-python-intermediate/en.md` (new):** title "Python Intermediate", a one-sentence `summary`, and an intro in the same style as Section 1's.
  - Cover what the section teaches (from the outline) and what the learner can do after it.
  - It ends with the to-do app boss.
  - Open with a forest image, as Section 1 opens with "Welcome to the meadow".
- **`03-mysql-basics/en.md`:** fix any section numbers it mentions.

### 1.3 Cross-references inside lessons

Lessons point to each other in prose, for example "you will learn what functions are in lesson 1.09". Every such reference must point to the new id. Use this mapping:

| Old | New | Old | New |
|---|---|---|---|
| 1.01 | 1.02 | 1.10 | 1.18 |
| 1.02 | 1.06 | 1.11 | 1.19 |
| 1.03 | 1.07 | 1.12 | 2.02 |
| 1.04 | 1.08 | 1.13 | 2.03 |
| 1.05 | 1.10 | 1.14 | 2.05 |
| 1.06 | 1.11 | 1.15 | 2.08 |
| 1.07 | 1.13 | 1.16 | 2.10 |
| 1.08 | 1.14 | 1.18 | 2.15 |
| 1.09 | 1.15 | 1.B | 2.B |
| 2.xx (MySQL) | 3.xx | | |

- References to the async lesson (old 1.17) become "in the web part of the course", because Section 4 isn't published yet.
- **Search thoroughly.** Rewrite each id **once**, using the old → new table, so an id is never mapped twice (1.10 → 1.18 must not later turn into something else). Cover:
  - `lesson 1.xx` in prose
  - quiz `explanation` fields
  - code comments
  - the MySQL lessons
- **Don't touch numbers that aren't lesson ids,** such as `price * 1.10` in SQL.
- If a sentence reads wrong after the change, fix the wording minimally. One example: a Section 1 lesson promising a topic "in the next lessons" that is now in Section 2. Don't rewrite lesson content beyond that.

## Part 2: The `forest` biome

Add `forest` everywhere the other six biomes are listed. Follow the existing pattern exactly. Find every place with `grep -rn "castle" frontend/src` (test files included). At least:

- `src/domain/types.ts` and `src/data/schemas.ts` (`BIOMES`): insert `forest` **after `meadow`**.
- `src/styles/tokens.css`: `--biome-forest-bg`, `-fg` and `-accent` in **all** theme blocks (light, dark media query, explicit dark).
  - Deep, cool greens that are clearly different from the meadow's light, warm greens.
  - Meet the same contrast as the other biomes (fg on bg ≥ 4.5:1, accent on bg ≥ 3:1). Check the numbers.
- `src/features/map/geometry/decorationKinds.ts`: kinds `pine`, `mushroom`, `fern`, `log`. Pick a density between meadow and mines.
- `src/features/map/art/ForestArt.tsx`: in the same style and at the same detail level as `MeadowArt.tsx`. Register it wherever the other art components are registered.
- `src/features/lesson/biomeIcons.ts`: `TreePine` from lucide-react.
- `IdBadge`, `confetti`, `TokenPreview` and the `dev.json` locales (en and uk), wherever biomes are listed.

## Part 3: Tests and checks

- E2E specs use real content paths and URLs, for example `e2e/learner-flow.spec.ts` reads `01-python-basics/lessons/03-strings/en.md`. Update every path to the new folders. Lessons that stayed in Section 1 keep their URLs; any lesson that moved to Section 2 has a new URL.
- Any test that loops over all biomes or counts them must include `forest`. Add a `MapDecoration` test case for one forest decoration, like the existing ones.
- The unit-test fixture content (`src/test/fixtureContent.ts`) is independent of the real content. Leave it alone, unless a test fails because of the biome change.
- **Saved progress:** quiz progress in `localStorage` is keyed by lesson id, and the ids shift. The app isn't released, so **don't** write migration code. Mention it in your report.

## Out of scope

- Writing new lessons. That includes splitting the combined drafts, the Section 1 boss, and the lessons marked "—".
- Changing lesson content beyond the cross-reference fixes above.
- Translations (there are no `uk.md` lesson files yet).

## Checking it

Run the full command list from `_rules.md`. `npm run content:check` must show:
- 0 errors
- the drafts list with the new ids
- no ids from the old numbering

In the browser (`npm run dev`):
1. **Map:** three regions in order: meadow (Section 1, 11 nodes), forest (Section 2, 7 nodes including the boss), mines (Section 3). The forest decorations draw in both light and dark themes.
2. **List view:** Section 1 shows 1.02, 1.06, 1.07, … 1.19. Section 2 shows 2.02 … 2.15, then 2.B.
3. **A Section 2 lesson** (for example `/en/python-intermediate/<files-json slug>`) opens. Its "previous" and "next" links work across the section boundary.
4. **Cross-references:** open `02-setup` and `08-type-hints-dataclasses`. Every lesson id they mention matches the outline.

In the report, also list every cross-reference you changed, as `file: old → new`, so the review can check them quickly.
