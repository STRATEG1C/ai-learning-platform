---
title: Writing & reading data the PostgreSQL way
summary: Get new ids back with RETURNING, avoid the identity sequence trap, write upserts, and handle case-sensitive text, casts, dates, NULL order and FILTER.
---

## 🎯 Goal

You know INSERT, SELECT, UPDATE and DELETE from lesson 3.03, and `WHERE`, `ORDER BY` and aggregates from lessons 3.04 and 3.05. They work the same in PostgreSQL, but a few everyday things are different, and some are better. This lesson covers the ones you will meet in every project.

In this lesson you will learn:

- get the rows you changed back with `RETURNING`
- understand sequences and avoid the duplicate key trap
- insert or update in one statement with `ON CONFLICT`
- compare, join and cast text, numbers and dates the PostgreSQL way
- control where `NULL` sorts and count with a condition using `FILTER`

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-postgres`). Save the file below as `setup-10-02.sql`. It is the same Set-up as in lesson 10.01: the five tables of the travel journal on PostgreSQL, with the same rows. It never writes an id: PostgreSQL numbers the rows 1, 2, 3, … in the order of the `INSERT`, which gives the same ids as in MySQL.

```sql
-- file: setup-10-02.sql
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
docker exec -i journey-postgres psql -U postgres -d travel_journal -q -v ON_ERROR_STOP=1 < setup-10-02.sql
docker exec -it journey-postgres psql -U postgres -d travel_journal
```

Some blocks in this lesson add a row and use its id. The ids shown assume that you run the blocks in order, from a fresh Set-up. If your numbers differ, use your own.

### RETURNING: get the row back

In MySQL, you inserted a row and then asked `SELECT LAST_INSERT_ID()` (lesson 3.03). PostgreSQL has no such function. Instead, `INSERT`, `UPDATE` and `DELETE` can end with `RETURNING`, followed by the columns you want back, and the statement returns them as a result:

```sql
INSERT INTO countries (name, code)
VALUES ('Spain', 'ES')
RETURNING id;
```

Output:

```text
 id
----
  9
(1 row)
INSERT 0 1
```

`INSERT 0 1` is the command tag. The `1` is the number of rows inserted. The `0` is an old leftover that is always `0` now.

`RETURNING` is better than `LAST_INSERT_ID()` in two ways. It works for **many rows**: after a multi-row `INSERT`, MySQL gave only the id of the first row, and PostgreSQL returns every row. And it returns any column, not only the id:

```sql
INSERT INTO cities (name, country_id)
VALUES ('Madrid', 9), ('Seville', 9)
RETURNING id, name;
```

Output:

```text
 id |  name
----+---------
 12 | Madrid
 13 | Seville
(2 rows)
INSERT 0 2
```

It does the same for `UPDATE` and `DELETE`: you get the rows **after** the update, or the rows that were deleted. Add a trip for Spain and see the defaults that PostgreSQL filled in:

```sql
INSERT INTO trips (title, country_id, start_date, nights)
VALUES ('Madrid weekend', 9, '2026-03-06', 3)
RETURNING id, title, cost, is_favorite;
```

Output:

```text
 id |     title      | cost | is_favorite
----+----------------+------+-------------
 11 | Madrid weekend |      | f
(1 row)
INSERT 0 1
```

Update it, and read the new values without a second query:

```sql
UPDATE trips
SET cost = 420.00, is_favorite = true
WHERE id = 11
RETURNING id, cost, is_favorite;
```

Output:

```text
 id |  cost  | is_favorite
----+--------+-------------
 11 | 420.00 | t
(1 row)
UPDATE 1
```

Delete it. The expenses of a trip go with it (`ON DELETE CASCADE`, lesson 3.06), and you see what was removed. Then clean up the country and its cities:

```sql
DELETE FROM trips
WHERE id = 11
RETURNING id, title;
```

Output:

```text
 id |     title
----+----------------
 11 | Madrid weekend
