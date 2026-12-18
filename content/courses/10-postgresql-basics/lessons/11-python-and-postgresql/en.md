---
title: "Python with PostgreSQL: psycopg, SQLAlchemy & Alembic"
summary: Connect Python to PostgreSQL with a least-privilege role, use psycopg 3 and its transactions and types, and run SQLAlchemy and Alembic on PostgreSQL.
---

## 🎯 Goal

You know PostgreSQL (lessons 10.01 to 3.23), and you know how Python talks to MySQL (lessons 3.11 to 3.13). This lesson joins the two. Most of the ideas are the same, so the lesson shows what changes: the roles, the driver, the errors, the types, and a migration tool that can undo a failed step.

In this lesson you will learn:

- create a PostgreSQL role for your program, with only the privileges it needs
- connect with psycopg 3, and understand what `with connection` does there
- run queries with `%s` and named parameters, and read rows as tuples, dictionaries and dataclasses
- get new ids with `RETURNING`, turn PostgreSQL errors into your own exceptions, and pass `Decimal`, `date`, arrays and `jsonb`
- use SQLAlchemy and Alembic on PostgreSQL, and decide when to choose PostgreSQL or MySQL

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-postgres`). This lesson needs **two** files, and you run them one after the other. The first one, `setup-10-11.sql`, starts from an empty database and creates the two roles of the lesson with their privileges (the next subsection explains it). The second one, `tables-10-11.sql`, is the travel journal of lesson 10.01, plus two columns on `trips` from lesson 10.05: `details` (`jsonb`) and `tags` (`text[]`).

```sql
-- file: setup-10-11.sql
-- Start from an empty database.
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;

-- Roles belong to the whole server, not to a database, and they survive
-- DROP SCHEMA. PostgreSQL has no CREATE ROLE IF NOT EXISTS, so a DO block
-- creates each role only when it is missing.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'journal_app') THEN
    CREATE ROLE journal_app LOGIN PASSWORD 'journal-app-pw';
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'journal_migrator') THEN
    CREATE ROLE journal_migrator LOGIN PASSWORD 'journal-migrator-pw';
  END IF;
END
$$;

-- Both roles may look into the schema. The migrator may also create in it.
GRANT USAGE ON SCHEMA public TO journal_app;
GRANT USAGE, CREATE ON SCHEMA public TO journal_migrator;

-- Whatever postgres or journal_migrator creates in this schema from now
-- on, journal_app may read and change (and use the sequences).
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO journal_app;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO journal_app;
ALTER DEFAULT PRIVILEGES FOR ROLE journal_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO journal_app;
ALTER DEFAULT PRIVILEGES FOR ROLE journal_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO journal_app;
```

```sql
-- file: tables-10-11.sql
-- Run this after setup-10-11.sql. The schema is empty until now.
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

-- New in this lesson: a JSONB column and a TEXT[] column on trips.
ALTER TABLE trips
  ADD COLUMN details JSONB,
  ADD COLUMN tags TEXT[] NOT NULL DEFAULT '{}';

UPDATE trips SET
  details = '{"flight": {"number": "TP1355", "airline": "TAP"},
              "weather": "rainy", "budget": 700,
              "packing": ["jacket", "camera", "charger"]}'
WHERE id = 1;
UPDATE trips SET
  details = '{"weather": "cold", "budget": 350,
              "packing": ["scarf", "gloves"]}'
WHERE id = 2;
UPDATE trips SET
  details = '{"status": "planned", "packing": ["umbrella"]}'
WHERE id = 9;

UPDATE trips AS t SET tags = v.tags::text[]
FROM (VALUES
  (1, '{city,food}'), (2, '{city,history}'), (3, '{beach,food}'),
  (4, '{city,food}'), (5, '{city,food,culture}'),
  (6, '{city,history,winter}'), (7, '{nature,winter}'),
  (8, '{city,history}'), (9, '{culture}'), (10, '{nature,beach}')
) AS v (id, tags)
WHERE t.id = v.id;
```

Run them in this order, and open the client, as in lesson 10.01:

```bash
docker exec -i journey-postgres psql -U postgres -d travel_journal -q -v ON_ERROR_STOP=1 < setup-10-11.sql
docker exec -i journey-postgres psql -U postgres -d travel_journal -q -v ON_ERROR_STOP=1 < tables-10-11.sql
docker exec -it journey-postgres psql -U postgres -d travel_journal
```

The Python code of this lesson was run with Python 3.13 and 3.14, psycopg 3.3.10, SQLAlchemy 2.1.10, Alembic 1.20.1 and PostgreSQL 18.7. Version numbers in the outputs are examples: yours may be newer.

### A role for the app

Until now you connected as `postgres`, the administrator, who can do everything. A program must not have that power (the principle of least privilege of lesson 3.11). In MySQL you created a **user** with `CREATE USER` (a name plus a host) and gave it rights on `travel_journal.*`. PostgreSQL has only **roles**. A role that has the `LOGIN` attribute is what other systems call a user, and rights are given **object by object**: on a schema, on tables, on sequences. The first lines of `setup-10-11.sql` that create the roles are:

```sql
CREATE ROLE journal_app LOGIN PASSWORD 'journal-app-pw';
```

A role belongs to the whole server, not to one database, and it survives `DROP SCHEMA`. PostgreSQL has no `CREATE ROLE IF NOT EXISTS`, so the Set-up wraps the statement in a `DO` block: an anonymous piece of code that runs once and checks `pg_roles` first. You don't need to write `DO` blocks for this lesson.

Now the privileges. The Set-up gives the app role what it needs, step by step:

```sql
GRANT USAGE ON SCHEMA public TO journal_app;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO journal_app;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO journal_app;
```

- `GRANT USAGE ON SCHEMA public` lets the role **look into** the schema (lesson 10.01). Without it, even a table that the role may read can't be found. (The privilege `CREATE` on a schema lets a role make new tables there: the app role doesn't get it.)
- `SELECT, INSERT, UPDATE, DELETE` are the four statements of CRUD, as in MySQL.
- `ALTER DEFAULT PRIVILEGES` is the tool for **tables that do not exist yet**. It says: "whenever the role `postgres` creates a table (or a sequence) in this schema, grant this to `journal_app` at once". Without it, you would have to repeat `GRANT ... ON ALL TABLES IN SCHEMA public` after every migration. The Set-up runs it **before** the tables are created, so the tables of `tables-10-11.sql` already carry the rights.
- A **sequence** is the counter behind an auto-incremented number (lesson 10.02). The tables of `tables-10-11.sql` use **identity columns**, and an `INSERT` into them needs no sequence privilege. A table made with `SERIAL` (as SQLAlchemy and Alembic do in this lesson) has a visible sequence, and `USAGE` on it is needed to insert. That is why the default privileges also cover sequences.

The Set-up also creates a second role, `journal_migrator`, as in lesson 3.13. It may create tables (`GRANT USAGE, CREATE ON SCHEMA public`), and the same default privileges are set for what it creates. Check what the app role may do with a table:

```sql
SELECT privilege_type
FROM information_schema.role_table_grants
WHERE grantee = 'journal_app' AND table_name = 'trips'
ORDER BY privilege_type;
```

Output:

```text
 privilege_type 
----------------
 DELETE
 INSERT
 SELECT
 UPDATE
