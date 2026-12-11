# Section 3, batch 8: lessons 3.20–3.22 (PostgreSQL: indexes, MVCC, views and functions)

You are an experienced database teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. Where it talks about Python code, read it as "the code of the lesson": in these lessons, that's SQL (3.20 may use a short Python generator script, as 3.08 did).
2. Read `prompts/lessons/section-03-common.md` (shared Section 3 rules and "Lessons learned"), then `prompts/lessons/section-03-postgres-common.md`. Both apply.
3. Read `technical-spec.md` §3 and §4.6, and `course-outline.md`, Section 3 and Sections 4–5.
4. Read the published Section 3 lessons in `content/sections/03-mysql-basics/lessons/`. **3.14–3.19 are the reference**: match their voice, depth and format, and reuse exactly their container, commands, Set-up pattern and schema (3.14, plus what 3.17–3.19 added). These lessons build closely on 3.08 (indexes), 3.09 (transactions, two sessions) and 3.16 (CTEs): reread them. Your lessons may use everything 3.01–3.19 teach, and nothing from later lessons unless the plan below allows it.

## What to write

Section folder: `content/sections/03-mysql-basics/`.

1. **Three lessons**, 3.20–3.22, from the plan below.
2. **`section.json` `mapHeight`:** 22 lessons: `220 + 21 × 150 + 160 = 3530` → **3600**.
3. Don't change the section intro or the published lessons.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 3.20 | `20-postgresql-indexes-and-explain` / `postgresql-indexes-and-explain` | Indexes in PostgreSQL & EXPLAIN ANALYZE | What carries over from 3.08 (B-tree, composite indexes and the leftmost prefix, the cost of indexes) in a few sentences. A big table again: `generate_series` (3.16) makes it in one statement, no Python needed. **`EXPLAIN` and `EXPLAIN ANALYZE`** in PostgreSQL: reading a plan as a tree from the inside out, `Seq Scan`, `Index Scan`, `Index Only Scan`, `Bitmap Heap Scan`, the estimated vs actual rows, `cost=` and `actual time=` (examples); that `ANALYZE` really runs the query (careful with `UPDATE` / `DELETE`: wrap it in a transaction and roll back). `ANALYZE` (the statement) to refresh statistics. **Index types:** B-tree (the default); **GIN** for `jsonb` containment and arrays (3.18), with a plan before and after; a short note that GiST backs ranges and the exclusion constraints of 3.19. **Partial indexes** (`WHERE` in `CREATE INDEX`: only the planned trips, or only unpaid expenses) and why they are small. **Expression indexes** (`lower(title)`, linking to case-sensitive text in 3.15), and that the query must use the same expression. `CREATE INDEX CONCURRENTLY` in two sentences (no lock on a busy table). The `pg_trgm` extension for `ILIKE '%...%'` in one short example, if it fits; otherwise one sentence. | Full-text search indexes (3.23), BRIN and hash indexes (one sentence each is fine), the planner's settings, `pg_stat_statements` (one sentence is fine) |
| 3.21 | `21-transactions-and-mvcc` / `transactions-and-mvcc` | Transactions & MVCC | What carries over from 3.09 (`BEGIN` / `COMMIT` / `ROLLBACK`, ACID, two sessions) in a few sentences, and what `BEGIN` is (PostgreSQL's usual `START TRANSACTION`). **Transactional DDL:** in PostgreSQL, `CREATE TABLE`, `ALTER TABLE` and `DROP TABLE` can be rolled back (unlike MySQL's implicit commit in 3.09 and the half-applied migration of 3.13): show it. **An error aborts the transaction:** after a failed statement, every next statement fails (`current transaction is aborted, commands ignored until end of transaction block`) until `ROLLBACK`; compare with MySQL, where the earlier statements stay. `SAVEPOINT` / `ROLLBACK TO SAVEPOINT` as the way to recover inside a transaction. **MVCC** in plain words: an `UPDATE` writes a new version of the row and the old one stays for transactions that still need it; readers don't block writers. **Isolation levels:** the default `READ COMMITTED` (different from MySQL's `REPEATABLE READ`: show with two sessions that a second `SELECT` in the same transaction sees a change committed in between), `REPEATABLE READ`, and `SERIALIZABLE` with the serialization failure an app must retry. **Row locks** in two or three sentences (they work as in 3.09; `SELECT ... FOR UPDATE`, and `NOWAIT` / `SKIP LOCKED` in one example for a job queue). **`VACUUM`:** why old row versions pile up, autovacuum does the work, `VACUUM` and `VACUUM ANALYZE` by hand, seeing dead rows in `pg_stat_user_tables` (numbers are examples). | Locking internals, advisory locks, `VACUUM FULL` beyond one sentence, replication, connection pools (one sentence is fine) |
| 3.22 | `22-views-functions-and-triggers` / `views-functions-and-triggers` | Views, functions & triggers | **Views:** `CREATE VIEW trip_totals AS ...` (a saved query that acts like a table), using it, `CREATE OR REPLACE VIEW`, that a view stores no data; when views help (one place for a complex query, a simpler shape for an app or a report, hiding columns). **Materialized views:** the result is stored, `REFRESH MATERIALIZED VIEW` (and `CONCURRENTLY` with a unique index, in one sentence), when the speed is worth stale data. **Functions:** `CREATE FUNCTION` in plain SQL (`LANGUAGE sql`, a function that returns a trip's total), then in **PL/pgSQL** (`DECLARE`, `BEGIN ... END`, `IF`, `RAISE EXCEPTION`), and the `$$` quoting; calling a function in a `SELECT`. **Triggers:** a trigger function (`RETURNS trigger`, `NEW` and `OLD`) and `CREATE TRIGGER ... BEFORE UPDATE ... FOR EACH ROW`: an `updated_at` column that sets itself, and keeping `trips.cost` equal to the sum of its expenses (the denormalization of 3.10) with an `AFTER INSERT OR UPDATE OR DELETE` trigger on `expenses`. **The cost of logic in the database:** hidden behaviour, harder to test and to version (they need migrations, 3.13), and the rule of thumb the course follows (rules about data integrity can live in the database; business logic lives in Python). MySQL has views, stored procedures and triggers too (one sentence). | Procedures with `CALL` and transactions inside them (one sentence is fine), `SECURITY DEFINER`, event triggers, other procedural languages, row-level security |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### Output that changes between runs

- **3.20:** `cost=`, `actual time=`, `rows=` estimates, `Buffers`, `Planning Time` and `Execution Time` are examples; the plan's node types and index names are stable: show them exactly, or say clearly which lines are examples. Show only the plan lines you discuss when a plan is long, and check every plan at 320px (plans are wide: shorten them, don't let them make the page scroll sideways).
- **3.21:** two-session demos as in 3.09 (numbered steps, each its own block, saying which session runs what). A waiting statement shows nothing until the other session ends: describe that in words. Counts from `pg_stat_user_tables` are examples.

### XP

- 3.20: 60–70
- 3.21: 60–70
- 3.22: 65–75

## Length

Aim for about 2,500–3,500 words per lesson, code included (the Set-up file counts). The target is a guide, not a limit: never cut an explanation the learner needs, and don't re-teach earlier lessons: one sentence and a link back is enough.

## Extra verification for this batch

1. **3.20:** run every `EXPLAIN` / `EXPLAIN ANALYZE` for real; the node types and index names shown must be what PostgreSQL 18 chooses on the lesson's data. Check that every "faster with the index" claim is true on your machine, and give the times in the report.
2. **3.21:** run every two-session demo with two real `psql` sessions at the same time, fed step by step from a script with waits, and check the order of events and every output. Run the serialization failure for real and report the exact error.
3. **3.22:** test every trigger with inserts, updates and deletes, and check `trips.cost` after each.

## Order of work

1. Write 3.20 and verify it.
2. Write 3.21 and verify it.
3. Write 3.22 and verify it.
4. Update `mapHeight`.
5. Run the full verification (both common files and guide §8).

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column. In the notes, give the 3.20 timings and list every change you made to the schema in your Set-ups.