(1 row)
DELETE 1
```

```sql
DELETE FROM cities WHERE country_id = 9;
DELETE FROM countries WHERE id = 9;
```

Output:

```text
DELETE 2
DELETE 1
```

`RETURNING *` gives all columns. In Python code (lesson 10.11), `RETURNING id` is the normal way to learn the id of a new row.

### Identity columns and sequences

Where does the number come from? An identity column owns a **sequence**: a small counter object in the database. Every time a row needs an id, PostgreSQL asks the sequence for its next value, and the sequence never gives the same value twice. The sequence is separate from the table, so a value that was used is gone, even when the insert fails or is rolled back. That is why ids can have gaps. (MySQL's `AUTO_INCREMENT` behaves in the same way.)

You can find the sequence of a column:

```sql
SELECT pg_get_serial_sequence('countries', 'id');
```

Output:

```text
 pg_get_serial_sequence
-------------------------
 public.countries_id_seq
(1 row)
```

The Set-up never gives ids, so every sequence is in step with its table. The trap appears when rows come in **with** their ids: from a backup, a CSV file or another database. The sequence doesn't know about them. Try it on a scratch table. A column that is `GENERATED ALWAYS` needs `OVERRIDING SYSTEM VALUE` to accept your ids (lesson 10.01):

```sql
CREATE TABLE wishlist (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  place VARCHAR(100) NOT NULL
);

INSERT INTO wishlist (id, place)
OVERRIDING SYSTEM VALUE
VALUES (1, 'Lisbon'), (2, 'Kyoto');
```

Output:

```text
CREATE TABLE
INSERT 0 2
```

Now insert a row without an id:

```sql
INSERT INTO wishlist (place) VALUES ('Tokyo');
```

You'll see an error like this:

```text
ERROR:  duplicate key value violates unique constraint "wishlist_pkey"
DETAIL:  Key (id)=(1) already exists.
```

The first two rows have the ids 1 and 2, but the sequence is still at the beginning. The new row gets `1` from the sequence, and that id exists. The fix is to move the sequence to the largest id with `setval`:

```sql
SELECT setval(pg_get_serial_sequence('wishlist', 'id'),
              (SELECT max(id) FROM wishlist));
```

Output:

```text
 setval
--------
      2
(1 row)
```

Now the next insert works:

```sql
INSERT INTO wishlist (place) VALUES ('Tokyo') RETURNING id, place;
```

Output:

```text
 id | place
----+-------
  3 | Tokyo
(1 row)
INSERT 0 1
```

Clean up the scratch table:

```sql
DROP TABLE wishlist;
```

:::tip
When you load data with ids, run `setval` for each sequence at the end of the load, as in the example. When you can, don't give ids at all and let the database number the rows. Another way is `GENERATED BY DEFAULT AS IDENTITY`, which accepts your ids without `OVERRIDING SYSTEM VALUE`, but then the same trap is waiting for you.
:::

### Upserts: insert or update

Sometimes you want "add this row, or update it if it exists". Without help, a duplicate gives the error of lesson 3.06:

```sql
INSERT INTO countries (name, code) VALUES ('Portugal', 'PT');
```

You'll see an error like this:

```text
ERROR:  duplicate key value violates unique constraint "uq_countries_name"
DETAIL:  Key (name)=(Portugal) already exists.
```

PostgreSQL's answer is `ON CONFLICT`. You say which unique rule can conflict, and what to do. The first choice is `DO NOTHING`: skip the row.

```sql
INSERT INTO countries (name, code)
VALUES ('Portugal', 'PT')
ON CONFLICT (code) DO NOTHING;
```

Output:

```text
INSERT 0 0
```

`INSERT 0 0` says that no row was inserted, and there is no error. The second choice is `DO UPDATE SET ...`: update the existing row. Inside it, `EXCLUDED` is the row that you tried to insert. The trips have a unique rule on `(title, start_date)`, so use it as the conflict target. The first run inserts a new trip:

```sql
INSERT INTO trips (title, country_id, start_date, nights, cost)
VALUES ('Lisbon weekend', 1, '2026-05-08', 2, 300.00)
ON CONFLICT (title, start_date)
DO UPDATE SET nights = EXCLUDED.nights, cost = EXCLUDED.cost
RETURNING title, nights, cost;
```

Output:

```text
     title      | nights |  cost
----------------+--------+--------
 Lisbon weekend |      2 | 300.00