(4 rows)
```

Now open the client **as the app role** (the image trusts local connections, lesson 10.01, so there is no password prompt) and try to delete a table:

```bash
docker exec -it journey-postgres psql -U journal_app -d travel_journal
```

```sql
DROP TABLE expenses;
```

You'll see an error like this:

```text
ERROR:  must be owner of table expenses
```

PostgreSQL refuses: only the **owner** of a table (here `postgres`) may drop it. Type `\q` to leave `psql`. The passwords `journal-app-pw` and `journal-migrator-pw` are for practice only.

### The project and the driver

A **driver** is a library that speaks the database's protocol (lesson 3.11). **psycopg** is the driver for PostgreSQL. Its version 3 is a new package called `psycopg` (the old one, `psycopg2`, is still common in older tutorials, and works differently in some details). It follows the DB-API, so much of this section will look familiar after PyMySQL.

Create a uv project as in lesson 3.11, and add the driver:

```bash
uv init --package --vcs none journal-pg
cd journal-pg
```

Open `pyproject.toml` and change `requires-python` to `">=3.13"`. Then:

```bash
uv add "psycopg[binary]"
uv add --dev mypy
```

`psycopg` talks to the server through `libpq`, the C library of PostgreSQL. The part in square brackets is an **extra**: `binary` adds a package with a precompiled copy of that library, so the installation works on any computer without a C compiler. It is the right choice for learning and for many applications. (Quotes keep the shell from reading the brackets.) psycopg has type hints of its own, so unlike PyMySQL it needs no stubs package for `mypy`.

The project will look like this at the end of the lesson. Each file is shown when you need it:

```text
journal-pg/
├── alembic.ini
├── migrations/
│   ├── env.py
│   └── versions/
├── pyproject.toml
└── src/
    └── journal_pg/
        ├── __init__.py
        ├── config.py
        ├── db.py
        ├── errors.py
        ├── models.py
        ├── orm_db.py
        ├── orm_models.py
        ├── repository.py
        └── ... small demo modules, such as first_query.py
```

### Settings from the environment

As in lesson 3.11, the password must not be in the code. The names of the variables start with `JOURNAL_PG_`, so they never clash with the `JOURNAL_DB_` ones of the MySQL lessons, and the port defaults to `5432`:

```python
# file: src/journal_pg/config.py
import os
from dataclasses import dataclass


@dataclass(frozen=True)
class PgSettings:
    host: str
    port: int
    user: str
    password: str
    database: str


def load_settings() -> PgSettings:
    return PgSettings(
        host=os.environ.get("JOURNAL_PG_HOST", "localhost"),
        port=int(os.environ.get("JOURNAL_PG_PORT", "5432")),
        user=os.environ.get("JOURNAL_PG_USER", "journal_app"),
        password=os.environ["JOURNAL_PG_PASSWORD"],
        database=os.environ.get("JOURNAL_PG_NAME", "travel_journal"),
    )
```

`os.environ["JOURNAL_PG_PASSWORD"]` has no default on purpose: a missing password stops the program with a `KeyError`. Set the variable in the terminal where you run the code. On macOS and Linux:

```bash
export JOURNAL_PG_PASSWORD=journal-app-pw
```

On Windows (PowerShell):

```bash
$env:JOURNAL_PG_PASSWORD = "journal-app-pw"
```

If you published another host port in lesson 10.01, set `JOURNAL_PG_PORT` too.

### Connecting, and what `with connection` does

```python
# file: src/journal_pg/db.py
import psycopg
from psycopg.conninfo import make_conninfo
from psycopg.rows import TupleRow

from .config import load_settings

type PgConnection = psycopg.Connection[TupleRow]


def connect() -> PgConnection:
    settings = load_settings()
    conninfo = make_conninfo(
        host=settings.host,
        port=settings.port,
        user=settings.user,
        password=settings.password,
        dbname=settings.database,
    )
    return psycopg.connect(conninfo)
```

`psycopg.connect()` takes a **connection string** (`conninfo`): `host=localhost port=5432 user=... dbname=...`. The helper `make_conninfo()` builds it from the parts and quotes every value correctly, so a password with a space or a quote can't break it. The `type` line (lesson 2.11) names the type of a connection that returns tuples.

```python
# file: src/journal_pg/first_query.py
from .db import connect

with connect() as connection:
    with connection.cursor() as cursor:
        cursor.execute("SELECT current_user, current_database()")
        print(cursor.fetchone())
    print(connection.closed)
print(connection.closed)
```

```bash
uv run python -m journal_pg.first_query
```

Output:

```text
('journal_app', 'travel_journal')
False
True
```

So far this is like PyMySQL. The difference is in **what the end of the `with` block does**. In lesson 3.11 a connection closed at the end of the block, and a transaction without `commit()` was lost. In psycopg 3, the end of `with connection:` also **ends the transaction**: it commits if the block finished normally, and rolls back if an exception left the block. Then it closes the connection. psycopg, like PyMySQL, does not autocommit: the first statement starts a transaction (lesson 3.09). Run this script to see all the cases:

```python
# file: src/journal_pg/with_demo.py
from .db import connect


def count_expenses() -> int:
    with connect() as connection:
        row = connection.execute("SELECT count(*) FROM expenses").fetchone()
        return int(row[0]) if row else 0


INSERT = (
    "INSERT INTO expenses (trip_id, category, description, amount, spent_on) "
    "VALUES (1, 'food', %s, 4.50, '2024-03-15')"
)

print("before:", count_expenses())

with connect() as connection:
    connection.execute(INSERT, ("Ice cream",))
    print("inside the block:", connection.info.transaction_status.name)
print("after a normal block:", count_expenses())

try:
    with connect() as connection:
        connection.execute(INSERT, ("Coffee",))
        raise RuntimeError("something went wrong")
except RuntimeError:
    pass
print("after an error:", count_expenses())

connection = connect()
connection.execute(INSERT, ("Cake",))
connection.close()
print("closed without commit:", count_expenses())
```

```bash
uv run python -m journal_pg.with_demo
```

Output:

```text
before: 31
inside the block: INTRANS
after a normal block: 32
after an error: 32
closed without commit: 32
```

`connection.execute()` is a shortcut: it makes a cursor, runs the statement and returns the cursor. `INTRANS` is the state "a transaction is open". Read the results:

- After a normal block, the new row is there: the block committed **without** a call to `commit()`.
- After a block that raised an exception, the row is gone: the block rolled back.
- A connection that is closed with `close()` and no commit loses the open transaction, as in lesson 3.11.

You can still call `connection.commit()` and `connection.rollback()` inside the block, for example to save in steps. For a smaller piece, use `with connection.transaction():`. It commits when its block ends, and rolls back when an exception leaves it (if a transaction is already open, it makes a **savepoint** and rolls back only to it). You will use it in the repository below.

:::note
Opening a connection takes time, so busy programs keep a **pool** of connections: psycopg has the separate package `psycopg_pool` for this. psycopg and SQLAlchemy also have `async` versions (lesson 2.17). Section 4 comes back to both when it needs them.
:::

### Cursors and results

```python
# file: src/journal_pg/cursors_demo.py
from .db import connect

with connect() as connection:
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT id, title, start_date, cost, is_favorite FROM trips "
            "ORDER BY id LIMIT 3"
        )
        print(cursor.rowcount)
        print(cursor.fetchone())
        print(cursor.fetchall())
        print(cursor.fetchone())

    rows = connection.execute(
        "SELECT title, cost FROM trips ORDER BY id LIMIT 2"
    ).fetchall()
    print(rows)
