# Section 3, batch 6: lessons 3.14–3.16 (PostgreSQL: first steps, writing data, CTEs)

You are an experienced database teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. Where it talks about Python code, read it as "the code of the lesson": in these lessons, that's SQL.
2. Read `prompts/lessons/section-03-common.md` (the shared Section 3 rules and "Lessons learned"), then `prompts/lessons/section-03-postgres-common.md` (what is different for the PostgreSQL lessons). Both apply.
3. Read `technical-spec.md` §3 and §4.6, and `course-outline.md`, Section 3 (the PostgreSQL lessons 3.14–3.24 are listed there) and Sections 4–5.
4. Read the published Section 3 lessons 3.01–3.13 in `content/sections/03-mysql-basics/lessons/`. They are the **reference** for voice, depth and format, and the learner knows everything in them. Read 3.01 (Docker), 3.03–3.07 and 3.09 closely: these lessons compare with them.

## What to write

Section folder: `content/sections/03-mysql-basics/` (the section keeps its id and title; 3.14 onward live in the same `lessons/` folder).

1. **Three lessons**, 3.14–3.16, from the plan below.
2. **`section.json` `mapHeight`:** 16 lessons: `220 + 15 × 150 + 160 = 2630` → **2700**.
3. **Section intro** (`content/sections/03-mysql-basics/en.md`): add one or two sentences, in the same voice, saying that the section ends with a tour of PostgreSQL (what it adds, on the same travel journal), before the boss. Update the `summary` only if it no longer fits. Keep the title "MySQL Basics" (the slug and id can't change).
4. Don't change the published lessons.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 3.14 | `14-postgresql-first-steps` / `postgresql-first-steps` | PostgreSQL: first steps | Why learn a second database: PostgreSQL in a few sentences (open source, strict about the SQL standard, rich types and extensions, very common for new web apps), and a short table of the main differences from MySQL that this part of the section covers (each with the lesson where it comes). The later sections keep MySQL. **Running it:** the `docker run` for `journey-postgres` (every flag that differs from 3.01 explained, the PostgreSQL 18 volume path), `docker logs` ("ready to accept connections"), both containers side by side. **psql:** opening it, the prompt `travel_journal=#`, the meta-commands that start with a backslash (`\l`, `\c`, `\dt`, `\d trips`, `\dn`, `\du`, `\x`, `\?`, `\q`) and that they are psql's, not SQL; running a file with `docker exec -i ... < file.sql`, and why no password is asked inside the container. **Database, schema, role:** a cluster holds databases, a database holds schemas, a schema holds tables; `public`; `postgres` as the superuser role (roles for apps come in 3.24). **Types**, compared with MySQL: identity columns (`GENERATED ALWAYS AS IDENTITY` vs `AUTO_INCREMENT`; `SERIAL` in one sentence as the old way), `TEXT` and `VARCHAR(n)` (no speed difference in PostgreSQL), `NUMERIC(8, 2)`, a real `BOOLEAN` (`true` / `false`, shown as `t` / `f`), `DATE`, `TIMESTAMP` vs `TIMESTAMPTZ` and why to prefer `TIMESTAMPTZ`. **Names:** lower case folding and double quotes for names vs single quotes for text. **The travel journal schema** of 3.06 in PostgreSQL types, with the same seed, in the Set-up file, explained in a few sentences (a `text` diagram is not needed again: link to 3.06), and `\d trips` showing the result. A first query that works the same as in MySQL (a join from 3.07) to show how much carries over. | `RETURNING`, upserts, case-sensitive text (3.15), CTEs (3.16), JSONB (3.18), roles and privileges in depth (3.24), extensions (3.19–3.20 use them; one sentence that they exist is fine), installing PostgreSQL without Docker, GUI tools beyond one sentence (pgAdmin, DBeaver) |
| 3.15 | `15-postgresql-writing-and-reading-data` / `postgresql-writing-and-reading-data` | Writing & reading data the PostgreSQL way | **`RETURNING`** on `INSERT`, `UPDATE` and `DELETE` (compare with `LAST_INSERT_ID()` in 3.03). **Identity columns and sequences:** what a sequence is; the classic trap when rows were inserted with explicit ids (the seed) and the next `INSERT` fails with a duplicate key, and the fix (`OVERRIDING SYSTEM VALUE` in the seed plus `setval(pg_get_serial_sequence(...), ...)`, or not giving ids); check how the lesson's Set-up handles it, and make 3.14's seed consistent with it. **Upserts:** `INSERT ... ON CONFLICT (...) DO NOTHING` and `DO UPDATE SET ... = EXCLUDED....` (MySQL's `ON DUPLICATE KEY UPDATE` in one sentence). **Text:** `=` and `LIKE` are **case-sensitive** in PostgreSQL ('lisbon' ≠ 'Lisbon', unlike 3.04), `ILIKE`, `lower()`, accents are not ignored either; `||` for joining text (and `concat()`, and how each treats `NULL`). **Casting** with `::` (`'2025-03-14'::date`, `cost::int`) and `CAST`. **Dates and intervals:** `date + 7`, `date - date` gives a number of days, `interval '3 days'`, `now()` and `current_date` (examples), `date_trunc`, `extract`, `age()` in one example. **Sorting:** `NULLS FIRST` / `NULLS LAST` (and where `NULL`s go by default, the opposite of MySQL). **`FILTER`** for conditional aggregates (`COUNT(*) FILTER (WHERE ...)`), compared with `SUM(CASE ...)` from 3.05. `LIMIT` / `OFFSET` work as in MySQL, and `FETCH FIRST n ROWS ONLY` is the standard form (one sentence). | CTEs (3.16), window functions (3.17), JSON (3.18), `MERGE` (one sentence is fine), full-text search (3.23), collations in depth |
| 3.16 | `16-ctes-and-generate-series` / `ctes-and-generate-series` | CTEs, recursive queries & generate_series | **CTEs** (`WITH name AS (...)`): a query in steps, with names, instead of nested subqueries (rewrite a subquery from 3.07 as a CTE); several CTEs in one `WITH`; that MySQL 8 has them too (one sentence: they weren't taught there). **Recursive CTEs** (`WITH RECURSIVE`): the anchor part, the recursive part, `UNION ALL`, and how it stops; one travel example (for example a chain of connected legs or a small region → country → city tree that the Set-up adds), step by step with the rows each round adds; the infinite-loop risk and how to guard against it. **`generate_series`**: numbers and dates; a calendar of every day of a trip, and a `LEFT JOIN` to find the days without expenses. **`DISTINCT ON`**: the latest or the largest expense per trip, and why its `ORDER BY` must start with the `DISTINCT ON` columns. **`LATERAL`** in one short example (the top 2 expenses per trip), and that window functions (3.17) solve this too. | Window functions (3.17), materialized views (3.22), CTEs that write data (`WITH ... INSERT`; one sentence is fine), performance of CTEs |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### XP

- 3.14: 55–65
- 3.15: 60–70
- 3.16: 60–70

## Length

Aim for about 2,500–3,500 words per lesson, code included (the Set-up file counts). The target is a guide, not a limit: never cut an explanation the learner needs, and never re-teach what the MySQL lessons taught: one sentence and a link back is enough.

## Order of work

1. Write 3.14, run its `docker` commands for real (with your own container name and port), and verify it.
2. Write 3.15 and verify it.
3. Write 3.16 and verify it.
4. Update the section intro and `mapHeight`.
5. Run the full verification (both common files and guide §8).

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column. In the notes, give the PostgreSQL version the container reported, and the final schema and seed of 3.14 as the next batches should reuse it (with how the Set-up handles the identity sequences).
