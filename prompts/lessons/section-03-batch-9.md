# Section 3, batch 9: lessons 3.23–3.24 (PostgreSQL: full-text search, PostgreSQL from Python)

You are an experienced database and Python teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly.
2. Read `prompts/lessons/section-03-common.md` (shared Section 3 rules and "Lessons learned"), then `prompts/lessons/section-03-postgres-common.md`. Both apply.
3. Read `technical-spec.md` §3, §4.6 and §9, and `course-outline.md`, Section 3 and Sections 4–5.
4. Read the published Section 3 lessons in `content/sections/03-mysql-basics/lessons/`. **3.14–3.22 are the reference**: match their voice, depth and format, and reuse exactly their container, commands, Set-up pattern and schema. **3.24 is the PostgreSQL twin of 3.11–3.13**: reread them closely, and reuse their project layout, settings (environment variables), app and migration users, models and Alembic setup, changing only what PostgreSQL needs. Your lessons may use everything 3.01–3.22 teach.

## What to write

Section folder: `content/sections/03-mysql-basics/`.

1. **Two lessons**, 3.23–3.24, from the plan below.
2. **`section.json` `mapHeight`:** 24 lessons, no boss yet: `220 + 23 × 150 + 160 = 3830` → **3900**.
3. Don't change the section intro or the published lessons.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 3.23 | `23-full-text-search` / `full-text-search` | Full-text search | Why `LIKE '%...%'` / `ILIKE` (3.04, 3.15) isn't search: no word forms ("walk" doesn't find "walked"), no ranking, slow on big tables. **Documents and queries:** `to_tsvector('english', notes)` (what it does: words, stems, stop words removed, positions; show its output) and `to_tsquery` / `plainto_tsquery` / `websearch_to_tsquery` (the last one understands what people type in a search box: quotes, `or`, `-`); the match operator `@@`. Searching trip notes and expense descriptions (give the Set-up enough text to make it interesting: a few sentences of notes per trip). **Text search configurations** (`english`, `simple`) and why the language matters (stems); one sentence on other languages. **Ranking** with `ts_rank` and sorting by it; **highlighting** with `ts_headline`. **Searching several columns** with weights (`setweight`: the title counts more than the notes). **Making it fast:** a stored generated `tsvector` column (3.19) with a **GIN index** (3.20), and `EXPLAIN` showing the index is used. Typos and partial words: what full-text search doesn't do, and `pg_trgm` similarity in one short example or one sentence (link to 3.20 if it covered it). When a separate search engine (Elasticsearch, Meilisearch) is worth it, in one or two sentences. MySQL's `FULLTEXT` indexes in one sentence. | Other languages' dictionaries in depth, custom dictionaries, synonyms, phrase search beyond `websearch_to_tsquery`'s quotes |
| 3.24 | `24-python-and-postgresql` / `python-and-postgresql` | Python with PostgreSQL: psycopg, SQLAlchemy & Alembic | **A role for the app** in PostgreSQL: `CREATE ROLE ... LOGIN PASSWORD ...`, `GRANT` on the schema and its tables (`USAGE`, `SELECT, INSERT, UPDATE, DELETE`, and on sequences for identity columns), `ALTER DEFAULT PRIVILEGES` in one or two sentences; a migration role as in 3.13; compare with MySQL users (3.11) in a sentence. **psycopg 3:** `uv add "psycopg[binary]"` (what `binary` means, in one sentence), `psycopg.connect()` with a connection string from the environment variables, the connection and cursor as context managers and **what `with connection` does in psycopg 3** (commits or rolls back at the end: different from PyMySQL, show it), `%s` parameters (SQL injection: the same rule as 3.11, one sentence and a link) and **named parameters** `%(name)s`, `fetchone` / `fetchall`, `row_factory=dict_row` and `class_row` into a dataclass (2.05), `RETURNING` (3.15) to get new ids, `executemany`, errors (`psycopg.errors.UniqueViolation` and friends, mapped to the app's exceptions as in 3.11). Python types and PostgreSQL types: `Decimal`, `date`, `bool`, `list` ↔ arrays, and `jsonb` ↔ `dict` (with `psycopg.types.json.Jsonb` for writing). **SQLAlchemy on PostgreSQL:** the URL `postgresql+psycopg://...`, the 3.12 models running unchanged, and PostgreSQL-only types from `sqlalchemy.dialects.postgresql` (`JSONB`, `ARRAY`) in one model. **Alembic on PostgreSQL:** the 3.13 setup pointed at PostgreSQL, the first migration, and that a failed migration rolls back completely here (transactional DDL, 3.21), unlike MySQL. **Choosing a database** for a project in a short closing subsection (what tips the choice, and that the course's later sections use MySQL). All Python passes `mypy --strict`. | Async psycopg and async SQLAlchemy (one sentence: Section 4), connection pools (`psycopg_pool`, one sentence), `COPY` (one sentence is fine), LISTEN/NOTIFY |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### Python code (3.24)

- Python 3.13+, a uv project as in 3.11–3.13, the current versions of psycopg (3.x), SQLAlchemy and Alembic. Say which versions the output comes from.
- Every function and method has type hints; every complete example and solution passes `mypy --strict`.
- The Python examples connect to `journey-postgres` on `localhost:5432` with the app role, through the same kind of environment variables as 3.11–3.13 (choose names that don't clash with the MySQL ones, for example `JOURNAL_PG_*`, or explain how the lesson switches). The lesson's Set-up (SQL) creates the roles, tables and rows its code needs.
- Show each file with `# file: <path>` and the commands to run it.

### XP

- 3.23: 60–70
- 3.24: 70–80

## Length

Aim for about 2,500–3,500 words per lesson, code included (the Set-up file counts); 3.24 may be longer because it covers three libraries, but explain each only as far as it differs from 3.11–3.13. The target is a guide, not a limit: never cut an explanation the learner needs, and don't re-teach earlier lessons.

## Extra verification for this batch

1. **3.23:** run every search for real and compare the outputs (including `to_tsvector` output, ranks and headlines) with a script; `ts_rank` values are stable for the same data: show them exactly or round them in the query. Check that the GIN index is used in `EXPLAIN`.
2. **3.24:** build the project exactly as the lesson shows it, in an empty folder, against your own container (point the environment variables at your port, and say so). Run every Python block, solution and `alembic` command, and compare the output with a script. Run `mypy --strict` on everything, and report the versions. Check the claim about `with connection` (commit and rollback) and the failed-migration rollback for real.

## Order of work

1. Write 3.23 and verify it.
2. Write 3.24 and verify it.
3. Update `mapHeight`.
4. Run the full verification (both common files and guide §8).

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column. In the notes, list the versions of psycopg, SQLAlchemy, Alembic and mypy, and the final file layout of the 3.24 project.