```

```bash
uv run python -m journal_pg.cursors_demo
```

Output:

```text
3
(1, 'Lisbon in March', datetime.date(2024, 3, 14), Decimal('640.00'), True)
[(2, 'Kraków city break', datetime.date(2024, 5, 2), Decimal('310.50'), False), (3, 'São Paulo and Rio', datetime.date(2024, 7, 20), Decimal('2480.00'), False)]
None
[('Lisbon in March', Decimal('640.00')), ('Kraków city break', Decimal('310.50'))]
```

The cursor works as in lesson 3.11: `execute()` sends one statement, and `fetchone()` and `fetchall()` read from the result. When no rows are left, `fetchone()` returns `None` and `fetchall()` returns an empty list (PyMySQL returned a tuple). `rowcount` is the number of rows of the result. `fetchmany(n)` and a `for` loop over the cursor work as well. The types are already **Python types**: `DATE` is `datetime.date`, `NUMERIC` is `decimal.Decimal` (lesson 1.21), and `BOOLEAN` is a real `bool`, not `1` and `0` as in MySQL. The shortcut `connection.execute(...)` returns the cursor, so you can chain `.fetchall()`.

### Parameters

The placeholder is `%s` for every type, as in PyMySQL, and the values go in a tuple. psycopg also accepts **named parameters**: write `%(name)s` and pass a dictionary. Names are easier to read when a query has many values or uses one value twice.

```python
# file: src/journal_pg/params_demo.py
from datetime import date

from .db import connect

with connect() as connection:
    rows = connection.execute(
        "SELECT title, nights FROM trips "
        "WHERE country_id = %s AND nights >= %s ORDER BY id",
        (1, 4),
    ).fetchall()
    print(rows)

    rows = connection.execute(
        "SELECT title FROM trips "
        "WHERE start_date >= %(since)s AND title ILIKE %(pattern)s "
        "ORDER BY id",
        {"since": date(2024, 6, 1), "pattern": "%lisbon%"},
    ).fetchall()
    print(rows)
```

```bash
uv run python -m journal_pg.params_demo
```

Output:

```text
[('Lisbon in March', 5), ('Lisbon and Porto', 4)]
[('Lisbon and Porto',)]
```

The rules of lesson 3.11 hold: never build SQL from user input with f-strings (that is SQL injection), and never put quotes around a placeholder. A `LIKE` pattern is a value, so the `%` signs belong in the value. A parameter can't replace a table or column name: check names against an allow-list, or build them with the `psycopg.sql` module, which quotes identifiers. One difference helps you: psycopg 3 sends the SQL and the values to the server **separately**, so the values can never become SQL. (PyMySQL escaped them into the text.)

### Rows as dictionaries and dataclasses

A tuple makes you remember the column order. A **row factory** changes what each row looks like. `dict_row` gives a dictionary with the column names as keys. `class_row(Trip)` builds an object of your own class from each row, and the class can be a dataclass (lesson 2.05). Here is the dataclass for the rows of `trips`:

```python
# file: src/journal_pg/models.py
from dataclasses import dataclass
from datetime import date
from decimal import Decimal


@dataclass(frozen=True)
class Trip:
    id: int
    title: str
    country: str
    start_date: date
    nights: int
    cost: Decimal | None
    is_favorite: bool
    tags: list[str]


@dataclass(frozen=True)
class Expense:
    id: int
    trip_id: int
    category: str
    description: str
    amount: Decimal
    spent_on: date
```

`cost` can be `NULL` in the database, so its type is `Decimal | None`. `tags` is a `text[]` column, and it arrives as a `list[str]`. The names of the fields must match the names of the **columns** in the query, because `class_row` calls `Trip(id=..., title=..., ...)`.

```python
# file: src/journal_pg/rows_demo.py
from psycopg.rows import class_row, dict_row

from .db import connect
from .models import Trip

TRIPS = (
    "SELECT t.id, t.title, c.name AS country, t.start_date, t.nights, "
    "t.cost, t.is_favorite, t.tags "
    "FROM trips AS t JOIN countries AS c ON c.id = t.country_id "
)

with connect() as connection:
    with connection.cursor(row_factory=dict_row) as cursor:
        cursor.execute(
            "SELECT title, cost, is_favorite FROM trips "
            "WHERE id <= 2 ORDER BY id"
        )
        for row in cursor.fetchall():
            print(row["title"], row["cost"], row["is_favorite"])

    with connection.cursor(row_factory=class_row(Trip)) as cursor:
        cursor.execute(TRIPS + "WHERE t.id = %s", (5,))
        trip = cursor.fetchone()
        print(trip)
        if trip:
            print(trip.title, trip.cost, trip.tags)
```

```bash
uv run python -m journal_pg.rows_demo
```

Output:

```text
Lisbon in March 640.00 True
Kraków city break 310.50 False
Trip(id=5, title='Tokyo and Osaka', country='Japan', start_date=datetime.date(2024, 10, 11), nights=12, cost=Decimal('3150.00'), is_favorite=True, tags=['city', 'food', 'culture'])
Tokyo and Osaka 3150.00 ['city', 'food', 'culture']
```

You choose the row factory for one cursor (`connection.cursor(row_factory=...)`), or for the whole connection (`psycopg.connect(conninfo, row_factory=dict_row)`). `mypy` follows it: `fetchone()` after `class_row(Trip)` is a `Trip | None`, which is why `if trip:` is there.

### Writing data: RETURNING and executemany

Lesson 10.02 showed `RETURNING`: an `INSERT`, `UPDATE` or `DELETE` that returns the rows it changed. It is the PostgreSQL way to get a new id, and it replaces `cursor.lastrowid` of PyMySQL. In psycopg it is an ordinary query: you `fetchone()` the result.

```python
# file: src/journal_pg/returning_demo.py
from datetime import date
from decimal import Decimal

from .db import connect

rows = [
    (2, "food", "Coffee", Decimal("3.20"), date(2024, 5, 3)),
    (2, "food", "Cake", Decimal("4.80"), date(2024, 5, 3)),
    (2, "transport", "Tram ticket", Decimal("2.10"), date(2024, 5, 4)),
]

with connect() as connection:
    row = connection.execute(
        "INSERT INTO expenses "
        "(trip_id, category, description, amount, spent_on) "
        "VALUES (%s, %s, %s, %s, %s) RETURNING id, description",
        (1, "food", "Gelato", Decimal("6.00"), date(2024, 3, 16)),
    ).fetchone()
    print(row)

    with connection.cursor() as cursor:
        cursor.executemany(
            "INSERT INTO expenses "
            "(trip_id, category, description, amount, spent_on) "
            "VALUES (%s, %s, %s, %s, %s)",
            rows,
        )
        print(cursor.rowcount)

    with connection.cursor() as cursor:
        cursor.executemany(
            "INSERT INTO expenses "
            "(trip_id, category, description, amount, spent_on) "
            "VALUES (%s, %s, %s, %s, %s) RETURNING id",
            rows,
            returning=True,
        )
        ids: list[int] = []
        while True:
            ids.extend(row[0] for row in cursor.fetchall())
            if not cursor.nextset():
                break
        print(ids)
    connection.rollback()
