---
title: Window functions
summary: Keep every row and add a total, a rank, a running sum or the previous row's value next to it, with OVER, PARTITION BY, frames, LAG and LEAD.
---

## 🎯 Goal

`GROUP BY` (lesson 3.05) answers questions about groups, but it throws the individual rows away. Often you want both: every expense, and next to it the total of its trip. A window function gives you that, without collapsing anything.

In this lesson you will learn:

- add a total or an average next to every row with `OVER` and `PARTITION BY`
- number and rank rows with `ROW_NUMBER`, `RANK` and `DENSE_RANK`
- build running totals and moving averages, and understand frames
- read the previous or the next row with `LAG` and `LEAD`
- pick the top rows of each group with a CTE

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-postgres`). Save the file below as `setup-10-04.sql`. It is the travel journal of lesson 10.01, the same tables and rows.

```sql
-- file: setup-10-04.sql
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
docker exec -i journey-postgres psql -U postgres -d travel_journal -q -v ON_ERROR_STOP=1 < setup-10-04.sql
docker exec -it journey-postgres psql -U postgres -d travel_journal
```

### Rows or totals: the problem

Here are the expenses of two trips, with `GROUP BY`:

```sql
SELECT trip_id, SUM(amount) AS trip_total
FROM expenses
WHERE trip_id IN (1, 2)
GROUP BY trip_id
ORDER BY trip_id;
```

Output:

```text
 trip_id | trip_total
---------+------------
       1 |     640.00
       2 |     310.50
(2 rows)
```

Seven expense rows became two rows. The descriptions and the amounts are gone, because a group has only one row in the result. What if you want each expense **and** the total of its trip, to see how big each one is? In lesson 3.07 you could join the table with a subquery of totals. A **window function** is shorter, and it is the topic of this lesson.

A window function does a calculation over a set of rows, like an aggregate does, but it **keeps every row** and puts the answer in a new column.

### OVER: the window

You write a window function as a function call followed by `OVER (...)`. The simplest case is an empty `OVER ()`: the **window** (the set of rows the function sees) is the whole result.

```sql
SELECT description,
       amount,
       SUM(amount) OVER () AS all_spent
FROM expenses
WHERE trip_id = 2
ORDER BY id;
```

Output:

```text
      description      | amount | all_spent
-----------------------+--------+-----------
 Train tickets         |  90.50 |    310.50
 Apartment, 3 nights   | 150.00 |    310.50
 Restaurants and cafes |  70.00 |    310.50
(3 rows)
```

`SUM` is the aggregate you know from lesson 3.05. With `OVER`, it stops being a "collapse" and becomes a window function: every row stays, and every row gets the same total, `310.50`.

Any aggregate works this way: `SUM`, `AVG`, `COUNT`, `MIN` and `MAX`. The `WHERE` runs first, so the window contains only the rows of trip 2.

### PARTITION BY: one window per group

A total over all rows is rarely what you want. `PARTITION BY` splits the rows into groups, and every row sees only the rows of its own group, as with `GROUP BY`, but without collapsing them:

```text
trip_id  amount        window of the row
   1      180.00  ┐
   1      300.00  │ trip 1: SUM = 640.00
   1      120.00  │
   1       40.00  ┘
   2       90.50  ┐
   2      150.00  │ trip 2: SUM = 310.50
   2       70.00  ┘
```

In SQL:

```sql
SELECT trip_id,
       description,
       amount,
       SUM(amount) OVER (PARTITION BY trip_id) AS trip_total
FROM expenses
WHERE trip_id IN (1, 2)
ORDER BY id;
```

Output:

```text
 trip_id |      description      | amount | trip_total
---------+-----------------------+--------+------------
       1 | Return flight         | 180.00 |     640.00
       1 | Hotel, 5 nights       | 300.00 |     640.00
       1 | Restaurants           | 120.00 |     640.00
       1 | Tram 28 and a museum  |  40.00 |     640.00
       2 | Train tickets         |  90.50 |     310.50
       2 | Apartment, 3 nights   | 150.00 |     310.50
       2 | Restaurants and cafes |  70.00 |     310.50