(1 row)
INSERT 0 1
```

Run the same statement again, with a new cost and one more night. The trip exists now, so it is updated, and `RETURNING` shows the result:

```sql
INSERT INTO trips (title, country_id, start_date, nights, cost)
VALUES ('Lisbon weekend', 1, '2026-05-08', 3, 340.00)
ON CONFLICT (title, start_date)
DO UPDATE SET nights = EXCLUDED.nights, cost = EXCLUDED.cost
RETURNING title, nights, cost;
```

Output:

```text
     title      | nights |  cost
----------------+--------+--------
 Lisbon weekend |      3 | 340.00
(1 row)
INSERT 0 1
```

Remove the trip again:

```sql
DELETE FROM trips WHERE title = 'Lisbon weekend';
```

Output:

```text
DELETE 1
```

In MySQL, the same idea was `INSERT ... ON DUPLICATE KEY UPDATE`, which didn't need a target. Newer PostgreSQL versions also have `MERGE`, a more general statement for the same job; this lesson doesn't need it.

### Text: case, ILIKE and joining

This is the biggest surprise for MySQL users. In lesson 3.04 the default collation made `=` and `LIKE` ignore case and accents. **PostgreSQL compares text exactly**:

```sql
SELECT 'lisbon' = 'Lisbon' AS same_case,
       'Sao Paulo' = 'São Paulo' AS same_accent;
```

Output:

```text
 same_case | same_accent
-----------+-------------
 f         | f
(1 row)
```

So `WHERE name = 'lisbon'` finds nothing, and so does `LIKE 'l%'`.

:::warning
There is no error and no warning: the query returns zero rows, and it looks as if the data is missing. When a search by text finds nothing, check the case first.
:::

For case-insensitive matching you have three tools:

- `ILIKE` is `LIKE` without case. The `%` and `_` wildcards are the same.
- `lower(name) = 'lisbon'` compares both sides in lower case.
- To ignore accents, there are extensions that add the function `unaccent`; an extension is an add-on that you install into a database.

```sql
SELECT name
FROM cities
WHERE name ILIKE 'k%'
ORDER BY name;
```

Output:

```text
  name
--------
 Kraków
 Kyoto
(2 rows)
```

`ILIKE 'k%'` finds `Kraków` and `Kyoto`. A plain `LIKE 'k%'` would find none.

**Sorting** follows other rules than `=`. The database has a collation (lesson 3.04), and in this container it is `en_US.utf8`, which sorts like a dictionary: case and accents matter only when two words are otherwise the same. So `ORDER BY` puts `apple` before `Zebra`, and `Krakow` next to `Kraków`:

```sql
SELECT word
FROM (VALUES ('Zebra'), ('apple'), ('Kraków'), ('Krakow'), ('banana'))
     AS w(word)
ORDER BY word;
```

Output:

```text
  word
--------
 apple
 banana
 Krakow
 Kraków
 Zebra
(5 rows)
```

`VALUES (...), (...)` builds a small table from rows you write, and `AS w(word)` names the table and its column. Remember the difference: sorting is forgiving, but `=`, `LIKE` and `IN` compare exactly, as shown above.

To join texts, PostgreSQL uses the standard operator `||`, and also has `concat()`. They differ in one thing: `||` gives `NULL` when any part is `NULL`, and `concat()` skips the `NULL` parts. Berlin has no notes, and Kyoto has:

```sql
SELECT title || ' / ' || notes AS with_operator,
       concat(title, ' / ', notes) AS with_concat
FROM trips
WHERE id IN (8, 9)
ORDER BY id;
```

Output:

```text
      with_operator      |       with_concat
-------------------------+-------------------------
                         | Berlin long weekend /
 Kyoto in June / Planned | Kyoto in June / Planned
(2 rows)
```

The first column is empty for Berlin, because `NULL` spreads through `||`. (MySQL's `CONCAT` behaves like `||` here, and in MySQL `||` means `OR`.) Use `concat()`, or `coalesce(notes, '')`, when a part can be `NULL`.

### Casting with ::

A **cast** converts a value from one type to another. PostgreSQL has a short form, `value::type`, and the standard form, `CAST(value AS type)`. Both do the same:

```sql
SELECT title,
       cost,
       cost::int AS whole,
       cost::text || ' EUR' AS label,
       CAST('2025-03-14' AS date) + 1 AS next_day
