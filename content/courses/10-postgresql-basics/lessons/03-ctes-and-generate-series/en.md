---
title: CTEs, recursive queries & generate_series
summary: Write queries in named steps with WITH, walk a tree with recursive CTEs, build rows with generate_series, and pick rows with DISTINCT ON and LATERAL.
---

## 🎯 Goal

Some questions need several steps: "total the expenses per trip, then keep the trips above 1000". You can nest subqueries (lesson 3.07), but a long query with a subquery inside a subquery is hard to read. PostgreSQL has tools to write the steps one after another, to follow a tree of data, and to make rows that don't exist in any table.

In this lesson you will learn:

- split a query into named steps with `WITH`
- walk a tree of parent and child rows with a recursive CTE, and stop it safely
- create numbers and dates with `generate_series`, and find the gaps
- keep one row per group with `DISTINCT ON`
- run a subquery once per row with `LATERAL`

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-postgres`). Save the file below as `setup-10-03.sql`. It is the Set-up of lessons 10.01 and 10.02, with one new table at the end: `regions`, a tree of regions of the world. Each region has a `parent_id` that points to another row of the same table, and the bottom level points to a country with `country_id`.

```sql
-- file: setup-10-03.sql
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

-- New in this lesson: a tree of regions. A region has a parent, and the
-- bottom level points to a country.
CREATE TABLE regions (
  id INTEGER GENERATED ALWAYS AS IDENTITY,
  name VARCHAR(100) NOT NULL,
  parent_id INTEGER,
  country_id INTEGER,
  PRIMARY KEY (id),
  CONSTRAINT fk_regions_parent
    FOREIGN KEY (parent_id) REFERENCES regions (id),
  CONSTRAINT fk_regions_country
    FOREIGN KEY (country_id) REFERENCES countries (id)
);

INSERT INTO regions (name, parent_id, country_id) VALUES
  ('World', NULL, NULL),
  ('Europe', 1, NULL),
  ('Asia', 1, NULL),
  ('Africa', 1, NULL),
  ('South America', 1, NULL),
  ('Southern Europe', 2, NULL),
  ('Central Europe', 2, NULL),
  ('Northern Europe', 2, NULL),
  ('East Asia', 3, NULL),
  ('Southern Africa', 4, NULL),
  ('Portugal', 6, 1),
  ('Poland', 7, 2),
  ('Germany', 7, 6),
  ('Iceland', 8, 5),
  ('Norway', 8, 8),
  ('Japan', 9, 4),
  ('South Africa', 10, 7),
  ('Brazil', 5, 3);
```

Run it, and open the client, as in lesson 10.01:

```bash
docker exec -i journey-postgres psql -U postgres -d travel_journal -q -v ON_ERROR_STOP=1 < setup-10-03.sql
docker exec -it journey-postgres psql -U postgres -d travel_journal
```

### CTEs: a query in steps

In lesson 3.07 you put a subquery in `FROM` to total the expenses of each trip. A **CTE** (common table expression) does the same with a name, written **before** the main query. It starts with `WITH`:

```sql
WITH spent AS (
  SELECT trip_id, SUM(amount) AS spent
  FROM expenses
  GROUP BY trip_id
)
SELECT t.title,
       co.name AS country,
       t.cost,
       s.spent
FROM trips AS t
JOIN countries AS co ON co.id = t.country_id
LEFT JOIN spent AS s ON s.trip_id = t.id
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

This is the "putting it together" report of lesson 3.07, with the same result. Read it from the top: first make a temporary table called `spent`, with one row per trip, and then use it like any table. The query reads in the order that you think, and the name `spent` explains what the step is.

A CTE exists only for the one statement that it belongs to. After the `;` the name is gone. It is not stored in the database, and it is not a table. MySQL 8 has CTEs as well, but they were not needed in the MySQL lessons.

You can write **several** CTEs in one `WITH`, separated by commas, and a CTE can use the ones above it. Which trips cost more than the average trip?

```sql
WITH spent AS (
  SELECT trip_id, SUM(amount) AS total
  FROM expenses
  GROUP BY trip_id
),
average AS (
  SELECT AVG(total) AS value
  FROM spent
)
SELECT t.title, s.total
FROM trips AS t
JOIN spent AS s ON s.trip_id = t.id
WHERE s.total > (SELECT value FROM average)
ORDER BY s.total DESC;
```

Output:

```text
       title       |  total
-------------------+---------
 Tokyo and Osaka   | 3150.00
 São Paulo and Rio | 2480.00
 Cape Town         | 2210.00
 Reykjavik getaway | 1290.40
(4 rows)
```

The second step, `average`, reads the first one, `spent`. The main query then compares each total with a single value. With nested subqueries, `spent` would have to be written twice.

:::note
A CTE can also change data: `WITH new_trip AS (INSERT ... RETURNING id) ...` uses the row that an `INSERT` made. This lesson only reads data.
:::

### Recursive CTEs

Some data refers to itself. Look at `regions`:

```sql
SELECT id, name, parent_id
FROM regions
WHERE id <= 8
ORDER BY id;
```

Output:

```text
 id |      name       | parent_id
----+-----------------+-----------
  1 | World           |
  2 | Europe          |         1
  3 | Asia            |         1
  4 | Africa          |         1
  5 | South America   |         1
  6 | Southern Europe |         2
  7 | Central Europe  |         2
  8 | Northern Europe |         2
(8 rows)
```

`Europe` (2) has the parent `World` (1), and `Southern Europe` (6) has the parent `Europe`. This is a **tree**: every row has one parent, and the top row has none. How many levels does it have? A normal query can't know. A **recursive CTE** can repeat a step until the tree ends.

It has two parts, joined with `UNION ALL`:

- The **anchor** runs once, and gives the starting rows.
- The **recursive part** refers to the CTE itself. It runs again and again, each time on the rows that the previous round added, and adds new rows.

It stops when a round adds **no** new rows. You must write `WITH RECURSIVE`. Here is the smallest example, which counts to 5:

```sql
WITH RECURSIVE counter(n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1
  FROM counter
  WHERE n < 5
)
SELECT n
FROM counter;
```

Output:

```text
 n
---
 1
 2
 3
 4
 5
(5 rows)
```

The list of names in brackets, `counter(n)`, names the columns. Step by step:

| Round | What runs | Rows added |
|---|---|---|
| start | the anchor, `SELECT 1` | `1` |
| 1 | the recursive part on `1` | `2` |
| 2 | on `2` | `3` |
| 3 | on `3` | `4` |
| 4 | on `4` | `5` |
| 5 | on `5`: `WHERE n < 5` is false | nothing, so it stops |

Now the real tree. All the regions under `Europe`, with the level (`depth`) and the path from the top. The anchor is the row `Europe`; the recursive part joins `regions` to the rows found so far, to find their children:

```sql
WITH RECURSIVE tree AS (
  SELECT id, name, country_id, 0 AS depth, name::text AS path
  FROM regions
  WHERE name = 'Europe'
  UNION ALL
  SELECT r.id, r.name, r.country_id, tree.depth + 1,
         tree.path || ' > ' || r.name
  FROM regions AS r
  JOIN tree ON r.parent_id = tree.id
)
SELECT depth, path
FROM tree
ORDER BY path;
```

Output:

```text
 depth |                path
-------+-------------------------------------
     0 | Europe
     1 | Europe > Central Europe
     2 | Europe > Central Europe > Germany
     2 | Europe > Central Europe > Poland
     1 | Europe > Northern Europe
     2 | Europe > Northern Europe > Iceland
     2 | Europe > Northern Europe > Norway
     1 | Europe > Southern Europe
     2 | Europe > Southern Europe > Portugal
(9 rows)
```

The rounds, and the rows each one adds:

| Round | Rows added |
|---|---|
| anchor | `Europe` (depth 0) |
| 1 | the children of `Europe`: `Southern Europe`, `Central Europe`, `Northern Europe` (depth 1) |
| 2 | the children of those three: `Portugal`, `Poland`, `Germany`, `Iceland`, `Norway` (depth 2) |
| 3 | the children of the countries: none, so it stops |

`name::text` makes the type of the `path` column in the anchor the same as in the recursive part (`text`). Without it, PostgreSQL would complain that the types don't match. To walk **up** a tree, start at a leaf, and join the other way round (`r.id = tree.parent_id`).

The rows that have a `country_id` are countries. Join them to `trips` to answer "which trips were in Europe?":

