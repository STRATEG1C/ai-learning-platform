---
title: Views, functions & triggers
summary: Save queries as views and materialized views, write SQL and PL/pgSQL functions, and use triggers, while knowing what belongs in the database and what in Python.
---

## 🎯 Goal

Until now, every query lived in your own code, and every rule was a constraint on a table. PostgreSQL can also keep **queries** (views), **small programs** (functions) and **automatic reactions** (triggers) inside the database. Used well, they remove repeated work and protect the data. Used too much, they hide behaviour that nobody expects.

In this lesson you will learn:

- save a query as a view, and store its result with a materialized view
- write a function in plain SQL and in PL/pgSQL, and call it in a query
- write a trigger that sets `updated_at` and keeps a total in sync
- decide what belongs in the database and what in your Python code

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-postgres`). Save the file below as `setup-10-09.sql`. It is the travel journal of lesson 10.01, the same tables and rows. This lesson adds views, functions and triggers step by step, so the Set-up is also how you start again.

```sql
-- file: setup-10-09.sql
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

Run it, and open the client, as in lesson 10.01:

```bash
docker exec -i journey-postgres psql -U postgres -d travel_journal -q -v ON_ERROR_STOP=1 < setup-10-09.sql
docker exec -it journey-postgres psql -U postgres -d travel_journal
```

### Views

In lesson 3.07 you wrote a query that joins the trips with their expenses and adds them up. You will need it again and again: in a report, in the app, in a check. Copying a long query into many places is how mistakes spread. A **view** is a **saved query with a name**. You use it like a table:

```sql
CREATE VIEW trip_totals AS
SELECT t.id AS trip_id,
       t.title,
       count(e.id) AS expenses,
       sum(e.amount) AS total
FROM trips AS t
LEFT JOIN expenses AS e ON e.trip_id = t.id
GROUP BY t.id, t.title;
```

Output:

```text
CREATE VIEW
```

`CREATE VIEW` runs nothing. It only saves the query under the name `trip_totals`. (`GROUP BY t.id, t.title` is allowed with `t.title` because `id` is the primary key, lesson 3.05.) Now ask the view as if it were a table:

```sql
SELECT * FROM trip_totals
ORDER BY trip_id;
```

Output:

```text
 trip_id |        title        | expenses |  total
---------+---------------------+----------+---------
       1 | Lisbon in March     |        4 |  640.00
       2 | Kraków city break   |        3 |  310.50
       3 | São Paulo and Rio   |        4 | 2480.00
       4 | Lisbon and Porto    |        3 |  520.75
       5 | Tokyo and Osaka     |        4 | 3150.00
       6 | Kraków in winter    |        3 |  180.00
       7 | Reykjavik getaway   |        3 | 1290.40
       8 | Berlin long weekend |        3 |  395.00
       9 | Kyoto in June       |        0 |
      10 | Cape Town           |        4 | 2210.00
(10 rows)
```

Trip `9` has no expenses: `expenses` is `0`, and `total` is empty (`NULL`), because `sum` of no rows is `NULL`. A view is a normal source in `FROM`, so you can filter it, sort it, and join it with other tables:

```sql
SELECT v.title, c.name AS country, v.total
FROM trip_totals AS v
JOIN trips AS t ON t.id = v.trip_id
JOIN countries AS c ON c.id = t.country_id
WHERE v.total > 1000
ORDER BY v.total DESC;
```

Output:

```text
       title       |   country    |  total
-------------------+--------------+---------
 Tokyo and Osaka   | Japan        | 3150.00
 São Paulo and Rio | Brazil       | 2480.00
 Cape Town         | South Africa | 2210.00
 Reykjavik getaway | Iceland      | 1290.40
(4 rows)
```

The most important fact about a view: **it stores no data.** Every time you use it, PostgreSQL runs the saved query on the current tables, so it is always up to date. Add an expense to trip `6` inside a transaction (lesson 10.08), and the view changes at once:

```sql
BEGIN;
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (6, 'food', 'Dinner', 15.00, '2025-01-10');
SELECT trip_id, expenses, total FROM trip_totals WHERE trip_id = 6;
ROLLBACK;
SELECT trip_id, expenses, total FROM trip_totals WHERE trip_id = 6;
```

Output:

