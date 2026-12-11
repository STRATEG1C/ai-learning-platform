# Section 3 boss level 3.B: Design the course app's database

You are an experienced database and Python teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly, including §5 "Boss levels": the same headings as a lesson **without the quiz**, an Explanation that describes what to build with a requirements checklist (`- [ ]`), Try it as the build in **4–7 steps**, each with a hint and its own `:::solution`, and "Stretch goals" at the end (2–3, no solutions).
2. Read `prompts/lessons/section-03-common.md` (shared rules and "Lessons learned") and `prompts/lessons/section-03-postgres-common.md`.
3. Read `technical-spec.md` completely, especially §3 (the content model: sections, lessons, locales), §4.6 (progress and XP: the **exact rules** this database must support), §5.2 (the domain types) and §9 (the backend contract and the first draft of the tables). **This boss designs the database of the app the learner is using right now**, which they will build in Section 5: say so in the 🎯 Goal, it's the hook.
4. Read `course-outline.md`, Sections 3–5 (5.03 builds models and migrations for the real backend, starting from this design).
5. Read the Section 3 lessons, 3.01–3.24, especially 3.06 (keys), 3.07 (joins), 3.08 (indexes), 3.10 (schema design), 3.12 (SQLAlchemy), 3.13 (Alembic) and 3.17 (window functions). Read the Section 2 boss (`content/sections/02-python-intermediate/lessons/99-expense-tracker-refactor/en.md`) for the format of a boss. The boss may use everything Sections 1–3 teach and nothing later.

## What to write

Section folder: `content/sections/03-mysql-basics/`.

