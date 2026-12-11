# Section 3, batch 4: lessons 3.10–3.12 (schema design, MySQL from Python)

You are an experienced database and Python teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. Where it talks about Python code, it applies to the Python of 3.11–3.12 as written; for SQL, read it as "the code of the lesson".
2. Read `prompts/lessons/section-03-common.md`: the shared rules for Section 3. They apply to every lesson here.
3. Read `technical-spec.md` §3 and §4.6, and §9 (the course app's own backend, for context).
4. Read `course-outline.md`, Sections 2–5. Note that 4.09 connects FastAPI to the database with SQLAlchemy sessions and 5.03 builds the course app's models and migrations: 3.12 teaches the ORM itself, and leaves the web parts to them.
5. Read the published Section 3 lessons, 3.01–3.09, in `content/sections/03-mysql-basics/lessons/`. They are the **reference** for this batch: match their voice, depth and format, and reuse exactly the container, the commands and **the schema of 3.06** (`countries`, `cities`, `trips`, `expenses`, `trip_cities`). Also reread the Python lessons this batch builds on: 1.24 (command-line tools and environment variables, if it covers them), 2.05 (dataclasses), 2.06 (custom exceptions), 2.09 (context managers), 2.11 (type hints and mypy), 2.14 (packages, uv) and 2.15 (pytest).

## What to write

Section folder: `content/sections/03-mysql-basics/`.

1. **Three lessons**, 3.10–3.12, from the plan below, in `content/sections/03-mysql-basics/lessons/`.
2. **`section.json` `mapHeight`:** 12 lessons: `220 + 11 × 150 + 160 = 2030` → **2100**.
3. Don't change the section intro or the published lessons.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 3.10 | `10-normalization-and-schema-design` / `normalization-and-schema-design` | Normalization & schema design | Start from a messy single table (a spreadsheet-like `travel_log` with a comma-separated list of cities, repeated country names and expense columns `expense1`, `expense2`): show the **update, insert and delete anomalies** it causes, with queries. **Normalization** in plain words, step by step on that table: **1NF** (one value per cell, no repeating groups), **2NF** (every column depends on the whole key, shown with a composite key), **3NF** (no column depends on another non-key column, for example a city's country stored in every trip). End with the 3.06 schema and show that it's in 3NF. Higher normal forms in one sentence. **Denormalization**: when copying data on purpose is fine (a stored total for speed, a snapshot such as the price at the time of purchase) and what it costs. Use the 3.06 schema as the example: `trips.cost` repeats the sum of the trip's expenses, and `trips.nights` the sum of `trip_cities.nights`; say what can go wrong and what keeps them in step (or that a query can compute them). **A schema design process** for a new feature: find the entities and their attributes, the relationships and their kind (1:N, N:M), choose keys, types, `NULL` / `NOT NULL`, defaults, `UNIQUE` and `CHECK` constraints, foreign keys with the right `ON DELETE`, naming rules. Work through one feature end to end (for example travel companions who join trips, or tags for trips), with the final `CREATE TABLE` statements run against the database. A text diagram of the result. | Indexes beyond a reminder of 3.08, BCNF and higher forms in detail, NoSQL / document databases (one sentence is fine), migrations (3.13) |
| 3.11 | `11-python-and-pymysql` / `python-and-pymysql` | Python + PyMySQL & SQL injection | A uv project (2.14) that talks to `journey-mysql`. A **database user for the app** instead of root (`CREATE USER`, `GRANT ... ON travel_journal.*`), and keeping the password out of the code (an environment variable, 4.12 goes further). `uv add pymysql` and what else MySQL 8.4's default authentication needs (find out and explain it in one or two sentences). **Connecting** (`pymysql.connect` with host, port, user, password, database, `charset="utf8mb4"`), closing with `with` (2.09). **Cursors:** `execute`, `fetchone`, `fetchall`, `DictCursor`, `rowcount`, `lastrowid`. **Parameters**: `%s` placeholders and a tuple. **SQL injection**: build a query with an f-string from user input, show the input that turns it into "every row" (and, in words, what `DROP` or reading other tables could do), then the fix with parameters, and why it works (the value is sent as data, never as SQL). What parameters can't replace (table and column names, `ORDER BY` direction) and the safe way (an allow-list). **Writing:** `INSERT` / `UPDATE` / `DELETE`, and that PyMySQL doesn't autocommit: `commit()`, `rollback()`, a transaction around several statements (link to 3.09) with `try` / `except`. `executemany`. **Errors:** `pymysql.err.IntegrityError` and friends; turning them into the app's own exception (2.06). **Structure:** rows into dataclasses (2.05), a small `repository.py` module with typed functions (`get_trip`, `add_expense`, `list_trips_in_country`), all passing `mypy --strict` (with `types-PyMySQL`). A test against the database in two or three sentences (testing comes again in 4.13 and 5.07). | The ORM (3.12), connection pools (one sentence), async drivers (one sentence), settings management (4.12), FastAPI (Section 4) |
| 3.12 | `12-sqlalchemy-orm` / `sqlalchemy-orm` | SQLAlchemy ORM | What an **ORM** is (objects ↔ rows), what it saves you and what it hides; SQLAlchemy's two layers, Core and ORM, in a few sentences. `uv add sqlalchemy pymysql` (and the auth package from 3.11). **The engine**: `create_engine("mysql+pymysql://...")`, the URL parts, `echo=True` to see the SQL it sends. **Models in the 2.x typed style:** `DeclarativeBase`, `Mapped[...]`, `mapped_column(...)` with types, `primary_key`, `ForeignKey`, `nullable` from `Mapped[str | None]`; models for the 3.06 tables (map at least `Country`, `City`, `Trip`, `Expense`, and the N:M link). **Relationships**: `relationship()` with `back_populates`, one-to-many and many-to-many (with `secondary`, or an association class when the link has data such as nights: choose one, explain why, mention the other). **The session**: `Session(engine)` as a context manager, `add`, `commit`, `rollback`, `get`; querying with `select()`, `session.scalars(...)`, `.where()`, `.order_by()`, `.limit()`, `.join()`; updating by changing an attribute and committing; `delete`. **Lazy loading and the N+1 problem**, shown with `echo=True`, and the fix with `selectinload`. Creating tables with `Base.metadata.create_all(engine)` for now, and why a real app needs migrations (3.13). Raw SQL when you need it: `text()` with bound parameters (so SQL injection stays impossible). When to use the ORM and when plain SQL. All code passes `mypy --strict`. | Alembic (3.13), async SQLAlchemy and sessions per request (4.09), hybrid properties, events, inheritance mapping, Core in depth |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### Python code (3.11–3.12)

