---
title: "PostgreSQL: first steps"
summary: Run PostgreSQL 18 in Docker, work in psql, learn how databases, schemas and roles fit together, and meet the types and names that differ from MySQL.
---

## 🎯 Goal

You now know SQL on MySQL. Real teams often use PostgreSQL too, and most of what you learned carries over. In this course you take a tour of PostgreSQL, on the same travel journal as in MySQL Basics, and look at what it does differently or adds.

In this lesson you will learn:

- start PostgreSQL 18 in Docker and tell what differs from the MySQL container
- open `psql` and use its backslash commands
- explain the words cluster, database, schema and role
- choose PostgreSQL types: identity columns, `TEXT`, `NUMERIC`, `BOOLEAN`, `TIMESTAMPTZ`
- write names and text correctly, and run your first query on the travel journal

## 📖 Explanation

### Why a second database?

**PostgreSQL** (often just "Postgres") is an open source database server, like MySQL. It follows the SQL standard closely, has a rich set of data types, and can be extended with extensions. It is very common for new web applications, so you will meet it in jobs and in tutorials.

Knowing both is useful: the SQL you learned in lessons 3.02 to 3.10 works on both, and you will see where it does not. The course app in the later sections keeps using MySQL, but it could run on PostgreSQL as well. The next lessons cover what is different or new:

| Topic | MySQL | PostgreSQL | Lesson |
|---|---|---|---|
| Automatic ids | `AUTO_INCREMENT` | identity columns | 3.14 |
| Booleans | `BOOLEAN` is `TINYINT(1)` | a real `boolean` type | 3.14 |
| The id of a new row | `LAST_INSERT_ID()` | `RETURNING` | 3.15 |
| Text comparison | ignores case | case-sensitive | 3.15 |
| Insert or update | `ON DUPLICATE KEY UPDATE` | `ON CONFLICT` | 3.15 |
| Queries in steps | subqueries | `WITH`, recursion, `generate_series` | 3.16 |
| Calculations over rows | (not covered) | window functions | 3.17 |
| Flexible data | `JSON` | `JSONB` and arrays | 3.18 |
| Safe indexes and transactions | `EXPLAIN` | `EXPLAIN ANALYZE`, MVCC | 3.20, 3.21 |
| Python | PyMySQL | psycopg 3 | 3.24 |

You don't need to learn the table by heart. It is a map of the next lessons.

### Starting PostgreSQL

The command is the one from lesson 3.01, with other values. On macOS and Linux:

```bash
docker run -d \
  --name journey-postgres \
  -e POSTGRES_PASSWORD=journey \
  -e POSTGRES_DB=travel_journal \
  -p 5432:5432 \
  -v journey-postgres-data:/var/lib/postgresql \
  postgres:18
```

On Windows (PowerShell), write it on one line:

```bash
docker run -d --name journey-postgres -e POSTGRES_PASSWORD=journey -e POSTGRES_DB=travel_journal -p 5432:5432 -v journey-postgres-data:/var/lib/postgresql postgres:18
```

Only the parts that differ from MySQL need an explanation:

| Part | Meaning |
|---|---|
| `--name journey-postgres` | the name that every PostgreSQL lesson uses, so it never clashes with `journey-mysql` |
| `-e POSTGRES_PASSWORD=journey` | the password of the administrator, the role `postgres`. The image refuses to start without it |
| `-e POSTGRES_DB=travel_journal` | the database to create at the first start, like `MYSQL_DATABASE` |
| `-p 5432:5432` | PostgreSQL listens on port 5432, not 3306. The two containers can run together |
| `-v journey-postgres-data:/var/lib/postgresql` | the named volume. The folder is **not** the one in older guides: from PostgreSQL 18, the image keeps its files under `/var/lib/postgresql` |
| `postgres:18` | the official image, version 18 |

:::note
You don't need `-e LANG=C.UTF-8` here, unlike in lesson 3.01: the PostgreSQL image already uses UTF-8, so names like `Kraków` are stored correctly.
:::

Check that it runs, and read the log, as you did for MySQL:

```bash
docker ps
docker logs --tail 2 journey-postgres
```

Output of `docker ps`, if `journey-mysql` is running too (for example; ids and times differ):

