# Section 3, batch 2: lessons 3.04–3.06 (querying and relationships)

You are an experienced database teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. Where it talks about Python code, read it as "the code of the lesson": in this section, that's mostly SQL.
2. Read `prompts/lessons/section-03-common.md`: the shared rules for Section 3 (Docker setup, the travel journal database, Set-up blocks, SQL output, verification). They apply to every lesson here.
3. Read `technical-spec.md` §3 (content model, Markdown extensions, quiz format) and §4.6.
4. Read `course-outline.md`, Sections 3–5.
5. Read the published Section 3 lessons, 3.01–3.03, in `content/sections/03-mysql-basics/lessons/`. They are the **reference** for this batch: match their voice, depth and format, and reuse exactly their container (`journey-mysql`), the commands to open the client and run a `.sql` file, the `trips` table and its seed. Your lessons may use everything 3.01–3.03 teach, and nothing from later lessons unless the plan below allows it.

## What to write

Section folder: `content/sections/03-mysql-basics/`.

1. **Three lessons**, 3.04–3.06, from the plan below, in `content/sections/03-mysql-basics/lessons/`.
2. **`section.json` `mapHeight`:** 6 lessons: `220 + 5 × 150 + 160 = 1130` → **1200**.
3. Don't change the section intro or the published lessons.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 3.04 | `04-where-order-by-limit` / `where-order-by-limit` | WHERE, ORDER BY & LIMIT | **Filtering:** comparison operators (`=`, `<>` / `!=`, `<`, `>=` …) on numbers, text and dates (`start_date >= '2025-01-01'`); `AND`, `OR`, `NOT` and why parentheses matter (`AND` binds first, with an example that goes wrong); `BETWEEN` (both ends included); `IN (...)`; `LIKE` with `%` and `_`; `IS NULL` again, and how `NULL` behaves in a condition (a row where the condition is unknown isn't returned). Text comparison is **case- and accent-insensitive** with the default collation (`'lisbon' = 'Lisbon'`, and `'Sao Paulo' = 'São Paulo'`): show it, and say what a collation is in two sentences. **Functions in expressions:** `CONCAT`, `UPPER` / `LOWER`, `LENGTH` vs `CHAR_LENGTH` in one sentence, `ROUND`, `YEAR` / `MONTH`, `DATEDIFF`, `DATE_ADD`, `CURDATE()` (its output is an example). **Sorting:** `ORDER BY` one and several columns, `ASC` / `DESC`, sorting by an alias or an expression, where `NULL`s go. **`LIMIT`** and `LIMIT ... OFFSET ...`, the "top 3" query, page by page (a sentence that a web API does this, 5.05), and why `LIMIT` without `ORDER BY` gives unpredictable rows. The order of the clauses (`SELECT … FROM … WHERE … ORDER BY … LIMIT`). | `GROUP BY` and aggregates (3.05), `CASE` (3.05), subqueries (3.05), regular expressions with `REGEXP` (one sentence), full-text search, indexes (3.08) |
| 3.05 | `05-aggregates-group-by-having` / `aggregates-group-by-having` | Aggregates, GROUP BY & HAVING | **Aggregate functions:** `COUNT(*)` vs `COUNT(column)` (rows with `NULL` aren't counted), `COUNT(DISTINCT ...)`, `SUM`, `AVG`, `MIN`, `MAX`, and how each treats `NULL`; rounding the average. **`GROUP BY`** one column, then two; what a group is, step by step (a small picture of the rows going into groups, as a `text` block). The classic error: a column in `SELECT` that isn't in `GROUP BY` and isn't aggregated (`ERROR 1055`, `ONLY_FULL_GROUP_BY`): show it once and explain it. **`HAVING`** vs `WHERE` (filtering rows before grouping vs groups after), with one query that uses both. **The order in which MySQL works through a query** (`FROM` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `ORDER BY` → `LIMIT`) and why it explains which names you can use where. **`CASE`** expressions: labelling rows (`'short'` / `'long'` trip) and counting with a condition inside `SUM` / `COUNT`. **A first subquery:** a scalar subquery for "trips that cost more than the average" (`WHERE cost > (SELECT AVG(cost) FROM trips)`), and why `WHERE cost > AVG(cost)` fails. | Joins (3.07), subqueries across tables, `IN (SELECT ...)` and `EXISTS` (3.07), window functions and `WITH ROLLUP` (one sentence each is fine), CTEs |
| 3.06 | `06-keys-and-relationships` / `keys-and-relationships` | Keys & relationships | Why one table isn't enough: the `trips` table repeats country names, a typo creates a "new" country, a trip can't have several cities or a list of expenses (the full theory waits for 3.10: say so). **Primary keys** again: natural vs surrogate keys, and why the course uses an `AUTO_INCREMENT` `id`. **Foreign keys:** `FOREIGN KEY (...) REFERENCES ...`, what referential integrity means, and the two errors it gives (inserting a row whose parent doesn't exist, `ERROR 1452`; deleting a parent that still has children, `ERROR 1451`); `ON DELETE CASCADE`, `RESTRICT`, `SET NULL` and when to use each. **Relationships:** 1:N (`countries` → `cities`, `trips` → `expenses`), N:M with a **junction table** (`trip_cities`, with its own data such as the number of nights) and a **composite primary key**, 1:1 in two or three sentences. A diagram of the tables and their links as a `text` block (no images). Creating the **travel journal schema** in order (parents before children) and filling it with a seed in the Set-up. Reading related data **without joins**: look up an id, then query the other table with it (one or two examples), and say that 3.07 joins the tables in one query. These tables and their names are what 3.07–3.13 and the boss build on: design them with care (`countries`, `cities`, `trips`, `expenses`, `trip_cities`, with the columns the earlier lessons used, a `category` for expenses, `DECIMAL` money, `NOT NULL` where a value is required). | `JOIN` (3.07), indexes (3.08; one sentence that MySQL adds an index for each foreign key, explained in 3.08), normal forms (3.10), self-references and polymorphic relations |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### XP

- 3.04: 55–65
- 3.05: 60–70
- 3.06: 65–75

## Length

Aim for about 2,000–2,400 words per lesson, code included. The target is a guide, not a limit: never cut an explanation the learner needs. Keep result tables short (5–10 rows), and don't re-teach earlier lessons: link back in one sentence and go on.

## Order of work

1. Write 3.04 and verify it.
2. Write 3.05 and verify it.
3. Write 3.06 and verify it. Run its Set-up and every query from a server that has only the 3.01 container setup.
4. Update `mapHeight`.
5. Run the full verification (common rules and guide §8).

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column. In the notes, give the final schema of 3.06 (`SHOW CREATE TABLE` for each table, or a short summary of the columns and keys), so the next batches can reuse it.