FROM trips
WHERE id IN (1, 2, 4, 9)
ORDER BY id;
```

Output:

```text
       title       |  cost  | whole |   label    |  next_day
-------------------+--------+-------+------------+------------
 Lisbon in March   | 640.00 |   640 | 640.00 EUR | 2025-03-15
 Kraków city break | 310.50 |   311 | 310.50 EUR | 2025-03-15
 Lisbon and Porto  | 520.75 |   521 | 520.75 EUR | 2025-03-15
 Kyoto in June     |        |       |            | 2025-03-15
(4 rows)
```

Casting `numeric` to `int` **rounds** (`310.50` became `311`). A text that is written as a date is a date after `'2025-03-14'::date`, and `date + 1` is the next day. Casting a `NULL` gives `NULL`. PostgreSQL is strict: a text that doesn't look like the target type is an error, not a `0`:

```sql
SELECT '12 EUR'::int;
```

You'll see an error like this:

```text
ERROR:  invalid input syntax for type integer: "12 EUR"
LINE 1: SELECT '12 EUR'::int;
               ^
```

### Dates and intervals

PostgreSQL calculates with dates in a simple way. A date plus a whole number is a later date, and a date minus a date is the **number of days** between them:

```sql
SELECT title,
       start_date,
       start_date + nights AS end_date,
       start_date + 7 AS a_week_later
FROM trips
WHERE id IN (1, 2)
ORDER BY id;
```

Output:

```text
       title       | start_date |  end_date  | a_week_later
-------------------+------------+------------+--------------
 Lisbon in March   | 2024-03-14 | 2024-03-19 | 2024-03-21
 Kraków city break | 2024-05-02 | 2024-05-05 | 2024-05-09
(2 rows)
```

MySQL needed `DATE_ADD(start_date, INTERVAL nights DAY)` for this (lesson 3.04). The difference of two dates is a plain integer:

```sql
SELECT '2025-03-14'::date - '2025-01-01'::date AS days;
```

Output:

```text
 days
------
   72
(1 row)
```

An **interval** is a length of time, written `interval '3 days'` or `interval '1 month 2 days'`. You can add it to a date or a timestamp. A date plus an interval gives a **timestamp**, so cast the result back when you want a date:

```sql
SELECT '2025-01-31'::date + interval '1 month' AS as_timestamp,
       ('2025-01-31'::date + interval '1 month')::date AS as_date;
```

Output:

```text
    as_timestamp     |  as_date
---------------------+------------
 2025-02-28 00:00:00 | 2025-02-28
(1 row)
```

January 31 plus one month is the last day of February: PostgreSQL does not jump into March. `age(a, b)` gives the difference as years, months and days, which is nicer to read than a number of days:

```sql
SELECT age('2025-03-14', '2024-01-10');
```

Output:

```text
         age
----------------------
 1 year 2 mons 4 days
(1 row)
```

`now()` is the current moment as a `timestamptz`, and `current_date` is today's date. They change on every run. For example, on 9 December 2026:

```sql
SELECT now()::date AS today,
       current_date - '2026-01-01'::date AS days_this_year;
```

Output (for example):

```text
   today    | days_this_year
------------+----------------
 2026-12-09 |            342
(1 row)
```

Two functions cut a date into pieces. `date_trunc('month', x)` rounds down to the start of the month (the result is a timestamp, so cast it), and `extract(year FROM x)` takes one part. The monthly total of expenses:

```sql
SELECT date_trunc('month', spent_on)::date AS month,
       sum(amount) AS spent
FROM expenses
GROUP BY month
ORDER BY month;
```

Output:

```text
   month    |  spent
------------+---------
 2024-03-01 |  640.00
 2024-05-01 |  310.50
 2024-07-01 | 2480.00
 2024-09-01 |  520.75
 2024-10-01 | 3150.00
 2025-01-01 |  180.00
 2025-02-01 | 1290.40
 2025-04-01 |  395.00
 2025-09-01 | 2210.00
