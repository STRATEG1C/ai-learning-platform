# Section 3 (MySQL Basics): shared rules for every batch

Every Section 3 batch prompt points here. The lesson guide (`_lesson-guide.md`) still applies; this file adds the rules for a section whose code is mostly SQL, not Python.

## Who the learner is now

The learner has finished Sections 1 and 2. They write typed, tested Python in a package (2.14–2.15), use the terminal, venvs and uv, read tracebacks and call web APIs. They have saved data to JSON files (1.26) and built the expense tracker (1.B, 2.B), so they know the pain this section solves: a JSON file has to be loaded whole, can't be queried, and breaks when two programs write it at once.

They have **never used SQL or a database**, and they have **never used Docker**. Explain every database term the first time it appears (table, row, column, query, schema, primary key, and so on), as Section 1 did for Python.

## Versions and tools

- **MySQL 8.4 LTS**, in Docker, from the official image `mysql:8.4`. Say once (3.01) that 8.4 is the long-term support version and that the lessons use it. Don't use features that 8.4 doesn't have.
- **Docker:** Docker Desktop on macOS and Windows, Docker Engine on Linux. 3.01 teaches only what this section needs (see the 3.01 plan). Docker Compose comes in 5.09.
- **The container** is called `journey-mysql`, and every lesson uses the same one, so a learner who did 3.01 can follow every later lesson. 3.01 fixes the exact `docker run` command (name, root password, port, a named volume so the data survives a restart, and the starting database). Later lessons repeat only the one-line command to start it (`docker start journey-mysql`) and to open the client.
- **The client:** the `mysql` command-line client inside the container (`docker exec -it journey-mysql mysql ...`). Mention GUI tools (MySQL Workbench, DBeaver, the VS Code extensions) in one or two sentences in 3.01, and don't depend on any of them.
- **Python lessons (3.11–3.13):** Python 3.13+, a uv project as in 2.14, PyMySQL, SQLAlchemy 2.x and Alembic, current versions. All Python code has type hints and passes `mypy --strict`, as in Section 2.

## The running example: the travel journal database

Keep the travel journal from Sections 1–2: trips, cities, countries, expenses. The database is called **`travel_journal`**.

- **3.02–3.05 use one table, `trips`.** 3.02 designs it; 3.03 fills it with a **seed** of about 8–12 trips (several countries, a few cities visited twice, one trip with no cost yet, so `NULL` has something to show). Later lessons reuse this seed.
- **3.06 splits the data into related tables**: `countries`, `cities`, `trips`, `expenses` (1:N, each expense belongs to one trip), and a junction table for an N:M relationship (for example `trip_cities`: a trip visits several cities, a city appears in several trips). 3.07–3.13 build on these tables. Keep the table and column names the same across lessons.
- Use `DECIMAL` for money (and say why not `FLOAT`), `DATE` for dates, `VARCHAR` with a sensible length for text.

### Every lesson starts from a known state

Unlike Python blocks, SQL statements in a lesson build on each other: the `INSERT` in one block fills the table that the `CREATE TABLE` in an earlier block made. That's fine **inside a lesson**. Across lessons, don't rely on what the learner did before:

- From 3.03 on, each lesson starts with a short **"Set up"** subsection near the top of the Explanation: one SQL block (start it with `-- file: setup-3-NN.sql`, using the lesson's number) that recreates exactly the tables and rows the lesson needs, so a learner can start any lesson from a clean state. Like the published Set-ups, it **begins with `DROP DATABASE IF EXISTS travel_journal; CREATE DATABASE travel_journal; USE travel_journal;`**, so it works whatever tables later lessons have added (dropping single tables fails once other tables refer to them). Explain in one sentence what it does; it isn't a teaching block.
- Say how to run a `.sql` file, once in the lesson that introduces it (3.02 or 3.03), with the exact command for the container, and repeat that command in later Set-up sections in one line. Check that the command works with the `docker run` setup of 3.01 (piping a file into `docker exec -i` and a password prompt don't mix: find what works and explain it).
- Every block in a lesson must run in order, starting from the lesson's Set-up block. Blocks that change data (`UPDATE`, `DELETE`) must not break later blocks.
- **Try it** exercises also start from the lesson's Set-up state (plus, at most, the earlier exercises of the same lesson, said clearly in the exercise).

## Code blocks and output

- **SQL** goes in `sql` blocks. Keywords in UPPERCASE, names in `snake_case`, one clause per line for longer queries, lines ≤ 79 characters. End every statement with `;`.
- **No prompts in code blocks.** Never put `mysql>` or `$` in a code block: the Copy button copies everything.
- **Result tables:** show query results in a `text` block introduced with "Output:", **exactly** as the `mysql` client draws them (the `+----+` borders, right-aligned numbers, `NULL`).
- **Status lines:** the client also prints lines like `3 rows in set (0.00 sec)` and `Query OK, 1 row affected (0.01 sec)`. Their timing changes per run. 3.01 explains them once and says the lessons leave them out of the outputs; after that, show them only where they teach something (`Query OK, 2 rows affected` in 3.03, `Rows matched: 3  Changed: 2` for `UPDATE`), without the timing in parentheses or with the timing marked as an example.
- **Errors:** show the client's error line exactly, for example `ERROR 1062 (23000): Duplicate entry 'x' for key 'trips.PRIMARY'`, in a `text` block introduced with "You'll see an error like this:". The client run with a file or on standard input adds `at line N` after the error number; the interactive client doesn't. Show the interactive form.
- **Shell commands** (`docker ...`) go in `bash` blocks, macOS/Linux first. Where Windows differs (line continuation with `\` in a long `docker run`, paths), add the Windows PowerShell variant, labelled. Prefer writing commands on one line where they fit, so they work everywhere.
- **Files:** a `.sql` file starts with `-- file: <name>.sql`; a Python file with `# file: <path>` as in Section 2.
- **Output that changes:** container ids, timestamps (`NOW()`, `CURRENT_TIMESTAMP`), `AUTO_INCREMENT` values after deletes, and `EXPLAIN` row estimates are examples: say "for example" or avoid showing them. Default ordering: a `SELECT` without `ORDER BY` has **no guaranteed order**. Use `ORDER BY` in every example whose output is shown, except where the lesson makes this point itself.

## Verification (every batch)

Run everything for real, in the scratchpad, against a real MySQL 8.4 container. Don't touch the owner's containers or ports: use your own container name (for example `pj-verify-<batch>`), a free host port (not 3306, not 5173), and remove it at the end.

1. **SQL blocks.** Write a script that, for each lesson, starts from an empty server (or drops `travel_journal`), runs the lesson's blocks in order with `mysql --table` (the `-t` flag prints the same boxes as the interactive client), and compares each block's output with the `text` block after it, **character by character, with a script, not by eye**, after removing the status lines and the `at line N` part of error lines. Blocks followed by an error `text` block must fail with that exact error.
2. **Try it solutions.** Run each `:::solution` from the lesson's Set-up state and compare its output with the expected output written in the exercise, with a script. List each exercise as passed or failed.
3. **Commands.** Run every `docker` and shell command the lesson shows, in order, exactly as written (with your own container name and port where the lesson's would clash with the owner's machine, and say so in the report). Compare their output where it's shown.
4. **Python** (3.11–3.13): every Python block runs against the container and its output matches; `mypy --strict` passes on every complete example and solution.
5. **Quiz answers:** check every "what does this return" question by running it.
6. Then the guide's §8 steps 3–5 (`content:check`, unit and e2e tests, a look in the app at 320px and 1280px). Use port 5288, 5289 or 5290 for the dev server, never 5173, and stop it afterwards.

## Lessons learned from earlier batches

Avoid these problems:
- **An exercise's expected output was wrong**, because the verification only checked the explanation blocks, or compared the solutions by eye.
- **Tool output with a line left out** (mypy's "Found 1 error" summary). Output must be complete, or say clearly which lines to look for.
- **Blocks that only run after a block of another lesson.** Each lesson starts from its own Set-up.
- **Too many exercises.** The guide allows **3–5**.
- **Syntax from later lessons.** Check every example against the "Leave out" column and the outline (for example, no `JOIN` before 3.07, no `GROUP BY` before 3.05, no indexes other than the primary key before 3.08).
- **Made-up output.** A `text` block must show exactly what the terminal shows. Don't use it for descriptions like "(no output)".
- **The same error shown twice**, once in the Explanation and again in Common mistakes.
- **Long inline code in quiz questions** made the page scroll sideways on phones. Keep inline code in quiz questions and options under about 25 characters; put longer SQL in the question as plain words or split it.
- **Comments that don't match the code** in solutions.
- **Outputs checked in the wrong session.** `LAST_INSERT_ID()` was shown as `0` because the check ran each block in a new client session; the learner runs them all in one. Run a lesson's blocks **in one client session, in order** (with `--force` so an error doesn't stop the rest), splitting the output per block with markers (for example `system echo @@B7` between blocks, and the client's `-n` option so the output isn't buffered).
- **Too much stripped from error lines.** Only the `at line N` right after the error number is added by batch mode. A syntax error (`ERROR 1064`) really ends with `... near '== 3' at line 1` in the interactive client too: keep that part.
- **Accented text stored wrongly.** The `mysql` client in the container fell back to `latin1` because the container had no language setting, so "Kraków" was stored double-encoded and comparisons failed. 3.01's `docker run` now sets `-e LANG=C.UTF-8`; every `docker exec` inherits it. Start your verification container with the same `-e LANG=C.UTF-8`, and don't add it to the lesson's `docker exec` commands.
- **Lessons shortened to hit a word count.** The target length is a guide, not a limit: never cut an explanation the learner needs.