(7 rows)
```

Now the amount and the trip total are on the same row, so you can calculate with them. This is each expense as a share of its trip:

```sql
SELECT description,
       amount,
       round(100 * amount / SUM(amount) OVER (PARTITION BY trip_id), 1)
         AS pct
FROM expenses
WHERE trip_id = 1
ORDER BY id;
```

Output:

```text
     description      | amount | pct
----------------------+--------+------
 Return flight        | 180.00 | 28.1
 Hotel, 5 nights      | 300.00 | 46.9
 Restaurants          | 120.00 | 18.8
 Tram 28 and a museum |  40.00 |  6.3
(4 rows)
```

You can't do this with `GROUP BY` alone: the `amount` of one row and the `SUM` of the group can't be in the same result row.

:::note
MySQL 8 has window functions too, with the same `OVER (PARTITION BY ... ORDER BY ...)` syntax. Everything in this lesson works there, apart from small differences in the details.
:::

### Ranking: ROW_NUMBER, RANK and DENSE_RANK

Some window functions don't aggregate. They **number** the rows of the window. They need an `ORDER BY` inside `OVER`, which says in which order to count. Here are the expenses of trips 1 and 4, from the largest:

```sql
SELECT description,
       amount,
       ROW_NUMBER() OVER (ORDER BY amount DESC, id) AS row_number,
       RANK() OVER (ORDER BY amount DESC) AS rank,
       DENSE_RANK() OVER (ORDER BY amount DESC) AS dense_rank
FROM expenses
WHERE trip_id IN (1, 4)
ORDER BY amount DESC, id;
```

Output:

```text
     description      | amount | row_number | rank | dense_rank
----------------------+--------+------------+------+------------
 Hotel, 5 nights      | 300.00 |          1 |    1 |          1
 Hotel, 4 nights      | 260.00 |          2 |    2 |          2
 Return flight        | 180.00 |          3 |    3 |          3
 Flight               | 140.75 |          4 |    4 |          4
 Restaurants          | 120.00 |          5 |    5 |          5
 Restaurants          | 120.00 |          6 |    5 |          5
 Tram 28 and a museum |  40.00 |          7 |    7 |          6
(7 rows)
```

Two expenses are tied at `120.00`. The three functions treat the tie differently:

- `ROW_NUMBER()` gives every row its own number, `1, 2, 3, ...`. Rows that tie get different numbers, in an order you don't control unless you add a tie-breaker (here `id`). It never repeats.
- `RANK()` gives tied rows the **same** number and then skips: `5, 5, 7`. This is how a sports table works.
- `DENSE_RANK()` gives tied rows the same number and doesn't skip: `5, 5, 6`.

The functions take no argument, so the parentheses are empty. There are more of them, like `NTILE` (cut the rows into equal buckets) and `PERCENT_RANK`, but these three are the ones you will use most.

Ranking per group needs both parts: `OVER (PARTITION BY trip_id ORDER BY amount DESC)` numbers the expenses from 1 again inside every trip. You will use that at the end of the lesson.

### ORDER BY inside OVER: running totals

`ORDER BY` inside `OVER` does something more with an aggregate: the window **grows** row by row. A **running total** (the sum so far) is the standard example. This is the money spent so far on trip 1, day by day:

```sql
SELECT spent_on,
       description,
       amount,
       SUM(amount) OVER (ORDER BY spent_on, id) AS spent_so_far
FROM expenses
WHERE trip_id = 1
ORDER BY spent_on, id;
```

Output:

```text
  spent_on  |     description      | amount | spent_so_far