(9 rows)
```

You can group by the alias `month`, as in MySQL (lesson 3.05). The other function, `extract(year FROM start_date)`, comes in the next sections.

### NULLS FIRST and NULLS LAST

In lesson 3.04, `NULL` sorted as the smallest value: first in `ASC`, last in `DESC`. PostgreSQL treats `NULL` as the **largest** value, so it is last in `ASC` and **first** in `DESC`. That is a surprise in a "most expensive trips" list:

```sql
SELECT title, cost
FROM trips
ORDER BY cost DESC
LIMIT 3;
```

Output:

```text
       title       |  cost
-------------------+---------
 Kyoto in June     |
 Tokyo and Osaka   | 3150.00
 São Paulo and Rio | 2480.00
(3 rows)
```

Kyoto has no cost yet, and it comes first. Say where you want the `NULL` rows with `NULLS FIRST` or `NULLS LAST`:

```sql
SELECT title, cost
FROM trips
ORDER BY cost DESC NULLS LAST
LIMIT 3;
```

Output:

```text
       title       |  cost
-------------------+---------
 Tokyo and Osaka   | 3150.00
 São Paulo and Rio | 2480.00
 Cape Town         | 2210.00
(3 rows)
```

`LIMIT` and `OFFSET` work as in MySQL, but MySQL's short form `LIMIT 3, 2` doesn't exist here. The standard way to write the same thing is `OFFSET 2 ROWS FETCH FIRST 3 ROWS ONLY`, and PostgreSQL accepts both:

```sql
SELECT id, title
FROM trips
ORDER BY id
OFFSET 2 ROWS
FETCH FIRST 3 ROWS ONLY;
```

Output:

```text
 id |       title
----+-------------------
  3 | São Paulo and Rio
  4 | Lisbon and Porto
  5 | Tokyo and Osaka
(3 rows)
```

### FILTER: count with a condition

In lesson 3.05 you counted with a condition by using `SUM(CASE WHEN ... THEN 1 ELSE 0 END)`. PostgreSQL has a clearer form: any aggregate can end with `FILTER (WHERE condition)`, and then it uses only the rows that pass the condition. Both columns below give the same number:

```sql
SELECT count(*) AS trips,
       count(*) FILTER (WHERE nights >= 7) AS long_trips,
       sum(CASE WHEN nights >= 7 THEN 1 ELSE 0 END) AS with_case
FROM trips;
```

Output:

```text
 trips | long_trips | with_case
-------+------------+-----------
    10 |          4 |         4
(1 row)
```

`FILTER` works with `sum`, `avg` and the others, not only `count`. If no row passes the filter, `count` returns `0`, but `sum` returns `NULL`, as usual. A report per year, with several filtered columns:

```sql
SELECT extract(year FROM start_date) AS year,
       count(*) AS trips,
       count(*) FILTER (WHERE nights >= 7) AS long_trips,
       sum(cost) FILTER (WHERE is_favorite) AS favorite_cost
FROM trips
GROUP BY year
ORDER BY year;
```

Output:

```text
 year | trips | long_trips | favorite_cost
------+-------+------------+---------------
 2024 |     5 |          2 |       3790.00
 2025 |     5 |          2 |       2210.00
(2 rows)
```

### Putting it together

A report for every country, even the ones without trips: the number of trips, the first start date, the last end date, and how much the 2025 trips cost. The countries with the most spending come first, and the ones without any go last:

```sql
SELECT co.name AS country,
       count(t.id) AS trips,
       min(t.start_date) AS first_start,
       max(t.start_date + t.nights) AS last_end,
       sum(t.cost) FILTER (WHERE t.start_date >= '2025-01-01') AS spent_2025
FROM countries AS co
LEFT JOIN trips AS t ON t.country_id = co.id
GROUP BY co.id, co.name
ORDER BY spent_2025 DESC NULLS LAST, co.name;
```

Output:

```text
   country    | trips | first_start |  last_end  | spent_2025