```text
BEGIN
INSERT 0 1
 trip_id | expenses | total
---------+----------+--------
       6 |        4 | 195.00
(1 row)
ROLLBACK
 trip_id | expenses | total
---------+----------+--------
       6 |        3 | 180.00
(1 row)
```

`\dv` lists the views of the database, as `\dt` lists the tables:

```sql
\dv
```

Output:

```text
             List of views
 Schema |    Name     | Type |  Owner
--------+-------------+------+----------
 public | trip_totals | view | postgres
(1 row)
```

**Changing a view.** `CREATE OR REPLACE VIEW` replaces the query and keeps the name, so what uses the view keeps working. The new query must return the same columns, with the same names and types, **in the same order**. You may add new columns at the end:

```sql
CREATE OR REPLACE VIEW trip_totals AS
SELECT t.id AS trip_id,
       t.title,
       count(e.id) AS expenses,
       sum(e.amount) AS total,
       round(avg(e.amount), 2) AS average
FROM trips AS t
LEFT JOIN expenses AS e ON e.trip_id = t.id
GROUP BY t.id, t.title;
```

Output:

```text
CREATE VIEW
```

To remove a view, use `DROP VIEW name;`.

When do views help?

- **One place for a complex query.** The join, the filter and the `GROUP BY` are written once. A fix in the view fixes every report.
- **A simpler shape for an app or a report.** A person who writes `SELECT * FROM trip_totals` does not need to know the tables.
- **Hiding columns.** A view with only some columns of a table (no `notes`, no `cost`) is a way to show part of the data to a report or a user. (Giving the right to read a view and not the table is part of roles, which this course does not cover.)

A view is not faster than its query: it **is** the query. When the saved query is slow, the view is slow.

:::note
MySQL has views too (`CREATE VIEW`, `CREATE OR REPLACE VIEW`), with almost the same syntax.
:::

### Materialized views

Some queries are slow, and the result is needed often: the yearly totals of ten million expenses, for a dashboard that opens every minute. A **materialized view** is a view that **stores its result**, like a table that PostgreSQL fills from a query. Reading it is as fast as reading a table, and it does not run the query. The price: the data is as old as the last refresh.

```sql
CREATE MATERIALIZED VIEW country_totals AS
SELECT c.name AS country,
       count(DISTINCT t.id) AS trips,
       sum(e.amount) AS total
FROM countries AS c
JOIN trips AS t ON t.country_id = c.id
LEFT JOIN expenses AS e ON e.trip_id = t.id
GROUP BY c.name;
```

Output:

```text
SELECT 7
```

```sql
SELECT * FROM country_totals
ORDER BY total DESC NULLS LAST, country;
```

Output:

```text
   country    | trips |  total
--------------+-------+---------
 Japan        |     2 | 3150.00
 Brazil       |     1 | 2480.00
 South Africa |     1 | 2210.00
 Iceland      |     1 | 1290.40
 Portugal     |     2 | 1160.75
 Poland       |     2 |  490.50
 Germany      |     1 |  395.00
(7 rows)
```

Now change the data (again inside a transaction, so that nothing stays), look at the materialized view, and refresh it:

```sql
BEGIN;
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (6, 'food', 'Dinner', 15.00, '2025-01-10');
SELECT total FROM country_totals WHERE country = 'Poland';
REFRESH MATERIALIZED VIEW country_totals;
SELECT total FROM country_totals WHERE country = 'Poland';
ROLLBACK;
```

Output:

```text
BEGIN
INSERT 0 1
 total
--------
 490.50
(1 row)
REFRESH MATERIALIZED VIEW
 total
--------
 505.50
(1 row)
ROLLBACK
```

The first answer is the old total of Poland, `490.50` (trips 2 and 6): the new expense of `15.00` is not in it, because the stored result did not change. After `REFRESH MATERIALIZED VIEW`, PostgreSQL runs the query again and the new total, `505.50`, appears. (The `ROLLBACK` undid the new expense, and the refresh too: the data of a materialized view is part of the transaction.)

A plain `REFRESH` locks the materialized view: nobody can read it while it works. If your app reads it all the time, create a **unique index** on it, and use `REFRESH MATERIALIZED VIEW CONCURRENTLY name`. It builds the new result beside the old one and swaps them, so readers don't wait:

```sql
CREATE UNIQUE INDEX uq_country_totals_country
  ON country_totals (country);
REFRESH MATERIALIZED VIEW CONCURRENTLY country_totals;
```

Output:

```text
CREATE INDEX
REFRESH MATERIALIZED VIEW
```

Who refreshes it? **You do**, on a schedule (a job that runs every night or every few minutes), or after a big import. PostgreSQL never does it by itself. So choose a materialized view only when the query is slow, the result is read often, and some minutes or hours of delay don't matter.

### Functions in SQL

A **function** is a named piece of code that takes values and returns a value. You have used built-in ones: `lower()`, `count()`, `generate_series()`. You can write your own. The simplest kind is a function whose body is one SQL query. This one returns the total of a trip:

```sql
CREATE FUNCTION trip_total(p_trip_id INTEGER)
RETURNS NUMERIC
LANGUAGE sql
STABLE
AS $$
  SELECT coalesce(sum(amount), 0)
  FROM expenses
  WHERE trip_id = p_trip_id;
$$;
```

Output:

```text
CREATE FUNCTION
```

The parts:

- `trip_total(p_trip_id INTEGER)` is the name and the **parameters**, each with a type. The prefix `p_` is a habit that keeps a parameter from being confused with a column of the same name.
- `RETURNS NUMERIC` is the type of the result.
- `LANGUAGE sql` says that the body is plain SQL. The result is the first row of the last query.
- `STABLE` promises the planner that the function only reads data, and gives the same result inside one statement. (`IMMUTABLE` is for functions that depend on their arguments only, like `lower`. Without a word, a function is `VOLATILE`: it may change data, and the planner can't assume anything.)
- `AS $$ ... $$` holds the body. The body is a **string**, and `$$` is a way to write a string that contains quotes and semicolons without escaping them (`'` would force you to double every quote inside). Everything between the two `$$` is the body.

Call a function in a `SELECT`, like any other function:

```sql
SELECT trip_total(1) AS total;
```

Output:

```text
 total
--------
 640.00
(1 row)
```

```sql
SELECT id, title, trip_total(id) AS total
FROM trips
WHERE id <= 3
ORDER BY id;
```

Output:

```text
 id |       title       |  total
----+-------------------+---------
  1 | Lisbon in March   |  640.00
  2 | Kraków city break |  310.50
  3 | São Paulo and Rio | 2480.00
(3 rows)
```

`CREATE OR REPLACE FUNCTION` changes the body of a function that exists, and `DROP FUNCTION name(types)` removes it. (Overloading is allowed: the same name with other parameter types is another function. That is why `DROP` needs the types.)

### Functions in PL/pgSQL

SQL alone can't make decisions or stop with an error. **PL/pgSQL** is PostgreSQL's own programming language: it adds variables, `IF`, loops, and `RAISE`. A function body in PL/pgSQL has a fixed shape: an optional `DECLARE` section for variables, then the code between `BEGIN` and `END`. (This `BEGIN` has nothing to do with the `BEGIN` of a transaction.)

This function adds an expense to a trip and returns its id. It checks the trip first, and gives a clear message when it does not exist:

```sql
CREATE FUNCTION add_expense(
  p_trip_id INTEGER,
  p_category TEXT,
  p_description TEXT,
  p_amount NUMERIC
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_id INTEGER;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM trips WHERE id = p_trip_id) THEN
    RAISE EXCEPTION 'trip % does not exist', p_trip_id;
  END IF;

  INSERT INTO expenses (trip_id, category, description, amount, spent_on)
  VALUES (p_trip_id, p_category, p_description, p_amount, CURRENT_DATE)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;
```

Output:

```text
CREATE FUNCTION
```

Read it from the top:

- `DECLARE v_id INTEGER;` makes a variable. Assign with `:=`, or with `INTO` (as here: `RETURNING id INTO v_id` puts the new id in the variable).
- `IF ... THEN ... END IF;` is the condition. Every statement ends with `;`, and `END IF;` too. (There are `ELSIF` and `ELSE`.)
- `RAISE EXCEPTION 'message'` stops the function with an error, and **aborts the transaction** (lesson 10.08). Each `%` in the text is replaced by the next value.
- `RETURN` gives back the result.

Call it. The first call is inside a transaction, so nothing stays:

```sql
BEGIN;
SELECT add_expense(6, 'food', 'Dinner', 15.00) AS new_id;
SELECT trip_total(6) AS total;
ROLLBACK;
```

Output (the id is an example, because it depends on what you did before):

```text
BEGIN
 new_id
--------
     34
(1 row)
 total
--------
 195.00
(1 row)
ROLLBACK
```

Now a trip that does not exist:

```sql
SELECT add_expense(99, 'food', 'Dinner', 15.00);
```

You'll see an error like this:

```text
ERROR:  trip 99 does not exist
CONTEXT:  PL/pgSQL function add_expense(integer,text,text,numeric) line 6 at RAISE
```

`CONTEXT` tells which function and which line raised the error: useful when a function calls another one. Everything else is the normal rules: the `CHECK` and the foreign keys of the table still apply to the `INSERT` inside the function.

:::note
PostgreSQL has also **procedures**, created with `CREATE PROCEDURE` and run with `CALL`. The difference from a function is that a procedure returns no value and can run `COMMIT` inside. MySQL has stored procedures and functions too, with another syntax (and `DELIMITER` to write them in the client).
:::

### Triggers: code that runs by itself

A **trigger** runs a function **automatically** when a row is inserted, updated or deleted. You write two things: a **trigger function** that returns the special type `trigger`, and a `CREATE TRIGGER` that connects it to a table and an event. Inside the function, two row variables are ready: `NEW` is the row **after** the change (in `INSERT` and `UPDATE`), and `OLD` is the row **before** it (in `UPDATE` and `DELETE`).

The first example: an `updated_at` column that sets itself. Applications forget to set it; the database never will. Add the two time columns:

```sql
ALTER TABLE trips
  ADD COLUMN created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
```

Output:

```text
ALTER TABLE
```

Now the trigger function, and the trigger:

```sql
CREATE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_trips_updated_at
BEFORE UPDATE ON trips
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
```

Output:

```text
CREATE FUNCTION
CREATE TRIGGER
```

Read the `CREATE TRIGGER`:

- `BEFORE UPDATE ON trips` is the **event**. `BEFORE` means that the function runs **before** the row is written, so it can still change `NEW`. An `AFTER` trigger runs when the row is already saved.
- `FOR EACH ROW` runs the function once for every row that the statement changes. (The other choice, `FOR EACH STATEMENT`, runs it once per statement.)
- `EXECUTE FUNCTION set_updated_at()` is the function to call.

In a `BEFORE` trigger, **the returned row is the row that gets written**. The function changes `NEW.updated_at` and returns `NEW`. Try it:

```sql
UPDATE trips SET notes = 'Warm week' WHERE id = 1;

SELECT id, updated_at > created_at AS touched
FROM trips
WHERE id IN (1, 2)
ORDER BY id;
```

Output:

```text
UPDATE 1
 id | touched
----+---------
  1 | t
  2 | f
(2 rows)
```

Trip `1` was updated, and its `updated_at` moved forward. Trip `2` was not touched. The application wrote nothing about the time: the database did it for every `UPDATE`, from every program.

The second example is bigger. In lesson 3.10 you decided to keep the `cost` of a trip in the table (a **denormalized** value), although it can be computed from the expenses. The price of this choice is that the two numbers must always agree. A trigger can promise that. It runs **after** any change of `expenses`, and recomputes the cost of the trip, or of both trips when an expense moves from one trip to another:

```sql
CREATE FUNCTION refresh_trip_cost(p_trip_id INTEGER)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  -- Lock the trip first, so two sessions can't mix their sums.
  PERFORM 1 FROM trips WHERE id = p_trip_id FOR UPDATE;

  UPDATE trips
  SET cost = (SELECT sum(amount)
              FROM expenses
              WHERE trip_id = p_trip_id)
  WHERE id = p_trip_id;
END;
$$;

CREATE FUNCTION expenses_changed()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    PERFORM refresh_trip_cost(OLD.trip_id);
  END IF;
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    PERFORM refresh_trip_cost(NEW.trip_id);
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_expenses_cost
AFTER INSERT OR UPDATE OR DELETE ON expenses
FOR EACH ROW
EXECUTE FUNCTION expenses_changed();
```

Output:

```text
CREATE FUNCTION
CREATE FUNCTION
CREATE TRIGGER
```

Some new words:

- `TG_OP` is a variable that every trigger function has: the operation, as text (`'INSERT'`, `'UPDATE'` or `'DELETE'`). One function serves three events.
- `PERFORM` runs a query and **throws the result away**. In PL/pgSQL, a plain `SELECT` is an error, unless its result goes somewhere (`INTO`).
- The function ends with `RETURN NULL`. For an `AFTER` trigger the return value is ignored, and `NULL` is the convention.
- `PERFORM 1 FROM trips WHERE id = ... FOR UPDATE` takes the row lock of lesson 10.08 before the sum is computed. Without it, two sessions that add expenses to one trip at the same moment could each compute a sum that does not include the other's expense, and the last one to write would win.
- The `UPDATE trips` inside fires the first trigger too: `updated_at` moves whenever the cost changes.

Test it. Trip `9` (Kyoto in June) has no cost yet. Add an expense:

```sql
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (9, 'transport', 'Train to Kyoto', 120.00, '2025-06-05');

SELECT id, cost FROM trips WHERE id = 9;
```

Output:

```text
INSERT 0 1
 id |  cost
----+--------
  9 | 120.00
(1 row)
```

The cost went from `NULL` to `120.00`. Add a second expense, and change its amount:

```sql
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (9, 'lodging', 'Ryokan', 300.00, '2025-06-05');

SELECT id, cost FROM trips WHERE id = 9;
```

Output:

```text
INSERT 0 1
 id |  cost
----+--------
  9 | 420.00
(1 row)
```

```sql
UPDATE expenses SET amount = 350.00 WHERE description = 'Ryokan';

SELECT id, cost FROM trips WHERE id = 9;
```

Output:

```text
UPDATE 1
 id |  cost
----+--------
  9 | 470.00
(1 row)
```

Move the train ticket to trip `8`. Both trips must change: trip `9` loses `120.00`, trip `8` gets it:

```sql
UPDATE expenses SET trip_id = 8 WHERE description = 'Train to Kyoto';

SELECT id, cost FROM trips WHERE id IN (8, 9) ORDER BY id;
```

Output:

```text
UPDATE 1
 id |  cost
----+--------
  8 | 515.00
  9 | 350.00
(2 rows)
```

Last, the delete. When the last expense of trip `9` goes, its sum is `NULL` again, and so is its cost: "no cost yet", as in the Set-up:

```sql
DELETE FROM expenses WHERE description = 'Ryokan';
DELETE FROM expenses WHERE description = 'Train to Kyoto';

SELECT id, cost FROM trips WHERE id IN (8, 9) ORDER BY id;
```

Output:

```text
DELETE 1
DELETE 1
 id |  cost
----+--------
  8 | 395.00
  9 |
(2 rows)
```

Both trips are back where they started. You can list the triggers of the database from the system catalog (the `NOT tgisinternal` hides the triggers that PostgreSQL makes for foreign keys):

```sql
SELECT tgrelid::regclass AS table_name, tgname AS trigger_name
FROM pg_trigger
WHERE NOT tgisinternal
ORDER BY trigger_name;
```

Output:

```text
 table_name |     trigger_name
------------+----------------------
 expenses   | trg_expenses_cost
 trips      | trg_trips_updated_at
(2 rows)
```

A trigger is removed with `DROP TRIGGER name ON table;`.

### The cost of logic in the database

Triggers and functions are powerful, and this is exactly the problem. Think about what the `expenses` trigger does: a programmer who writes `INSERT INTO expenses ...` in Python **sees nothing** about the change of `trips.cost`. Later, when a test fails, or a price is wrong, nobody looks at the database for the reason. The costs are real:

- **Hidden behaviour.** The code that runs is not in the code that you read. Triggers can fire other triggers.
- **Harder to test and to debug.** There is no debugger in your editor, no `mypy`, no unit test with a fake.
- **Harder to version.** Functions and triggers are part of the schema. They need **migrations** (lesson 3.13) like tables, and the code is spread between the repository and the live database.
- **Harder to change the database.** A function written in PL/pgSQL does not move to another database.
- **Load on the server.** Work in a trigger runs inside every write, and it can slow down the whole table.

So where is the line? The rule of thumb that this course follows:

- **Rules about the integrity of the data can live in the database**: constraints first, and triggers when a constraint can't say it (`updated_at`, a total that must agree with its parts, a copy of every change into a history table). They must be small, and they must be the same for every program that writes.
- **Business logic lives in Python**: prices, discounts, who can do what, what to send to whom. It is tested, typed, versioned with the app, and it can change without touching the database.
- **Views** are a safe and cheap way to share a query. **Materialized views** are for speed, and need a refresh job.

### Putting it together: a check with a view

The lesson used all three tools on one problem. The view `trip_totals` computes the total of every trip, and the trigger keeps the stored `cost` equal to it. A last check, written with the view: is the stored cost equal to what the view computes? The trigger says yes, so the query should return no rows:

```sql
SELECT t.id, t.cost, v.total
FROM trips AS t
JOIN trip_totals AS v ON v.trip_id = t.id
WHERE t.cost IS DISTINCT FROM v.total;
```

Output:

```text
 id | cost | total
----+------+-------
(0 rows)
```

`IS DISTINCT FROM` is a comparison that treats `NULL` as a value (lesson 3.04): two `NULL`s are equal, so trip `9` is fine. If somebody changes the cost by hand, or a bulk load skips the trigger, the query finds the trip. Put a query like this in a test.

## 🛠 Try it

Start from the Set-up of this lesson (`setup-10-09.sql`). Every exercise is independent.

1. Create a view `long_trips` with the `title` and `nights` of the trips of 7 nights or more. Show its rows, sorted by `nights` (the highest first) and then by `title`.
   Expected output: 4 rows: `Tokyo and Osaka` (12), `São Paulo and Rio` (10), `Cape Town` (9), `Kyoto in June` (7).
2. Write a PL/pgSQL function `nights_label(p_nights INTEGER)` that returns the text `short` for fewer than 4 nights, `medium` for 4 to 7, and `long` for more (use `IF`, `ELSIF` and `ELSE`). Show the title and the label of the trips `1`, `3` and `7`.
   Expected output: `Lisbon in March` is `medium`, `São Paulo and Rio` is `long`, `Reykjavik getaway` is `medium`.
3. Create a materialized view `trips_per_country` with the country name and its number of trips. Insert a trip for Norway (`country_id` `8`), look at the view, refresh it, and look again.
   Expected output: before the refresh, `Norway` is not in the view. After the refresh, it has `1` trip.
4. Write a `BEFORE INSERT OR UPDATE` trigger on `trips` that removes the spaces around the `title` (use `btrim`). Insert a trip `'  Oslo weekend  '` for Norway, and show its title between `[` and `]` (use `'[' || title || ']'`).
   Expected output: `[Oslo weekend]`.

:::solution
```sql
-- 1.
CREATE VIEW long_trips AS
SELECT title, nights
FROM trips
WHERE nights >= 7;

SELECT * FROM long_trips
ORDER BY nights DESC, title;

-- 2.
CREATE FUNCTION nights_label(p_nights INTEGER)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
BEGIN
  IF p_nights < 4 THEN
    RETURN 'short';
  ELSIF p_nights <= 7 THEN
    RETURN 'medium';
  ELSE
    RETURN 'long';
  END IF;
END;
$$;

SELECT title, nights_label(nights) AS label
FROM trips
WHERE id IN (1, 3, 7)
ORDER BY id;

-- 3.
CREATE MATERIALIZED VIEW trips_per_country AS
SELECT c.name AS country, count(*) AS trips
FROM countries AS c
JOIN trips AS t ON t.country_id = c.id
GROUP BY c.name;

INSERT INTO trips (title, country_id, start_date)
VALUES ('Bergen', 8, '2025-10-01');

SELECT * FROM trips_per_country
WHERE country = 'Norway';

REFRESH MATERIALIZED VIEW trips_per_country;

SELECT * FROM trips_per_country
WHERE country = 'Norway';

-- 4.
CREATE FUNCTION trim_title()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.title := btrim(NEW.title);
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_trips_trim_title
BEFORE INSERT OR UPDATE ON trips
FOR EACH ROW
EXECUTE FUNCTION trim_title();

INSERT INTO trips (title, country_id, start_date)
VALUES ('  Oslo weekend  ', 8, '2025-11-07');

SELECT '[' || title || ']' AS title
FROM trips
WHERE country_id = 8;
```
:::

## 🧾 Recap

- A view (`CREATE VIEW name AS SELECT ...`) is a saved query that acts like a table and stores no data. `CREATE OR REPLACE VIEW` changes it (same columns first, new ones at the end).
- A materialized view stores the result and is fast to read, but stale until `REFRESH MATERIALIZED VIEW`. `CONCURRENTLY`, with a unique index, lets readers continue.
- `CREATE FUNCTION ... LANGUAGE sql` wraps a query, and `LANGUAGE plpgsql` adds `DECLARE`, `IF` and `RAISE EXCEPTION`. The body is quoted with `$$`. You call a function in a `SELECT`.
- A trigger function returns `trigger` and uses `NEW` and `OLD`. `CREATE TRIGGER ... BEFORE UPDATE ... FOR EACH ROW` can change `NEW` (an `updated_at` that sets itself). An `AFTER INSERT OR UPDATE OR DELETE` trigger can keep `trips.cost` equal to the sum of its expenses.
- Logic in the database is hidden, hard to test and needs migrations. Keep integrity rules there, and business logic in Python.
- MySQL has views, stored procedures and triggers too, with different syntax.

## ⚠️ Common mistakes

**Trying to update a view that has `GROUP BY`.** A view of a single table can be updated, but PostgreSQL can't know which rows an aggregate view comes from:

```sql
UPDATE trip_totals SET total = 0 WHERE trip_id = 1;
```

You'll see an error like this:

```text
ERROR:  cannot update view "trip_totals"
DETAIL:  Views containing GROUP BY are not automatically updatable.
HINT:  To enable updating the view, provide an INSTEAD OF UPDATE trigger or an unconditional ON UPDATE DO INSTEAD rule.
```

Change the real tables, not the view.

**Removing a column when you replace a view.** `CREATE OR REPLACE VIEW` can't drop or reorder the columns of the old view:

```sql
CREATE OR REPLACE VIEW trip_totals AS
SELECT t.id AS trip_id, t.title
FROM trips AS t;
```

You'll see an error like this:

```text
ERROR:  cannot drop columns from view
```

Make a view with a new name, or `DROP VIEW` the old one first (and everything that uses it).

**Forgetting to return the row in a `BEFORE` trigger.** A `BEFORE ROW` trigger that returns `NULL` tells PostgreSQL to skip the row. There is no error, only a silent no-op:

```sql
CREATE FUNCTION forgot_new()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.notes := 'Edited';
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_trips_forgot
BEFORE UPDATE ON trips
FOR EACH ROW
EXECUTE FUNCTION forgot_new();

UPDATE trips SET cost = 1.00 WHERE id = 1;
```

Output (the `UPDATE` finds the row, but changes nothing):

```text
CREATE FUNCTION
CREATE TRIGGER
UPDATE 0
```

Return `NEW` in a `BEFORE` trigger that changes or allows the row. Remove the broken trigger with `DROP TRIGGER trg_trips_forgot ON trips;`.

## ❓ Quiz

```quiz
- question: "A view `trip_totals` exists. A new expense is inserted. What does `SELECT * FROM trip_totals` show?"
  options: ["The totals from when the view was created", "The totals that include the new expense", "The totals from the last `REFRESH`", "An error, until the view is replaced"]
  answer: 1
  explanation: "A view stores no data. It runs its saved query on the current tables every time, so the new expense is included."
- question: "When is a materialized view a good choice?"
  options: ["When the data must be exact to the second", "When you want to update the rows through the view", "When the query is slow, read often, and a small delay is fine", "When the table has only a few rows"]
  answer: 2
  explanation: "A materialized view trades fresh data for speed: it stores the result and changes only when you refresh it."
- question: "Why is the body of a function written between `$$` and `$$`?"
  options: ["It lets the body contain quotes and semicolons without escaping", "It makes the function run faster", "It marks the function as a trigger", "It is required only for SQL functions"]
  answer: 0
  explanation: "The body is a string. Dollar quoting avoids doubling every single quote inside the code."
- question: "A `BEFORE UPDATE ... FOR EACH ROW` trigger function ends with `RETURN NULL`. What happens to the `UPDATE` of a row?"
  options: ["The row is updated normally", "PostgreSQL raises an error", "The row is deleted", "The row is skipped and not updated"]
  answer: 3
  explanation: "In a `BEFORE` row trigger, the returned row is the one that is written. `NULL` means \"do nothing for this row\". Return `NEW` to keep the change."
- question: "Which rule of thumb does this course follow for logic in the database?"
  options: ["Put all business logic in triggers", "Keep integrity rules in the database, and business logic in Python", "Never use constraints, only triggers", "Use triggers only to send emails"]
  answer: 1
  explanation: "Integrity rules (constraints, small triggers) must hold for every program. Business logic is easier to test, read and change in Python."
```