------------+----------------------+--------+--------------
 2024-03-14 | Return flight        | 180.00 |       180.00
 2024-03-14 | Hotel, 5 nights      | 300.00 |       480.00
 2024-03-16 | Restaurants          | 120.00 |       600.00
 2024-03-17 | Tram 28 and a museum |  40.00 |       640.00
(4 rows)
```

Each row sums the rows from the first one **up to itself**. Without `ORDER BY`, as in the examples above, the window was the whole group. With `ORDER BY`, it ends at the current row. Add `PARTITION BY trip_id` to restart the total for every trip.

Which rows a window contains is called its **frame**. That brings us to a surprise.

### Frames, and the trap with ties

By default, when `OVER` has an `ORDER BY`, the frame is "from the first row to the current row, **and also every row that has the same `ORDER BY` value as the current row**" (this is called `RANGE` mode). Look at what happens when the `ORDER BY` is only the date, and two expenses share one date:

```sql
SELECT spent_on,
       description,
       amount,
       SUM(amount) OVER (ORDER BY spent_on) AS spent_so_far
FROM expenses
WHERE trip_id = 1
ORDER BY spent_on, id;
```

Output:

```text
  spent_on  |     description      | amount | spent_so_far
------------+----------------------+--------+--------------
 2024-03-14 | Return flight        | 180.00 |       480.00
 2024-03-14 | Hotel, 5 nights      | 300.00 |       480.00
 2024-03-16 | Restaurants          | 120.00 |       600.00
 2024-03-17 | Tram 28 and a museum |  40.00 |       640.00
(4 rows)
```

The first two rows are from the same day, so they are **peers**, and each sees the other: both show `480.00`, not `180.00` and then `480.00`. A running total that jumps for two rows at once is rarely what you wanted.

There are two fixes. The best one is a unique `ORDER BY`, as in the running total above (`ORDER BY spent_on, id`): then no two rows are peers. The other is to write the frame yourself after the `ORDER BY`, with `ROWS` instead of the default `RANGE`:

```text
SUM(amount) OVER (
  ORDER BY spent_on
  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
)
```

`ROWS` counts physical rows, not values, so peers don't matter. But the order of two rows with the same date is still not defined, so a unique `ORDER BY` stays the better habit. The parts of a frame are:

- `UNBOUNDED PRECEDING`: the first row of the partition
- `n PRECEDING`: `n` rows before the current row
- `CURRENT ROW`: the row itself
- `n FOLLOWING` and `UNBOUNDED FOLLOWING`: the same, forward

A frame with a fixed size gives a **moving average**: the average of the current row and the two rows before it. Here are the expenses of trip 3, which smooths out the changes:

```sql
SELECT description,
       amount,
       round(AVG(amount) OVER (
         ORDER BY spent_on, id
         ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
       ), 2) AS moving_avg
FROM expenses
WHERE trip_id = 3
ORDER BY spent_on, id;
```

Output:

```text
    description     | amount  | moving_avg
--------------------+---------+------------
 Return flight      | 1200.00 |    1200.00
 Hotel and hostel   |  900.00 |    1050.00
 Food and drinks    |  280.00 |     793.33
 Beach day and tour |  100.00 |     426.67
(4 rows)
```

The first row has no rows before it, so its average is just itself. The second averages 2 rows, and from the third row on, the frame always has 3 rows. This picture shows the frame of the last row:

```text
amount   frame of the 4th row
1200.00
 900.00  ┐
 280.00  │ 3 rows: 900, 280, 100
 100.00  ┘ current row
```

:::warning
A window with `ORDER BY` and no frame uses `RANGE ... CURRENT ROW`, which includes ties. If the `ORDER BY` columns are not unique, either add a unique column to it or write `ROWS` explicitly.
:::

### LAG and LEAD: the neighbouring rows

`LAG(column)` gives the value of the **previous** row, and `LEAD(column)` the value of the **next** row, in the window's order. They don't aggregate and don't use a frame. They answer questions like "how many days between one trip and the next?":

```sql
SELECT title,
       start_date,
       start_date - LAG(start_date + nights)
                      OVER (ORDER BY start_date) AS days_at_home,
       LEAD(title) OVER (ORDER BY start_date) AS next_trip
