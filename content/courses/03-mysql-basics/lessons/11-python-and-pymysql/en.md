---
title: Python + PyMySQL & SQL injection
summary: Connect Python to MySQL with PyMySQL, run queries with safe parameters, avoid SQL injection, commit transactions, turn errors into your own exceptions, and build a typed repository.
---

## 🎯 Goal

So far you wrote SQL by hand, in the `mysql` client. A real program has to send SQL itself, and it often builds the SQL from what a user typed. If that is done carelessly, a user can change what your query means. This is **SQL injection**, one of the most common ways that web applications are attacked.

In this lesson you will learn:

- create a database user for your program and connect to MySQL with PyMySQL
- run queries with cursors, and read rows as tuples or dictionaries
- pass values with `%s` parameters, and see how this stops SQL injection
- write data, and use `commit()` and `rollback()` for transactions
- turn database errors into your own exceptions, and keep the SQL in a typed `repository` module

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-mysql`). Save this file as `setup-3-11.sql`. It is the same Set-up as in lessons 3.06 and 3.09, with two more statements at the end that create the database user of your program. The next subsection explains them.

```sql
-- file: setup-3-11.sql
-- Start from an empty database.
DROP DATABASE IF EXISTS travel_journal;
CREATE DATABASE travel_journal;
USE travel_journal;

-- Create the tables, parents first.
CREATE TABLE countries (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  code CHAR(2) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_countries_name UNIQUE (name),
  CONSTRAINT uq_countries_code UNIQUE (code)
);

CREATE TABLE cities (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  country_id INT NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_cities_country_name UNIQUE (country_id, name),
  CONSTRAINT fk_cities_country
    FOREIGN KEY (country_id) REFERENCES countries (id)
);

CREATE TABLE trips (
  id INT NOT NULL AUTO_INCREMENT,
  title VARCHAR(100) NOT NULL,
  country_id INT NOT NULL,
  start_date DATE NOT NULL,
  nights INT NOT NULL DEFAULT 1,
  cost DECIMAL(8, 2),
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  PRIMARY KEY (id),
  CONSTRAINT uq_trips_title_start UNIQUE (title, start_date),
  CONSTRAINT chk_trips_nights CHECK (nights >= 1),
  CONSTRAINT fk_trips_country
    FOREIGN KEY (country_id) REFERENCES countries (id)
);

CREATE TABLE trip_cities (
  trip_id INT NOT NULL,
  city_id INT NOT NULL,
  nights INT NOT NULL DEFAULT 1,
  PRIMARY KEY (trip_id, city_id),
  CONSTRAINT chk_trip_cities_nights CHECK (nights >= 1),
  CONSTRAINT fk_trip_cities_trip
    FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE CASCADE,
  CONSTRAINT fk_trip_cities_city
    FOREIGN KEY (city_id) REFERENCES cities (id) ON DELETE RESTRICT
);