- Python 3.13+, a uv project as in 2.14, the current versions of PyMySQL, SQLAlchemy (2.1 or newer) and their dependencies. Say once per lesson which versions the output comes from where it depends on them.
- Every function and method has type hints; every complete example and solution passes `mypy --strict` (install `types-PyMySQL` for 3.11).
- The Python examples connect to `journey-mysql` on `localhost:3306` with the app user, as the lessons set it up. Each lesson's Set-up (SQL) creates the tables and rows its Python code needs, so the lesson works on its own.
- Show each file with `# file: <path>`, and the commands to run it. Every Python block either runs on its own (with the Set-up state and the files the lesson showed before) or says what it needs.
- SQL that `echo=True` prints: show it as the real output, shortened where it's long (and say so). The log lines include an engine id and timing in some versions: show those parts as examples.

### XP

- 3.10: 55–65
- 3.11: 65–75
- 3.12: 70–80

## Length

Aim for about 2,000–2,500 words per lesson, code included. The target is a guide, not a limit: never cut an explanation the learner needs. Don't re-teach earlier lessons: link back in one sentence and go on.

## Extra verification for this batch

In addition to the common rules:
1. **Python:** run every Python example and solution against your container (create the app user and the Set-up state exactly as the lesson says), and compare the output with a script. Run `mypy --strict` on every complete example and solution, and report the mypy version.
2. **SQL injection:** run the injection example and its fix, and check that the shown results are what really happens.
3. **N+1:** count the `SELECT` statements `echo=True` prints with and without `selectinload`, and check that the lesson's numbers are right.
4. **3.10:** run every `CREATE TABLE` and every anomaly query; the final schema must be accepted by MySQL and the 3.06 seed must still load.

## Order of work

1. Write 3.10 and verify it.
2. Write 3.11 and verify it.
3. Write 3.12 and verify it.
4. Update `mapHeight`.
5. Run the full verification (common rules and guide §8).

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column. In the notes, list the versions of PyMySQL, SQLAlchemy, mypy and any extra package, and give the final file layout of the 3.12 project, so 3.13 can build on it.
