---
title: Indexes in PostgreSQL & EXPLAIN ANALYZE
summary: Read PostgreSQL query plans, measure with EXPLAIN ANALYZE, and choose between B-tree, GIN, partial and expression indexes.
---

## 🎯 Goal

In lesson 3.08 you made a slow query fast with an index. PostgreSQL gives you the same tool, plus a much better way to see what the database is doing: `EXPLAIN ANALYZE` shows the plan of a query, step by step, with real times. It also has more kinds of indexes, for data that a plain B-tree can't search.

In this lesson you will learn:

- read a query plan from the inside out: `Seq Scan`, `Index Scan`, `Index Only Scan` and `Bitmap Heap Scan`
- compare the estimated and the real number of rows, and refresh the statistics with `ANALYZE`
- use `EXPLAIN ANALYZE` safely on statements that change data
- choose an index type: B-tree, GIN for `jsonb`, and an extension for `ILIKE '%...%'`
- build partial and expression indexes, and create an index on a busy table

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-postgres`). Save the file below as `setup-10-07.sql`. It is the travel journal of lesson 10.01, plus a big `expenses` table: this time no Python is needed, because `generate_series` (lesson 10.03) makes a million rows in one statement.

```sql
-- file: setup-10-07.sql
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

-- New in this lesson: two columns on expenses, and a million more rows.
ALTER TABLE expenses
  ADD COLUMN paid BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN details JSONB;

INSERT INTO expenses
  (trip_id, category, description, amount, spent_on, paid, details)
SELECT 1 + floor(random() * 10)::int,
       (ARRAY['transport', 'lodging', 'food', 'activities', 'other'])
         [1 + floor(random() * 5)::int],
       'Receipt ' || lpad(n::text, 7, '0'),
       round((5 + random() * 495)::numeric, 2),
       DATE '2015-01-01' + floor(random() * 4000)::int,
       random() > 0.01,
       jsonb_build_object(
         'payment',
         (ARRAY['card', 'cash', 'transfer'])[1 + floor(random() * 3)::int],
         'shared', random() < 0.05
       ) || CASE WHEN random() < 0.001
                 THEN '{"refunded": true}'::jsonb
                 ELSE '{}'::jsonb END
FROM (SELECT setseed(0.42)) AS seed,
     generate_series(1, 1000000) AS g(n);

VACUUM ANALYZE expenses;
```

Run it, and open the client, as in lesson 10.01. The big `INSERT` takes a few seconds:

```bash
docker exec -i journey-postgres psql -U postgres -d travel_journal -q -v ON_ERROR_STOP=1 < setup-10-07.sql
docker exec -it journey-postgres psql -U postgres -d travel_journal
```

Here is what the new part of the Set-up does. `ALTER TABLE` adds two columns to `expenses`: `paid` (is the bill paid?) and `details` (a `jsonb` value, lesson 10.05). The `INSERT ... SELECT` makes one row for each number from `generate_series(1, 1000000)`. In every row, `random()` picks a trip, a category (from an array), an amount, a date within about 11 years, `paid` (about 1% of the rows are unpaid) and the `details`. A few rows get a `refunded` key.

`setseed(0.42)` starts the random numbers from a fixed point, so you get the same data each time. That means your plans and counts will look like the ones in this lesson. The times will differ: they depend on your machine. Last, `VACUUM ANALYZE` tidies the table and collects statistics. Lesson 10.08 explains `VACUUM`. `ANALYZE` is in this lesson.

### What you already know

Everything important from lesson 3.08 is true in PostgreSQL too:

- An **index** is a separate, sorted structure that lets the database find rows without reading the whole table.
- The default kind is a **B-tree**. It helps `=`, `<`, `>`, `BETWEEN` and `ORDER BY`.
- A **composite index** on `(a, b)` helps queries on `a`, and on `a` and `b` together (the leftmost-prefix rule).
- An index is not free: it takes space, and every `INSERT`, `UPDATE` and `DELETE` has to update it.

PostgreSQL already created one index for you: the primary key. A query on the catalog shows the indexes of a table:

```sql
SELECT indexname
FROM pg_indexes
WHERE tablename = 'expenses'
ORDER BY indexname;
```

Output:

```text
   indexname
---------------
 expenses_pkey
(1 row)
```

Now the size of the table you will work with. `pg_size_pretty` turns a number of bytes into a readable size:

```sql
SELECT count(*) AS expenses,
       pg_size_pretty(pg_table_size('expenses')) AS table_size
FROM expenses;
```

Output (the size is an example):

```text
 expenses | table_size
----------+------------
  1000031 | 112 MB
(1 row)
```

### EXPLAIN: the plan of a query

In MySQL you wrote `EXPLAIN` in front of a query (lesson 3.08). PostgreSQL has the same command, and its answer is a **plan**: a tree of steps that the database will run. Start with a tiny table, `trips`:

```sql
EXPLAIN
SELECT title FROM trips WHERE nights > 5;
```

Output (the numbers are examples):

```text
                       QUERY PLAN
---------------------------------------------------------
 Seq Scan on trips  (cost=0.00..13.25 rows=87 width=218)
   Filter: (nights > 5)