CREATE TABLE expenses (
  id INT NOT NULL AUTO_INCREMENT,
  trip_id INT NOT NULL,
  category VARCHAR(20) NOT NULL,
  description VARCHAR(150) NOT NULL,
  amount DECIMAL(8, 2) NOT NULL,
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
  ('Lisbon in March', 1, '2024-03-14', 5, 640.00, TRUE, NULL),
  ('Kraków city break', 2, '2024-05-02', 3, 310.50, FALSE, NULL),
  ('São Paulo and Rio', 3, '2024-07-20', 10, 2480.00, FALSE, NULL),
  ('Lisbon and Porto', 1, '2024-09-05', 4, 520.75, FALSE, NULL),
  ('Tokyo and Osaka', 4, '2024-10-11', 12, 3150.00, TRUE, NULL),
  ('Kraków in winter', 2, '2025-01-09', 2, 180.00, FALSE, NULL),
  ('Reykjavik getaway', 5, '2025-02-21', 4, 1290.40, FALSE, NULL),
  ('Berlin long weekend', 6, '2025-04-18', 3, 395.00, FALSE, NULL),
  ('Kyoto in June', 4, '2025-06-05', 7, NULL, FALSE, 'Planned'),
  ('Cape Town', 7, '2025-09-12', 9, 2210.00, TRUE, NULL);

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

-- The user of the Python program: it can change rows, nothing more.
CREATE USER IF NOT EXISTS 'journal_app'@'%' IDENTIFIED BY 'journal-app-pw';
GRANT SELECT, INSERT, UPDATE, DELETE ON travel_journal.* TO 'journal_app'@'%';
```

Run it as in lesson 3.03:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-11.sql
```

The Python code of this lesson was run with Python 3.13 and 3.14, PyMySQL 1.2.4 and MySQL 8.4.13. Version numbers in the outputs are examples: yours may be newer.

### A database user for the app

Until now you connected as `root`, the administrator, who can do everything, including deleting every database. A program must not have that power. If the program has a bug, or someone attacks it, the damage is limited by what its user is allowed to do. This is the **principle of least privilege**: give a program only what it needs.

The last two statements of the Set-up create such a user:

```sql
CREATE USER IF NOT EXISTS 'journal_app'@'%' IDENTIFIED BY 'journal-app-pw';
GRANT SELECT, INSERT, UPDATE, DELETE ON travel_journal.* TO 'journal_app'@'%';
```

- `CREATE USER` makes the user. A MySQL user is a **name plus a host**: `'journal_app'@'%'`. The host says from where the user may connect, and `%` means "from any host". You need it, because a connection from your computer into the Docker container does not arrive as `localhost`. (On a production server you would name the exact host.)
- `GRANT` gives **privileges**. `SELECT, INSERT, UPDATE, DELETE` are the four statements of CRUD, and `travel_journal.*` means "all tables of the `travel_journal` database". The user cannot create or drop tables, and cannot touch other databases.

The password `journal-app-pw` is for practice only. A real password is long and random. Check what the user has:

```sql
SHOW GRANTS FOR 'journal_app'@'%';
```

Output:

```text
+---------------------------------------------------------------------------------+
| Grants for journal_app@%                                                        |
+---------------------------------------------------------------------------------+
| GRANT USAGE ON *.* TO `journal_app`@`%`                                         |
| GRANT SELECT, INSERT, UPDATE, DELETE ON `travel_journal`.* TO `journal_app`@`%` |
+---------------------------------------------------------------------------------+
```

`USAGE` means "no privileges on the server as a whole". Now see the limit at work. Open the client **as the app user** (the password is `journal-app-pw`) and try to delete a table:

```bash
docker exec -it journey-mysql mysql -u journal_app -p travel_journal
```

```sql
DROP TABLE expenses;
```

You'll see an error like this:

```text
ERROR 1142 (42000): DROP command denied to user 'journal_app'@'localhost' for table 'expenses'
```

MySQL refuses. Type `exit` to leave the client.

### The project and the driver

A **driver** is a library that speaks the database's protocol, so that your program can send SQL and read the results. **PyMySQL** is a driver written in pure Python for MySQL. It follows the **DB-API**, the standard Python interface for databases, so the code you write here looks much like code for other databases.

Create a uv project, as in lesson 2.14, and add the packages:

```bash
uv init --package --vcs none journal-db
cd journal-db
```

Open `pyproject.toml` and change `requires-python` to `">=3.13"`. Then add the packages:

```bash
uv add pymysql cryptography
uv add --dev mypy types-PyMySQL pytest
```

What did you add?

- `pymysql` is the driver.
- `cryptography` is needed by the **default login method of MySQL 8.4**, `caching_sha2_password`. The first time a user connects, the password must be sent in a protected way. PyMySQL 1.2 does this over TLS (an encrypted connection) when the server offers it, and the Docker image does, so it works without `cryptography`. But on a connection without TLS, PyMySQL must encrypt the password itself, and for that it needs this package. Adding it costs nothing, and it spares you a confusing error (see "Common mistakes").
- `--dev` puts a package in the **development group**: tools you need while you work, not when the program runs. `mypy` checks types (lesson 2.11), `types-PyMySQL` gives mypy the type information of PyMySQL, which has no type hints of its own (these files are called **stubs**), and `pytest` runs tests (lesson 2.15).

The project will look like this at the end. Each file is shown when you need it:

```text
journal-db/
├── pyproject.toml
├── src/
│   └── journal_db/
│       ├── __init__.py
│       ├── config.py
│       ├── db.py
│       ├── errors.py
│       ├── models.py
│       ├── repository.py
│       └── ... small demo modules, such as first_query.py
└── tests/
    └── test_repository.py
```

### Settings from the environment

The program needs the host, the port, the user and the password. Do not write the password in the code: code is copied, shared and committed, and a password in it leaks. Read it from an **environment variable** instead (lesson 1.24). This file collects the settings in one place, in a dataclass (lesson 2.05):

```python
# file: src/journal_db/config.py
import os
from dataclasses import dataclass


@dataclass(frozen=True)
class DbSettings:
    host: str
    port: int
    user: str
    password: str
    database: str


def load_settings() -> DbSettings:
    return DbSettings(
        host=os.environ.get("JOURNAL_DB_HOST", "localhost"),
        port=int(os.environ.get("JOURNAL_DB_PORT", "3306")),
        user=os.environ.get("JOURNAL_DB_USER", "journal_app"),
        password=os.environ["JOURNAL_DB_PASSWORD"],
        database=os.environ.get("JOURNAL_DB_NAME", "travel_journal"),
    )
```

The host, port, user and database have defaults that match your container. The password has **none**, on purpose: `os.environ["JOURNAL_DB_PASSWORD"]` raises a `KeyError` if the variable is missing, so the program fails at once and loudly, and never connects with a made-up password. Set the variable in the terminal where you run the code. On macOS and Linux:

```bash
export JOURNAL_DB_PASSWORD=journal-app-pw
```

On Windows (PowerShell):

```bash
$env:JOURNAL_DB_PASSWORD = "journal-app-pw"
```

If you published another host port in lesson 3.01 (for example `3307`), set `JOURNAL_DB_PORT` to it in the same way. Lesson 4.12 shows a stronger way to manage settings.

### Connecting

Put the connection code in one module, so that every other file uses it:

```python
# file: src/journal_db/db.py
import pymysql
from pymysql.connections import Connection
from pymysql.cursors import Cursor

from .config import load_settings

type DbConnection = Connection[Cursor]


def connect() -> DbConnection:
    settings = load_settings()
    return pymysql.connect(
        host=settings.host,
        port=settings.port,
        user=settings.user,
        password=settings.password,
        database=settings.database,
        charset="utf8mb4",
    )
```

`pymysql.connect()` opens a connection to the server. The first four arguments say where and who. `database` selects the database, like `USE` does. `charset="utf8mb4"` sets the text encoding to full UTF-8, so that `Kraków` and emoji are stored correctly. The line with `type` (lesson 2.11) gives a short name to the long type `Connection[Cursor]`, which the type checker needs.

Now use it:

```python
# file: src/journal_db/first_query.py
from .db import connect

with connect() as connection:
    with connection.cursor() as cursor:
        cursor.execute("SELECT VERSION()")
        print(cursor.fetchone())
    print(connection.open)
print(connection.open)
```

Run it as a module, from the project folder (lesson 2.14):

```bash
uv run python -m journal_db.first_query
```

Output (the version is an example):

```text
('8.4.13',)
True
False
```

A connection is a context manager (lesson 2.09). When the `with` block ends, the connection is **closed**, as the last two lines show. This matters, because every open connection uses memory on the server, and a server accepts only a limited number of them. A program that opens connections and never closes them runs out of connections after some time.

:::note
Opening a connection takes time, so busy programs keep a **pool** of open connections and lend them out. This lesson opens a new one when it needs it, which is fine for scripts and small programs. Drivers that work with `async` code (lesson 2.17) also exist. Section 4 comes back to both ideas when it needs them.
:::

### Cursors and results

You do not send SQL through the connection directly, but through a **cursor**, an object that sends one statement and then lets you read the result. Create it with `connection.cursor()`, also in a `with` block, so that it is closed.

```python
# file: src/journal_db/cursors_demo.py
from pymysql.cursors import DictCursor

from .db import connect

with connect() as connection:
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT id, title, start_date, cost FROM trips "
            "ORDER BY id LIMIT 3"
        )
        print(cursor.rowcount)
        print(cursor.fetchone())
        print(cursor.fetchall())
        print(cursor.fetchone())

    with connection.cursor(DictCursor) as cursor:
        cursor.execute(
            "SELECT id, title, cost, is_favorite FROM trips "
            "WHERE id <= 2 ORDER BY id"
        )
        for row in cursor.fetchall():
            print(row["title"], row["cost"], row["is_favorite"])
```

```bash
uv run python -m journal_db.cursors_demo
```

Output:

```text
3
(1, 'Lisbon in March', datetime.date(2024, 3, 14), Decimal('640.00'))
((2, 'Kraków city break', datetime.date(2024, 5, 2), Decimal('310.50')), (3, 'São Paulo and Rio', datetime.date(2024, 7, 20), Decimal('2480.00')))
None
Lisbon in March 640.00 1
Kraków city break 310.50 0
```

Read it line by line:

- `execute()` sends the statement. For a `SELECT`, `rowcount` is the number of rows in the result: `3`.
- `fetchone()` returns the next row, as a **tuple**: one value per column. Python converts the types: `INT` becomes `int`, `VARCHAR` becomes `str`, `DATE` becomes `datetime.date`, and `DECIMAL` becomes `decimal.Decimal` (lesson 1.21), which keeps money exact. A `NULL` becomes `None`.
- `fetchall()` returns **all the remaining rows**, as a tuple of tuples. The first row was already taken by `fetchone()`, so you get rows 2 and 3.
- When no rows are left, `fetchone()` returns `None`, and `fetchall()` returns an empty tuple.

Tuples force you to remember the column order: `row[2]` is the date. A **`DictCursor`** returns each row as a dictionary with the column names as keys, so `row["title"]` explains itself. You choose the kind of cursor when you create it: `connection.cursor(DictCursor)`. Note that `is_favorite` comes back as `1` and `0`, not `True` and `False`: MySQL's `BOOLEAN` is a small integer (lesson 3.03).

Two more ways to read: `fetchmany(n)` returns up to `n` rows, and a loop `for row in cursor:` goes through the rows one by one. Remember that `fetchall()` loads the whole result into memory. For a big table, use `LIMIT` (lesson 3.04), or read in parts with `fetchmany()`.

### Parameters

Most queries depend on a value: a country, a date, a word the user typed. You mark the place of each value with `%s` in the SQL text, and pass the values in a **tuple** as the second argument:

```python
# file: src/journal_db/params_demo.py
from .db import connect

with connect() as connection, connection.cursor() as cursor:
    cursor.execute(
        "SELECT title, nights FROM trips "
        "WHERE country_id = %s AND nights >= %s ORDER BY id",
        (1, 4),
    )
    for title, nights in cursor.fetchall():
        print(title, nights)

    cursor.execute(
        "SELECT title FROM trips WHERE title LIKE %s ORDER BY id",
        ("%Lisbon%",),
    )
    print(cursor.fetchall())
```

```bash
uv run python -m journal_db.params_demo
```

Output:

```text
Lisbon in March 5
Lisbon and Porto 4
(('Lisbon in March',), ('Lisbon and Porto',))
```

(The `with` line can hold two context managers, separated by a comma, as you learned in lesson 2.09.)

The rules:

- `%s` is the placeholder for **every** type: numbers, text, dates, `Decimal`. Never use `%d` or `%f` here. The driver converts the Python value into the right SQL literal: text gets quotes, `None` becomes `NULL`, a `date` becomes `'2024-03-14'`.
- The values go in a tuple, in the order of the placeholders. A tuple with one value needs the comma: `(title,)`.
- A `LIKE` pattern is a value, so the `%` signs belong **in the value**: `"%Lisbon%"`. If you ever need a literal `%` in the SQL text of a query that also has parameters, write it twice: `%%`.
- Instead of a tuple you can use a dictionary and write `%(name)s` placeholders.

Why not write the values straight into the text with an f-string? The next subsection answers this question, and it is the most important one of the lesson.

### SQL injection

Here is a function that looks up a trip by its title. The first version builds the SQL with an f-string. The second uses a parameter:

```python
# file: src/journal_db/injection_demo.py
from pymysql.cursors import Cursor

from .db import connect


def find_unsafe(cursor: Cursor, title: str) -> int:
    cursor.execute(f"SELECT id, title FROM trips WHERE title = '{title}'")
    return len(cursor.fetchall())


def find_safe(cursor: Cursor, title: str) -> int:
    cursor.execute("SELECT id, title FROM trips WHERE title = %s", (title,))
    return len(cursor.fetchall())


with connect() as connection, connection.cursor() as cursor:
    for text in ["Lisbon in March", "' OR '1'='1"]:
        print(f"input: {text}")
        print("  f-string:", find_unsafe(cursor, text))
        print("  parameter:", find_safe(cursor, text))
    print(cursor.mogrify("SELECT 1 WHERE title = %s", ("' OR '1'='1",)))
```

```bash
uv run python -m journal_db.injection_demo
```

Output:

```text
input: Lisbon in March
  f-string: 1
  parameter: 1
input: ' OR '1'='1
  f-string: 10
  parameter: 0
SELECT 1 WHERE title = '\' OR \'1\'=\'1'
```

With a normal title, both functions find one trip. Now look at the second input, which a user could type into a search box. The f-string version builds this SQL:

```sql
SELECT id, title FROM trips WHERE title = '' OR '1'='1'
```

The quote in the input **closed the string** that the program opened, and the rest of the input became part of the SQL. `'1'='1'` is always true, so the `WHERE` matches every row: 10 instead of 0. This is SQL injection: the user's input changed the **structure** of the query.

Here, the damage is that a user sees all the trips. Think about what else the same hole allows:

- A login check such as `WHERE name = '...' AND password = '...'` can be passed without a password.
- A `UNION SELECT` can read **other tables** that the user was never meant to see, such as a table of users and their password hashes.
- An input that adds `; DROP TABLE trips; --` can try to delete data. PyMySQL does not run two statements in one `execute()` by default, so this particular attack fails with a syntax error. Do not rely on this: other drivers and settings allow it. What really limits the damage is the app user without the `DROP` privilege, which you created at the start.

The second function is safe. `cursor.mogrify()` shows the SQL that the driver builds from a query and its parameters, without sending it. The driver **escaped** the value: every quote in it got a backslash, so the quotes stay inside the text and cannot close the string. The whole input is only a title that no trip has, and the result is `0` rows. To be exact, PyMySQL does the escaping itself before it sends the text. Some drivers go further and send the SQL and the values to the server separately (the server then never mixes them). Either way the rule is the same: **the value is data, and it never becomes SQL.**

:::warning
Never build SQL from input with an f-string, `+`, `.format()` or `%` formatting. It does not matter how harmless the input looks, or where it comes from: a form, a URL, a file, or even another table. Always use `%s` parameters and pass the values as the second argument of `execute()`.
:::

### What parameters cannot replace

A parameter is always a **value**. It cannot stand for a table name, a column name or a keyword such as `DESC`. The driver would put it in quotes, as a text value:

```python
# file: src/journal_db/order_demo.py
from pymysql.cursors import Cursor

from .db import connect

SORT_COLUMNS = {"title", "start_date", "nights", "cost"}
SORT_DIRECTIONS = {"ASC", "DESC"}


def list_titles(cursor: Cursor, order_by: str, direction: str) -> list[str]:
    direction = direction.upper()
    if order_by not in SORT_COLUMNS or direction not in SORT_DIRECTIONS:
        raise ValueError(f"cannot sort by {order_by} {direction}")
    cursor.execute(
        f"SELECT title FROM trips ORDER BY {order_by} {direction} LIMIT 3"
    )
    return [row[0] for row in cursor.fetchall()]


with connect() as connection, connection.cursor() as cursor:
    print(cursor.mogrify("SELECT title FROM trips ORDER BY %s", ("nights",)))
    print(list_titles(cursor, "nights", "desc"))
    try:
        list_titles(cursor, "title; DROP TABLE trips", "asc")
    except ValueError as error:
        print(error)
```

```bash
uv run python -m journal_db.order_demo
```

Output:

```text
SELECT title FROM trips ORDER BY 'nights'
['Tokyo and Osaka', 'São Paulo and Rio', 'Cape Town']
cannot sort by title; DROP TABLE trips ASC
```

`ORDER BY 'nights'` sorts by a constant text, so it does not fail: it silently sorts nothing. A wrong result with no error is the worst kind of bug.

When the user chooses the column or the direction, for example by clicking a table header, you must build that part of the SQL yourself. The safe way is an **allow-list**: a fixed set of names that you wrote, and a check of the input against it. Only a name from the set reaches the SQL text, and anything else raises an error. The values still go through parameters.

### Writing data and committing

`INSERT`, `UPDATE` and `DELETE` use the same `execute()`. But there is one important difference from the `mysql` client: PyMySQL does **not** autocommit. Every connection works inside a transaction (lesson 3.09), and nothing is saved until you call `connection.commit()`. If the connection is closed without a commit, MySQL rolls the changes back. Run this script to see it:

```python
# file: src/journal_db/writing_demo.py
from datetime import date
from decimal import Decimal

from .db import connect


def count_expenses() -> int:
    with connect() as connection, connection.cursor() as cursor:
        cursor.execute("SELECT COUNT(*) FROM expenses")
        row = cursor.fetchone()
        return int(row[0]) if row else 0


INSERT = (
    "INSERT INTO expenses (trip_id, category, description, amount, spent_on) "
    "VALUES (%s, %s, %s, %s, %s)"
)
ice_cream = (1, "food", "Ice cream", Decimal("4.50"), date(2024, 3, 15))

print("before:", count_expenses())

with connect() as connection, connection.cursor() as cursor:
    cursor.execute(INSERT, ice_cream)
    print("rowcount:", cursor.rowcount, "lastrowid:", cursor.lastrowid)
print("no commit:", count_expenses())

with connect() as connection, connection.cursor() as cursor:
    cursor.execute(INSERT, ice_cream)
    connection.commit()
    print("lastrowid:", cursor.lastrowid)
print("committed:", count_expenses())
```

```bash
uv run python -m journal_db.writing_demo
```

Output:

```text
before: 31
rowcount: 1 lastrowid: 32
no commit: 31
lastrowid: 33
committed: 32
```

- After a write, `cursor.rowcount` is the number of rows the statement **changed**: here `1`.
- `cursor.lastrowid` is the `AUTO_INCREMENT` id that the `INSERT` created (lesson 3.03). You need it to refer to the new row. The first `INSERT` was never committed, so its row is gone, but its id was used up: MySQL does not hand out ids again, and the second row got the next one.
- Without `commit()`, `count_expenses()`, which uses a different connection, does not see the new row. This is the isolation of lesson 3.09.

`UPDATE` and `DELETE` work the same way. This script also shows what `rowcount` means for them:

```python
# file: src/journal_db/update_demo.py
from .db import connect

with connect() as connection, connection.cursor() as cursor:
    cursor.execute("UPDATE trips SET nights = %s WHERE id = %s", (5, 1))
    print("same value:", cursor.rowcount)
    cursor.execute("UPDATE trips SET nights = %s WHERE id = %s", (6, 1))
    print("new value:", cursor.rowcount)
    cursor.execute("UPDATE trips SET nights = %s WHERE id = %s", (5, 1))
    cursor.execute("DELETE FROM expenses WHERE id = %s", (33,))
    print("deleted:", cursor.rowcount)
    cursor.execute("DELETE FROM expenses WHERE id = %s", (33,))
    print("deleted again:", cursor.rowcount)
    connection.commit()
```

```bash
uv run python -m journal_db.update_demo
```

Output:

```text
same value: 0
new value: 1
deleted: 1
deleted again: 0
```

For `UPDATE`, `rowcount` counts the rows that **really changed**. Setting `nights` to the value it already has changes nothing, so the count is `0`, even though a row matched the `WHERE`. This is the `Changed` number of lesson 3.03, not `Rows matched`. A `rowcount` of `0` after a `DELETE` or `UPDATE` by `id` is the usual way to find out that nobody had that `id`. The script deleted the ice cream row that the previous script added.

### Several statements: a transaction

Some changes need several statements, and they must succeed or fail together (lesson 3.09). Remember the denormalized `cost` of lesson 3.10: when you add an expense, you also change the cost of the trip. In PyMySQL the pattern is: do all the statements, then `commit()`. If anything fails, `rollback()`.

```python
# file: src/journal_db/transaction_demo.py
from datetime import date
from decimal import Decimal

import pymysql

from .db import connect


def read_cost() -> Decimal:
    with connect() as connection, connection.cursor() as cursor:
        cursor.execute("SELECT cost FROM trips WHERE id = 1")
        row = cursor.fetchone()
        assert row is not None
        return Decimal(row[0])


amount = Decimal("-5.00")
print("cost before:", read_cost())

connection = connect()
try:
    with connection.cursor() as cursor:
        cursor.execute(
            "UPDATE trips SET cost = cost + %s WHERE id = %s", (amount, 1)
        )
        cursor.execute(
            "INSERT INTO expenses "
            "(trip_id, category, description, amount, spent_on) "
            "VALUES (%s, %s, %s, %s, %s)",
            (1, "food", "Refund", amount, date(2024, 3, 18)),
        )
    connection.commit()
except pymysql.MySQLError as error:
    connection.rollback()
    print("rolled back, error", error.args[0])
finally:
    connection.close()

print("cost after:", read_cost())
```

```bash
uv run python -m journal_db.transaction_demo
```

Output:

```text
cost before: 640.00
rolled back, error 3819
cost after: 640.00
```

The `UPDATE` worked, but the `INSERT` broke the `CHECK (amount > 0)` rule of the table. The `except` branch rolled back, so the first statement was undone too, and the cost stayed as it was. Without the `rollback()`, closing the connection would have the same effect here, but with a **long-lived** connection a half-done change could be committed by the next `commit()`. Always roll back explicitly when an error stops a transaction.

You will write this `try`, `commit`, `except`, `rollback` shape many times, so it is better to write it once, as a context manager (lesson 2.09). Replace `db.py` with this version, which keeps `connect()` and adds `transaction()`:

```python
# file: src/journal_db/db.py
from collections.abc import Iterator
from contextlib import contextmanager

import pymysql
from pymysql.connections import Connection
from pymysql.cursors import Cursor

from .config import load_settings

type DbConnection = Connection[Cursor]


def connect() -> DbConnection:
    settings = load_settings()
    return pymysql.connect(
        host=settings.host,
        port=settings.port,
        user=settings.user,
        password=settings.password,
        database=settings.database,
        charset="utf8mb4",
    )


@contextmanager
def transaction(connection: DbConnection) -> Iterator[DbConnection]:
    try:
        yield connection
    except Exception:
        connection.rollback()
        raise
    else:
        connection.commit()
```

Everything inside `with transaction(connection):` is one transaction: it commits when the block ends normally, and rolls back and re-raises the exception when anything fails.

To insert many rows, you do not need a loop with `execute()`. `executemany()` takes the SQL and a list of tuples, and sends the rows in one statement where it can:

```python
# file: src/journal_db/many_demo.py
from datetime import date
from decimal import Decimal

from .db import connect, transaction

rows = [
    (2, "food", "Coffee", Decimal("3.20"), date(2024, 5, 3)),
    (2, "food", "Cake", Decimal("4.80"), date(2024, 5, 3)),
    (2, "transport", "Tram ticket", Decimal("2.10"), date(2024, 5, 4)),
]

with connect() as connection:
    with transaction(connection):
        with connection.cursor() as cursor:
            cursor.executemany(
                "INSERT INTO expenses "
                "(trip_id, category, description, amount, spent_on) "
                "VALUES (%s, %s, %s, %s, %s)",
                rows,
            )
            print(cursor.rowcount)
```

```bash
uv run python -m journal_db.many_demo
```

Output:

```text
3
```

`rowcount` is the total number of rows that were inserted. All three rows are in one transaction, so a bad row would roll back all of them.

### Errors

When MySQL refuses a statement, PyMySQL raises an exception. All of them inherit from `pymysql.MySQLError`, and the useful ones are in the `pymysql.err` module. The exception holds the MySQL error number and message in `error.args`. Try five bad statements, and a few `rowcount` checks:

```python
# file: src/journal_db/errors_demo.py
import pymysql

from .db import connect

attempts = [
    "INSERT INTO expenses (trip_id, category, description, amount, "
    "spent_on) VALUES (999, 'food', 'Pizza', 10, '2024-03-15')",
    "INSERT INTO countries (name, code) VALUES ('Spain', 'PT')",
    "INSERT INTO expenses (trip_id, category, description, amount, "
    "spent_on) VALUES (1, 'food', 'Refund', -5, '2024-03-15')",
    "SELECT * FROM no_such_table",
    "SELEC 1",
    "INSERT INTO countries (name, code) VALUES ('Spain', 'ESP')",
]

with connect() as connection, connection.cursor() as cursor:
    for sql in attempts:
        try:
            cursor.execute(sql)
        except pymysql.MySQLError as error:
            print(type(error).__name__, error.args[0])
```

```bash
uv run python -m journal_db.errors_demo
```

Output:

```text
IntegrityError 1452
IntegrityError 1062
OperationalError 3819
ProgrammingError 1146
ProgrammingError 1064
DataError 1406
```

The classes mean this:

| Class | Typical cause | Example numbers |
|---|---|---|
| `IntegrityError` | a constraint failed: duplicate, foreign key, `NOT NULL` | 1062, 1452, 1451 |
| `DataError` | the value does not fit the column | 1406 (text too long) |
| `ProgrammingError` | a mistake in the SQL: syntax, unknown table or column | 1064, 1146 |
| `OperationalError` | connection and server problems, access denied, deadlock | 1045, 2003, 1213 |

There is a trap in the output. The `CHECK` failure, number `3819`, arrived as an `OperationalError`, not as an `IntegrityError`. PyMySQL chooses the class from a list of error numbers, and every number that is not on the list becomes an `OperationalError`. So do not rely on the class alone for the errors you want to handle. **The error number is the reliable part**: `error.args[0]`. The names of many numbers are in `pymysql.constants.ER`, for example `ER.NO_REFERENCED_ROW_2` for `1452`.

### Your own exceptions

The rest of your program should not know about MySQL error numbers. It should know about the app: "this trip does not exist", "this expense is not allowed". This is the idea of lesson 2.06: the lowest layer catches the database error and raises an exception of the app, with `raise ... from` to keep the cause.

```python
# file: src/journal_db/errors.py
class JournalError(Exception):
    """Base class for the errors of the journal."""


class TripNotFoundError(JournalError):
    def __init__(self, trip_id: int) -> None:
        super().__init__(f"trip {trip_id} does not exist")
        self.trip_id = trip_id


class InvalidExpenseError(JournalError):
    """The database refused an expense (for example, a negative amount)."""
```

### Rows into dataclasses

A tuple or a dictionary is not a good value to pass around. A dataclass (lesson 2.05) has named, typed fields that the type checker knows:

```python
# file: src/journal_db/models.py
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


@dataclass(frozen=True)
class Expense:
    id: int
    trip_id: int
    category: str
    description: str
    amount: Decimal
    spent_on: date
```

`cost` can be `NULL` in the database, so its type is `Decimal | None`.

### A repository module

A **repository** is a module whose functions are the only place where SQL lives. The rest of the program calls `get_trip(...)` and gets a `Trip`, and never sees a cursor. If the table changes, you change one file. Each function takes the connection as its first argument, so the caller decides when to commit (with `transaction()`) and a test can control the connection.

```python
# file: src/journal_db/repository.py
from datetime import date
from decimal import Decimal
from typing import Any

import pymysql
from pymysql.constants import ER
from pymysql.cursors import DictCursor

from .db import DbConnection
from .errors import InvalidExpenseError, TripNotFoundError
from .models import Expense, Trip

CHECK_CONSTRAINT_VIOLATED = 3819

TRIP_SELECT = (
    "SELECT t.id, t.title, c.name AS country, t.start_date, t.nights, "
    "t.cost, t.is_favorite "
    "FROM trips AS t JOIN countries AS c ON c.id = t.country_id "
)


def _trip_from_row(row: dict[str, Any]) -> Trip:
    return Trip(
        id=row["id"],
        title=row["title"],
        country=row["country"],
        start_date=row["start_date"],
        nights=row["nights"],
        cost=row["cost"],
        is_favorite=bool(row["is_favorite"]),
    )


def get_trip(connection: DbConnection, trip_id: int) -> Trip:
    with connection.cursor(DictCursor) as cursor:
        cursor.execute(TRIP_SELECT + "WHERE t.id = %s", (trip_id,))
        row = cursor.fetchone()
    if row is None:
        raise TripNotFoundError(trip_id)
    return _trip_from_row(row)


def list_trips_in_country(
    connection: DbConnection, country: str
) -> list[Trip]:
    with connection.cursor(DictCursor) as cursor:
        cursor.execute(
            TRIP_SELECT + "WHERE c.name = %s ORDER BY t.start_date",
            (country,),
        )
        return [_trip_from_row(row) for row in cursor.fetchall()]


def add_expense(
    connection: DbConnection,
    trip_id: int,
    category: str,
    description: str,
    amount: Decimal,
    spent_on: date,
) -> Expense:
    try:
        with connection.cursor() as cursor:
            cursor.execute(
                "INSERT INTO expenses "
                "(trip_id, category, description, amount, spent_on) "
                "VALUES (%s, %s, %s, %s, %s)",
                (trip_id, category, description, amount, spent_on),
            )
            expense_id = cursor.lastrowid
            cursor.execute(
                "UPDATE trips SET cost = COALESCE(cost, 0) + %s "
                "WHERE id = %s",
                (amount, trip_id),
            )
    except pymysql.MySQLError as error:
        code = error.args[0]
        if code == ER.NO_REFERENCED_ROW_2:
            raise TripNotFoundError(trip_id) from error
        if code == CHECK_CONSTRAINT_VIOLATED:
            raise InvalidExpenseError(
                f"the database refused {category!r} with amount {amount}"
            ) from error
        raise
    return Expense(
        expense_id, trip_id, category, description, amount, spent_on
    )
```

Notes on the code:

- `TRIP_SELECT` is the part of the query that two functions share. The part that depends on the input is always a `%s` parameter.
- `_trip_from_row()` is the one place that knows how a row becomes a `Trip`. It also converts `is_favorite` from `1` / `0` to a real `bool`.
- `get_trip()` raises `TripNotFoundError` when the query finds nothing, so a caller never has to check for `None`.
- `add_expense()` runs two statements and keeps `cost` in step, as lesson 3.10 described. The `except` branch handles the two errors it knows, using the error number (a foreign key failure means the trip does not exist, a `CHECK` failure means the expense is not valid), and re-raises everything else with a plain `raise`. The function does not commit: the caller does, with `transaction()`.
- `CHECK_CONSTRAINT_VIOLATED` is a name for `3819`, which `pymysql.constants.ER` does not have.

See it work:

```python
# file: src/journal_db/app_demo.py
from datetime import date
from decimal import Decimal

from .db import connect, transaction
from .errors import InvalidExpenseError, TripNotFoundError
from .repository import add_expense, get_trip, list_trips_in_country

with connect() as connection:
    with transaction(connection):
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
            with transaction(connection):
                add_expense(
                    connection, trip_id, category, "Test", amount,
                    date(2024, 3, 15),
                )
        except (TripNotFoundError, InvalidExpenseError) as error:
            print(type(error).__name__, error)
    print(get_trip(connection, 1).cost)
```

```bash
uv run python -m journal_db.app_demo
```

Output (the expense `id` is an example):

```text
Expense(id=38, trip_id=1, category='food', description='Gelato', amount=Decimal('6.00'), spent_on=datetime.date(2024, 3, 16))
Trip(id=1, title='Lisbon in March', country='Portugal', start_date=datetime.date(2024, 3, 14), nights=5, cost=Decimal('646.00'), is_favorite=True)
Kraków city break 310.50
Kraków in winter 180.00
TripNotFoundError trip 999 does not exist
InvalidExpenseError the database refused 'food' with amount -5.00
InvalidExpenseError the database refused 'souvenirs' with amount 5.00
646.00
```

The three failures became two kinds of app exceptions, and the trip's cost kept its value from the successful expense.

### A test and type checking

A test for a repository needs a real database, because the SQL is the thing you test. Use the app user, a connection from a fixture, and a **rollback** at the end, so that the test leaves no data behind. Code after `yield` in a fixture runs when the test is over, like the end of a `with` block:

```python
# file: tests/test_repository.py
from collections.abc import Iterator
from datetime import date
from decimal import Decimal

import pytest

from journal_db.db import DbConnection, connect
from journal_db.errors import TripNotFoundError
from journal_db.repository import add_expense, get_trip, list_trips_in_country


@pytest.fixture
def connection() -> Iterator[DbConnection]:
    connection = connect()
    yield connection
    connection.rollback()
    connection.close()


def test_add_expense_raises_the_cost(connection: DbConnection) -> None:
    before = get_trip(connection, 2).cost
    assert before is not None
    add_expense(
        connection, 2, "food", "Gelato", Decimal("6.00"), date(2024, 5, 3)
    )
    assert get_trip(connection, 2).cost == before + Decimal("6.00")


def test_unknown_trip_is_reported(connection: DbConnection) -> None:
    with pytest.raises(TripNotFoundError):
        add_expense(
            connection, 999, "food", "Pizza", Decimal("9"), date(2024, 5, 3)
        )


def test_list_trips_in_country(connection: DbConnection) -> None:
    titles = [t.title for t in list_trips_in_country(connection, "Poland")]
    assert titles == ["Kraków city break", "Kraków in winter"]
```

```bash
uv run pytest -q
```

Output (the time is an example):

```text
...                                                                      [100%]
3 passed in 0.07s
```

These tests expect the data of the Set-up, so run `setup-3-11.sql` before you run them. Lessons 4.13 and 5.07 return to testing with a database.

Run mypy over the whole project, with the strict flag you know from lesson 2.11:

```bash
uv run mypy --strict src tests
```

Output (the number of files depends on which demo files you have):

```text
Success: no issues found in 18 source files
```

This works because of `types-PyMySQL`: it tells mypy that `connection.cursor(DictCursor)` returns a `DictCursor` and that `fetchone()` can return `None`, so mypy makes you handle it. Without the stubs, mypy stops with `error: Library stubs not installed for "pymysql"`.

## 🛠 Try it

Start each exercise from the Set-up of this lesson (run `setup-3-11.sql` again) and the project of this lesson. Put each solution in `src/journal_db/` as the module `ex1.py`, `ex2.py` and so on, and run it with `uv run python -m journal_db.ex1`.

1. Print the titles of the trips that have between 3 and 5 nights (both included), sorted by `id`, with **parameters**, one title per line.
   Expected output: `Lisbon in March`, `Kraków city break`, `Lisbon and Porto`, `Reykjavik getaway`, `Berlin long weekend`.
2. This function is open to SQL injection. Fix it with a parameter. Call it with the input `' OR 'a'='a` and print the number of trips it finds.
   Expected output: `0`. (With the f-string, the same input finds `10`.)

   ```python
   def find_by_title(cursor: Cursor, title: str) -> list[tuple[int, str]]:
       cursor.execute(f"SELECT id, title FROM trips WHERE title = '{title}'")
       return [(row[0], row[1]) for row in cursor.fetchall()]
   ```
3. With a `DictCursor`, print each expense of trip `3` as `category: amount`, sorted by `id`.
   Expected output: `transport: 1200.00`, `lodging: 900.00`, `food: 280.00`, `activities: 100.00`.
4. Use the repository: in one `transaction()`, add an expense of `-1.00` to trip `1` with `add_expense()`. Catch `InvalidExpenseError`, print `refused`, and then print the cost of trip `1` with `get_trip()`.
   Expected output: `refused`, then `640.00`.
5. With `executemany()`, add two expenses to trip `2` in one transaction (any category from the table, any description, amounts `5.00` and `7.50`, any dates) and print `rowcount`. Then count the expenses of trip `2`.
   Expected output: `2`, then `5`.

:::solution
```python
# file: src/journal_db/ex1.py
from .db import connect

with connect() as connection, connection.cursor() as cursor:
    cursor.execute(
        "SELECT title FROM trips WHERE nights BETWEEN %s AND %s ORDER BY id",
        (3, 5),
    )
    for (title,) in cursor.fetchall():
        print(title)
```

```python
# file: src/journal_db/ex2.py
from pymysql.cursors import Cursor

from .db import connect


def find_by_title(cursor: Cursor, title: str) -> list[tuple[int, str]]:
    cursor.execute("SELECT id, title FROM trips WHERE title = %s", (title,))
    return [(row[0], row[1]) for row in cursor.fetchall()]


with connect() as connection, connection.cursor() as cursor:
    print(len(find_by_title(cursor, "' OR 'a'='a")))
```

```python
# file: src/journal_db/ex3.py
from pymysql.cursors import DictCursor

from .db import connect

with connect() as connection, connection.cursor(DictCursor) as cursor:
    cursor.execute(
        "SELECT category, amount FROM expenses WHERE trip_id = %s ORDER BY id",
        (3,),
    )
    for row in cursor.fetchall():
        print(f"{row['category']}: {row['amount']}")
```

```python
# file: src/journal_db/ex4.py
from datetime import date
from decimal import Decimal

from .db import connect, transaction
from .errors import InvalidExpenseError
from .repository import add_expense, get_trip

with connect() as connection:
    try:
        with transaction(connection):
            add_expense(
                connection, 1, "food", "Refund", Decimal("-1.00"),
                date(2024, 3, 18),
            )
    except InvalidExpenseError:
        print("refused")
    print(get_trip(connection, 1).cost)
```

```python
# file: src/journal_db/ex5.py
from datetime import date
from decimal import Decimal

from .db import connect, transaction

rows = [
    (2, "food", "Coffee", Decimal("5.00"), date(2024, 5, 3)),
    (2, "food", "Cake", Decimal("7.50"), date(2024, 5, 3)),
]

with connect() as connection:
    with transaction(connection):
        with connection.cursor() as cursor:
            cursor.executemany(
                "INSERT INTO expenses "
                "(trip_id, category, description, amount, spent_on) "
                "VALUES (%s, %s, %s, %s, %s)",
                rows,
            )
            print(cursor.rowcount)
    with connection.cursor() as cursor:
        cursor.execute("SELECT COUNT(*) FROM expenses WHERE trip_id = 2")
        row = cursor.fetchone()
        print(row[0] if row else 0)
```
:::

## 🧾 Recap

- A program should connect with its own user that has only the privileges it needs (`CREATE USER`, `GRANT`), and read the password from an environment variable, never from the code.
- `pymysql.connect(...)` opens a connection; `with` closes it. A cursor, also in a `with`, sends statements with `execute()` and reads rows with `fetchone()`, `fetchall()` and `fetchmany()`. A `DictCursor` returns dictionaries.
- Pass values as `%s` parameters in a tuple: `execute(sql, (value,))`. Never build SQL from input with f-strings or `%` formatting. That is SQL injection, and parameters stop it by escaping the value.
- Parameters cannot replace names or keywords. Check them against an allow-list before you put them in the SQL.
- PyMySQL does not autocommit: call `commit()`, or `rollback()` when something fails, and use a `transaction()` context manager for several statements. `rowcount` is the number of changed rows, and `lastrowid` is the new id.
- Catch `pymysql.MySQLError`, read the error number in `args[0]`, and raise your own exceptions. Keep the SQL in a repository module that returns dataclasses, and check it with `mypy --strict`.

## ⚠️ Common mistakes

**Putting quotes around the placeholder.** The driver adds the quotes itself:

```python
cursor.execute("SELECT * FROM trips WHERE title = '%s'", ("Cape Town",))
```

You'll see an error like this:

```text
pymysql.err.ProgrammingError: (1064, "You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near 'Cape Town''' at line 1")
```

Write `title = %s`, with no quotes. The text value is quoted for you.

**Passing a single value without a tuple.** `("Cape Town")` is only a string in parentheses, not a tuple:

```python
cursor.execute("SELECT * FROM trips WHERE title = %s", ("Cape Town"))
```

PyMySQL still runs it today, but it warns you that it will stop doing so:

```text
DeprecationWarning: single argument is deprecated and will be removed in the next version.
```

Write `("Cape Town",)`, with the comma.

**Using `?` placeholders.** `?` is the placeholder of the `sqlite3` module, and `:name` belongs to other drivers. PyMySQL uses `%s`:

```python
cursor.execute("SELECT * FROM trips WHERE id = ?", (3,))
```

You'll see an error like this:

```text
pymysql.err.ProgrammingError: not all arguments converted during string formatting
```

Use `%s` for every parameter.

**Forgetting the `cryptography` package.** When the server does not offer TLS (or you pass `ssl_disabled=True`), a user with the default login method cannot log in without it:

```text
RuntimeError: 'cryptography' package is required for sha256_password or caching_sha2_password auth methods
```

Run `uv add cryptography`.

**Using a cursor after its `with` block.** The block closed it:

```python
with connection.cursor() as cursor:
    pass
cursor.execute("SELECT 1")
```

You'll see an error like this:

```text
pymysql.err.ProgrammingError: Cursor closed
```

Do everything you need with the cursor inside the block, and keep the data you want (as a list or a dataclass), not the cursor.

## ❓ Quiz

```quiz
- question: "A search sends the user's text with `execute(sql, (text,))`. The user types `' OR '1'='1`. What happens?"
  options: ["The `WHERE` is always true, so every row is returned", "The driver escapes the quotes, so the input is only text to search for", "MySQL raises a syntax error", "The driver removes the word `OR`"]
  answer: 1
  explanation: "The driver escapes the quotes in the value, so it stays inside the string and is compared as text. The query keeps its structure."
- question: "A script runs `execute()` with an `INSERT`, and then ends without calling `commit()`. What is in the table afterwards?"
  options: ["The new row, because `execute()` saves it", "The new row, but only until the server restarts", "The new row is not there, because the changes are rolled back", "A half-written row"]
  answer: 2
  explanation: "PyMySQL does not autocommit. When the connection closes with no commit, MySQL rolls the transaction back."
- question: "Which part of a query can you NOT pass as a `%s` parameter?"
  options: ["A column name in `ORDER BY`", "A number in a `WHERE`", "A date to compare with", "A text for `LIKE`"]
  answer: 0
  explanation: "Parameters are values. A name would be quoted as text and sort by a constant. Check names against an allow-list and write them into the SQL."
- question: "An `INSERT` breaks a `CHECK` rule, and your code has `except pymysql.err.IntegrityError`. What happens?"
  options: ["It is caught: every constraint is an `IntegrityError`", "It is ignored: the driver rolls back and carries on", "It is not caught: use `ProgrammingError` instead", "It is not caught: it is an `OperationalError`, number `3819`"]
  answer: 3
  explanation: "PyMySQL maps only some error numbers to `IntegrityError`. Unlisted numbers, such as 3819, become `OperationalError`, so test `error.args[0]`."
- question: "Why does `add_expense()` in the repository not call `commit()`?"
  options: ["`commit()` only works in the `mysql` client", "`INSERT` commits by itself", "The caller decides, with `transaction()`, so several calls can be one transaction", "A repository is not allowed to use the connection"]
  answer: 2
  explanation: "If the function committed, the caller could not combine several steps into one transaction. The caller owns the transaction."
```
