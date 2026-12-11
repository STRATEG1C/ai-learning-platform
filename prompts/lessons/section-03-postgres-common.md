# Section 3, PostgreSQL lessons (3.14–3.24): shared rules

Every PostgreSQL batch prompt points here. `section-03-common.md` still applies (the learner, the travel journal, Set-up blocks, verification, lessons learned); this file adds and overrides what is different for PostgreSQL.

## Where these lessons stand

The learner has finished 3.01–3.13 on MySQL: SQL, keys, joins, indexes, transactions, normalization, PyMySQL, SQLAlchemy and Alembic. These lessons **don't re-teach SQL**. Each one says in a sentence what the learner already knows from the MySQL lesson (with its number), then teaches what PostgreSQL does differently or adds. Compare with MySQL where it helps ("in MySQL you wrote `AUTO_INCREMENT`; PostgreSQL uses an identity column"), and keep the comparison short.

Later sections (FastAPI, the course backend) keep using MySQL. Say so once, in 3.14: knowing both databases is common in real jobs, and the course app could run on either.

## Versions and tools

- **PostgreSQL 18**, in Docker, from the official image `postgres:18` (18.7 at the time of writing). Don't use features newer than 18.
- **The container** is called `journey-postgres`. 3.14 fixes the exact `docker run` command: `-e POSTGRES_PASSWORD=journey`, `-e POSTGRES_DB=travel_journal`, `-p 5432:5432`, and a named volume `journey-postgres-data`. **Note:** from PostgreSQL 18, the image's volume is mounted at `/var/lib/postgresql` (not `/var/lib/postgresql/data` as in older guides). Check it and use the right path. Both containers can run at the same time (different ports).
- **The client:** `psql` inside the container (`docker exec -it journey-postgres psql -U postgres -d travel_journal`). Running a `.sql` file: `docker exec -i journey-postgres psql -U postgres -d travel_journal < file.sql` (inside the container, `psql` connects over a local socket and the image trusts it, so no password is asked; explain this in one or two sentences in 3.14). Add `-v ON_ERROR_STOP=1` where a Set-up file must stop at the first error, if you use it, and explain it once.
- **Python (3.24):** psycopg 3 (`psycopg[binary]`), current SQLAlchemy and Alembic, typed, `mypy --strict`, a uv project as in 3.11–3.13.

## The travel journal on PostgreSQL

3.14 builds the **same schema as 3.06** (`countries`, `cities`, `trips`, `expenses`, `trip_cities`) in PostgreSQL types (identity columns, `TEXT` or `VARCHAR`, `NUMERIC(8, 2)`, `DATE`, `BOOLEAN`), with the same seed rows and ids, so the learner can compare query by query. Later PostgreSQL lessons start from this schema and add what they need (a `JSONB` column, an enum, a view…). Keep the names the same as in MySQL.

Each lesson's Set-up file (`-- file: setup-3-NN.sql`) starts from an empty database. In PostgreSQL you can't drop the database you are connected to, so start the file with `DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;` (explain it once in 3.14: a schema is a folder of tables inside a database), or another way that you verify works when run repeatedly.

## Output

- **Result tables:** show them exactly as `psql` prints them, **including** the `(3 rows)` footer: it has no timing, so it is always the same. Note the differences from MySQL in one or two sentences in 3.14 (no outer borders, text left-aligned, numbers right-aligned, an empty cell for `NULL` by default).
- **Command tags:** `psql` prints `INSERT 0 3`, `UPDATE 2`, `DELETE 1`, `CREATE TABLE`. Show them where they teach something; explain `INSERT 0 3` once.
- **Errors:** `ERROR:  duplicate key value violates unique constraint "..."` (two spaces after `ERROR:`), often followed by `DETAIL:` and sometimes `HINT:` or `LINE 1:` lines with a `^` marker. Show the lines the learner needs, exactly as printed. Run from a file, `psql` adds `psql:setup.sql:12:` in front of an error: show the interactive form.
- **Notices:** `NOTICE:  ... does not exist, skipping` after `IF EXISTS`: show it where it appears in a block you show the output of.
- **Wide results:** `EXPLAIN ANALYZE` and JSON results are wide. Show only the lines that matter (and say so), and check them at 320px. `\x` (expanded display) is the `\G` of `psql`; use it for wide rows.
- **Timings and costs** in `EXPLAIN ANALYZE` (`actual time=`, `cost=`, `Execution Time`) are examples.
- Everything else from `section-03-common.md` (one session per lesson in the checks, `ORDER BY` in every shown query, examples for changing values) applies.

## Verification (every PostgreSQL batch)

As in `section-03-common.md`, with a real `postgres:18` container of your own (your own name, a free host port, **no** `LANG` option; remove it and its volume at the end). Run each lesson's blocks in one `psql` session, in order (`psql -X -v ON_ERROR_STOP=0`, splitting the output per block with `\echo @@B7` markers), and compare each output with its `text` block by script. Errors go to standard error: capture both streams in order (`2>&1`), and remove the `psql:<stdin>:N:` prefix only where the lesson shows the interactive form.

## Lessons learned (PostgreSQL)

- An unquoted name is folded to **lower case** (`CREATE TABLE Trips` creates `trips`), and `"Trips"` in double quotes keeps the case and must then always be quoted. Keep every name lower case, and teach this once (3.14).
- Double quotes are for **names** in PostgreSQL, single quotes for text. `"Lisbon"` is a column name, not a text. MySQL learners will make this mistake: put it in 3.14's Common mistakes.
- **No `-e LANG=C.UTF-8` for PostgreSQL.** The `postgres` image already sets `LANG=en_US.utf8`, so the client uses UTF-8 and the databases get the `en_US.utf8` collation, which sorts text the natural way (`apple`, `Krakow`, `Kraków`, `Zebra`). Setting `LANG=C.UTF-8` made the cluster sort by character code (`Zebra` before `apple`). Unlike MySQL's container, this one needs no language option.