```text
CONTAINER ID   IMAGE         COMMAND                  CREATED          STATUS          PORTS                                         NAMES
152fc72b655e   postgres:18   "docker-entrypoint.s…"   25 seconds ago   Up 25 seconds   0.0.0.0:5432->5432/tcp, [::]:5432->5432/tcp   journey-postgres
94108ffb6d60   mysql:8.4     "docker-entrypoint.s…"   2 hours ago      Up 2 hours      0.0.0.0:3306->3306/tcp, [::]:3306->3306/tcp   journey-mysql
```

The first start needs a few seconds. Wait until the log ends with `ready to accept connections`. For example (the times differ):

```text
2026-12-09 11:45:14.218 UTC [74] LOG:  database system was shut down at 2026-12-09 11:45:14 UTC
2026-12-09 11:45:14.219 UTC [1] LOG:  database system is ready to accept connections
```

Just as with MySQL, the first start prints this line twice: once for a temporary server that creates the database, and once for the real one. `docker stop`, `docker start`, `docker rm` and the volume commands work as in lesson 3.01, with the name `journey-postgres`. If port 5432 is already used on your computer, choose another host port, for example `-p 5433:5432`, as in 3.01.

### Opening psql

The command-line client of PostgreSQL is called **psql**. It lives inside the container, like the `mysql` client:

```bash
docker exec -it journey-postgres psql -U postgres -d travel_journal
```

`-U postgres` is the role to connect as, and `-d travel_journal` is the database. You see a welcome text and a prompt like this one:

```text
travel_journal=#
```

The prompt shows the database you are in. It is not part of the statement, so don't type it. The `#` means that you are a superuser; for other roles it is `>`. As in MySQL, a statement ends with `;`, and a prompt like `travel_journal-#` means "waiting for the rest of the statement".

You were not asked for a password. Inside the container, `psql` connects through a local socket (a file, not the network), and the image trusts such connections. A program that connects over the network, as your Python code will do in lesson 10.11, has to give the password `journey`.

To run a whole file, send it into the client, as you did for MySQL:

```bash
docker exec -i journey-postgres psql -U postgres -d travel_journal < file.sql
```

Here it is `-i` (keep the input open) and not `-it`, because the input comes from the file and not from your keyboard. For a Set-up file you will add two options, explained below.

### Backslash commands

`psql` has its own commands. They start with a backslash and need no semicolon. They are **psql's**, not SQL: the server doesn't know them, and your Python code can't use them.

| Command | What it does |
|---|---|
| `\l` | list the databases |
| `\c name` | connect to another database |
| `\dt` | list the tables |
| `\d trips` | describe a table: columns, types, keys and constraints |
| `\dn` | list the schemas |
| `\du` | list the roles |
| `\x` | switch the expanded display on or off (one line per column, for wide rows) |
| `\?` | help for all backslash commands |
| `\q` | quit |

They replace the `SHOW` and `DESCRIBE` statements of MySQL. You will use them in a moment.

### Database, schema, role

PostgreSQL organizes things in layers:

- A **cluster** is one running PostgreSQL server with all its data. Your container is one cluster.
- A cluster holds several **databases**, such as `postgres` (a default one), `travel_journal` and two templates.
- A database holds **schemas**. A schema is a folder of tables inside a database. Every database starts with a schema called `public`, and all your tables live there.
- A schema holds **tables**, and also views, functions and types.

The full name of a table is `schema.table`, for example `public.trips`. You can leave out `public.` because PostgreSQL looks in a list of schemas, the **search path**:

```sql
SHOW search_path;
```

Output:

```text
   search_path
-----------------
 "$user", public
(1 row)
```

`"$user"` means a schema with the name of your role, which doesn't exist here, so `public` is used. (This is also why `DROP SCHEMA` in a Set-up file works: you can't drop the database you are connected to, but you can empty it by dropping and creating its `public` schema.)

A **role** is a user (or a group). The administrator is the role `postgres`, which can do everything. In a real application you create a role with fewer rights, which comes in lesson 10.11.

### Set up

Save the file below as `setup-10-01.sql`. It is the travel journal of lesson 3.06, written for PostgreSQL: the same five tables, the same rows and the same ids. Don't read every line now: the differences are explained in this lesson.