(2 rows)
```

`EXPLAIN` does not run the query, it only shows the plan. Read the lines one by one:

- `Seq Scan on trips`: a **sequential scan** reads the whole table, row by row. This is the "full table scan" of lesson 3.08.
- `Filter: (nights > 5)` is the `WHERE` condition, checked on every row.
- `cost=0.00..13.25` is the planner's estimate of the work, in **arbitrary units**. The first number is the cost before the first row can come out, the second is the cost of all the rows. Only compare costs of plans for the same query, never read them as seconds.
- `rows=87` is the estimated number of rows that this step returns, and `width=218` the average size of a row in bytes.

A plan is a **tree**. The more indented a line is, the earlier it runs, and it passes its rows to the line above. A step with one line has nothing below it. Now the same kind of query on the big table, for the spending of one day:

```sql
EXPLAIN
SELECT count(*) AS expenses, sum(amount) AS total
FROM expenses
WHERE spent_on = '2023-06-15';
```

Output (the numbers are examples):

```text
                                       QUERY PLAN
-----------------------------------------------------------------------------------------
 Finalize Aggregate  (cost=20504.24..20504.25 rows=1 width=40)
   ->  Gather  (cost=20504.02..20504.23 rows=2 width=40)
         Workers Planned: 2
         ->  Partial Aggregate  (cost=19504.02..19504.03 rows=1 width=40)
               ->  Parallel Seq Scan on expenses  (cost=0.00..19503.49 rows=104 width=6)
                     Filter: (spent_on = '2023-06-15'::date)
(6 rows)
```

Read it **from the inside out**, from the most indented line up:

1. `Parallel Seq Scan on expenses` reads the table, and keeps the rows of that day (`Filter`). The word *parallel* means that PostgreSQL starts helper processes, called workers, and each one reads a part of the table.
2. `Partial Aggregate` counts and sums the rows that one worker found.
3. `Gather` collects the results of the workers.
4. `Finalize Aggregate` adds the partial results together: this is the answer.

Your plan may have no `Gather` and no `Parallel`: the number of workers depends on your machine. The important line is the one at the bottom, the way the table is read.

### EXPLAIN ANALYZE: the real numbers

An estimate is only an estimate. `EXPLAIN ANALYZE` **runs the query** and shows what really happened next to the estimate. The option `BUFFERS OFF` leaves out the lines about memory pages (PostgreSQL 18 prints them by default), so the plan stays short:

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT count(*) AS expenses, sum(amount) AS total
FROM expenses
WHERE spent_on = '2023-06-15';
```

Output (the plan, shortened to the lines we discuss; the numbers are examples):

```text
Finalize Aggregate  (cost=20504.24..20504.25 rows=1 width=40) (actual time=11.801..12.924 rows=1.00 loops=1)
  ->  Gather  (cost=20504.02..20504.23 rows=2 width=40) (actual time=11.748..12.920 rows=3.00 loops=1)
        ->  Partial Aggregate  (cost=19504.02..19504.03 rows=1 width=40) (actual time=10.991..10.992 rows=1.00 loops=3)
              ->  Parallel Seq Scan on expenses  (cost=0.00..19503.49 rows=104 width=6) (actual time=0.173..10.980 rows=78.33 loops=3)
                    Filter: (spent_on = '2023-06-15'::date)
                    Rows Removed by Filter: 333265
Execution Time: 12.930 ms
```

Each step now has a second pair of numbers in parentheses:

- `actual time=0.173..10.980` is the real time in milliseconds: until the first row, and until the last one.
- `rows=78.33 loops=3` is the real number of rows, **per loop**. Three processes (the leader and two workers) each read a part of the table, so the step ran three times, and each loop found 78 rows on average. The total is about 235. Compare it with the estimate `rows=103`: close enough for the planner to choose well.
- `Rows Removed by Filter: 333265` says how many rows were read and thrown away. For a good query this number is small. Here, each worker read about 333,000 rows to keep 78.
- `Execution Time` is the total time of the query. `Planning Time` (left out of the output above) is the time that the planner needed to choose the plan.

The query itself returns:

```sql
SELECT count(*) AS expenses, sum(amount) AS total
FROM expenses
WHERE spent_on = '2023-06-15';
```

Output:

```text
 expenses |  total
----------+----------
      235 | 61840.43
(1 row)
```

:::warning
`EXPLAIN ANALYZE` really runs the statement. For a `SELECT` this is harmless, but `EXPLAIN ANALYZE UPDATE ...` or `DELETE ...` **changes the data**. Put it in a transaction (lesson 3.09), look at the plan, and roll back, as in the example below.
:::

Here is the safe way:

```sql
BEGIN;
EXPLAIN (ANALYZE, BUFFERS OFF)
UPDATE trips SET cost = 0 WHERE id = 1;
SELECT cost FROM trips WHERE id = 1;
ROLLBACK;
SELECT cost FROM trips WHERE id = 1;
```

Output (the plan is shortened; the numbers are examples):

```text
BEGIN
 Update on trips  (cost=0.15..8.17 rows=0 width=0) (actual time=0.045..0.045 rows=0.00 loops=1)
   ->  Index Scan using trips_pkey on trips  (cost=0.15..8.17 rows=1 width=20) (actual time=0.003..0.003 rows=1.00 loops=1)
         Index Cond: (id = 1)
 Execution Time: 0.076 ms
 cost
------
 0.00
ROLLBACK
  cost
--------
 640.00
```

Inside the transaction the cost really was `0.00`. After the `ROLLBACK` it is back to `640.00`. (Lesson 10.08 explains how PostgreSQL does this.)

### From Seq Scan to an index

Time to measure. `\timing on` is a `psql` command that prints the time of every statement. Run the query twice (the first run may be slower), and note the time:

```sql
\timing on
SELECT count(*) AS expenses, sum(amount) AS total
FROM expenses
WHERE spent_on = '2023-06-15';
```

Output (the time is an example):

```text
Timing is on.
 expenses |  total
----------+----------
      235 | 61840.43
(1 row)
Time: 12.924 ms
```

