# Section 3, batch 3: lessons 3.07–3.09 (joins, indexes, transactions)

You are an experienced database teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. Where it talks about Python code, read it as "the code of the lesson": in this section, that's mostly SQL.
2. Read `prompts/lessons/section-03-common.md`: the shared rules for Section 3 (Docker setup, the travel journal database, Set-up blocks, SQL output, verification). They apply to every lesson here.
3. Read `technical-spec.md` §3 (content model, Markdown extensions, quiz format) and §4.6.
4. Read `course-outline.md`, Sections 3–5.
5. Read the published Section 3 lessons, 3.01–3.06, in `content/sections/03-mysql-basics/lessons/`. They are the **reference** for this batch: match their voice, depth and format. Reuse exactly the container, the commands, and **the schema of 3.06** (`countries`, `cities`, `trips`, `expenses`, `trip_cities`): same table names, column names, types and keys. Your Set-up blocks create these tables as 3.06 does, with a seed (you may add rows the lesson needs, for example a trip with no expenses for `LEFT JOIN`). Your lessons may use everything 3.01–3.06 teach, and nothing from later lessons unless the plan below allows it.

## What to write

Section folder: `content/sections/03-mysql-basics/`.

1. **Three lessons**, 3.07–3.09, from the plan below, in `content/sections/03-mysql-basics/lessons/`.
2. **`section.json` `mapHeight`:** 9 lessons: `220 + 8 × 150 + 160 = 1580` → **1600**.
3. Don't change the section intro or the published lessons.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 3.07 | `07-joins` / `joins` | JOINs | Why joins: 3.06 needed two queries to read related data. **`INNER JOIN ... ON`**, step by step: what rows the join builds (a small `text` picture of matching rows), then the result. Table aliases. Qualifying column names, and the error when you don't (`ERROR 1052`, ambiguous column). Joining **three or four tables** (trip → trip_cities → cities → countries). **`LEFT JOIN`**: keeping rows without a match (a trip with no expenses gets `NULL`s), and finding rows **without** a match (`LEFT JOIN ... WHERE ... IS NULL`). Where a condition goes, `ON` vs `WHERE`, with a `LEFT JOIN` where moving it changes the result. `RIGHT JOIN` and `CROSS JOIN` in a sentence or two each, and that MySQL has no `FULL OUTER JOIN`. **Joins with `GROUP BY`**: totals per trip, per country, per category. **The row multiplication trap:** joining expenses and cities to the same trip repeats rows and doubles the sums; show it and the fix (aggregate first in a subquery, or separate queries). **Subqueries across tables:** `IN (SELECT ...)`, `EXISTS` / `NOT EXISTS`, and when a join or a subquery reads better. A self join in one or two sentences. | Indexes and join performance (3.08), `UNION` (one sentence is fine), CTEs with `WITH` (one short example at most), window functions, views |
| 3.08 | `08-indexes` / `indexes` | Indexes | Why queries get slow: a **full table scan** reads every row. What an **index** is (the index at the back of a book; a sorted structure, a B-tree, in plain words, no internals). A table big enough to see the difference: fill `expenses` with many rows (100,000 or more) in a way the learner can run with what they know (for example a Python script from Section 1–2 that writes a `.sql` file, or an `INSERT ... SELECT` that doubles the rows; explain whichever you choose in a few lines). Timing a query before and after (times are examples). **`EXPLAIN`**: the columns that matter (`type`, `possible_keys`, `key`, `rows`, `Extra`), what `ALL`, `ref`, `range` and `const` mean; the `rows` numbers are estimates and examples. `CREATE INDEX`, `SHOW INDEX`, `DROP INDEX`. The indexes MySQL creates for you (primary key, `UNIQUE`, foreign keys, linking to 3.06). **Composite indexes** and the leftmost-prefix rule, with `EXPLAIN` showing when the index is used and when it isn't. **When an index doesn't help:** a function on the column (`YEAR(spent_on) = 2025` vs a date range), `LIKE '%...'`, a column with few different values, a small table. The cost of indexes: slower `INSERT` / `UPDATE`, disk space; which columns to index (in `WHERE`, `JOIN ... ON`, `ORDER BY`). | `EXPLAIN ANALYZE` and covering indexes (one sentence each is fine), full-text and spatial indexes, the optimizer in depth, partitioning |
| 3.09 | `09-transactions` / `transactions` | Transactions | Why: some changes must happen **all or nothing** (moving an expense to another trip and updating both totals, or adding a trip with its cities and expenses). `START TRANSACTION`, `COMMIT`, `ROLLBACK`; **autocommit** (each statement on its own is a transaction, which is what 3.03 did). **ACID** in plain words, one example each. InnoDB as the storage engine that gives this (one or two sentences). **An error inside a transaction**: a failing statement doesn't roll back the earlier ones by itself; you decide (`ROLLBACK`). **Two sessions side by side** (two terminals, both with the client open): what one session sees of the other's uncommitted changes (**isolation**), the default level `REPEATABLE READ` in a few sentences (a session keeps seeing the same rows until it commits), and **row locks**: the second session's `UPDATE` waits until the first commits; the lock wait timeout error (`ERROR 1205`); a **deadlock** (`ERROR 1213`) explained in words and what an app does about it (retry). Show the two-session demos as numbered steps that say which session runs what, each step its own block. `SELECT ... FOR UPDATE` for "read, then change" in a short example. Statements that commit by themselves (`CREATE`, `ALTER`, `DROP`: an implicit commit) as a warning. `SAVEPOINT` in one or two sentences. | Transactions from Python (3.11), isolation levels in depth and `SET TRANSACTION ISOLATION LEVEL` (one sentence), locking internals (gap locks), distributed transactions |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### Output that changes between runs

- **3.08:** query times, `EXPLAIN` `rows` and `filtered` values, and the number of rows of a generated table (if random) are examples: say so. The `type`, `key` and `possible_keys` columns are stable: show them exactly. Show only the `EXPLAIN` columns you discuss, or the whole row with the changing values marked as examples; `EXPLAIN` rows are wide, so check them at 320px.
- **3.09:** a waiting `UPDATE` shows no output until the other session commits; describe that in words, don't invent an output. The lock wait timeout takes 50 seconds by default: you may lower it in the session with `SET innodb_lock_wait_timeout = 5;` for the demo, and say why.

### XP

- 3.07: 65–75
- 3.08: 60–70
- 3.09: 60–70

## Length

Aim for about 2,000–2,400 words per lesson, code included. The target is a guide, not a limit: never cut an explanation the learner needs. Keep result tables short (5–10 rows), and don't re-teach earlier lessons: link back in one sentence and go on.

## Extra verification for this batch

In addition to the common rules:
1. **3.08:** run the data generation and every `EXPLAIN` for real. The `type` and `key` shown must be what MySQL 8.4 reports. Check that the "faster with the index" claim is true on your machine, and give the times in the report.
2. **3.09:** run every two-session demo with two real client sessions at the same time (for example two `docker exec -i` processes fed step by step from a script, with waits). The order of events and every output must be what really happens. Run the deadlock demo, if you show one, and report the real error.

## Order of work

1. Write 3.07 and verify it.
2. Write 3.08 and verify it.
3. Write 3.09 and verify it.
4. Update `mapHeight`.
5. Run the full verification (common rules and guide §8).

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column. In the notes, give the timings of 3.08 and list any change you made to the 3.06 schema or seed (there should be none, apart from added seed rows).
