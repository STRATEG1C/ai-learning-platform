# Section 3, batch 7: lessons 3.17–3.19 (PostgreSQL: window functions, JSONB, your own types)

You are an experienced database teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. Where it talks about Python code, read it as "the code of the lesson": in these lessons, that's SQL.
2. Read `prompts/lessons/section-03-common.md` (shared Section 3 rules and "Lessons learned"), then `prompts/lessons/section-03-postgres-common.md` (what is different for PostgreSQL, and its own lessons learned). Both apply.
3. Read `technical-spec.md` §3 and §4.6, and `course-outline.md`, Section 3 (3.14–3.24 are the PostgreSQL lessons) and Sections 4–5.
4. Read the published Section 3 lessons in `content/sections/03-mysql-basics/lessons/`. **3.14–3.16 are the reference** for this batch: match their voice, depth and format, and reuse exactly their container (`journey-postgres`), commands, Set-up pattern and **the PostgreSQL travel journal schema and seed of 3.14** (including how its Set-up handles the identity sequences). Also reread 3.05 (aggregates), 3.06 (keys), 3.10 (schema design) and 3.07 (joins), which these lessons build on. Your lessons may use everything 3.01–3.16 teach, and nothing from later lessons unless the plan below allows it.

## What to write

Section folder: `content/sections/03-mysql-basics/`.

1. **Three lessons**, 3.17–3.19, from the plan below.
2. **`section.json` `mapHeight`:** 19 lessons: `220 + 18 × 150 + 160 = 3080` → **3100**.
3. Don't change the section intro or the published lessons.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 3.17 | `17-window-functions` / `window-functions` | Window functions | The problem: `GROUP BY` (3.05) turns many rows into one, but sometimes you want **each row and a total next to it** (every expense with its trip's total and its share of it). **`OVER ()`**, then **`PARTITION BY`**: the "window" of rows a function sees, shown with a small `text` picture. **Ranking:** `ROW_NUMBER`, `RANK`, `DENSE_RANK` and how they differ on ties. **`ORDER BY` inside `OVER`:** running totals (money spent so far on a trip, day by day). **Frames** in plain words (`ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` for a moving average), and the default frame trap: with `ORDER BY` in `OVER`, `SUM` stops at the current row (and `RANGE` includes ties): show the surprise once. **`LAG` / `LEAD`:** the days between one trip and the next. **Top N per group:** why you can't use a window function in `WHERE` (the order of steps from 3.05), and the fix with a CTE (3.16) and `ROW_NUMBER`; compare with `DISTINCT ON` and `LATERAL` from 3.16 in two or three sentences. A named `WINDOW` clause in one example. MySQL 8 has window functions too (one sentence). | `GROUPS` frames, `FILTER` inside window functions, `NTILE` / `PERCENT_RANK` (one sentence is fine), performance |
| 3.18 | `18-jsonb-and-arrays` / `jsonb-and-arrays` | JSONB & arrays | Why a JSON column: data whose shape varies from row to row (trip details: flight numbers, a packing list, weather notes), or that comes from an API (2.18) and is stored as it is. **`json` vs `jsonb`** (store as text vs a parsed binary form; use `jsonb`). Adding a `details JSONB` column to `trips` in the Set-up. **Reading:** `->` (gives JSON) and `->>` (gives text), nested with `#>>` / chained `->`, casting a value (`(details ->> 'budget')::numeric`), `jsonb_typeof`. **Searching:** containment `@>`, key exists `?`, and that a GIN index makes these fast (one sentence; 3.20 shows it). **Building JSON from rows:** `jsonb_build_object`, `jsonb_agg` (a trip with its expenses as one JSON value: what an API returns, linking to Section 4), `to_jsonb`. **Changing:** `jsonb_set`, `||` to merge, `-` to remove a key. **Expanding:** `jsonb_array_elements` / `jsonb_each` in a `FROM` (with `LATERAL` from 3.16, or the implicit form). **When JSON and when columns:** the rules from 3.10 still hold (queried, constrained, related data goes in columns); JSON for the parts that vary; the cost (no foreign keys, weaker types, harder updates). **Arrays:** a `tags TEXT[]` column, literals (`ARRAY['beach', 'food']` and `'{beach,food}'`), `= ANY(...)`, `@>`, `array_length`, `array_agg`, `unnest`; when an array is fine and when a junction table (3.06) is better. MySQL's `JSON` type in one sentence. | GIN indexes in depth (3.20), JSON path language `jsonb_path_query` (one sentence is fine), `json_table`, JSON in Python (3.24) |
| 3.19 | `19-custom-types-and-constraints` / `custom-types-and-constraints` | Your own types & constraints | **Enums:** `CREATE TYPE expense_category AS ENUM (...)` for the expense categories (compare with the `CHECK (category IN ...)` of 3.06), using it in a column, the order of the values (sorting follows the definition, not the alphabet), adding a value (`ALTER TYPE ... ADD VALUE`) and that removing one is hard; when an enum, a `CHECK` or a lookup table (3.10) fits best. **Domains:** `CREATE DOMAIN` for a reusable rule (a positive money amount, a two-letter country code), and the error when a value breaks it. **Generated columns:** a column computed from others (cost per night, or a `lower()` of the title for searching); find out what PostgreSQL 18 offers (`STORED` and the new `VIRTUAL`, and which one is the default) and teach it correctly, with the limits (can't be written to). **Range types:** a trip's dates as one `daterange` value (`'[2024-03-14,2024-03-19)'`), inclusive and exclusive bounds and why `[)` is the usual choice, `lower()` / `upper()`, contains (`@>` a date) and overlaps (`&&`). **Exclusion constraints:** "no two trips may overlap" with `EXCLUDE USING gist (dates WITH &&)`, the error when an overlapping trip is added, and, in a short example, the `btree_gist` extension for "no overlap **for the same traveller**" (`traveller_id WITH =, dates WITH &&`): what an **extension** is and `CREATE EXTENSION` in two sentences. Deferrable constraints in one or two sentences. | Indexes (3.20; say that an exclusion constraint creates one), composite types, `CREATE TYPE ... AS RANGE`, triggers (3.22) |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### Output

- JSON values in `psql` output can be long. Keep the example JSON small, show only the columns you discuss, and use `jsonb_pretty` or `\x` where it makes a long value readable. Check every output at 320px.
- `jsonb` output normalises the value (key order, spaces): show exactly what PostgreSQL prints, not what was inserted.

### XP

- 3.17: 60–70
- 3.18: 60–70
- 3.19: 60–70

## Length

Aim for about 2,500–3,500 words per lesson, code included (the Set-up file counts). The target is a guide, not a limit: never cut an explanation the learner needs, and don't re-teach earlier lessons: one sentence and a link back is enough.

## Order of work

1. Write 3.17 and verify it.
2. Write 3.18 and verify it.
3. Write 3.19 and verify it (check the PostgreSQL 18 generated-column behaviour for real).
4. Update `mapHeight`.
5. Run the full verification (both common files and guide §8).

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column. In the notes, list every change you made to the 3.14 schema in your Set-ups (added columns, types), so the next batches know.