```

```bash
uv run python -m journal_pg.returning_demo
```

Output (the ids are examples):

```text
(35, 'Gelato')
3
[39, 40, 41]
```

- The first statement inserts one row, and `RETURNING id, description` gives back the new id and the text.
- `executemany()` runs one statement for each tuple of the list, in one round, and `rowcount` is the total number of rows: `3`.
- With `returning=True`, `executemany()` keeps the `RETURNING` result of **every** row: each row is its own result set, and `nextset()` moves to the next one. The loop collects the three ids.
- `connection.rollback()` at the end throws the three test rows away, so the lesson's data stays the same. Without it, the end of the `with` block would commit them.

For loading a very large number of rows, PostgreSQL has the `COPY` command, which is much faster than `executemany()`. psycopg supports it, and this course does not need it.

### Errors

When PostgreSQL refuses a statement, psycopg raises an exception. All of them inherit from `psycopg.Error`, and each one has a **class of its own** for the error: psycopg has a class for every SQLSTATE, the five-character code that PostgreSQL gives to each kind of error. The classes are in `psycopg.errors`, and `error.sqlstate` holds the code. Try seven bad statements:

```python
# file: src/journal_pg/errors_demo.py
import psycopg

from .db import connect

attempts = [
    "INSERT INTO expenses (trip_id, category, description, amount, "
    "spent_on) VALUES (999, 'food', 'Pizza', 10, '2024-03-15')",
    "INSERT INTO countries (name, code) VALUES ('Spain', 'PT')",
    "INSERT INTO expenses (trip_id, category, description, amount, "
    "spent_on) VALUES (1, 'food', 'Refund', -5, '2024-03-15')",
    "INSERT INTO expenses (trip_id, category, description, amount, "
    "spent_on) VALUES (1, NULL, 'Mystery', 5, '2024-03-15')",
    "SELECT * FROM no_such_table",
    "SELEC 1",
    "INSERT INTO countries (name, code) VALUES ('Spain', 'ESP')",
]

with connect() as connection:
    for sql in attempts:
        try:
            connection.execute(sql)
        except psycopg.Error as error:
            print(type(error).__name__, error.sqlstate)
            connection.rollback()
```

```bash
uv run python -m journal_pg.errors_demo
```

Output:

```text
ForeignKeyViolation 23503
UniqueViolation 23505
CheckViolation 23514
NotNullViolation 23502
UndefinedTable 42P01
SyntaxError 42601
StringDataRightTruncation 22001
```

This is better than PyMySQL, where a `CHECK` failure arrived as an `OperationalError` (lesson 3.11): every error has its own precise class. The common ones:

| Class | SQLSTATE | Cause |
|---|---|---|
| `UniqueViolation` | `23505` | a duplicate in a `UNIQUE` or primary key |
| `ForeignKeyViolation` | `23503` | a foreign key points to a row that doesn't exist (or is still used) |
| `CheckViolation` | `23514` | a `CHECK` rule failed |
| `NotNullViolation` | `23502` | `NULL` in a `NOT NULL` column |
| `StringDataRightTruncation` | `22001` | a text is too long for the column |
| `UndefinedTable` | `42P01` | the table does not exist |
| `SyntaxError` | `42601` | a mistake in the SQL |

Another detail: **after an error, the transaction is aborted.** PostgreSQL refuses every further statement until you roll back (the demo calls `connection.rollback()` after each error; see "Common mistakes"). A `with connection.transaction():` block does this for you.

The exception also tells **which constraint** failed: `error.diag.constraint_name` is, for example, `chk_expenses_amount` (the names that you chose in the Set-up). The repository uses it below.

### Python types and PostgreSQL types

psycopg converts both ways, and PostgreSQL's types arrive as the Python types you expect. This script reads one trip, then writes an array and a `jsonb` value:

```python
# file: src/journal_pg/types_demo.py
from decimal import Decimal

from psycopg.types.json import Jsonb

from .db import connect

with connect() as connection:
    row = connection.execute(
        "SELECT cost, start_date, is_favorite, tags, details "
        "FROM trips WHERE id = 1"
    ).fetchone()
    assert row is not None
    for value in row:
        print(type(value).__name__, value)

    row = connection.execute(
        "UPDATE trips SET details = %s, tags = %s WHERE id = 10 "
        "RETURNING details, tags",
        (Jsonb({"budget": 2300, "packing": ["hat"]}), ["nature", "beach"]),
    ).fetchone()
    print(row)

    row = connection.execute(
        "SELECT details -> 'packing' ->> 0, tags[1], cost + %s, "
        "start_date + %s "
        "FROM trips WHERE id = 10",
        (Decimal("0.50"), 7),
    ).fetchone()
    print(row)
    connection.rollback()
```

```bash
uv run python -m journal_pg.types_demo
```

Output:

```text
Decimal 640.00
date 2024-03-14
bool True
list ['city', 'food']
dict {'budget': 700, 'flight': {'number': 'TP1355', 'airline': 'TAP'}, 'packing': ['jacket', 'camera', 'charger'], 'weather': 'rainy'}
({'budget': 2300, 'packing': ['hat']}, ['nature', 'beach'])
('hat', 'nature', Decimal('2210.50'), datetime.date(2025, 9, 19))
```

| PostgreSQL | Python | Notes |
|---|---|---|
| `numeric` | `Decimal` | exact, as in 3.11 |
| `date` | `datetime.date` | `timestamptz` is a `datetime` with a time zone |
| `boolean` | `bool` | a real `True` or `False` |
| `text[]`, `integer[]` | `list` | write a Python list, read a list |
| `jsonb` | `dict` or `list` | **read** gives Python objects; to **write**, wrap the value in `Jsonb(...)` |

Reading `jsonb` needs nothing: you get a `dict`. Writing needs `Jsonb` from `psycopg.types.json`, because a Python `dict` could be sent to PostgreSQL as `json`, `jsonb` or text, and psycopg refuses to guess (see "Common mistakes"). A list is different: `%s` with a list sends an **array**, so a list for a `text[]` column needs nothing special, but a list for a `jsonb` column must be wrapped in `Jsonb` too. Parameters also go **into** expressions: `cost + %s` with a `Decimal`, and `start_date + %s` with an `int` (a number of days, lesson 10.02).

### An error type for the app, and a repository

As in lesson 3.11, the rest of the program should know the errors of **your app**, not SQLSTATE codes. The module `errors.py` is the same as in lesson 3.11:

```python
# file: src/journal_pg/errors.py
class JournalError(Exception):
    """Base class for the errors of the journal."""


class TripNotFoundError(JournalError):
    def __init__(self, trip_id: int) -> None:
        super().__init__(f"trip {trip_id} does not exist")
        self.trip_id = trip_id


class InvalidExpenseError(JournalError):
    """The database refused an expense (for example, a negative amount)."""
```

The **repository** module holds the SQL and returns dataclasses, and each function takes the connection, so the caller decides about the transaction. PostgreSQL makes it shorter than in 3.11: `class_row` builds the objects, `RETURNING` builds the new `Expense`, and the exceptions are caught **by class**:

```python
# file: src/journal_pg/repository.py
from datetime import date
from decimal import Decimal

from psycopg.errors import CheckViolation, ForeignKeyViolation
from psycopg.rows import class_row

from .db import PgConnection
from .errors import InvalidExpenseError, TripNotFoundError
from .models import Expense, Trip

TRIP_SELECT = (
    "SELECT t.id, t.title, c.name AS country, t.start_date, t.nights, "
    "t.cost, t.is_favorite, t.tags "
    "FROM trips AS t JOIN countries AS c ON c.id = t.country_id "
)