Now create an index on the column of the `WHERE`. The syntax is the one from lesson 3.08, and a **name** is a good habit (`idx_<table>_<columns>`):

```sql
CREATE INDEX idx_expenses_spent_on ON expenses (spent_on);
```

Output (the time is an example; building an index on a million rows takes a moment):

```text
CREATE INDEX
Time: 139.180 ms
```

Run the same query again:

```sql
SELECT count(*) AS expenses, sum(amount) AS total
FROM expenses
WHERE spent_on = '2023-06-15';
```

Output (the time is an example):

```text
 expenses |  total
----------+----------
      235 | 61840.43
(1 row)
Time: 0.465 ms
```

On the machine that wrote this lesson, the time went from about 13 milliseconds to less than 1. Now look at the plan, and switch the timing off:

```sql
\timing off
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT count(*) AS expenses, sum(amount) AS total
FROM expenses
WHERE spent_on = '2023-06-15';
```

Output (the numbers are examples):

```text
Timing is off.
                                                                QUERY PLAN
-------------------------------------------------------------------------------------------------------------------------------------------
 Aggregate  (cost=901.31..901.32 rows=1 width=40) (actual time=0.111..0.111 rows=1.00 loops=1)
   ->  Bitmap Heap Scan on expenses  (cost=6.35..900.06 rows=249 width=6) (actual time=0.020..0.097 rows=235.00 loops=1)
         Recheck Cond: (spent_on = '2023-06-15'::date)
         Heap Blocks: exact=229
         ->  Bitmap Index Scan on idx_expenses_spent_on  (cost=0.00..6.29 rows=249 width=0) (actual time=0.008..0.008 rows=235.00 loops=1)
               Index Cond: (spent_on = '2023-06-15'::date)
               Index Searches: 1
 Planning Time: 0.015 ms
 Execution Time: 0.116 ms
(9 rows)
```

Two new nodes, and they work together:

