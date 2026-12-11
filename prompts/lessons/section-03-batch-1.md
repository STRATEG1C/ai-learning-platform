# Section 3, batch 1: lessons 3.01–3.03 (first steps with MySQL)

You are an experienced database teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. It's the rulebook for every lesson: structure, style, quiz rules, files, verification and report. Where it talks about Python code, read it as "the code of the lesson": in this section, that's mostly SQL.
2. Read `prompts/lessons/section-03-common.md`: the shared rules for Section 3 (Docker setup, the travel journal database, SQL blocks and output, verification). They apply to every lesson here.
3. Read `technical-spec.md` §3 (content model, Markdown extensions, quiz format) and §4.6.
4. Read `course-outline.md`, Sections 2–5, so you know what comes before and after.
5. Read some published lessons as the **reference** for voice, depth and format: 1.25 (files), 1.26 (JSON & CSV), 2.14 (packages) and 2.18 (working with the web). Skim the boss 2.B for the expense tracker the learner has built.

## What to write

Section folder: `content/sections/03-mysql-basics/` (section `id` `mysql-basics`, number 3, biome `mines`). It has no lessons yet.

1. **Three lessons**, 3.01–3.03, from the plan below, in `content/sections/03-mysql-basics/lessons/`.
2. **`section.json` `mapHeight`:** 3 lessons: `220 + 2 × 150 + 160 = 680` → **700**.
3. **Section intro** (`content/sections/03-mysql-basics/en.md`): keep the mines welcome. Check the body against the outline (it should mention the Python side too: PyMySQL, the SQLAlchemy ORM and migrations with Alembic) and update it and the `summary` if needed, following guide §7.
4. With Section 3 no longer empty, `content:check` should give **0 warnings**.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 3.01 | `01-relational-databases-and-docker` / `relational-databases-and-docker` | Relational databases & MySQL in Docker | Why a database instead of JSON files (link to 1.26 and the expense tracker): querying, many users and programs at once, safety of the data, size. What a **relational database** is: tables, rows, columns, and a first look at how tables relate (just the idea; keys come in 3.06). What a database server and a client are; what **SQL** is (a language you send to the server). MySQL among the others (PostgreSQL, SQLite) in two or three sentences. **Docker, only what this section needs:** what an image and a container are, and why we run MySQL in one (no install on your system, same version for everyone, easy to remove). Installing Docker Desktop (in words, with the official download page as one link). The `docker run` command for `journey-mysql`, every flag explained (`-d`, `--name`, `-e`, `-p`, `-v` with a named volume, the image tag). `docker ps`, `docker logs` (waiting until MySQL says it's ready), `docker stop` / `docker start`, and what removing the container does to the data (with and without the volume). Opening the `mysql` client with `docker exec -it`, a first query (`SELECT VERSION();`, `SELECT 2 + 3;`, `SHOW DATABASES;`), the status lines (`1 row in set`), `exit`. The port 3306 clash with a MySQL already installed on the computer, and what to do. | `CREATE DATABASE` / tables (3.02), data types, Dockerfiles, Docker Compose (5.09), users and permissions beyond the root password (one sentence), cloud databases |
| 3.02 | `02-databases-tables-and-data-types` / `databases-tables-and-data-types` | Databases, tables & data types | `CREATE DATABASE`, `SHOW DATABASES`, `USE`, `DROP DATABASE` (and why `IF EXISTS` / `IF NOT EXISTS`). Character set `utf8mb4` and why (city names like "São Paulo", "Kraków", emoji); it's the default in 8.4. `CREATE TABLE` for `trips`, step by step. **Data types:** `INT` (and the bigger and smaller ones in one sentence), `DECIMAL(p, s)` for money and why not `FLOAT` (link to the float surprise in Section 1), `VARCHAR(n)` vs `TEXT`, `DATE`, `DATETIME` / `TIMESTAMP` in two sentences, `BOOLEAN` (it's `TINYINT(1)`). **Constraints:** `NOT NULL`, `DEFAULT`, `PRIMARY KEY` with `AUTO_INCREMENT` (just enough: "every row needs a unique id"; 3.06 explains keys), `UNIQUE`, `CHECK` (for example nights ≥ 1). `SHOW TABLES`, `DESCRIBE trips`, `SHOW CREATE TABLE`. `ALTER TABLE` to add, change and drop a column; `DROP TABLE`. Saving the schema in a `.sql` file and running it with the container (the command from the common rules). SQL style: keywords in uppercase, `snake_case` names, plural table names, and that keywords aren't case-sensitive. Comments in SQL (`--`). | Inserting and reading rows (3.03; `DESCRIBE` is enough to see the table), foreign keys (3.06), `ENUM` and `JSON` columns (one sentence each is fine), indexes (3.08), normalization (3.10) |
| 3.03 | `03-crud` / `crud` | CRUD: INSERT, SELECT, UPDATE, DELETE | The four operations and the CRUD name. **INSERT**: one row, several rows in one statement, naming the columns (and why always), letting `AUTO_INCREMENT` and `DEFAULT` fill columns, `Query OK, 3 rows affected`; `LAST_INSERT_ID()`. Then the **seed** of the common rules (load it with the Set-up block). **SELECT**: `SELECT *` vs naming columns, column aliases with `AS`, simple expressions (`cost / nights`), `DISTINCT`, a first `WHERE id = 3` (just equality; 3.04 covers filtering) and `ORDER BY` in one sentence where an output needs a fixed order. **NULL**: what it means, how it's shown, `IS NULL` / `IS NOT NULL`, and why `= NULL` never matches. **UPDATE** with `SET` and `WHERE`; the `Rows matched / Changed` line. **DELETE** with `WHERE`; `TRUNCATE` in two sentences. **The missing `WHERE`** that updates or deletes every row: how to protect yourself (run the `SELECT` with the same `WHERE` first; the client's `--safe-updates` option in one or two sentences). The errors a beginner meets: a duplicate key, a `NOT NULL` column left out, a value too long, a `CHECK` that fails (show each error once). | Filtering beyond `=` and `IS NULL`, `ORDER BY` details and `LIMIT` (3.04), aggregates (3.05), `INSERT ... SELECT`, `REPLACE`, `ON DUPLICATE KEY UPDATE` (one sentence is fine), transactions (3.09, but say that each statement is saved at once) |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### XP

- 3.01: 45–55
- 3.02: 55–65
- 3.03: 60–70

## Length

Aim for about 2,000–2,400 words per lesson, code included. The target is a guide, not a limit: never cut an explanation the learner needs. Keep outputs short (a result table of 5–10 rows), and don't re-teach Sections 1–2: link back in one sentence and go on.

## Order of work

1. Write 3.01 and run every command it shows, in order, on this machine.
2. Write 3.02–3.03 and verify them.
3. Update the section intro and `mapHeight`.
4. Run the full verification (common rules and guide §8).

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column. In the notes, give the MySQL version the container reported and list every place where you used your own container name or port instead of the lesson's.