```sql
-- file: setup-10-01.sql
-- Start from an empty database.
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;

-- Create the tables, parents first.
CREATE TABLE countries (
  id INTEGER GENERATED ALWAYS AS IDENTITY,
  name VARCHAR(100) NOT NULL,
  code CHAR(2) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_countries_name UNIQUE (name),
  CONSTRAINT uq_countries_code UNIQUE (code)
);

CREATE TABLE cities (
  id INTEGER GENERATED ALWAYS AS IDENTITY,
  name VARCHAR(100) NOT NULL,
  country_id INTEGER NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_cities_country_name UNIQUE (country_id, name),
  CONSTRAINT fk_cities_country
    FOREIGN KEY (country_id) REFERENCES countries (id)
);

CREATE TABLE trips (
  id INTEGER GENERATED ALWAYS AS IDENTITY,
  title VARCHAR(100) NOT NULL,
  country_id INTEGER NOT NULL,
  start_date DATE NOT NULL,
  nights INTEGER NOT NULL DEFAULT 1,
  cost NUMERIC(8, 2),
  is_favorite BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  PRIMARY KEY (id),
  CONSTRAINT uq_trips_title_start UNIQUE (title, start_date),
  CONSTRAINT chk_trips_nights CHECK (nights >= 1),
  CONSTRAINT fk_trips_country
    FOREIGN KEY (country_id) REFERENCES countries (id)
);

CREATE TABLE trip_cities (
  trip_id INTEGER NOT NULL,
  city_id INTEGER NOT NULL,
  nights INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (trip_id, city_id),
  CONSTRAINT chk_trip_cities_nights CHECK (nights >= 1),
  CONSTRAINT fk_trip_cities_trip
    FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE CASCADE,
  CONSTRAINT fk_trip_cities_city
    FOREIGN KEY (city_id) REFERENCES cities (id) ON DELETE RESTRICT
);

CREATE TABLE expenses (
  id INTEGER GENERATED ALWAYS AS IDENTITY,
  trip_id INTEGER NOT NULL,
  category VARCHAR(20) NOT NULL,
  description VARCHAR(150) NOT NULL,
  amount NUMERIC(8, 2) NOT NULL,
  spent_on DATE NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT chk_expenses_amount CHECK (amount > 0),
  CONSTRAINT chk_expenses_category CHECK (
    category IN ('transport', 'lodging', 'food', 'activities', 'other')
  ),
  CONSTRAINT fk_expenses_trip
    FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE CASCADE
);

-- Fill them, parents first.
INSERT INTO countries (name, code) VALUES
  ('Portugal', 'PT'),
  ('Poland', 'PL'),
  ('Brazil', 'BR'),
  ('Japan', 'JP'),
  ('Iceland', 'IS'),
  ('Germany', 'DE'),
  ('South Africa', 'ZA'),
  ('Norway', 'NO');

INSERT INTO cities (name, country_id) VALUES
  ('Lisbon', 1),
  ('Porto', 1),
  ('Kraków', 2),
  ('São Paulo', 3),
  ('Rio de Janeiro', 3),
  ('Tokyo', 4),
  ('Osaka', 4),
  ('Kyoto', 4),
  ('Reykjavik', 5),
  ('Berlin', 6),
  ('Cape Town', 7);

INSERT INTO trips
  (title, country_id, start_date, nights, cost, is_favorite, notes)
VALUES
  ('Lisbon in March', 1, '2024-03-14', 5, 640.00, true, NULL),
  ('Kraków city break', 2, '2024-05-02', 3, 310.50, false, NULL),
  ('São Paulo and Rio', 3, '2024-07-20', 10, 2480.00, false, NULL),
  ('Lisbon and Porto', 1, '2024-09-05', 4, 520.75, false, NULL),
  ('Tokyo and Osaka', 4, '2024-10-11', 12, 3150.00, true, NULL),
  ('Kraków in winter', 2, '2025-01-09', 2, 180.00, false, NULL),
  ('Reykjavik getaway', 5, '2025-02-21', 4, 1290.40, false, NULL),
  ('Berlin long weekend', 6, '2025-04-18', 3, 395.00, false, NULL),
  ('Kyoto in June', 4, '2025-06-05', 7, NULL, false, 'Planned'),
  ('Cape Town', 7, '2025-09-12', 9, 2210.00, true, NULL);

INSERT INTO trip_cities (trip_id, city_id, nights) VALUES
  (1, 1, 5),
  (2, 3, 3),
  (3, 4, 6),
  (3, 5, 4),
  (4, 1, 2),
  (4, 2, 2),
  (5, 6, 8),
  (5, 7, 4),
  (6, 3, 2),
  (7, 9, 4),
  (8, 10, 3),
  (9, 8, 7),
  (10, 11, 9);

INSERT INTO expenses
  (trip_id, category, description, amount, spent_on)
VALUES
  (1, 'transport', 'Return flight', 180.00, '2024-03-14'),
  (1, 'lodging', 'Hotel, 5 nights', 300.00, '2024-03-14'),
  (1, 'food', 'Restaurants', 120.00, '2024-03-16'),
  (1, 'activities', 'Tram 28 and a museum', 40.00, '2024-03-17'),
  (2, 'transport', 'Train tickets', 90.50, '2024-05-02'),
  (2, 'lodging', 'Apartment, 3 nights', 150.00, '2024-05-02'),
  (2, 'food', 'Restaurants and cafes', 70.00, '2024-05-03'),
  (3, 'transport', 'Return flight', 1200.00, '2024-07-20'),
  (3, 'lodging', 'Hotel and hostel', 900.00, '2024-07-20'),
  (3, 'food', 'Food and drinks', 280.00, '2024-07-24'),
  (3, 'activities', 'Beach day and tour', 100.00, '2024-07-26'),
  (4, 'transport', 'Flight', 140.75, '2024-09-05'),
  (4, 'lodging', 'Hotel, 4 nights', 260.00, '2024-09-05'),
  (4, 'food', 'Restaurants', 120.00, '2024-09-07'),
  (5, 'transport', 'Return flight', 1400.00, '2024-10-11'),
  (5, 'lodging', 'Hotels', 1100.00, '2024-10-11'),
  (5, 'food', 'Food and drinks', 450.00, '2024-10-14'),
  (5, 'activities', 'Rail pass and temples', 200.00, '2024-10-16'),
  (6, 'transport', 'Bus tickets', 60.00, '2025-01-09'),
  (6, 'lodging', 'Hostel, 2 nights', 80.00, '2025-01-09'),
  (6, 'food', 'Restaurants', 40.00, '2025-01-10'),
  (7, 'transport', 'Flight', 520.40, '2025-02-21'),
  (7, 'lodging', 'Guesthouse, 4 nights', 480.00, '2025-02-21'),
  (7, 'activities', 'Blue Lagoon', 290.00, '2025-02-23'),
  (8, 'transport', 'Train tickets', 95.00, '2025-04-18'),
  (8, 'lodging', 'Hotel, 3 nights', 210.00, '2025-04-18'),
  (8, 'food', 'Restaurants', 90.00, '2025-04-19'),
  (10, 'transport', 'Return flight', 980.00, '2025-09-12'),
  (10, 'lodging', 'Guesthouse, 9 nights', 760.00, '2025-09-12'),
  (10, 'food', 'Food and drinks', 270.00, '2025-09-16'),
  (10, 'activities', 'Safari day', 200.00, '2025-09-18');
```