```sql
WITH RECURSIVE tree AS (
  SELECT id, name, country_id
  FROM regions
  WHERE name = 'Europe'
  UNION ALL
  SELECT r.id, r.name, r.country_id
  FROM regions AS r
  JOIN tree ON r.parent_id = tree.id
)
SELECT t.title, t.start_date, tree.name AS region
FROM tree
JOIN trips AS t ON t.country_id = tree.country_id
ORDER BY t.start_date;
```

Output:

```text
        title        | start_date |  region
---------------------+------------+----------
 Lisbon in March     | 2024-03-14 | Portugal
 Kraków city break   | 2024-05-02 | Poland
 Lisbon and Porto    | 2024-09-05 | Portugal
 Kraków in winter    | 2025-01-09 | Poland
 Reykjavik getaway   | 2025-02-21 | Iceland
 Berlin long weekend | 2025-04-18 | Germany
(6 rows)
```

### Stopping a recursion

A recursive query that never runs out of rows runs until the server is out of memory. In a tree, that happens when the data has a **cycle**: a region that is its own ancestor, by a mistake. Make one on purpose: the parent of `Europe` becomes `Southern Europe`, whose parent is `Europe`:

```sql
UPDATE regions SET parent_id = 6 WHERE name = 'Europe';
```

Output:

```text
UPDATE 1
```

Now `Europe` leads to `Southern Europe`, which leads back to `Europe`, and the query above would never stop. The usual guard is the `depth` column and a limit in the recursive part: `WHERE tree.depth < 4`. The query below counts the rows added at each depth. It stops, and you can see the loop: `Europe` comes back at depth 2 and 4.

```sql
WITH RECURSIVE tree AS (
  SELECT id, name, 0 AS depth
  FROM regions
  WHERE name = 'Europe'
  UNION ALL
  SELECT r.id, r.name, tree.depth + 1
  FROM regions AS r
  JOIN tree ON r.parent_id = tree.id
  WHERE tree.depth < 4
)
SELECT depth,
       count(*) AS found,
       count(*) FILTER (WHERE name = 'Europe') AS europe
FROM tree
GROUP BY depth
ORDER BY depth;
```

Output:

```text
 depth | found | europe
-------+-------+--------
     0 |     1 |      1
     1 |     3 |      0
     2 |     6 |      1
     3 |     3 |      0
     4 |     6 |      1
(5 rows)
```

Repair the data again:

```sql
UPDATE regions SET parent_id = 1 WHERE name = 'Europe';
```

Output:

```text
UPDATE 1
```

:::tip
Write a depth guard in every recursive query on data you don't fully control. Choose a limit a little above the deepest tree you expect. If the rows can repeat exactly, `UNION` (without `ALL`) removes duplicates, and a loop of identical rows ends by itself. PostgreSQL also has a `CYCLE` clause that detects loops for you.
:::

### generate_series: rows from nothing

`generate_series(start, stop)` returns a row for every number from `start` to `stop`, and a third argument is the step. It is a function that returns many rows, so you use it in `FROM`:

```sql
SELECT n, n * n AS square
FROM generate_series(1, 5) AS g(n);
```

Output:

```text
 n | square
---+--------
 1 |      1
 2 |      4
 3 |      9
 4 |     16
 5 |     25
(5 rows)
```

With a step of 3, `generate_series(1, 10, 3)` gives `1`, `4`, `7` and `10`. It works with dates too, with an **interval** as the step (lesson 10.02). The result is timestamps, so cast it back to `date`. This is the calendar of the trip `Lisbon in March`, one row for each of its 5 days:

```sql
SELECT generate_series(t.start_date,
                       t.start_date + t.nights - 1,
                       interval '1 day')::date AS day
FROM trips AS t
WHERE t.id = 1;
```

Output:

```text
    day
------------
 2024-03-14
 2024-03-15
 2024-03-16
 2024-03-17
 2024-03-18
(5 rows)
```

What is it good for? Data has holes: a day with no expenses is **missing** from `expenses`, so a query on that table can't show it. A calendar that has every day, joined with a `LEFT JOIN`, can. Put the calendar in a CTE, and look for the days with no match, as in lesson 3.07:

```sql
WITH days AS (
  SELECT t.id AS trip_id,
         generate_series(t.start_date,
                         t.start_date + t.nights - 1,
                         interval '1 day')::date AS day
  FROM trips AS t
  WHERE t.id = 1
)
SELECT d.day
FROM days AS d
LEFT JOIN expenses AS e
       ON e.trip_id = d.trip_id AND e.spent_on = d.day
WHERE e.id IS NULL
ORDER BY d.day;
```