FROM trips
ORDER BY start_date;
```

Output:

```text
        title        | start_date | days_at_home |      next_trip
---------------------+------------+--------------+---------------------
 Lisbon in March     | 2024-03-14 |              | Kraków city break
 Kraków city break   | 2024-05-02 |           44 | São Paulo and Rio
 São Paulo and Rio   | 2024-07-20 |           76 | Lisbon and Porto
 Lisbon and Porto    | 2024-09-05 |           37 | Tokyo and Osaka
 Tokyo and Osaka     | 2024-10-11 |           32 | Kraków in winter
 Kraków in winter    | 2025-01-09 |           78 | Reykjavik getaway
 Reykjavik getaway   | 2025-02-21 |           41 | Berlin long weekend
 Berlin long weekend | 2025-04-18 |           52 | Kyoto in June
 Kyoto in June       | 2025-06-05 |           45 | Cape Town
 Cape Town           | 2025-09-12 |           92 |
(10 rows)
```

`start_date + nights` is the day the previous trip ended, and subtracting it from this trip's start date gives the days between them. The first trip has no previous row, so `LAG` returns `NULL`, and the last trip has no next row, so `LEAD` returns `NULL`. The `WHERE` of this query would change the result: window functions run after `WHERE`, so a `WHERE start_date >= '2025-01-01'` would remove the earlier trips **before** `LAG` can look at them, and the first trip left would get `NULL`. To filter on a window result, or to keep the neighbours, do the window step in a CTE or a subquery first, as in the next sections.

A second argument sets the offset (`LAG(x, 2)` looks two rows back) and a third one a default value instead of `NULL`: `LAG(x, 1, 0)`.

### A named WINDOW

When several functions use the same window, repeat yourself less with a `WINDOW` clause, after `HAVING` and before `ORDER BY`. You name the window once, and write the name in `OVER`:

```sql
SELECT trip_id,
       description,
       amount,
       ROW_NUMBER() OVER w AS nr,
       SUM(amount) OVER w AS spent_so_far
FROM expenses
WHERE trip_id IN (2, 4)
WINDOW w AS (PARTITION BY trip_id ORDER BY spent_on, id)
ORDER BY trip_id, nr;
```

Output:

```text
 trip_id |      description      | amount | nr | spent_so_far
---------+-----------------------+--------+----+--------------
       2 | Train tickets         |  90.50 |  1 |        90.50
       2 | Apartment, 3 nights   | 150.00 |  2 |       240.50
       2 | Restaurants and cafes |  70.00 |  3 |       310.50
       4 | Flight                | 140.75 |  1 |       140.75
       4 | Hotel, 4 nights       | 260.00 |  2 |       400.75
       4 | Restaurants           | 120.00 |  3 |       520.75
(6 rows)
```

### Top N per group

A common job: "the two largest expenses of each trip". The ranking is the right tool, but this does not work:

```sql
SELECT trip_id, description, amount
FROM expenses
WHERE ROW_NUMBER() OVER (PARTITION BY trip_id
                         ORDER BY amount DESC) <= 2;