The first two statements empty the database: they drop the `public` schema with everything in it (`CASCADE`) and create it again. Run the file:

```bash
docker exec -i journey-postgres psql -U postgres -d travel_journal -q -v ON_ERROR_STOP=1 < setup-10-01.sql
```

`-q` (quiet) hides the status line of every statement, and `-v ON_ERROR_STOP=1` stops the file at the first error, so a mistake can't hide between hundreds of lines. When you run the file again, `psql` prints a `NOTICE` about the tables that the `DROP SCHEMA` removed. A notice is information, not an error. Open the client again and look around:

```sql
\dt
```

Output:

```text
             List of tables
 Schema |    Name     | Type  |  Owner
--------+-------------+-------+----------
 public | cities      | table | postgres
 public | countries   | table | postgres
 public | expenses    | table | postgres
 public | trip_cities | table | postgres
 public | trips       | table | postgres
(5 rows)
```

```sql
\dn
```

Output:

```text
  List of schemas
  Name  |  Owner
--------+----------
 public | postgres
(1 row)
```

```sql
\du
```

Output:

```text
                             List of roles
 Role name |                         Attributes
-----------+------------------------------------------------------------
 postgres  | Superuser, Create role, Create DB, Replication, Bypass RLS
```

Look at the output: PostgreSQL draws a table without the outer border, and writes the footer `(5 rows)`. Text is aligned to the left, numbers to the right, and a `NULL` is shown as an empty cell. The `public` schema is owned by `postgres` because the Set-up file created it again.