def get_trip(connection: PgConnection, trip_id: int) -> Trip:
    with connection.cursor(row_factory=class_row(Trip)) as cursor:
        cursor.execute(TRIP_SELECT + "WHERE t.id = %s", (trip_id,))
        trip = cursor.fetchone()
    if trip is None:
        raise TripNotFoundError(trip_id)
    return trip


def list_trips_in_country(
    connection: PgConnection, country: str
) -> list[Trip]:
    with connection.cursor(row_factory=class_row(Trip)) as cursor:
        cursor.execute(
            TRIP_SELECT + "WHERE c.name = %s ORDER BY t.start_date",
            (country,),
        )
        return cursor.fetchall()


def add_expense(
    connection: PgConnection,
    trip_id: int,
    category: str,
    description: str,
    amount: Decimal,
    spent_on: date,
) -> Expense:
    try:
        with connection.cursor(row_factory=class_row(Expense)) as cursor:
            cursor.execute(
                "INSERT INTO expenses "
                "(trip_id, category, description, amount, spent_on) "
                "VALUES (%s, %s, %s, %s, %s) "
                "RETURNING id, trip_id, category, description, amount, "
                "spent_on",
                (trip_id, category, description, amount, spent_on),
            )
            expense = cursor.fetchone()
            cursor.execute(
                "UPDATE trips SET cost = COALESCE(cost, 0) + %s "
                "WHERE id = %s",
                (amount, trip_id),
            )
    except ForeignKeyViolation as error:
        raise TripNotFoundError(trip_id) from error
    except CheckViolation as error:
        name = error.diag.constraint_name
        raise InvalidExpenseError(
            f"the database refused {category!r} with amount {amount} "
            f"({name})"
        ) from error
    assert expense is not None
    return expense
```

Notes on the code:

- `add_expense()` runs two statements (the denormalized `cost` of lesson 3.10 is kept in step), and does not commit.
- The `except` branches turn two classes into app errors, with `raise ... from` to keep the cause. A `CheckViolation` becomes `InvalidExpenseError`, and the constraint name goes into the message. Every other error is **not** caught and goes up unchanged.
- `get_trip()` raises `TripNotFoundError` for a missing row, so the caller never checks for `None`.

See it work. Each attempt is in its own `with connection.transaction():`, so a failure undoes only that attempt:

```python
# file: src/journal_pg/app_demo.py
from datetime import date
from decimal import Decimal

from .db import connect
from .errors import InvalidExpenseError, TripNotFoundError
from .repository import add_expense, get_trip, list_trips_in_country

with connect() as connection:
    with connection.transaction():
        expense = add_expense(
            connection, 1, "food", "Gelato", Decimal("6.00"), date(2024, 3, 16)
        )
    print(expense)
    print(get_trip(connection, 1))

    for trip in list_trips_in_country(connection, "Poland"):
        print(trip.title, trip.cost)

    attempts = [
        (999, "food", Decimal("5.00")),
        (1, "food", Decimal("-5.00")),
        (1, "souvenirs", Decimal("5.00")),
    ]
    for trip_id, category, amount in attempts:
        try:
            with connection.transaction():
                add_expense(
                    connection, trip_id, category, "Test", amount,
                    date(2024, 3, 15),
                )
        except (TripNotFoundError, InvalidExpenseError) as error:
            print(type(error).__name__, error)
    print(get_trip(connection, 1).cost)
```

```bash
uv run python -m journal_pg.app_demo
```

Output (the expense `id` is an example):

```text
Expense(id=45, trip_id=1, category='food', description='Gelato', amount=Decimal('6.00'), spent_on=datetime.date(2024, 3, 16))
Trip(id=1, title='Lisbon in March', country='Portugal', start_date=datetime.date(2024, 3, 14), nights=5, cost=Decimal('646.00'), is_favorite=True, tags=['city', 'food'])
Kraków city break 310.50
Kraków in winter 180.00
TripNotFoundError trip 999 does not exist
InvalidExpenseError the database refused 'food' with amount -5.00 (chk_expenses_amount)
InvalidExpenseError the database refused 'souvenirs' with amount 5.00 (chk_expenses_category)
646.00
```

The three failures became two app exceptions, and the cost of trip 1 kept the value from the one successful expense (`640.00` plus `6.00`).

### SQLAlchemy on PostgreSQL

Add SQLAlchemy to the project:

```bash
uv add sqlalchemy
```

You only change **how you connect**. A SQLAlchemy URL names the dialect and the driver: `postgresql+psycopg://user:password@host:port/database`. As in lesson 3.12, the project builds the URL from parts with `URL.create()`, so special characters in the password can't break it:

```python
# file: src/journal_pg/orm_db.py
from sqlalchemy import URL, Engine, create_engine

from .config import load_settings


def database_url() -> URL:
    settings = load_settings()
    return URL.create(
        "postgresql+psycopg",
        username=settings.user,
        password=settings.password,
        host=settings.host,
        port=settings.port,
        database=settings.database,
    )


def make_engine(*, echo: bool = False) -> Engine:
    return create_engine(database_url(), echo=echo)
```

(`postgresql+psycopg` selects the psycopg 3 driver. Older versions of SQLAlchemy used `psycopg2` when you wrote only `postgresql://`, so always write the driver.) Try it with `echo=True`:

```python
# file: src/journal_pg/engine_demo.py
from sqlalchemy import text

from .orm_db import make_engine

engine = make_engine(echo=True)
with engine.connect() as connection:
    result = connection.execute(text("SELECT current_user"))
    print(result.scalar_one())
```

```bash
uv run python -m journal_pg.engine_demo
```

Output (the dates and times are examples; from now on the log lines are shortened to what comes after `INFO sqlalchemy.engine.Engine`, and the three statements of the first connection are left out):

```text
BEGIN (implicit)
SELECT current_user
[generated in 0.00006s] {}
journal_app
ROLLBACK
```

Next, the **models**. Copy `models.py` of lesson 3.12 to `src/journal_pg/orm_models.py` **without any change**. The five classes, the types and the relationships are the same. SQLAlchemy chooses the right PostgreSQL types: `Numeric(8, 2)` is `NUMERIC(8, 2)`, `Mapped[bool]` is `BOOLEAN`, `CHAR(2)` is `CHAR(2)`. (The file has a new name only because `models.py` is already the file of the dataclasses.) The code of lesson 3.12 runs as it is:

```python
# file: src/journal_pg/orm_relations_demo.py
from sqlalchemy.orm import Session

from .orm_db import make_engine
from .orm_models import Trip

with Session(make_engine()) as session:
    trip = session.get(Trip, 5)
    assert trip is not None
    print(trip.title, trip.cost, trip.country.name)
    for stop in sorted(trip.stops, key=lambda stop: stop.city.name):
        print(f"{stop.city.name}: {stop.nights} nights")
    print(sorted(t.title for t in trip.country.trips))
    print(len(trip.expenses))
```

```bash
uv run python -m journal_pg.orm_relations_demo
```

Output:

```text
Tokyo and Osaka 3150.00 Japan
Osaka: 4 nights
Tokyo: 8 nights
['Kyoto in June', 'Tokyo and Osaka']
4
```

It is the output of lesson 3.12, because the data is the same. Writing shows the first difference. This script adds an expense to a trip and deletes it again, with the SQL logged:

```python
# file: src/journal_pg/orm_write_demo.py
from datetime import date
from decimal import Decimal

from sqlalchemy.orm import Session

from .orm_db import make_engine
from .orm_models import Expense, Trip

with Session(make_engine(echo=True)) as session:
    trip = session.get(Trip, 9)
    assert trip is not None
    expense = Expense(
        category="food",
        description="Ramen",
        amount=Decimal("12.50"),
        spent_on=date(2025, 6, 6),
    )
    trip.expenses.append(expense)
    print(expense.id)
    session.commit()
    print(expense.id, expense.trip_id)
    session.delete(expense)
    session.commit()
```

```bash
uv run python -m journal_pg.orm_write_demo
```

Output (shortened to the `INSERT` and the printed values; the id is an example):

```text
None
INSERT INTO expenses (trip_id, category, description, amount, spent_on) VALUES (%(trip_id)s::INTEGER, %(category)s::VARCHAR, %(description)s::VARCHAR, %(amount)s, %(spent_on)s::DATE) RETURNING expenses.id
[generated in 0.00005s] {'trip_id': 9, 'category': 'food', 'description': 'Ramen', 'amount': Decimal('12.50'), 'spent_on': datetime.date(2025, 6, 6)}
COMMIT
32 9
```

SQLAlchemy sent `INSERT ... RETURNING expenses.id`, and read the new `id` from it. With MySQL, it had to ask for `lastrowid`. The ORM uses the PostgreSQL feature for you.

The models can also use **types that exist only in PostgreSQL**. `sqlalchemy.dialects.postgresql` has `JSONB` and `ARRAY`. Add two imports and two columns to the class `Trip` in `orm_models.py`, for the columns that the Set-up added:

```python
# file: src/journal_pg/orm_models.py (the changed parts)
from typing import Any

from sqlalchemy.dialects.postgresql import ARRAY, JSONB

    notes: Mapped[str | None] = mapped_column(Text)
    details: Mapped[dict[str, Any] | None] = mapped_column(JSONB)
    tags: Mapped[list[str]] = mapped_column(
        ARRAY(Text), server_default="{}"
    )
```

`Mapped[dict[str, Any] | None]` says "a nullable `jsonb`, seen as a dictionary", and `Mapped[list[str]]` with `ARRAY(Text)` is `text[]`. `server_default="{}"` repeats the `DEFAULT '{}'` of the table (lesson 3.12). The column types have **operators** for PostgreSQL's own operators: `contains()` is `@>` (lesson 10.05), and `["weather"]` is `->`:

```python
# file: src/journal_pg/orm_types_demo.py
from sqlalchemy import select
from sqlalchemy.orm import Session

from .orm_db import make_engine
from .orm_models import Trip

with Session(make_engine()) as session:
    trip = session.get(Trip, 1)
    assert trip is not None
    print(trip.tags, trip.details)

    stmt = select(Trip.title).where(Trip.tags.contains(["history"]))
    print(session.scalars(stmt.order_by(Trip.id)).all())

    weather = Trip.details["weather"].as_string()
    stmt = select(Trip.title).where(weather == "cold")
    print(session.scalars(stmt).all())

    trip.tags = [*trip.tags, "sunny"]
    session.flush()
    print(trip.tags)
    session.rollback()
```

```bash
uv run python -m journal_pg.orm_types_demo
```

Output:

```text
['city', 'food'] {'budget': 700, 'flight': {'number': 'TP1355', 'airline': 'TAP'}, 'packing': ['jacket', 'camera', 'charger'], 'weather': 'rainy'}
['Kraków city break', 'Kraków in winter', 'Berlin long weekend']
['Kraków city break']
['city', 'food', 'sunny']
```

Look at the last lines. The change was made by **assigning a new list**. SQLAlchemy sees that `trip.tags` is a new object. If you change a list or a dictionary **in place** (`trip.tags.append("sunny")`), it does not notice (see "Common mistakes").

### Alembic on PostgreSQL

Alembic works as in lesson 3.13, pointed at PostgreSQL. Start from an **empty** database, as in 3.13: run `setup-10-11.sql` again (the first file only: it drops the schema and the tables with it), and delete anything in `migrations/versions/` if you have it. The migrations run as `journal_migrator`, and the app keeps its small role, so set these variables in the terminal where you run Alembic. On macOS and Linux:

```bash
docker exec -i journey-postgres psql -U postgres -d travel_journal -q -v ON_ERROR_STOP=1 < setup-10-11.sql
export JOURNAL_PG_USER=journal_migrator
export JOURNAL_PG_PASSWORD=journal-migrator-pw
```

On Windows (PowerShell):

```bash
$env:JOURNAL_PG_USER = "journal_migrator"
$env:JOURNAL_PG_PASSWORD = "journal-migrator-pw"
```

Then add Alembic and create its files:

```bash
uv add alembic
uv run alembic init migrations
```

The two edits are the ones of lesson 3.13. In `alembic.ini`, replace the line `sqlalchemy.url = driver://user:pass@localhost/dbname` with a comment:

```ini
# file: alembic.ini
# sqlalchemy.url is not used: env.py builds the URL from the environment.
```

In `migrations/env.py`, import `database_url()` and the models, use the metadata of the models, and create the engine from the URL:

```python
# file: migrations/env.py (the changed parts; the rest stays as generated)
from sqlalchemy import create_engine
from sqlalchemy import pool

from alembic import context
from journal_pg.orm_db import database_url
from journal_pg.orm_models import Base

# ... the generated lines about config and logging ...

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    url = database_url().render_as_string(hide_password=False)
    # ... the rest of the function as generated ...


def run_migrations_online() -> None:
    connectable = create_engine(database_url(), poolclass=pool.NullPool)
    # ... the rest of the function as generated ...
```

Generate the first migration from the models, and read the file before you run it:

```bash
uv run alembic revision --autogenerate -m "create travel journal tables"
```

Output (the path and the revision id are examples; Alembic also prints a few more `INFO` lines about its plugins, which the lesson leaves out from now on):

```text
INFO  [alembic.runtime.migration] Context impl PostgresqlImpl.
INFO  [alembic.runtime.migration] Will assume transactional DDL.
INFO  [alembic.autogenerate.compare.tables] Detected added table 'countries'
INFO  [alembic.autogenerate.compare.tables] Detected added table 'cities'
INFO  [alembic.autogenerate.compare.tables] Detected added table 'trips'
INFO  [alembic.autogenerate.compare.tables] Detected added table 'expenses'
INFO  [alembic.autogenerate.compare.tables] Detected added table 'trip_cities'
Generating /home/you/journal-pg/migrations/versions/34db75e1c440_create_travel_journal_tables.py ...  done
```

The line `Will assume transactional DDL` is the important change from MySQL: **in PostgreSQL, `CREATE TABLE` and `ALTER TABLE` can be rolled back** (lesson 10.08), and Alembic knows it. The migration file is the one you know, with two PostgreSQL types that autogenerate takes from the models. The new lines are shown here (`...` marks lines left out):

```python
# file: migrations/versions/ed1f2a9b7c34_create_travel_journal_tables.py
# (shortened; long lines wrapped here)
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# ...

def upgrade() -> None:
    """Upgrade schema."""
    op.create_table('countries',
    # ...
    op.create_table('trips',
    # ...
    sa.Column('notes', sa.Text(), nullable=True),
    sa.Column('details', postgresql.JSONB(astext_type=sa.Text()),
              nullable=True),
    sa.Column('tags', postgresql.ARRAY(sa.Text()), server_default='{}',
              nullable=False),
    # ...
```

Run it, and look at the result in `psql`:

```bash
uv run alembic upgrade head
```

Output (the revision id is an example):