--------------+-------+-------------+------------+------------
 South Africa |     1 | 2025-09-12  | 2025-09-21 |    2210.00
 Iceland      |     1 | 2025-02-21  | 2025-02-25 |    1290.40
 Germany      |     1 | 2025-04-18  | 2025-04-21 |     395.00
 Poland       |     2 | 2024-05-02  | 2025-01-11 |     180.00
 Brazil       |     1 | 2024-07-20  | 2024-07-30 |
 Japan        |     2 | 2024-10-11  | 2025-06-12 |
 Norway       |     0 |             |            |
 Portugal     |     2 | 2024-03-14  | 2024-09-09 |
(8 rows)
```

`FILTER` limits only the `sum`. The `count` and the dates still use every trip. Norway has no trips, so `LEFT JOIN` keeps it with empty cells, and `NULLS LAST` puts it at the end. Brazil, Japan and Portugal have no 2025 trip with a cost (the Kyoto trip has none yet), so their `sum` is `NULL` too. They come after the others, in name order.

## 🛠 Try it

Start from the Set-up of this lesson (`setup-10-02.sql`). Every exercise is independent.

1. Insert the country `Spain` with the code `ES` and get its id back with `RETURNING`. Then insert the city `Madrid` with that id, and return its `id` and `name`.
   Expected output: `9`, then `12` and `Madrid`.
2. Run an upsert on `trips` for the trip `Kyoto in June` (country `4`, start date `2025-06-05`, `7` nights) with the cost `800.00`. If it exists, set its cost. Return the title and the cost.
   Expected output: 1 row: `Kyoto in June` and `800.00`.
3. List the cities whose name ends with the letter `o`, in lower or upper case, with `ILIKE`. Show each one with its country, written as `City (Country)`, using `||`. Sort by name.
   Expected output: 5 rows: `Kyoto (Japan)`, `Porto (Portugal)`, `Rio de Janeiro (Brazil)`, `São Paulo (Brazil)`, `Tokyo (Japan)`.
4. Show the title, the start date, the end date (start date plus the nights) and the cost as a whole number for the trips `1`, `2` and `3`, sorted by `id`.
   Expected output: 3 rows, the end dates are `2024-03-19`, `2024-05-05` and `2024-07-30`.
5. For every country, show its name, the number of its trips, and the number of its trips of 7 nights or more (use `FILTER`). Include the countries without trips. Sort by the long trips descending, then by name.
   Expected output: 8 rows. Japan has `2` trips and `2` long ones, Norway has `0` and `0`.

:::solution
```sql
-- 1.
INSERT INTO countries (name, code) VALUES ('Spain', 'ES') RETURNING id;
INSERT INTO cities (name, country_id)
VALUES ('Madrid', 9)
RETURNING id, name;

-- 2.
INSERT INTO trips (title, country_id, start_date, nights, cost)
VALUES ('Kyoto in June', 4, '2025-06-05', 7, 800.00)
ON CONFLICT (title, start_date)
DO UPDATE SET cost = EXCLUDED.cost
RETURNING title, cost;

-- 3.
SELECT c.name || ' (' || co.name || ')' AS place
FROM cities AS c
JOIN countries AS co ON co.id = c.country_id
WHERE c.name ILIKE '%o'
ORDER BY c.name;

-- 4.
SELECT title, start_date, start_date + nights AS end_date, cost::int AS whole
FROM trips
WHERE id IN (1, 2, 3)
ORDER BY id;

-- 5.
SELECT co.name AS country,
       count(t.id) AS trips,
       count(t.id) FILTER (WHERE t.nights >= 7) AS long_trips
FROM countries AS co
LEFT JOIN trips AS t ON t.country_id = co.id
GROUP BY co.id, co.name
ORDER BY long_trips DESC, co.name;
```
:::

## 🧾 Recap

- `RETURNING` ends an `INSERT`, `UPDATE` or `DELETE` and gives back the rows (all of them, any columns). It replaces `LAST_INSERT_ID()`.
- An identity column uses a sequence. Rows inserted with their own ids leave it behind, so fix it with `setval(pg_get_serial_sequence('t', 'id'), max_id)`.
- `ON CONFLICT (column) DO NOTHING` skips a duplicate, and `DO UPDATE SET x = EXCLUDED.x` updates the existing row.
- Text comparison is exact: use `ILIKE` or `lower()` to ignore case. `||` gives `NULL` if a part is `NULL`, and `concat()` skips it.
- `value::type` and `CAST` convert types. `date + 7` and `date + nights` give a date, `date - date` gives days, and `date + interval '1 month'` gives a timestamp.
- `NULL` is the largest value: last in `ASC`, first in `DESC`. Use `NULLS FIRST` or `NULLS LAST` to choose.
- `count(*) FILTER (WHERE ...)` counts only the rows that pass the condition. It is a shorter form of `SUM(CASE ...)`.

## ⚠️ Common mistakes

**Calling `LAST_INSERT_ID()`.** PostgreSQL doesn't have it:

```sql
SELECT LAST_INSERT_ID();
```

You'll see an error like this:

```text
ERROR:  function last_insert_id() does not exist
LINE 1: SELECT LAST_INSERT_ID();
               ^