### Identity columns

In MySQL you wrote `id INT AUTO_INCREMENT`. In PostgreSQL you write:

```text
id INTEGER GENERATED ALWAYS AS IDENTITY
```

This is an **identity column**: PostgreSQL gives every new row the next number, and you don't give it. The standard SQL way is better than the older `SERIAL` type, which does the same with some hidden parts. You will still see `SERIAL` in old tutorials, so know that it means "an integer with an automatic number". Use identity columns in new tables.

`ALWAYS` means that PostgreSQL refuses a value that you write yourself:

```sql
INSERT INTO countries (id, name, code) VALUES (50, 'Spain', 'ES');
```

You'll see an error like this:

```text
ERROR:  cannot insert a non-DEFAULT value into column "id"
DETAIL:  Column "id" is an identity column defined as GENERATED ALWAYS.
HINT:  Use OVERRIDING SYSTEM VALUE to override.
```

Leave `id` out and the number is generated. The next lesson shows the one case where you want to give the id yourself, and what to do afterwards.

### Text, numbers and booleans

**Text.** PostgreSQL has `TEXT`, which holds a text of any length, and `VARCHAR(n)`, which rejects a text longer than `n`. In MySQL, the choice affected how the data was stored. In PostgreSQL it doesn't: both are stored the same way and are equally fast. `VARCHAR(n)` only adds a length check. The Set-up uses `VARCHAR(100)` for names, as in MySQL, and `TEXT` for notes. In a new table, `TEXT` plus a `CHECK` is also fine.

`CHAR(n)` fills a shorter text with spaces up to `n` characters, and rejects a longer one. It is useful only for fixed-size codes, like the country code:

```sql
INSERT INTO countries (name, code) VALUES ('Spain', 'ESP');
```

You'll see an error like this:

```text
ERROR:  value too long for type character(2)
```

**Numbers.** `INTEGER` is the 4-byte integer (`INT` is a short name for it). `SMALLINT` and `BIGINT` also exist, and there is no `TINYINT`. For money use `NUMERIC(8, 2)`, which is exact (`DECIMAL` is the same type). The type `double precision` is fast but not exact, as in MySQL:

```sql
SELECT 0.1 + 0.2 AS exact,
       0.1::double precision + 0.2::double precision AS inexact;
```

Output:

```text
 exact |       inexact
-------+---------------------
   0.3 | 0.30000000000000004
(1 row)
```

The `::` is a cast: it converts a value to another type. You will use it a lot in the next lesson.

**Booleans.** PostgreSQL has a real `BOOLEAN` type. The values are `true`, `false` and `NULL`, and the client shows them as `t` and `f`. A boolean column is a condition by itself:

```sql
SELECT title, is_favorite
FROM trips
WHERE is_favorite
ORDER BY id;
```

Output:

```text
      title      | is_favorite
-----------------+-------------
 Lisbon in March | t
 Tokyo and Osaka | t
 Cape Town       | t
(3 rows)
```

You don't write `WHERE is_favorite = 1`: PostgreSQL has no numbers in place of booleans, and `is_favorite = 1` is an error.

### Dates and time zones

`DATE` works as in MySQL: `'2025-03-14'`. For a date **and** a time there are two types, and the difference matters:

- `TIMESTAMP` stores the date and the time as you wrote them, with no time zone. If an offset is in the text, it is ignored.
- `TIMESTAMPTZ` (`TIMESTAMP WITH TIME ZONE`) stores one exact moment. PostgreSQL converts what you write to UTC, and shows it in the time zone of your session.

The same moment, written with the offset `+02:00`, and shown in the session's time zone:

```sql
SELECT '2025-03-14 18:00:00+02'::timestamptz AS moment,
       '2025-03-14 18:00:00+02'::timestamp AS no_zone;
```