Output:

```text
    day
------------
 2024-03-15
 2024-03-18
(2 rows)
```

The Lisbon trip has no expense on two of its five days. The condition on `spent_on` is in `ON`, not in `WHERE`, because of the rule you learned in lesson 3.07.

### DISTINCT ON: one row per group

"The largest expense of each trip." In MySQL, this needed a subquery. PostgreSQL has `DISTINCT ON (columns)`: from the rows that share the same values in those columns, it keeps only the **first** one. First means first in the `ORDER BY`:

```sql
SELECT DISTINCT ON (t.id)
       t.title, e.description, e.amount
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
ORDER BY t.id, e.amount DESC, e.id;
```

Output:

```text
        title        |     description     | amount
---------------------+---------------------+---------
 Lisbon in March     | Hotel, 5 nights     |  300.00
 Kraków city break   | Apartment, 3 nights |  150.00
 São Paulo and Rio   | Return flight       | 1200.00
 Lisbon and Porto    | Hotel, 4 nights     |  260.00
 Tokyo and Osaka     | Return flight       | 1400.00
 Kraków in winter    | Hostel, 2 nights    |   80.00
 Reykjavik getaway   | Flight              |  520.40
 Berlin long weekend | Hotel, 3 nights     |  210.00
 Cape Town           | Return flight       |  980.00
(9 rows)
```

The `ORDER BY` has two jobs. It **groups** the rows: it must begin with the `DISTINCT ON` columns (`t.id`), or PostgreSQL returns an error. And what comes after decides which row is first in each group: here the largest `amount`, then the smaller `id` if two amounts are the same, so the result is the same every time. For "the latest expense of each trip", sort by `e.spent_on DESC` instead.

Each trip appears once. Kyoto has no expenses, and the inner join removes it. Without `ORDER BY`, `DISTINCT ON` would keep an arbitrary row of each group.

### LATERAL: a subquery for each row

What if you want the **two** largest expenses per trip? `DISTINCT ON` keeps one. A subquery in `FROM` can't see the other tables in the same `FROM`, unless you write `LATERAL`. Then it runs **once for every row** to its left, and it can use that row's columns:

```sql
SELECT t.title, best.description, best.amount
FROM trips AS t
CROSS JOIN LATERAL (
  SELECT e.description, e.amount
  FROM expenses AS e
  WHERE e.trip_id = t.id
  ORDER BY e.amount DESC
  LIMIT 2
) AS best
WHERE t.id <= 3
ORDER BY t.id, best.amount DESC;
```

Output:

```text
       title       |     description     | amount
-------------------+---------------------+---------
 Lisbon in March   | Hotel, 5 nights     |  300.00
 Lisbon in March   | Return flight       |  180.00
 Kraków city break | Apartment, 3 nights |  150.00
 Kraków city break | Train tickets       |   90.50
 São Paulo and Rio | Return flight       | 1200.00
 São Paulo and Rio | Hotel and hostel    |  900.00
(6 rows)
```

The subquery uses `t.id`, a column of the trip on its left, and keeps two rows for it. `LIMIT` inside is what makes this useful: a `LIMIT` in a normal join would apply to the whole result. Use `LEFT JOIN LATERAL (...) AS best ON true` when a trip without any expenses should stay in the result with empty cells.

Window functions (lesson 10.04) solve the "top rows per group" problem in another way. `LATERAL` is also the tool for calling a function that returns rows, with arguments from each row.

### Putting it together

A day-by-day report for the trip `Tokyo and Osaka`: every day of the 12 nights, and how much was spent. Two CTEs: the calendar, and the total of each day that has expenses. The `LEFT JOIN` keeps the quiet days, and `COALESCE` shows `0` for them:

```sql
WITH days AS (
  SELECT generate_series(t.start_date,
                         t.start_date + t.nights - 1,
                         interval '1 day')::date AS day
  FROM trips AS t
  WHERE t.id = 5
),
daily AS (
  SELECT spent_on, SUM(amount) AS spent
  FROM expenses
  WHERE trip_id = 5
  GROUP BY spent_on
)
SELECT d.day, COALESCE(x.spent, 0) AS spent
FROM days AS d
LEFT JOIN daily AS x ON x.spent_on = d.day
ORDER BY d.day;
```

Output:

```text
    day     |  spent
------------+---------
 2024-10-11 | 2500.00
 2024-10-12 |       0
 2024-10-13 |       0
 2024-10-14 |  450.00
 2024-10-15 |       0
 2024-10-16 |  200.00
 2024-10-17 |       0
 2024-10-18 |       0
 2024-10-19 |       0
 2024-10-20 |       0
 2024-10-21 |       0
 2024-10-22 |       0
(12 rows)
```

## 🛠 Try it

Start from the Set-up of this lesson (`setup-10-03.sql`). Every exercise is independent.

1. With a CTE named `spent` (the total of the expenses of each trip), show the title and the total of the trips that spent more than `2000`, with the largest first.
   Expected output: 3 rows: `Tokyo and Osaka` `3150.00`, `São Paulo and Rio` `2480.00`, `Cape Town` `2210.00`.
2. With a recursive CTE, count the countries (the regions with a `country_id`) under `Europe`.
   Expected output: `5`.
3. Show every day of the trip `Kraków city break` (id `2`) and the total spent on that day, `0` when nothing was spent. Use `generate_series`.
   Expected output: 3 rows: `2024-05-02` `240.50`, `2024-05-03` `70.00`, `2024-05-04` `0`.
4. Show the most recent expense of each trip: the trip id, the description and the date. Use `DISTINCT ON`, and break ties with the larger `id`.
   Expected output: 9 rows. For trip `1`: `Tram 28 and a museum` on `2024-03-17`. For trip `10`: `Safari day` on `2025-09-18`.
5. Show the two largest expenses of the trips `5` and `10`: the title, the description and the amount. Use `LATERAL`. Sort by trip id, then by amount, largest first.
   Expected output: 4 rows: `Tokyo and Osaka` `Return flight` `1400.00`, `Tokyo and Osaka` `Hotels` `1100.00`, `Cape Town` `Return flight` `980.00`, `Cape Town` `Guesthouse, 9 nights` `760.00`.

:::solution
```sql
-- 1.
WITH spent AS (
  SELECT trip_id, SUM(amount) AS total
  FROM expenses
  GROUP BY trip_id
)
SELECT t.title, s.total
FROM trips AS t
JOIN spent AS s ON s.trip_id = t.id
WHERE s.total > 2000
ORDER BY s.total DESC;

-- 2.
WITH RECURSIVE tree AS (
  SELECT id, country_id
  FROM regions
  WHERE name = 'Europe'
  UNION ALL
  SELECT r.id, r.country_id
  FROM regions AS r
  JOIN tree ON r.parent_id = tree.id
)
SELECT count(*) AS countries
FROM tree
WHERE country_id IS NOT NULL;

-- 3.
WITH days AS (
  SELECT generate_series(start_date, start_date + nights - 1,
                         interval '1 day')::date AS day
  FROM trips
  WHERE id = 2
),
daily AS (
  SELECT spent_on, SUM(amount) AS spent
  FROM expenses
  WHERE trip_id = 2
  GROUP BY spent_on
)
SELECT d.day, COALESCE(x.spent, 0) AS spent
FROM days AS d
LEFT JOIN daily AS x ON x.spent_on = d.day
ORDER BY d.day;

-- 4.
SELECT DISTINCT ON (trip_id) trip_id, description, spent_on
FROM expenses
ORDER BY trip_id, spent_on DESC, id DESC;

-- 5.
SELECT t.title, best.description, best.amount
FROM trips AS t
CROSS JOIN LATERAL (
  SELECT e.description, e.amount
  FROM expenses AS e
  WHERE e.trip_id = t.id
  ORDER BY e.amount DESC
  LIMIT 2
) AS best
WHERE t.id IN (5, 10)
ORDER BY t.id, best.amount DESC;
```
:::

## 🧾 Recap

- `WITH name AS (...)` writes a step with a name before the main query. You can chain several CTEs, and a CTE can use the ones above it. It lives only for its statement.
- A recursive CTE (`WITH RECURSIVE`) has an anchor part and a recursive part joined with `UNION ALL`. It repeats on the rows of the last round, and stops when a round adds no rows.
- Guard recursive queries with a depth limit (`WHERE tree.depth < 10`), because a cycle in the data never ends.
- `generate_series(a, b, step)` creates numbers or dates. Cast date results back with `::date`, and `LEFT JOIN` the calendar to find the gaps.
- `DISTINCT ON (x)` keeps the first row per `x`. The `ORDER BY` must start with `x`, and decides which row is first.
- `LATERAL` lets a subquery in `FROM` use the columns of the tables on its left, so it runs once per row. It gives the top N rows per group.