```

You'll see an error like this:

```text
ERROR:  window functions are not allowed in WHERE
LINE 3: WHERE ROW_NUMBER() OVER (PARTITION BY trip_id
              ^
```

Remember the order of steps from lesson 3.05: `FROM`, `WHERE`, `GROUP BY`, `HAVING`, then `SELECT`. The window functions are calculated **after** `WHERE`, `GROUP BY` and `HAVING`, together with the `SELECT` list. So when `WHERE` runs, the numbers don't exist yet.

The fix is to calculate the number in a step of its own, and filter in the next. That is exactly what a CTE (lesson 10.03) is for:

```sql
WITH ranked AS (
  SELECT trip_id,
         description,
         amount,
         ROW_NUMBER() OVER (
           PARTITION BY trip_id
           ORDER BY amount DESC, id
         ) AS nr
  FROM expenses
)
SELECT trip_id, description, amount, nr
FROM ranked
WHERE nr <= 2 AND trip_id IN (1, 2)
ORDER BY trip_id, nr;
```

Output:

```text
 trip_id |     description     | amount | nr
---------+---------------------+--------+----
       1 | Hotel, 5 nights     | 300.00 |  1
       1 | Return flight       | 180.00 |  2
       2 | Apartment, 3 nights | 150.00 |  1
       2 | Train tickets       |  90.50 |  2
(4 rows)
```

The CTE numbers every expense inside its trip, and the main query keeps the first two. If you want ties to stay together (all the expenses that are second-largest), use `RANK()` instead of `ROW_NUMBER()`. Then you can get more than `N` rows.

You have met two other ways to do this in lesson 10.03. `DISTINCT ON` is the shortest for the **top 1**, and it only gives one row per group. `LATERAL` with `LIMIT` works for any `N`, and it can be fast when the table has an index to find the rows. The window-function version is the most flexible one (ties, the rank itself in the output), and works in MySQL too.

### Putting it together

A window function runs after `GROUP BY`, so it can use the result of an aggregate. A report for the trip `Lisbon in March` and the trip `Kraków city break`: per day, how much was spent, the running total of the trip and the share of that day:

```sql
SELECT trip_id,
       spent_on,
       SUM(amount) AS day_total,
       SUM(SUM(amount)) OVER (
         PARTITION BY trip_id ORDER BY spent_on
       ) AS running_total,
       round(100 * SUM(amount)
             / SUM(SUM(amount)) OVER (PARTITION BY trip_id), 1)
         AS pct_of_trip
FROM expenses
WHERE trip_id IN (1, 2)
GROUP BY trip_id, spent_on
ORDER BY trip_id, spent_on;
```

Output:

```text
 trip_id |  spent_on  | day_total | running_total | pct_of_trip
---------+------------+-----------+---------------+-------------
       1 | 2024-03-14 |    480.00 |        480.00 |        75.0
       1 | 2024-03-16 |    120.00 |        600.00 |        18.8
       1 | 2024-03-17 |     40.00 |        640.00 |         6.3
       2 | 2024-05-02 |    240.50 |        240.50 |        77.5
       2 | 2024-05-03 |     70.00 |        310.50 |        22.5
(5 rows)
```

Read `SUM(SUM(amount)) OVER (...)` from the inside out. The inner `SUM(amount)` is the aggregate of each `GROUP BY` group (one day of one trip). The outer `SUM(...) OVER` sums those daily totals as a window. The result has one row per day, and window values next to it.

## 🛠 Try it

Start from the Set-up of this lesson (`setup-10-04.sql`). Every exercise is independent.

1. Show the expenses of trip `3`: the description, the amount and each amount as a percentage of the trip's total, rounded to 1 decimal, named `pct`. Sort by `id`.
   Expected output: 4 rows: `Return flight` `1200.00` `48.4`, `Hotel and hostel` `900.00` `36.3`, `Food and drinks` `280.00` `11.3`, `Beach day and tour` `100.00` `4.0`.
2. Rank the expenses of the category `food` from the largest to the smallest with `RANK()`, named `rank`. Show the description, the amount and the rank, sorted by amount (largest first), then by `id`.
   Expected output: 8 rows. The first row is `Food and drinks` `450.00` with rank `1`. Two rows have rank `4`, and the next rank is `6`.
3. Show the expenses of trip `10` in the order of `spent_on` and `id`, with a running total named `spent_so_far`.
   Expected output: 4 rows, with running totals `980.00`, `1740.00`, `2010.00` and `2210.00`.
4. Show the title, the start date and the days between the end of the previous trip and the start of the trip (as in this lesson), named `days_at_home`, only for the trips that start in 2025. The first 2025 trip must also get a number. Sort by `start_date`.
   Expected output: 5 rows: `Kraków in winter` `78`, `Reykjavik getaway` `41`, `Berlin long weekend` `52`, `Kyoto in June` `45`, `Cape Town` `92`.
5. Show the most expensive expense of each category: the category, the description and the amount, sorted by category. Use a CTE and `ROW_NUMBER`, and `id` as the tie-breaker.
   Expected output: 4 rows: `activities` `Blue Lagoon` `290.00`, `food` `Food and drinks` `450.00`, `lodging` `Hotels` `1100.00`, `transport` `Return flight` `1400.00`.

:::solution
```sql
-- 1.
SELECT description,
       amount,
       round(100 * amount / SUM(amount) OVER (), 1) AS pct
FROM expenses
WHERE trip_id = 3
ORDER BY id;

-- 2.
SELECT description,
       amount,
       RANK() OVER (ORDER BY amount DESC) AS rank
FROM expenses
WHERE category = 'food'
ORDER BY amount DESC, id;

-- 3.
SELECT description,
       amount,
       SUM(amount) OVER (ORDER BY spent_on, id) AS spent_so_far
FROM expenses
WHERE trip_id = 10
ORDER BY spent_on, id;

-- 4.
WITH gaps AS (
  SELECT title,
         start_date,
         start_date - LAG(start_date + nights)
                        OVER (ORDER BY start_date) AS days_at_home
  FROM trips
)
SELECT title, start_date, days_at_home
FROM gaps
WHERE start_date >= '2025-01-01'
ORDER BY start_date;

-- 5.
WITH ranked AS (
  SELECT category,
         description,
         amount,
         ROW_NUMBER() OVER (
           PARTITION BY category
           ORDER BY amount DESC, id
         ) AS nr
  FROM expenses
)
SELECT category, description, amount
FROM ranked
WHERE nr = 1
ORDER BY category;
```
:::

## 🧾 Recap

- A window function calculates over a set of rows but keeps every row: `SUM(amount) OVER ()`. `PARTITION BY` gives each group its own window, like `GROUP BY` without collapsing the rows.
- `ROW_NUMBER()` numbers the rows, `RANK()` gives ties the same number and then skips, `DENSE_RANK()` gives ties the same number without skipping.
- With `ORDER BY` inside `OVER`, an aggregate becomes a running total, because the window ends at the current row.
- The frame says which rows count: `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` makes a moving average. The default frame includes rows with the same `ORDER BY` value, so use a unique `ORDER BY`.
- `LAG` and `LEAD` read the previous and the next row. A `WINDOW` clause names a window that you use several times.
- Window functions can't be used in `WHERE`, because they run after it. Calculate them in a CTE, then filter: that gives the top N per group.

## ⚠️ Common mistakes

**Forgetting `PARTITION BY`.** Without it, the window is all the rows, so every row gets the same total:

```sql
SELECT trip_id, amount, SUM(amount) OVER () AS trip_total
FROM expenses
WHERE trip_id IN (1, 2) AND id <= 6
ORDER BY id;
```

Output, which is not what you wanted (the total is not per trip):

```text
 trip_id | amount | trip_total
---------+--------+------------
       1 | 180.00 |     880.50
       1 | 300.00 |     880.50
       1 | 120.00 |     880.50
       1 |  40.00 |     880.50
       2 |  90.50 |     880.50
       2 | 150.00 |     880.50
(6 rows)
```

Write `SUM(amount) OVER (PARTITION BY trip_id)`.

**Adding `ORDER BY` to `OVER` when you want the total.** With `ORDER BY`, the window grows row by row, so you get a running total:

```sql
SELECT description,
       amount,
       SUM(amount) OVER (PARTITION BY trip_id ORDER BY spent_on)
         AS trip_total
FROM expenses
WHERE trip_id = 2
ORDER BY id;
```

Output, which is not what you wanted (the first rows do not show `310.50`):

```text
      description      | amount | trip_total
-----------------------+--------+------------
 Train tickets         |  90.50 |     240.50
 Apartment, 3 nights   | 150.00 |     240.50
 Restaurants and cafes |  70.00 |     310.50
(3 rows)
```

Leave the `ORDER BY` out of `OVER` for a total of the whole group.

**Using the alias of a window function in `WHERE`.** The alias is created in `SELECT`, which comes after `WHERE`:

```sql
SELECT trip_id,
       ROW_NUMBER() OVER (PARTITION BY trip_id ORDER BY id) AS nr
FROM expenses
WHERE nr <= 2;
```

You'll see an error like this:

```text
ERROR:  column "nr" does not exist
LINE 4: WHERE nr <= 2;
              ^
```

Put the query in a CTE and filter on `nr` in the main query.

**Filtering rows before `LAG` or `LEAD` can see them.** `WHERE` runs first, so the neighbours that it removes are not in the window:

```sql
SELECT title,
       start_date,
       start_date - LAG(start_date + nights)
                      OVER (ORDER BY start_date) AS days_at_home
FROM trips
WHERE start_date >= '2025-01-01'
ORDER BY start_date;
```

Output, which is not what you wanted (the first row has no value, but a trip before it exists):

```text
        title        | start_date | days_at_home
---------------------+------------+--------------
 Kraków in winter    | 2025-01-09 |
 Reykjavik getaway   | 2025-02-21 |           41
 Berlin long weekend | 2025-04-18 |           52
 Kyoto in June       | 2025-06-05 |           45
 Cape Town           | 2025-09-12 |           92
(5 rows)
```

Calculate `days_at_home` in a CTE over all trips, and filter in the main query.

## ❓ Quiz

```quiz
- question: "What is the difference between `SUM(amount) OVER (PARTITION BY trip_id)` and `SUM(amount)` with `GROUP BY trip_id`?"
  options: ["The window version is faster", "The window version keeps every row and adds the total to it", "The window version works without a `trip_id` column", "The window version returns one row for each trip"]
  answer: 1
  explanation: "`GROUP BY` collapses each group into one row. A window function keeps all the rows and puts the group's result in a new column."
- question: "The amounts, from the largest, are 300, 300 and 200. What does `RANK()` return for them?"
  options: ["1, 1, 2", "1, 2, 3", "1, 1, 3", "1, 2, 2"]
  answer: 2
  explanation: "Tied rows get the same rank, and the next rank skips the numbers that tied rows used. `DENSE_RANK()` would give 1, 1, 2."
- question: "Two expenses have the same `spent_on`. What do they show in `SUM(amount) OVER (ORDER BY spent_on)`?"
  options: ["The same running total, which includes both of them", "A running total that counts each row once, in the order of `id`", "An error, because the order is not unique", "`NULL` for the second row"]
  answer: 0
  explanation: "The default frame includes every row with the same `ORDER BY` value as the current row, so both rows see both amounts."
- question: "Why does `WHERE ROW_NUMBER() OVER (...) <= 2` fail?"
  options: ["`ROW_NUMBER` needs a `GROUP BY`", "A window function can't have `PARTITION BY` in a query with `WHERE`", "`WHERE` can only compare columns with numbers", "Window functions are calculated after `WHERE`, so the number does not exist yet"]
  answer: 3
  explanation: "The steps run in this order: `FROM`, `WHERE`, `GROUP BY`, `HAVING`, then the window functions with `SELECT`. Calculate the number in a CTE and filter in the next step."
- question: "What does `LAG(start_date) OVER (ORDER BY start_date)` return in the very first row?"
  options: ["The start date of the first row", "`NULL`", "An error", "The start date of the last row"]
  answer: 1
  explanation: "The first row has no previous row, so `LAG` returns `NULL`. You can give a default value as the third argument."
```