Output:

```text
         moment         |       no_zone
------------------------+---------------------
 2025-03-14 16:00:00+00 | 2025-03-14 18:00:00
(1 row)
```

The container's time zone is UTC, so `18:00` at `+02` is `16:00` UTC, and the `TIMESTAMP` simply dropped the `+02`. Change the zone of your session and look again:

```sql
SET TIME ZONE 'Asia/Tokyo';
SELECT '2025-03-14 18:00:00+02'::timestamptz AS moment;
RESET TIME ZONE;
```

Output:

```text
SET
         moment
------------------------
 2025-03-15 01:00:00+09
(1 row)
RESET
```

The moment is the same, shown as `01:00` the next day in Tokyo. `RESET TIME ZONE` goes back to the default. **Prefer `TIMESTAMPTZ`** for moments in time (a booking, a log entry, "created at"): it always means one moment, whatever the time zone of the server or the user. A plain `TIMESTAMP` is right only for a time that has no zone, such as "the shop opens at 09:00".

### Names and quotes

PostgreSQL **folds** unquoted names to lower case, so the case you type doesn't matter:

```sql
SELECT TITLE, Nights
FROM TRIPS
WHERE ID = 9;
```

Output:

```text
     title     | nights
---------------+--------
 Kyoto in June |      7
(1 row)
```

A name in **double quotes** keeps its case, and from then on it must always be written in quotes: `CREATE TABLE "Trips"` makes a table that `SELECT * FROM trips` can't find. Write every name in lower case with underscores, as in this course.

:::warning
Quoted names are a trap. If a tool or a tutorial creates `"Trips"` with quotes, you must write the quotes in every later query. Create tables and columns without quotes, so they are lower case.
:::

So the quotes have a clear job: **double quotes are for names, single quotes are for text**. In MySQL both worked for text. In PostgreSQL, `"Cape Town"` is read as a column, and you get an error (see Common mistakes). Single quotes inside a text are doubled: `'L''Aquila'`.

### The travel journal on PostgreSQL

Look at the table `trips`, as PostgreSQL describes it:

```sql
\d trips
```

Output (shortened: the lines after the foreign keys are left out):

```text
                                    Table "public.trips"
   Column    |          Type          | Collation | Nullable |           Default
-------------+------------------------+-----------+----------+------------------------------
 id          | integer                |           | not null | generated always as identity
 title       | character varying(100) |           | not null |
 country_id  | integer                |           | not null |
 start_date  | date                   |           | not null |
 nights      | integer                |           | not null | 1
 cost        | numeric(8,2)           |           |          |
 is_favorite | boolean                |           | not null | false
 notes       | text                   |           |          |
Indexes:
    "trips_pkey" PRIMARY KEY, btree (id)
    "uq_trips_title_start" UNIQUE CONSTRAINT, btree (title, start_date)
Check constraints:
    "chk_trips_nights" CHECK (nights >= 1)
Foreign-key constraints:
    "fk_trips_country" FOREIGN KEY (country_id) REFERENCES countries(id)
```

The columns have the types you chose. `generated always as identity` is the default of `id`. The primary key and the `UNIQUE` rule each have an index (a `btree`, the kind of lesson 3.08), and the constraints have the names from the Set-up. You can read it like MySQL's `SHOW CREATE TABLE`.

Now a first query. This is the join from lesson 3.07: the expenses of the first two trips, with the trip title:

```sql
SELECT trips.title, expenses.category, expenses.amount
FROM trips
INNER JOIN expenses ON expenses.trip_id = trips.id
WHERE trips.id IN (1, 2)
ORDER BY expenses.id;
```

Output:

```text
       title       |  category  | amount
-------------------+------------+--------
 Lisbon in March   | transport  | 180.00
 Lisbon in March   | lodging    | 300.00
 Lisbon in March   | food       | 120.00
 Lisbon in March   | activities |  40.00
 Kraków city break | transport  |  90.50
 Kraków city break | lodging    | 150.00
 Kraków city break | food       |  70.00
(7 rows)
```

It is the same text as in MySQL, and it gives the same rows. Most of your SQL works unchanged. Here is the report from the end of lesson 3.07, with a derived table and a `LEFT JOIN`. Kyoto has no cost, and the empty cells are `NULL`:

```sql
SELECT t.title,
       co.name AS country,
       t.cost,
       x.spent
FROM trips AS t
JOIN countries AS co ON co.id = t.country_id
LEFT JOIN (SELECT trip_id, SUM(amount) AS spent
           FROM expenses
           GROUP BY trip_id) AS x ON x.trip_id = t.id
ORDER BY t.start_date;
```

Output:

```text
        title        |   country    |  cost   |  spent
---------------------+--------------+---------+---------
 Lisbon in March     | Portugal     |  640.00 |  640.00
 Kraków city break   | Poland       |  310.50 |  310.50
 São Paulo and Rio   | Brazil       | 2480.00 | 2480.00
 Lisbon and Porto    | Portugal     |  520.75 |  520.75
 Tokyo and Osaka     | Japan        | 3150.00 | 3150.00
 Kraków in winter    | Poland       |  180.00 |  180.00
 Reykjavik getaway   | Iceland      | 1290.40 | 1290.40
 Berlin long weekend | Germany      |  395.00 |  395.00
 Kyoto in June       | Japan        |         |
 Cape Town           | South Africa | 2210.00 | 2210.00
(10 rows)
```

You can use a GUI tool such as pgAdmin or DBeaver with host `localhost`, port `5432`, user `postgres` and password `journey`. This section doesn't need one.

To see wide rows in one column, switch the expanded display on and off with `\x`:

```sql
\x
SELECT * FROM trips WHERE id = 9;
\x
```

Output:

```text
Expanded display is on.
-[ RECORD 1 ]--------------
id          | 9
title       | Kyoto in June
country_id  | 4
start_date  | 2025-06-05
nights      | 7
cost        |
is_favorite | f
notes       | Planned
Expanded display is off.
```

## 🛠 Try it

Start from the Set-up of this lesson (`setup-10-01.sql`). Every exercise is independent.

1. Run `\dt` and then `\d cities`. Read the types of the columns of `cities`.
   Expected output: 5 tables; the columns `id` (`integer`), `name` (`character varying(100)`) and `country_id` (`integer`).
2. Show the title and the cost of the trips that have no cost yet. Use `IS NULL`.
   Expected output: 1 row: `Kyoto in June` with an empty cost.
3. Show the title and the start date of the favorite trips, oldest first. Use the boolean column as the condition, without `= true`.
   Expected output: 3 rows: `Lisbon in March` `2024-03-14`, `Tokyo and Osaka` `2024-10-11`, `Cape Town` `2025-09-12`.
4. Show the title of the trip `Tokyo and Osaka`, and the name and nights of each of its cities, longest stay first. Join `trips`, `trip_cities` and `cities`.
   Expected output: 2 rows: `Tokyo` `8` and `Osaka` `4`.
5. Show the moment `2025-07-01 12:00:00+00` as a `timestamptz` in the time zone `Europe/Lisbon`, then go back to the default zone.
   Expected output: `2025-07-01 13:00:00+01`.

:::solution
```sql
-- 1.
\dt
\d cities

-- 2.
SELECT title, cost
FROM trips
WHERE cost IS NULL;

-- 3.
SELECT title, start_date
FROM trips
WHERE is_favorite
ORDER BY start_date;

-- 4.
SELECT t.title, c.name, tc.nights
FROM trips AS t
JOIN trip_cities AS tc ON tc.trip_id = t.id
JOIN cities AS c ON c.id = tc.city_id
WHERE t.title = 'Tokyo and Osaka'
ORDER BY tc.nights DESC;

-- 5.
SET TIME ZONE 'Europe/Lisbon';
SELECT '2025-07-01 12:00:00+00'::timestamptz AS moment;
RESET TIME ZONE;
```
:::

## 🧾 Recap