## ⚠️ Common mistakes

**Using a CTE after its statement.** The name exists only inside the statement it belongs to:

```sql
WITH recent AS (SELECT id FROM trips WHERE start_date >= '2025-01-01')
SELECT count(*) FROM recent;
```

The query works. Now use the name in the next statement:

```sql
SELECT * FROM recent;
```

You'll see an error like this:

```text
ERROR:  relation "recent" does not exist
LINE 1: SELECT * FROM recent;
                      ^
```

Repeat the `WITH` in the new statement, or keep the data in a table or a view (lesson 10.09).

**Forgetting `RECURSIVE`.** A CTE that refers to itself needs the keyword:

```sql
WITH counter(n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM counter WHERE n < 5
)
SELECT n FROM counter;
```

You'll see an error like this:

```text
ERROR:  relation "counter" does not exist
LINE 4:   SELECT n + 1 FROM counter WHERE n < 5
                            ^
DETAIL:  There is a WITH item named "counter", but it cannot be referenced from this part of the query.
HINT:  Use WITH RECURSIVE, or re-order the WITH items to remove forward references.
```

Write `WITH RECURSIVE counter(n) AS (...)`.

**A `DISTINCT ON` that doesn't match the `ORDER BY`.**

```sql
SELECT DISTINCT ON (trip_id) trip_id, amount
FROM expenses
ORDER BY amount DESC;
```

You'll see an error like this:

```text
ERROR:  SELECT DISTINCT ON expressions must match initial ORDER BY expressions
LINE 1: SELECT DISTINCT ON (trip_id) trip_id, amount
                            ^
```

Start the `ORDER BY` with the `DISTINCT ON` column: `ORDER BY trip_id, amount DESC`.

**Forgetting `LATERAL`.** A normal subquery in `FROM` can't see the other tables:

```sql
SELECT t.title, x.amount
FROM trips AS t
CROSS JOIN (SELECT amount
            FROM expenses AS e
            WHERE e.trip_id = t.id
            LIMIT 2) AS x;
```

You'll see an error like this:

```text
ERROR:  invalid reference to FROM-clause entry for table "t"
LINE 5:             WHERE e.trip_id = t.id
                                      ^
DETAIL:  There is an entry for table "t", but it cannot be referenced from this part of the query.
HINT:  To reference that table, you must mark this subquery with LATERAL.
```

Write `CROSS JOIN LATERAL (...)`, as in this lesson.

## ❓ Quiz

```quiz
- question: "A statement starts with `WITH totals AS (...) SELECT ...;`. Where can you use the name `totals`?"
  options: ["In every later statement of the session", "In any query on the same database", "Only in that one statement", "Only in the `WITH` clause itself"]
  answer: 2
  explanation: "A CTE is a name for one statement. When the statement ends, the name is gone."
- question: "What makes a recursive CTE stop?"
  options: ["A round of the recursive part adds no new rows", "It always stops after 100 rounds", "The anchor part returns an empty result", "The `UNION ALL` removes the duplicates"]
  answer: 0
  explanation: "Each round works on the rows of the previous round. When it finds nothing new, the recursion ends. A cycle in the data would keep finding rows, so add a depth limit."
- question: "How many rows does `SELECT generate_series(1, 10, 3)` return?"
  options: ["3", "10", "4", "9"]
  answer: 2
  explanation: "The values are 1, 4, 7 and 10. The stop value is included when the step reaches it."
- question: "A query has `SELECT DISTINCT ON (trip_id) ... ORDER BY trip_id, amount DESC`. Which row does it keep for each trip?"
  options: ["The row with the smallest amount", "The first row that was inserted", "A random row", "The row with the largest amount"]
  answer: 3
  explanation: "`DISTINCT ON` keeps the first row of each group in the `ORDER BY`. With `amount DESC`, that is the largest."
- question: "What does `LATERAL` allow in a subquery in `FROM`?"
  options: ["To use columns of the tables on its left, so it runs once per row", "To return more than one column", "To run faster than a join", "To change the rows of the outer table"]
  answer: 0
  explanation: "Without `LATERAL`, a subquery in `FROM` can't see the other tables of the same `FROM`. With it, it can, for each row."
```