1. `Bitmap Index Scan on idx_expenses_spent_on` looks in the index, and builds a **bitmap**: a list of the table pages that hold matching rows.
2. `Bitmap Heap Scan on expenses` then reads **only those pages**, in the order of the table. (The *heap* is the table's own storage.) `Heap Blocks: exact=229` says that it read 229 pages, out of about 14,000.

`Recheck Cond` repeats the condition on the rows of those pages, as a safety check. PostgreSQL 18 also prints `Index Searches: 1`, the number of times it walked down the index.

The bitmap scan is the planner's choice for "a few hundred rows, spread over the table". It has two cousins. For **one row**, or a few, it uses a plain `Index Scan`, which follows the index to each row directly:

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT * FROM expenses WHERE id = 500000;
```

Output (the numbers are examples):

```text
                                                         QUERY PLAN
----------------------------------------------------------------------------------------------------------------------------
 Index Scan using expenses_pkey on expenses  (cost=0.42..8.44 rows=1 width=81) (actual time=0.021..0.021 rows=1.00 loops=1)
   Index Cond: (id = 500000)
   Index Searches: 1
 Planning Time: 0.026 ms
 Execution Time: 0.030 ms
(5 rows)
```

`expenses_pkey` is the index of the primary key. And if the index holds **all the columns the query needs**, the table is not read at all. This is an `Index Only Scan`:

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT count(*) AS expenses
FROM expenses
WHERE spent_on = '2023-06-15';
```

Output (the numbers are examples):

```text
                                                                    QUERY PLAN
--------------------------------------------------------------------------------------------------------------------------------------------------
 Aggregate  (cost=9.41..9.42 rows=1 width=8) (actual time=0.021..0.021 rows=1.00 loops=1)
   ->  Index Only Scan using idx_expenses_spent_on on expenses  (cost=0.42..8.78 rows=249 width=0) (actual time=0.006..0.015 rows=235.00 loops=1)
         Index Cond: (spent_on = '2023-06-15'::date)
         Heap Fetches: 0
         Index Searches: 1
 Planning Time: 0.018 ms
 Execution Time: 0.025 ms
(7 rows)
```

The query only counts, and `spent_on` is in the index, so the database answers from the index alone. `Heap Fetches: 0` means that it never had to open the table to check a row. (An index-only scan needs the table to be vacuumed: that is why the Set-up ends with `VACUUM`. Lesson 10.08 explains why.)

Here is the whole family:

| Node | What it does | You see it when |
|---|---|---|
| `Seq Scan` | reads the whole table | no useful index, or the query needs most of the rows |
| `Index Scan` | follows the index to each row | one row or a few rows, or `ORDER BY` in the order of the index |
| `Bitmap Index Scan` + `Bitmap Heap Scan` | collects the pages from the index, then reads them in order | some hundreds or thousands of rows |
| `Index Only Scan` | answers from the index only | the index has every column the query needs |

:::tip
You don't choose the node. You create the index, and the planner picks the cheapest plan from its statistics. The same index can give an `Index Scan` for one query and a `Seq Scan` for another: when a query needs half of the table, reading it in order is faster than jumping around through an index.
:::

### Estimates, statistics and ANALYZE

How does the planner know that `spent_on = '2023-06-15'` matches about 250 rows? It keeps **statistics** about every column: how many distinct values, the most common ones, a histogram of the values. Bad statistics give bad estimates, and bad estimates give bad plans. The statement `ANALYZE` reads a sample of the table and refreshes them. PostgreSQL runs it for you in the background when a table changes a lot (the same helper process that does the vacuum, lesson 10.08), but you can run it by hand, for example after a big load.

To see the effect, copy the table into a new one. A new table has no statistics yet:

```sql
CREATE TABLE expenses_copy AS
SELECT * FROM expenses;
```

Output:

```text
SELECT 1000031
```

Ask for the expenses of more than 400, and compare the estimate with the real number of rows:

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT * FROM expenses_copy WHERE amount > 400;
```

Output (the plan is shortened; the numbers are examples):

```text
Seq Scan on expenses_copy  (cost=0.00..17382.40 rows=81237 width=435) (actual time=0.077..65.604 rows=202073.00 loops=1)
  Filter: (amount > '400'::numeric)
  Rows Removed by Filter: 797958
Execution Time: 68.992 ms
```

The planner guessed `rows=81237`, and the real number is `202073`: about 2.5 times too small. Now refresh the statistics and ask for the plan again:

```sql
ANALYZE expenses_copy;
EXPLAIN
SELECT * FROM expenses_copy WHERE amount > 400;
```

Output (the numbers are examples):

```text
ANALYZE
                              QUERY PLAN
-----------------------------------------------------------------------
 Seq Scan on expenses_copy  (cost=0.00..26836.39 rows=206684 width=81)
   Filter: (amount > '400'::numeric)
(2 rows)
```

The estimate is now `rows=206684`, close to the real `202073`. Here the plan stays a `Seq Scan` (a third of the table is a lot), but with a join or an index, a wrong estimate by a factor of 100 can pick a slow plan. This is the first thing to check when a plan looks strange: **are the estimated and the real rows far apart?** If they are, run `ANALYZE`. Then remove the copy:

```sql
DROP TABLE expenses_copy;
```

Output:

```text
DROP TABLE
```

### Composite indexes

A composite index (lesson 3.08) works as before. The expenses are often listed for **one trip** in a **time period**, so create an index on both columns, with the equal column first:

```sql
CREATE INDEX idx_expenses_trip_date ON expenses (trip_id, spent_on);
```

Output:

```text
CREATE INDEX
```

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT id, amount
FROM expenses
WHERE trip_id = 3
  AND spent_on BETWEEN '2023-06-01' AND '2023-06-30'
ORDER BY spent_on;
```

Output (the plan is shortened; the numbers are examples):

```text
Sort  (cost=2595.09..2597.06 rows=786 width=14) (actual time=0.690..0.707 rows=763.00 loops=1)
  Sort Key: spent_on
  ->  Bitmap Heap Scan on expenses  (cost=14.45..2557.29 rows=786 width=14) (actual time=0.097..0.632 rows=763.00 loops=1)
        Recheck Cond: ((trip_id = 3) AND (spent_on >= '2023-06-01'::date) AND (spent_on <= '2023-06-30'::date))
        Heap Blocks: exact=731
        ->  Bitmap Index Scan on idx_expenses_trip_date  (cost=0.00..14.25 rows=786 width=0) (actual time=0.051..0.052 rows=763.00 loops=1)
              Index Cond: ((trip_id = 3) AND (spent_on >= '2023-06-01'::date) AND (spent_on <= '2023-06-30'::date))
Execution Time: 0.735 ms
```

The condition on both columns goes in `Index Cond` of one scan. The leftmost-prefix rule says that a query only on `spent_on` (the second column) can't use this index well. PostgreSQL 18 bends the rule a little. It can try the index for **each value of the first column**, a **skip scan**, which is cheap when that column has few distinct values (here, ten trips). To see it, drop the first index of this lesson, the one on `spent_on` alone, and ask for one day again:

```sql
DROP INDEX idx_expenses_spent_on;
```

Output:

```text
DROP INDEX
```

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT id, amount
FROM expenses
WHERE spent_on = '2023-06-15';
```

Output (the plan is shortened; the numbers are examples):

```text
Bitmap Heap Scan on expenses  (cost=50.63..944.34 rows=249 width=10) (actual time=0.083..0.351 rows=235.00 loops=1)
  Recheck Cond: (spent_on = '2023-06-15'::date)
  Heap Blocks: exact=229
  ->  Bitmap Index Scan on idx_expenses_trip_date  (cost=0.00..50.57 rows=249 width=0) (actual time=0.068..0.068 rows=235.00 loops=1)
        Index Cond: (spent_on = '2023-06-15'::date)
        Index Searches: 12
Execution Time: 0.360 ms
```

`Index Searches: 12` shows what happened: the database walked down the index once for each trip. With thousands of different first values this would be a bad idea, so the rule of lesson 3.08 stays: put the column that your queries always use, and that you compare with `=`, first.

### Index types: GIN for jsonb and arrays

B-tree sorts values, so it can answer "equal", "smaller" and "between". It can't answer "does this `jsonb` document **contain** this key?", or "does this array contain `'food'`?" (lesson 10.05). For these, PostgreSQL has other index types. You choose one with `USING`:

```sql
CREATE INDEX idx_name ON table USING gin (column);
```

A **GIN** index (Generalized Inverted Index) is built for values that hold many parts. For every key and value inside a `jsonb` document, or every element of an array, it stores a list of the rows that contain it, like the index at the end of a book. First, a query for refunded expenses, without the index. The `@>` operator (lesson 10.05) means "contains":

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT count(*) AS refunded
FROM expenses
WHERE details @> '{"refunded": true}';
```

Output (the plan is shortened; the numbers are examples):

```text
Finalize Aggregate  (cost=20503.72..20503.73 rows=1 width=8) (actual time=22.479..23.676 rows=1.00 loops=1)
  ->  Gather  (cost=20503.50..20503.71 rows=2 width=8) (actual time=22.430..23.673 rows=3.00 loops=1)
        ->  Partial Aggregate  (cost=19503.50..19503.51 rows=1 width=8) (actual time=21.513..21.513 rows=1.00 loops=3)
              ->  Parallel Seq Scan on expenses  (cost=0.00..19503.49 rows=4 width=0) (actual time=0.129..21.492 rows=331.67 loops=3)
                    Filter: (details @> '{"refunded": true}'::jsonb)
                    Rows Removed by Filter: 333012
Execution Time: 23.685 ms
```

The plan reads the whole table (about 25 to 30 milliseconds here). Create a GIN index on the column, and ask again:

```sql
CREATE INDEX idx_expenses_details ON expenses USING gin (details);
```

Output:

```text
CREATE INDEX
```

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT count(*) AS refunded
FROM expenses
WHERE details @> '{"refunded": true}';
```

Output (the plan is shortened; the numbers are examples):

```text
Aggregate  (cost=547.33..547.34 rows=1 width=8) (actual time=1.038..1.038 rows=1.00 loops=1)
  ->  Bitmap Heap Scan on expenses  (cost=507.97..547.31 rows=10 width=0) (actual time=0.318..1.014 rows=995.00 loops=1)
        Recheck Cond: (details @> '{"refunded": true}'::jsonb)
        Heap Blocks: exact=961
        ->  Bitmap Index Scan on idx_expenses_details  (cost=0.00..507.97 rows=10 width=0) (actual time=0.255..0.255 rows=995.00 loops=1)
              Index Cond: (details @> '{"refunded": true}'::jsonb)
Execution Time: 1.050 ms
```

`Bitmap Index Scan on idx_expenses_details` finds the 995 refunded rows at once: about two milliseconds, instead of a full scan of about 25. The same index serves `?` (has a key), `?|`, `?&` and, for an array column, `@>`, `&&` and `<@`. It does **not** help `details ->> 'payment' = 'cash'`: a different expression, and a different question. A GIN index is also bigger, and slower to update, than a B-tree.

Three more types, in one sentence each. **GiST** supports ranges, geometry and nearest-neighbour searches, and it is the index behind the exclusion constraints of lesson 10.06. **BRIN** is a very small index for huge tables whose values grow with the row order, such as a log with timestamps. **Hash** supports only `=` and is rarely better than a B-tree. Lesson 10.10 shows the index for full-text search, which is also a GIN.

### Partial indexes

Not every row is interesting. The unpaid expenses are about 1% of the table, and a report on them is something you may run every day. A **partial index** has a `WHERE` condition, and **only the rows that match it are in the index**:

```sql
CREATE INDEX idx_expenses_unpaid
  ON expenses (trip_id, spent_on)
  WHERE NOT paid;
```

Output:

```text
CREATE INDEX
```

A query that uses it **repeats the condition** (or a stricter one):

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT id, amount
FROM expenses
WHERE NOT paid AND trip_id = 3
ORDER BY spent_on;
```

Output (the plan is shortened; the numbers are examples):

```text
Sort  (cost=3324.53..3327.14 rows=1046 width=14) (actual time=0.694..0.713 rows=986.00 loops=1)
  Sort Key: spent_on
  ->  Bitmap Heap Scan on expenses  (cost=24.39..3272.07 rows=1046 width=14) (actual time=0.140..0.606 rows=986.00 loops=1)
        Recheck Cond: ((trip_id = 3) AND (NOT paid))
        Heap Blocks: exact=956
        ->  Bitmap Index Scan on idx_expenses_unpaid  (cost=0.00..24.13 rows=1046 width=0) (actual time=0.072..0.072 rows=986.00 loops=1)
              Index Cond: (trip_id = 3)
Execution Time: 0.746 ms
```

The plan uses `Bitmap Index Scan on idx_expenses_unpaid`. You don't see `NOT paid` in the `Index Cond`: it is part of the index definition, so every entry in the index is already unpaid. `Recheck Cond` shows both conditions. The index is also small. Compare the sizes of the full index on the same columns and the partial one:

```sql
SELECT indexrelid::regclass AS index_name,
       pg_size_pretty(pg_relation_size(indexrelid)) AS size
FROM pg_index
WHERE indexrelid IN ('idx_expenses_trip_date'::regclass,
                     'idx_expenses_unpaid'::regclass)
ORDER BY index_name;
```

Output (the sizes are examples):

```text
       index_name       |  size
------------------------+---------
 idx_expenses_trip_date | 7536 kB
 idx_expenses_unpaid    | 232 kB
(2 rows)
```

The partial index is about thirty times smaller, because it holds 1% of the rows, so it is faster to read, fits in memory and costs almost nothing when the other 99% of the rows change. Good candidates are "only the open orders", "only the active users", "only the rows not deleted", and also a partial `UNIQUE` index: *one active booking per hotel room*.

### Expression indexes

In lesson 10.02 you saw that PostgreSQL compares text **exactly**: `'Receipt'` and `'receipt'` are different. A common fix is `WHERE lower(description) = 'receipt 0000042'`. But the database can't use a normal index on `description` for a condition on `lower(description)`: that is another value. The plan reads the whole table:

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT * FROM expenses
WHERE lower(description) = 'receipt 0000042';
```

Output (the plan is shortened; the numbers are examples):

```text
Gather  (cost=1000.00..22045.19 rows=5000 width=81) (actual time=0.093..56.920 rows=1.00 loops=1)
  ->  Parallel Seq Scan on expenses  (cost=0.00..20545.19 rows=2083 width=81) (actual time=36.272..54.738 rows=0.33 loops=3)
        Filter: (lower((description)::text) = 'receipt 0000042'::text)
        Rows Removed by Filter: 333343
Execution Time: 56.927 ms
```

An **expression index** stores the result of an expression instead of the column:

```sql
CREATE INDEX idx_expenses_lower_description
  ON expenses (lower(description));
```

Output:

```text
CREATE INDEX
```

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT * FROM expenses
WHERE lower(description) = 'receipt 0000042';
```

Output (the plan is shortened; the numbers are examples):

```text
Bitmap Heap Scan on expenses  (cost=119.17..10251.40 rows=5000 width=81) (actual time=0.023..0.023 rows=1.00 loops=1)
  Recheck Cond: (lower((description)::text) = 'receipt 0000042'::text)
  Heap Blocks: exact=1
  ->  Bitmap Index Scan on idx_expenses_lower_description  (cost=0.00..117.92 rows=5000 width=0) (actual time=0.017..0.017 rows=1.00 loops=1)
        Index Cond: (lower((description)::text) = 'receipt 0000042'::text)
Execution Time: 0.033 ms
```

From about 60 milliseconds to a small fraction of one. But the query must use **the same expression**. `ILIKE` is a different operation, and the new index does not help it:

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT * FROM expenses
WHERE description ILIKE 'receipt 0000042';
```

Output (the plan is shortened; the numbers are examples):

```text
Gather  (cost=1000.00..20513.49 rows=100 width=81) (actual time=0.096..103.350 rows=1.00 loops=1)
  ->  Parallel Seq Scan on expenses  (cost=0.00..19503.49 rows=42 width=81) (actual time=67.014..100.982 rows=0.33 loops=3)
        Filter: ((description)::text ~~* 'receipt 0000042'::text)
        Rows Removed by Filter: 333343
Execution Time: 103.355 ms
```

The expression must be **immutable**: the same input always gives the same result. `lower(text)` is. `now()` is not, so you can't index it. Also remember that every index has a price: this one is the largest of the lesson, because it stores a lowercase copy of every description.

### Searching inside text with pg_trgm

A B-tree is no help for `ILIKE '%0042%'`, with a `%` at the start: the match can be anywhere. In MySQL (lesson 3.08) this was another case of "the index can't help". The plan reads the whole table:

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT description
FROM expenses
WHERE description ILIKE '%0042%';
```

Output (the plan is shortened; the numbers are examples):

```text
Gather  (cost=1000.00..20513.49 rows=100 width=16) (actual time=0.098..97.457 rows=1300.00 loops=1)
  ->  Parallel Seq Scan on expenses  (cost=0.00..19503.49 rows=42 width=16) (actual time=1.412..95.354 rows=433.33 loops=3)
        Filter: ((description)::text ~~* '%0042%'::text)
        Rows Removed by Filter: 332910
Execution Time: 97.492 ms
```

PostgreSQL has an extension for this problem. `pg_trgm` splits text into **trigrams**, groups of three letters, and a GIN index on the trigrams can find any part of a word. Extensions are installed with `CREATE EXTENSION` (lesson 10.06):

```sql
CREATE EXTENSION pg_trgm;
CREATE INDEX idx_expenses_description_trgm
  ON expenses USING gin (description gin_trgm_ops);
```

Output:

```text
CREATE EXTENSION
CREATE INDEX
```

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT description
FROM expenses
WHERE description ILIKE '%0042%';
```

Output (the plan is shortened; the numbers are examples):

```text
Bitmap Heap Scan on expenses  (cost=30.02..406.17 rows=100 width=16) (actual time=0.344..1.044 rows=1300.00 loops=1)
  Recheck Cond: ((description)::text ~~* '%0042%'::text)
  Rows Removed by Index Recheck: 38
  Heap Blocks: exact=150
  ->  Bitmap Index Scan on idx_expenses_description_trgm  (cost=0.00..29.99 rows=100 width=0) (actual time=0.330..0.330 rows=1338.00 loops=1)
        Index Cond: ((description)::text ~~* '%0042%'::text)
Execution Time: 1.076 ms
```

The plan before the index was a `Seq Scan` of about 90 milliseconds on this machine. With the index it takes about one millisecond, and the same index works for `LIKE`, `ILIKE` and regular expressions. (`gin_trgm_ops` is the **operator class**: it tells GIN how to split the text.) For real search in documents, with words, stems and ranking, PostgreSQL has a full-text search: lesson 10.10.

### Building an index on a busy table

A plain `CREATE INDEX` blocks every `INSERT`, `UPDATE` and `DELETE` on the table until it is ready. On a small table you don't notice. On a big table in production, that can be minutes of a stopped application. `CREATE INDEX CONCURRENTLY` builds the index **without that lock**: it reads the table twice, takes longer and uses more work, but the application keeps writing. Here it replaces the composite index:

```sql
DROP INDEX idx_expenses_trip_date;
CREATE INDEX CONCURRENTLY idx_expenses_trip_date
  ON expenses (trip_id, spent_on);
```

Output:

```text
DROP INDEX
CREATE INDEX
```

:::warning
`CREATE INDEX CONCURRENTLY` takes longer than a plain one. If it fails half-way, it leaves an **invalid** index (marked in `\d table`): drop it and create it again. `DROP INDEX CONCURRENTLY` exists too.
:::

### What indexes cost

Every index is a copy of some of your data that PostgreSQL must keep up to date. Look at all the indexes that you made in this lesson, and at the table:

```sql
SELECT c.relname AS name,
       pg_size_pretty(pg_relation_size(c.oid)) AS size
FROM pg_class AS c
WHERE c.relname = 'expenses'
   OR c.relname LIKE 'idx\_expenses\_%'
   OR c.relname = 'expenses_pkey'
ORDER BY pg_relation_size(c.oid) DESC;
```

Output (the sizes are examples):

```text
              name              |  size
--------------------------------+---------
 expenses                       | 112 MB
 idx_expenses_lower_description | 30 MB
 idx_expenses_description_trgm  | 24 MB
 expenses_pkey                  | 21 MB
 idx_expenses_trip_date         | 7536 kB
 idx_expenses_details           | 4344 kB
 idx_expenses_unpaid            | 232 kB
(7 rows)
```

Together, the indexes take almost as much space as the table (112 MB). Each one slows every write, and the big ones also use the memory that the database could use for data. So the rule of lesson 3.08 stays: **index what your queries filter, join and sort by, and nothing more.** Remove an index when no query uses it. PostgreSQL counts how often each index is used (the view `pg_stat_user_indexes`, column `idx_scan`), so you can find the ones that are never used. (For the queries that take the most time overall, the extension `pg_stat_statements` keeps a list.)

### Putting it together

The workflow for a slow query is the same each time. Every example in this lesson followed it:

1. Run `EXPLAIN (ANALYZE)` on it. Find the step that takes the time.
2. Compare the estimated and the real rows. If they are far apart, run `ANALYZE`.
3. If a big table is read with a `Seq Scan` to find a few rows, add an index that fits the `WHERE` (B-tree, GIN, partial, expression).
4. Run `EXPLAIN (ANALYZE)` again. Keep the index only if the plan and the time improved.

## 🛠 Try it

Start from the Set-up of this lesson (`setup-10-07.sql`). Every exercise is independent. The numbers in the plans are examples.

1. Show the plan (without running it) of `SELECT * FROM expenses WHERE id = 100;`. Then show the plan of `SELECT * FROM expenses WHERE amount = 250.00;`.
   Expected output: the first plan has an `Index Scan using expenses_pkey`, the second a `Seq Scan` (a `Parallel Seq Scan` under a `Gather` is fine).
2. Create an index named `idx_expenses_amount` on `amount`. Run `EXPLAIN (ANALYZE, BUFFERS OFF)` on `SELECT id FROM expenses WHERE amount = 250.00;`.
   Expected output: a `Bitmap Heap Scan` with a `Bitmap Index Scan on idx_expenses_amount`.
3. Create a partial index named `idx_expenses_unpaid_spent_on` on `spent_on` for the unpaid expenses (`WHERE NOT paid`). Then show the plan, with real numbers, of a query that counts the unpaid expenses from `2023-01-01` on (including that day).
   Expected output: an `Index Only Scan using idx_expenses_unpaid_spent_on` with `Heap Fetches: 0`, and `rows=2623.00` in the actual numbers.
4. Create an expression index named `idx_expenses_upper_description` on `upper(description)`, and show with `EXPLAIN` the plan of `SELECT * FROM expenses WHERE upper(description) = 'RECEIPT 0000777';`.
   Expected output: a plan that uses `idx_expenses_upper_description` (a bitmap scan or an `Index Scan`).
5. Without changing the data, show the plan of `DELETE FROM expenses WHERE id = 1;` **with real timings**, then check that the row is still there.
   Expected output: a plan with `Delete on expenses` and `actual time`, and then a count of `1000031` expenses.

:::solution
```sql
-- 1.
EXPLAIN SELECT * FROM expenses WHERE id = 100;
EXPLAIN SELECT * FROM expenses WHERE amount = 250.00;

-- 2.
CREATE INDEX idx_expenses_amount ON expenses (amount);
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT id FROM expenses WHERE amount = 250.00;

-- 3.
CREATE INDEX idx_expenses_unpaid_spent_on
  ON expenses (spent_on)
  WHERE NOT paid;
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT count(*) FROM expenses
WHERE NOT paid AND spent_on >= '2023-01-01';

-- 4.
CREATE INDEX idx_expenses_upper_description
  ON expenses (upper(description));
EXPLAIN
SELECT * FROM expenses WHERE upper(description) = 'RECEIPT 0000777';

-- 5.
BEGIN;
EXPLAIN (ANALYZE, BUFFERS OFF)
DELETE FROM expenses WHERE id = 1;
ROLLBACK;
SELECT count(*) AS expenses FROM expenses;
```
:::

## 🧾 Recap

- `EXPLAIN` shows the plan, a tree that you read from the inside out. `Seq Scan` reads the whole table, `Index Scan` follows an index to a few rows, `Bitmap Heap Scan` reads the pages that a `Bitmap Index Scan` found, and `Index Only Scan` answers from the index alone.
- `EXPLAIN ANALYZE` runs the query and adds `actual time` and the real `rows`. Wrap `UPDATE` and `DELETE` in `BEGIN` ... `ROLLBACK`. `cost` is in arbitrary units.
- When the estimated and real rows are far apart, run `ANALYZE` to refresh the statistics.
- B-tree is the default. Use `USING gin` for `jsonb` and arrays (`@>`), and the `pg_trgm` extension with a GIN index for `ILIKE '%...%'`. GiST backs ranges and exclusion constraints.
- A partial index (`WHERE` in `CREATE INDEX`) holds only some rows, so it is small, and the query must repeat its condition. An expression index (`lower(description)`) is used only by queries with the same expression.
- `CREATE INDEX CONCURRENTLY` builds an index without blocking writes. Every index slows writes and takes space: keep only the ones that the plans use.

## ⚠️ Common mistakes

**Running `EXPLAIN ANALYZE` on a statement that changes data.** It really executes it:

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
UPDATE trips SET cost = 0 WHERE id = 2;
SELECT id, cost FROM trips WHERE id = 2;
```

Output (the plan is shortened; the numbers are examples):

```text
 Update on trips  (cost=0.15..8.17 rows=0 width=0) (actual time=0.026..0.026 rows=0.00 loops=1)
   ->  Index Scan using trips_pkey on trips  (cost=0.15..8.17 rows=1 width=20) (actual time=0.012..0.012 rows=1.00 loops=1)
         Index Cond: (id = 2)
 Execution Time: 0.031 ms
 id | cost
----+------
  2 | 0.00
```

The cost of trip 2 is now `0.00`, and nothing can undo it. Always write `BEGIN;` before and `ROLLBACK;` after.

**Looking for an index in a small table.** An index exists, but the plan ignores it:

```sql
CREATE INDEX idx_trips_nights ON trips (nights);
EXPLAIN
SELECT title FROM trips WHERE nights = 7;
```

Output (the numbers are examples):

```text
CREATE INDEX
                      QUERY PLAN
-------------------------------------------------------
 Seq Scan on trips  (cost=0.00..1.12 rows=1 width=218)
   Filter: (nights = 7)
(2 rows)
```

The table has ten rows, and one page: reading it costs less than looking at an index first. The planner is right. Test the index on a table of realistic size.

**Using a function on the indexed column.** The index on `spent_on` can't help when the column is inside a function:

```sql
CREATE INDEX idx_expenses_spent_on ON expenses (spent_on);
EXPLAIN
SELECT id, amount FROM expenses
WHERE date_trunc('month', spent_on) = '2023-06-01';
```

Output (the plan is shortened; the numbers are examples):

```text
CREATE INDEX
                                                               QUERY PLAN
----------------------------------------------------------------------------------------------------------------------------------------
 Gather  (cost=1000.00..23086.89 rows=5000 width=10)
   Workers Planned: 2
   ->  Parallel Seq Scan on expenses  (cost=0.00..21586.89 rows=2083 width=10)
         Filter: (date_trunc('month'::text, (spent_on)::timestamp with time zone) = '2023-06-01 00:00:00+00'::timestamp with time zone)
(4 rows)
```

The planner has to compute `date_trunc` for every row, so it reads the whole table. Write the condition as a range on the bare column, and the index works:

```sql
EXPLAIN
SELECT id, amount FROM expenses
WHERE spent_on >= '2023-06-01' AND spent_on < '2023-07-01';
```

Output (the plan is shortened; the numbers are examples):

```text
                                         QUERY PLAN
--------------------------------------------------------------------------------------------
 Bitmap Heap Scan on expenses  (cost=106.36..12565.36 rows=7603 width=10)
   Recheck Cond: ((spent_on >= '2023-06-01'::date) AND (spent_on < '2023-07-01'::date))
   ->  Bitmap Index Scan on idx_expenses_spent_on  (cost=0.00..104.45 rows=7603 width=0)
         Index Cond: ((spent_on >= '2023-06-01'::date) AND (spent_on < '2023-07-01'::date))
(4 rows)
```

Or keep the function, and create an expression index on it.

**Using `CREATE INDEX CONCURRENTLY` inside a transaction.** It builds the index in several steps, each in its own transaction, so a transaction block is not allowed:

```sql
BEGIN;
CREATE INDEX CONCURRENTLY idx_expenses_category
  ON expenses (category);
ROLLBACK;
```

You'll see an error like this:

```text
BEGIN
ERROR:  CREATE INDEX CONCURRENTLY cannot run inside a transaction block
ROLLBACK
```

Run it on its own, outside `BEGIN`. (After the error, the `ROLLBACK` ends the aborted transaction: lesson 10.08 explains why.)

## ❓ Quiz

```quiz
- question: "In a query plan, which line runs first?"
  options: ["The first line at the top", "The most indented line, whose rows go up to its parent", "The line with the highest cost", "The last line of the output"]
  answer: 1
  explanation: "A plan is a tree. The most indented steps run first and pass their rows to the step above them."
- question: "Why is it risky to run `EXPLAIN ANALYZE` on a `DELETE`?"
  options: ["`ANALYZE` makes the statement slower", "It shows only the estimates, so the plan may be wrong", "It really deletes the rows", "It locks the whole database"]
  answer: 2
  explanation: "`EXPLAIN ANALYZE` executes the statement to measure it. Use `BEGIN` and `ROLLBACK` around it, to throw the change away."
- question: "A plan shows `rows=10` as the estimate and `rows=100000` as the real number. What should you try first?"
  options: ["Run `ANALYZE` on the table", "Add more indexes", "Use `VACUUM FULL`", "Rewrite the query with a `CTE`"]
  answer: 0
  explanation: "A far-off estimate means old or missing statistics. `ANALYZE` refreshes them, and the planner can choose a better plan."
- question: "Which index type fits a `jsonb` column searched with `@>`?"
  options: ["A hash index", "A B-tree on the column", "A partial index with `WHERE NOT paid`", "A GIN index"]
  answer: 3
  explanation: "GIN stores the keys and values inside the documents, so it can answer containment. A B-tree only sorts whole values."
- question: "You created an index on `lower(title)`. Which query can use it?"
  options: ["`WHERE title = 'rome'`", "`WHERE lower(title) = 'rome'`", "`WHERE title ILIKE 'rome'`", "`ORDER BY title`"]
  answer: 1
  explanation: "An expression index is used only when the query has the same expression. The other conditions work on `title` itself."
```