1. **The boss level 3.B** in `content/sections/03-mysql-basics/lessons/99-course-app-database/`:
   - `meta.json`: `"id": "3.B"`, `"slug": "course-app-database"`, `"order": 99`, `"type": "boss"`, `"xp"` 280–300, `"durationMin": 180` (the app's maximum; say in the report if the real time is longer), `"status": "draft"`.
   - `en.md`: title "Boss: Design the course app's database" (or close to it), and a one-sentence summary.
2. **`section.json` `mapHeight`:** 25 nodes including the boss: `220 + 24 × 150 + 160 = 3980` → **4000**.
3. Don't change the section intro or the lessons, except as guide §9 allows.

## The goal of the boss

The learner designs and builds the database behind Python Journey: users, the course content in several languages, and each user's progress, so that every number the app shows (XP, level, lesson status, "you are here", progress per section) can be computed with SQL. It's a **design** task first: the steps go from requirements to a schema, then prove the schema with real queries, then put it under SQLAlchemy and Alembic.

### Database choice

**MySQL** (`journey-mysql`), in a new database **`course_app`**, because the backend in Section 5 uses MySQL. A stretch goal runs it on PostgreSQL.

### The result

- **The schema** (`schema.sql`), designed from the spec's §9.2 draft, finished and justified: `users`, `sections`, `section_translations`, `lessons`, `lesson_translations`, `quiz_attempts` (every attempt kept), `boss_completions`. Decide and explain: the primary keys (the content's own ids such as `'1.03'` and `'python-basics'` vs surrogate ids, and why), which columns are `NOT NULL`, `UNIQUE` (a user's email; a section's lessons' `order`; a slug within a section), `CHECK` constraints (`type` is `lesson` or `boss`, `0 <= correct <= total`, `total > 0`, `xp` > 0), foreign keys with the right `ON DELETE` (deleting a user deletes their progress), and the indexes the queries need (3.08). Passwords are stored as a hash (say that Section 4 creates it; here it is a column). The locale is a short code (`en`, `uk`).
- **A seed** (`seed.sql`) small enough to check by eye: 2 sections, 5–6 lessons including one boss, English for everything and a Ukrainian translation for some (for the fallback), 2 users, and quiz attempts that cover every rule (a perfect attempt, a partial one, a worse retry after a perfect one, a boss completion, a user with no progress).
- **The queries the app needs** (`queries.sql`), each one checked against the rules of spec §4.6:
  1. The course in a locale, with the **fallback to English** when a translation is missing (two `LEFT JOIN`s and `COALESCE`, and a column that says whether the text is a fallback).
  2. A user's **latest attempt** per lesson (the latest one counts, even when it's worse): with `ROW_NUMBER()` (3.17; MySQL 8.4 has window functions: say so) or another way taught in Section 3.
  3. Each lesson's **status** for a user (`new`, `in-progress`, `completed`; a boss is `completed` once it has a completion row).
  4. The user's **XP**: `ROUND(xp * correct / total)` of the latest attempt of each lesson, plus `xp` for each completed boss; and the **level**, `FLOOR(SQRT(xp / 100)) + 1`. Check `ROUND`'s behaviour against the spec's `round()` for halves, and say what you found.
  5. **Progress per section** (`completed / all lessons`) and the **current lesson** (the first lesson in course order that isn't completed).
- **SQLAlchemy models** (`models.py`, the typed 2.x style of 3.12) that match the schema, and an **Alembic** migration (3.13) generated from them; the step checks that the migrated database matches `schema.sql` (`SHOW CREATE TABLE` side by side, differences explained or fixed).
- **A small repository** (`repository.py`, typed, `mypy --strict`): `save_quiz_attempt()`, `complete_boss()`, `get_user_xp()`, and `get_lesson_statuses()`, using SQLAlchemy, with **pytest** tests (2.15) against a test database that a fixture creates and drops, checking the §4.6 rules (latest attempt counts, XP goes down after a worse retry, a boss can't be completed twice).

### Steps

Build it in 5–7 steps. Each step ends with something the learner can **run** and check. A suggested order:

1. **Design on paper:** the requirements from the spec in plain words, the entities, the relationships (with their kind, 3.06), and a `text` diagram. The solution is the diagram and a table list with keys and the reason for each decision.
2. **`schema.sql`:** the tables with constraints and indexes, run against `course_app`; `SHOW TABLES` and one `SHOW CREATE TABLE`.
3. **`seed.sql`** and the first query (the course with the fallback).
4. **The progress queries** (latest attempt, status, XP and level, section progress, current lesson), each with its output on the seed and why it's right.
5. **SQLAlchemy models and the Alembic migration**, and the comparison with `schema.sql`.
6. **The repository and its tests**; `pytest` and `mypy --strict` pass.

Each step's `:::solution` shows the complete new or changed files, with `-- file:` / `# file:` paths. After the steps, a section "The complete project" shows every file in full.

### Stretch goals (no solutions)

2–3 of these, or similar: run the schema on PostgreSQL (`journey-postgres`) and rewrite the latest-attempt query with `DISTINCT ON` (3.16); a `user_xp` view (3.22); an import script that reads the lesson folders of this repository's `content/` (`meta.json` and the `en.md` frontmatter) and fills `sections`, `lessons` and the translations.

### XP and length

- `xp` 280–300: it's the largest task so far.
- The boss is long because of its SQL and code. Keep the prose short: explain each design decision once, in the step where it appears, and link back to the lesson that taught the tool instead of re-teaching it.

## Extra verification

Work in the scratchpad, against your own MySQL container (started like 3.01's `docker run`, with your own name and port).

1. **Build the project from the lesson.** Create every file exactly as "The complete project" shows it, in an empty folder, run `schema.sql`, `seed.sql` and `queries.sql`, and compare every output shown in the lesson with a script.
2. **The rules.** For each rule of spec §4.6 that the database supports, write down the expected result on the seed by hand (from the rule, not from the query) and check that the query gives it. List each rule with its result in the report.
3. **Every step runs.** Rebuild the project step by step from the step solutions only, and run what each step says to run.
4. **Models and migration.** Run the Alembic migration on an empty database and compare its tables with the ones `schema.sql` creates; report and explain every difference that remains.
5. **Tests and types.** `pytest` passes (report the number of tests), and `mypy --strict` reports no issues. Report the versions.
6. **`npm run content:check`**, unit and e2e tests, and the boss **in the app** (port 5288 or 5289, never 5173): the "Complete" button, no quiz, and nothing scrolls sideways at 320px.

## Order of work

1. Build and test the finished project in the scratchpad first (checks 1, 2, 4, 5).
2. Write the lesson around it, step by step (check 3).
3. Update `mapHeight`.
4. Run check 6 and the guide's §8 checks that apply to a boss.

Don't commit. Finish with the report from the guide (§10), with a word count, the number of steps, the test count, and a section with the results of checks 1–5.