- PostgreSQL runs from `postgres:18` as `journey-postgres`, on port 5432, with its files under `/var/lib/postgresql` in a named volume.
- `psql` is the client: `docker exec -it journey-postgres psql -U postgres -d travel_journal`. Backslash commands such as `\dt`, `\d trips` and `\x` are psql's, not SQL.
- A cluster holds databases, a database holds schemas (`public` by default), and a schema holds tables. `postgres` is the administrator role.
- An identity column (`GENERATED ALWAYS AS IDENTITY`) replaces `AUTO_INCREMENT`. `TEXT` and `VARCHAR(n)` are equally fast, `NUMERIC(8, 2)` is exact, and `BOOLEAN` is real (`t` and `f`).
- `TIMESTAMPTZ` stores one exact moment and shows it in the session's time zone. Prefer it to `TIMESTAMP`.
- Unquoted names fold to lower case. Double quotes are for names, single quotes for text. Joins, `GROUP BY` and the rest of your SQL work as before.

## ⚠️ Common mistakes

**Using double quotes for text.** In MySQL it worked:

```sql
SELECT title FROM trips WHERE title = "Cape Town";
```

You'll see an error like this:

```text
ERROR:  column "Cape Town" does not exist
LINE 1: SELECT title FROM trips WHERE title = "Cape Town";
                                              ^
```

PostgreSQL reads `"Cape Town"` as the name of a column. Write the text in single quotes: `'Cape Town'`.

**Typing MySQL's `SHOW` statements.** `SHOW TABLES` is not PostgreSQL:

```sql
SHOW TABLES;
```

You'll see an error like this:

```text
ERROR:  unrecognized configuration parameter "tables"
```

`SHOW` reads a setting here (as in `SHOW search_path`). Use `\dt` to list the tables, `\l` for the databases and `\d trips` for the columns.

**Writing `AUTO_INCREMENT`.** PostgreSQL doesn't know it:

```sql
CREATE TABLE places (id INTEGER AUTO_INCREMENT PRIMARY KEY);
```

You'll see an error like this:

```text
ERROR:  syntax error at or near "AUTO_INCREMENT"
LINE 1: CREATE TABLE places (id INTEGER AUTO_INCREMENT PRIMARY KEY);
                                        ^
```

Write `id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY`. The `^` marks the place where PostgreSQL stopped understanding.

**Using the old volume path.** Many guides mount the volume at `/var/lib/postgresql/data`. With PostgreSQL 18 the container stops right after it starts, and `docker logs journey-postgres` begins with:

```text
Error: in 18+, these Docker images are configured to store database data in a
```

The rest of the message explains the new layout. Remove the container, and mount the volume at `/var/lib/postgresql`, as in this lesson.

## ❓ Quiz

```quiz
- question: "You started `psql` with `docker exec` and no password was asked. Why?"
  options: ["The password is stored in the volume", "Inside the container, `psql` connects through a local socket that the image trusts", "The role `postgres` has no password", "`psql` reads the password from the Set-up file"]
  answer: 1
  explanation: "A local socket connection inside the container is trusted. A program that connects over the network has to send the password."
- question: 'What is `\dt` in `psql`?'
  options: ["A SQL statement that deletes a table", "A statement that every database client understands", "A psql command that lists the tables", "A PostgreSQL function"]
  answer: 2
  explanation: "Backslash commands belong to psql. The server doesn't know them, so a Python program can't send them."
- question: "A column is `GENERATED ALWAYS AS IDENTITY`. What happens with `INSERT ... (id, ...) VALUES (50, ...)`?"
  options: ["The row is added with the id 50", "PostgreSQL ignores the 50 and uses the next number", "PostgreSQL returns an error", "The identity counter is set to 50"]
  answer: 2
  explanation: "With `ALWAYS`, PostgreSQL refuses an id that you write yourself, unless you say that you want to override it."
- question: "The session time zone is UTC. What does `SELECT '2025-03-14 18:00:00+02'::timestamp` show?"
  options: ["`2025-03-14 16:00:00`", "`2025-03-14 18:00:00+02`", "`2025-03-14 18:00:00`", "`2025-03-14 20:00:00`"]
  answer: 2
  explanation: "A plain `TIMESTAMP` ignores the offset and keeps the time as written."
- question: "Which query finds the trips with the title Cape Town?"
  options: ["`WHERE title = \"Cape Town\"`", "`WHERE title = 'Cape Town'`", "`WHERE \"title\" = Cape Town`", "`WHERE title == 'Cape Town'`"]
  answer: 1
  explanation: "Single quotes are for text. Double quotes are for names, so `\"Cape Town\"` is read as a column."
```