```text
INFO  [alembic.runtime.migration] Context impl PostgresqlImpl.
INFO  [alembic.runtime.migration] Will assume transactional DDL.
INFO  [alembic.runtime.migration] Running upgrade  -> 34db75e1c440, create travel journal tables
```

```sql
SELECT version_num FROM alembic_version;
```

Output (the revision id is an example):

```text
 version_num  
--------------
 34db75e1c440
(1 row)
```

```bash
docker exec -i journey-postgres psql -U postgres -d travel_journal -c "\dt"
```

Output:

```text
                   List of tables
 Schema |      Name       | Type  |      Owner       
--------+-----------------+-------+------------------
 public | alembic_version | table | journal_migrator
 public | cities          | table | journal_migrator
 public | countries       | table | journal_migrator
 public | expenses        | table | journal_migrator
 public | trip_cities     | table | journal_migrator
 public | trips           | table | journal_migrator
(6 rows)
```

Alembic made the tables as `journal_migrator`, so it is their owner. The **default privileges** of the Set-up gave `journal_app` its rights on them at once, and on their sequences: the tables of Alembic use `SERIAL`, and the app needs `USAGE` on those sequences to insert rows. You can check it with `psql` as the app role: the insert works, and it needs the sequence of the `SERIAL` column for the new id:

```bash
docker exec -i journey-postgres psql -U journal_app -d travel_journal -c "INSERT INTO countries (name, code) VALUES ('Portugal', 'PT') RETURNING id"
```

Output:

```text
 id 
----
  1
(1 row)

INSERT 0 1
```

#### A failed migration rolls back

Here is the big difference from MySQL (lesson 3.13 warned that its `ALTER TABLE` commits at once). Create an empty migration, and fill it with a mistake on purpose: it adds a column, and then fills it with a text in an integer column:

```bash
uv run alembic revision -m "add rating to trips"
```

```python
# file: migrations/versions/3b6f0c1d8e52_add_rating_to_trips.py
# (the two functions)
def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("trips", sa.Column("rating", sa.Integer(), nullable=True))
    op.execute("UPDATE trips SET rating = 'five'")


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("trips", "rating")
```

Run it:

```bash
uv run alembic upgrade head
```

You'll see an error like this (the `INFO` lines and the traceback are left out):

```text
sqlalchemy.exc.DataError: (psycopg.errors.InvalidTextRepresentation) invalid input syntax for type integer: "five"
LINE 1: UPDATE trips SET rating = 'five'
                                  ^
[SQL: UPDATE trips SET rating = 'five']
(Background on this error at: https://sqlalche.me/e/21/9h9h)
```

The second statement failed. Is the column `rating` left in the table? Look at the state:

```bash
uv run alembic current
docker exec -i journey-postgres psql -U postgres -d travel_journal -c "\d trips" | grep -c rating
```

Output (the revision id is an example; the `INFO` lines of Alembic are left out):

```text
34db75e1c440
0
```

`alembic current` still shows the first revision, and `grep` found no line with `rating` (the count is `0`): **the whole migration was rolled back**, the `ADD COLUMN` as well. The database is exactly as it was, and you can simply fix the file and run it again. In MySQL the column would stay, and you would have to repair the database by hand before the next try. Change the second line of `upgrade()` to a number, `op.execute("UPDATE trips SET rating = 5")`, and `uv run alembic upgrade head` works.

:::tip
Transactional DDL makes PostgreSQL a good place for migrations, but it does not remove the rules of lesson 3.13: read every generated file, keep each migration small, and never edit a migration that already ran somewhere else.
:::

### Type checking

Everything in this lesson passes `mypy --strict`. psycopg and SQLAlchemy have type hints of their own, and the migration files that Alembic writes are typed too. Run it on the whole project:

```bash
uv run mypy --strict src migrations
```

Output (the number of files depends on which demo files and migrations you have):

```text
Success: no issues found in 24 source files
```

Because of the row factories, mypy knows that `fetchone()` returns a `Trip | None` after `class_row(Trip)`, and a `dict[str, Any] | None` after `dict_row`. That is why the examples check for `None`.

### Choosing a database

For the travel journal, both databases work. A few things tip the choice:

- **PostgreSQL** has more types and features (`jsonb` and arrays, ranges, full-text search, window functions and CTEs that are older and richer, constraints such as `EXCLUDE`, transactional DDL, extensions). It is the common default for new web applications, and the better choice when the data model is complex or the queries are demanding.
- **MySQL** is simpler to start with, very widely hosted, and has a huge amount of tools and tutorials. It fits well when the team already knows it, or when the hosting or the existing system uses it.
- **The rest of your stack** matters as much as the database: the same SQLAlchemy models and Alembic setup run on both, so the choice can be changed later with some work, but not for free: types, `AUTO_INCREMENT` against identity, case rules and error codes all differ, as this lesson showed.

The later sections of this course keep using MySQL, with the same SQLAlchemy and Alembic skills of lessons 3.12 and 3.13. What you learned here applies directly if you ever switch.

## 🛠 Try it

Start each exercise from the Set-up of this lesson (run `setup-10-11.sql` and `tables-10-11.sql` again) and the project of this lesson, with the variables of the **app** role (`JOURNAL_PG_USER` unset, and `JOURNAL_PG_PASSWORD=journal-app-pw`). Put each Python solution in `src/journal_pg/` as the module `ex2.py`, `ex3.py` and so on, and run it with `uv run python -m journal_pg.ex2`.

1. Open `psql` as the app role. Run `UPDATE trips SET nights = nights WHERE id = 1;`, and then try `CREATE TABLE notes (id integer);`.
   Expected output: `UPDATE 1`, then `ERROR:  permission denied for schema public` (followed by a `LINE 1:` line that shows the statement).
2. With named parameters and `dict_row`, print the trips with `3` to `5` nights (both included), sorted by `id`, as `title: nights`.
   Expected output: `Lisbon in March: 5`, `Kraków city break: 3`, `Lisbon and Porto: 4`, `Reykjavik getaway: 4`, `Berlin long weekend: 3`, one per line.
3. Use the repository: in one `with connection.transaction():`, add an expense of `-1.00` to trip `1` with `add_expense()`. Catch `InvalidExpenseError`, print `refused`, and then print the cost of trip `1` with `get_trip()`.
   Expected output: `refused`, then `640.00`.
4. With SQLAlchemy and the models of this lesson, print the titles of the trips tagged `history`, sorted by `id`, and then the number of trips that have a `details` value.
   Expected output: `['Kraków city break', 'Kraków in winter', 'Berlin long weekend']`, then `3`.
5. Start from `setup-10-11.sql` only, the migrator variables, and an empty `migrations/versions/` folder. Autogenerate and run the first migration. Then add `rating: Mapped[int | None]` to the class `Trip`, autogenerate and run a second migration, and check the column in `psql` with the query shown in the solution.
   Expected output of the query:
   ```text
    column_name | data_type | is_nullable
   -------------+-----------+-------------
    rating      | integer   | YES
   (1 row)
   ```

:::solution
```bash
# 1. Open psql as the app role, then type the two statements.
docker exec -it journey-postgres psql -U journal_app -d travel_journal
```

```sql
-- 1.
UPDATE trips SET nights = nights WHERE id = 1;
CREATE TABLE notes (id integer);
```