HINT:  No function matches the given name and argument types. You might need to add explicit type casts.
```

Add `RETURNING id` to the `INSERT`.

**Naming the wrong columns in `ON CONFLICT`.** The columns in the brackets must match a unique rule exactly. In `trips`, the rule is on `(title, start_date)` together, and there is none on `title` alone:

```sql
INSERT INTO trips (title, country_id, start_date, nights)
VALUES ('Cape Town', 7, '2025-09-12', 9)
ON CONFLICT (title) DO NOTHING;
```

You'll see an error like this:

```text
ERROR:  there is no unique or exclusion constraint matching the ON CONFLICT specification
```

Use `(title, start_date)`, the columns of `uq_trips_title_start`.

**Comparing text with the wrong case.** There is no error, only no rows:

```sql
SELECT name FROM cities WHERE name = 'kyoto';
```

Output:

```text
 name
------
(0 rows)
```

`'kyoto'` is not `'Kyoto'`. Use `WHERE name ILIKE 'kyoto'` or `WHERE lower(name) = 'kyoto'`.

**Expecting a date from `date + interval`.** The result is a timestamp, with a time part:

```sql
SELECT '2025-03-14'::date + interval '7 days' AS next_week;
```

Output:

```text
      next_week
---------------------
 2025-03-21 00:00:00
(1 row)
```

Add a number of days instead (`'2025-03-14'::date + 7`), or cast the result back: `(... )::date`.

## ❓ Quiz

```quiz
- question: "You insert two rows with one statement and add `RETURNING id`. What do you get?"
  options: ["Only the id of the first row", "Only the id of the last row", "The ids of both rows", "The number of inserted rows"]
  answer: 2
  explanation: "`RETURNING` returns one result row for every row that was inserted, updated or deleted."
- question: "Rows were inserted with their own ids 1 and 2, and the next insert without an id fails with a duplicate key. What is the cause?"
  options: ["The sequence did not know about ids 1 and 2", "The primary key is damaged", "`RETURNING` was missing", "The table needs `ON CONFLICT`"]
  answer: 0
  explanation: "The sequence gives 1 again, because only it can create ids automatically. Move it with `setval` to the largest id."
- question: "In `ON CONFLICT ... DO UPDATE SET cost = EXCLUDED.cost`, what is `EXCLUDED.cost`?"
  options: ["The cost that is already in the table", "The cost of the row that you tried to insert", "The cost before the update, from a backup", "The largest cost in the table"]
  answer: 1
  explanation: "`EXCLUDED` is the row that was proposed and rejected because of the conflict. The table's own `cost` is the old value."
- question: "The table has the city `Lisbon`. What does `SELECT count(*) FROM cities WHERE name = 'lisbon'` count?"
  options: ["1", "It returns an error", "`NULL`", "0"]
  answer: 3
  explanation: "Text comparison is case-sensitive in PostgreSQL, so `'lisbon'` is not `'Lisbon'`. `ILIKE` or `lower(name)` would find it."
- question: "Which query puts the trips with no cost at the end of a list, from the highest cost down?"
  options: ["`ORDER BY cost DESC`", "`ORDER BY cost DESC NULLS LAST`", "`ORDER BY cost NULLS LAST`", "`ORDER BY cost ASC NULLS FIRST`"]
  answer: 1
  explanation: "`NULL` is the largest value, so `DESC` alone puts it first. `NULLS LAST` moves it to the end."
```