```python
# file: src/journal_pg/ex2.py
from psycopg.rows import dict_row

from .db import connect

with connect() as connection:
    with connection.cursor(row_factory=dict_row) as cursor:
        cursor.execute(
            "SELECT title, nights FROM trips "
            "WHERE nights BETWEEN %(low)s AND %(high)s ORDER BY id",
            {"low": 3, "high": 5},
        )
        for row in cursor.fetchall():
            print(f"{row['title']}: {row['nights']}")
```

```python
# file: src/journal_pg/ex3.py
from datetime import date
from decimal import Decimal

from .db import connect
from .errors import InvalidExpenseError
from .repository import add_expense, get_trip

with connect() as connection:
    try:
        with connection.transaction():
            add_expense(
                connection, 1, "food", "Refund", Decimal("-1.00"),
                date(2024, 3, 18),
            )
    except InvalidExpenseError:
        print("refused")
    print(get_trip(connection, 1).cost)
```

```python
# file: src/journal_pg/ex4.py
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .orm_db import make_engine
from .orm_models import Trip

with Session(make_engine()) as session:
    stmt = select(Trip.title).where(Trip.tags.contains(["history"]))
    print(session.scalars(stmt.order_by(Trip.id)).all())
    count = select(func.count()).where(Trip.details.is_not(None))
    print(session.scalar(count))
```

```bash
# 5. The first migration, the model change, the second migration.
uv run alembic revision --autogenerate -m "create travel journal tables"
uv run alembic upgrade head
```

```python
# 5. In the class Trip of orm_models.py, below tags:
    rating: Mapped[int | None]
```

```bash
# 5. The second migration, and the check in psql.
uv run alembic revision --autogenerate -m "add rating to trips"
uv run alembic upgrade head
docker exec -i journey-postgres psql -U postgres -d travel_journal -c "SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'trips' AND column_name = 'rating'"
```
:::

## 🧾 Recap

- Give the program its own **role** (`CREATE ROLE ... LOGIN PASSWORD`) with `GRANT USAGE` on the schema and `SELECT, INSERT, UPDATE, DELETE` on the tables, and `ALTER DEFAULT PRIVILEGES` for tables that don't exist yet. A table made with `SERIAL` also needs `USAGE` on its sequence.
- `psycopg.connect(...)` opens a connection. The end of `with connection:` **commits** if all went well, **rolls back** after an exception, and closes the connection. `connection.transaction()` makes a smaller transaction.
- Pass values with `%s` or `%(name)s`, never with f-strings. A row factory (`dict_row`, `class_row(Trip)`) chooses the shape of the rows, and `RETURNING` gives the new id.
- psycopg raises a class for each kind of error (`UniqueViolation`, `ForeignKeyViolation`, `CheckViolation`), and after an error the transaction is aborted until you roll back. Turn the errors into your own exceptions in a repository.
- `Decimal`, `date`, `bool` and lists (arrays) convert by themselves. To write a `dict` into `jsonb`, wrap it in `Jsonb(...)`.
- SQLAlchemy uses the URL `postgresql+psycopg://...` and runs the same models, with `JSONB` and `ARRAY` from `sqlalchemy.dialects.postgresql`. Alembic runs the same way, and a failed migration is **rolled back** completely, unlike in MySQL.

## ⚠️ Common mistakes

**Putting quotes around the placeholder.** The driver sends the value separately, so the quotes only break the query:

```python
connection.execute("SELECT * FROM trips WHERE title = '%s'", ("Cape Town",))
```

You'll see an error like this:

```text
psycopg.errors.IndeterminateDatatype: could not determine data type of parameter $1
```

Write `title = %s`, with no quotes.

**Using `?` placeholders.** `?` belongs to `sqlite3`. psycopg uses `%s`:

```python
connection.execute("SELECT * FROM trips WHERE id = ?", (3,))
```

You'll see an error like this:

```text
psycopg.ProgrammingError: the query has 0 placeholders but 1 parameters were passed
```

Use `%s` for every parameter.

**Carrying on after an error without a rollback.** After a failed statement, PostgreSQL ignores everything until the end of the transaction:

```python
try:
    connection.execute("INSERT INTO countries (name, code) VALUES ('X', 'PT')")
except psycopg.errors.UniqueViolation:
    pass
connection.execute("SELECT 1")
```

You'll see an error like this:

```text
psycopg.errors.InFailedSqlTransaction: current transaction is aborted, commands ignored until end of transaction block
```

Call `connection.rollback()` in the `except` branch, or put the statement in `with connection.transaction():`, which rolls back to its start when an exception leaves the block.

**Writing a dictionary into a `jsonb` column as it is.** psycopg does not guess whether it is `json`, `jsonb` or text:

```python
connection.execute("UPDATE trips SET details = %s WHERE id = 10", ({"a": 1},))
```

You'll see an error like this:

```text
psycopg.ProgrammingError: cannot adapt type 'dict' using placeholder '%s' (format: AUTO)
```

Wrap it: `Jsonb({"a": 1})`, from `psycopg.types.json`.

**Changing an array or a `jsonb` value in place in the ORM.** SQLAlchemy sees a new object, not a change inside the old one:

```python
trip.tags.append("sunny")
session.commit()
```

There is no error, and no `UPDATE`: when you load the trip again, the tags are as before. Assign a new list instead: `trip.tags = [*trip.tags, "sunny"]`.

## ❓ Quiz

```quiz
- question: "A script runs an `INSERT` inside `with psycopg.connect(...) as connection:` and the block ends normally. What is in the table afterwards?"
  options: ["The new row is lost, because only `commit()` saves it", "The new row is saved: the end of the block commits", "The new row is saved only when `autocommit` is on", "A half-written row"]
  answer: 1
  explanation: "In psycopg 3, a connection used as a context manager commits at the end of the block, or rolls back if an exception left it. PyMySQL only closed the connection."
- question: "How do you write a Python `dict` into a `jsonb` column with psycopg?"
  options: ["Pass it as it is: `%s` converts every dict", "Convert it to a tuple first", "Wrap it: `Jsonb(my_dict)`", "Write it with `%d`"]
  answer: 2
  explanation: "psycopg does not guess how to send a dict. `psycopg.types.json.Jsonb` says that it is `jsonb`."
- question: "Which `except` clause catches a duplicate key, and nothing else?"
  options: ["`except psycopg.OperationalError`", "`except psycopg.ProgrammingError`", "`except psycopg.errors.CheckViolation`", "`except psycopg.errors.UniqueViolation`"]
  answer: 3
  explanation: "psycopg has one class for each kind of error. A duplicate in a primary key or a `UNIQUE` constraint is `UniqueViolation` (SQLSTATE `23505`)."
- question: "A migration has two steps, and the second one fails. On PostgreSQL, what is the state of the database?"
  options: ["The database is as before: the first step was rolled back too", "The first step stays, and the second one is missing", "Both steps stay, and Alembic marks the migration as applied", "The database is locked until you run `alembic stamp`"]
  answer: 0
  explanation: "PostgreSQL has transactional DDL, so the whole migration is one transaction and a failure undoes all of it. In MySQL the first step would stay."
- question: "The migrator role creates a new table, and the app role gets `permission denied for table`. What is the best fix for this and for the next tables?"
  options: ["Make the app role a superuser", "Run `ALTER DEFAULT PRIVILEGES` for the migrator in the schema, so new tables are granted to the app role", "Let the app connect as `postgres`", "Give the app role `CREATE` on the schema"]
  answer: 1
  explanation: "Default privileges grant the rights on every table that the migrator creates later. The other answers give the app far more power than it needs."
```
