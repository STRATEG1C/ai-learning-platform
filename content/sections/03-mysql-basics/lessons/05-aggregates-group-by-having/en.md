---
title: Aggregates, GROUP BY & HAVING
summary: Count, add up and average rows, group them by a column, filter the groups with HAVING, label rows with CASE, and use a first subquery.
---

## 🎯 Goal

So far, every query returned rows of the table. Often you want a **summary** instead: how many trips, how much money, which country was visited most. SQL calculates these numbers for you, so your Python code does not have to load every row and add them up.

In this lesson you will learn:

- summarize rows with `COUNT`, `SUM`, `AVG`, `MIN` and `MAX`, and know what they do with `NULL`
- make one summary per group with `GROUP BY`, and filter the groups with `HAVING`
- understand the order in which MySQL works through a query
- label rows and count with a condition using `CASE`
- compare each row with a calculated value using a first subquery

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-mysql`). Save this file as `setup-3-05.sql`. It is the same Set-up as in lesson 3.04: it recreates the `trips` table and fills it with the ten trips of the seed.

```sql
-- file: setup-3-05.sql
-- Start from an empty database.
DROP DATABASE IF EXISTS travel_journal;
CREATE DATABASE travel_journal;
USE travel_journal;

CREATE TABLE trips (
  id INT NOT NULL AUTO_INCREMENT,
  city VARCHAR(100) NOT NULL,
  country VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  nights INT NOT NULL DEFAULT 1,
  cost DECIMAL(8, 2),
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  PRIMARY KEY (id),
  CONSTRAINT uq_trips_city_start UNIQUE (city, start_date),
  CONSTRAINT chk_trips_nights CHECK (nights >= 1)
);

INSERT INTO trips
  (city, country, start_date, nights, cost, is_favorite, notes)
VALUES
  ('Lisbon', 'Portugal', '2024-03-14', 5, 640.00, TRUE, NULL),
  ('Kraków', 'Poland', '2024-05-02', 3, 310.50, FALSE, NULL),
  ('São Paulo', 'Brazil', '2024-07-20', 10, 2480.00, FALSE, NULL),
  ('Lisbon', 'Portugal', '2024-09-05', 4, 520.75, FALSE, NULL),
  ('Tokyo', 'Japan', '2024-10-11', 12, 3150.00, TRUE, NULL),
  ('Kraków', 'Poland', '2025-01-09', 2, 180.00, FALSE, NULL),
  ('Reykjavik', 'Iceland', '2025-02-21', 4, 1290.40, FALSE, NULL),
  ('Berlin', 'Germany', '2025-04-18', 3, 395.00, FALSE, NULL),
  ('Kyoto', 'Japan', '2025-06-05', 7, NULL, FALSE, 'Planned'),
  ('Cape Town', 'South Africa', '2025-09-12', 9, 2210.00, TRUE, NULL);
```

Run it, and open the client, with the commands from lesson 3.04:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-05.sql
docker exec -it journey-mysql mysql -u root -p travel_journal
```

### Aggregate functions

An **aggregate function** reads many rows and returns **one value**. The query below asks for the number of trips, the number of trips with a cost, and the number of different countries:

```sql
SELECT COUNT(*) AS trips,
       COUNT(cost) AS with_cost,
       COUNT(DISTINCT country) AS countries
FROM trips;
```

Output:

```text
+-------+-----------+-----------+
| trips | with_cost | countries |
+-------+-----------+-----------+
|    10 |         9 |         7 |
+-------+-----------+-----------+
```

Three different things are counted here:

- `COUNT(*)` counts **rows**, whatever the values are.
- `COUNT(column)` counts the rows where that column is **not `NULL`**. Kyoto has no cost, so we get 9, not 10.
- `COUNT(DISTINCT column)` counts the different values of the column. Poland, Portugal and Japan appear twice, but each counts once.

The other aggregates work on numbers (and `MIN` and `MAX` also on text and dates):

```sql
SELECT SUM(cost) AS total,
       AVG(cost) AS average,
       MIN(cost) AS cheapest,
       MAX(cost) AS most_expensive,
       MIN(start_date) AS first_trip,
       MAX(start_date) AS last_trip
FROM trips;
```

Output:

```text
+----------+-------------+----------+----------------+------------+------------+
| total    | average     | cheapest | most_expensive | first_trip | last_trip  |
+----------+-------------+----------+----------------+------------+------------+
| 11176.65 | 1241.850000 |   180.00 |        3150.00 | 2024-03-14 | 2025-09-12 |
+----------+-------------+----------+----------------+------------+------------+
```

Every aggregate **ignores `NULL`**, except `COUNT(*)`. This matters for `AVG`: the average is the sum of the 9 known costs divided by 9, not by 10. The trip to Kyoto, whose cost is not known yet, does not pull the average down to zero. That is usually what you want, but you must know it.

`AVG` gives many decimals, so round the result for a human reader:

```sql
SELECT ROUND(AVG(cost), 2) AS average FROM trips;
```

Output:

```text
+---------+
| average |
+---------+
| 1241.85 |
+---------+
```

What if no row matches? `COUNT` gives `0`, but the others have nothing to calculate with, so they give `NULL`:

```sql
SELECT COUNT(*) AS trips, SUM(cost) AS total
FROM trips
WHERE country = 'Atlantis';
```

Output:

```text
+-------+-------+
| trips | total |
+-------+-------+
|     0 |  NULL |
+-------+-------+
```

### GROUP BY: one summary per group

The queries above gave one summary for the whole table. `GROUP BY` gives one summary for **each group** of rows that have the same value. How many trips and how many nights for each country?

```sql
SELECT country, COUNT(*) AS trips, SUM(nights) AS nights
FROM trips
GROUP BY country
ORDER BY country;
```

Output:

```text
+--------------+-------+--------+
| country      | trips | nights |
+--------------+-------+--------+
| Brazil       |     1 |     10 |
| Germany      |     1 |      3 |
| Iceland      |     1 |      4 |
| Japan        |     2 |     19 |
| Poland       |     2 |      5 |
| Portugal     |     2 |      9 |
| South Africa |     1 |      9 |
+--------------+-------+--------+
```

Here is what MySQL does, step by step. It reads the rows, and puts each row into a **group**: all rows with the same `country` go to the same group. Then it calculates the aggregates **once per group**. For Poland and Japan it looks like this:

```text
rows of trips        groups by country     one row per group
------------------   -------------------   -----------------------
Kraków  Poland   3   Poland: Kraków   3    Poland  2 trips   5 nights
Tokyo   Japan   12            Kraków  2
Kraków  Poland   2   Japan:  Tokyo   12    Japan   2 trips  19 nights
Kyoto   Japan    7           Kyoto    7
```

The result has **one row per group**, so a group is a row of the result. You can group by two columns. Then a group is a combination of both values:

```sql
SELECT country, YEAR(start_date) AS year, COUNT(*) AS trips
FROM trips
GROUP BY country, YEAR(start_date)
ORDER BY country, year;
```

Output:

```text
+--------------+------+-------+
| country      | year | trips |
+--------------+------+-------+
| Brazil       | 2024 |     1 |
| Germany      | 2025 |     1 |
| Iceland      | 2025 |     1 |
| Japan        | 2024 |     1 |
| Japan        | 2025 |     1 |
| Poland       | 2024 |     1 |
| Poland       | 2025 |     1 |
| Portugal     | 2024 |     2 |
| South Africa | 2025 |     1 |
+--------------+------+-------+
```

Poland and Japan have two rows now, one per year. Portugal has a single row with `2`, because both of its trips were in 2024: that group holds two rows of the table.

### The classic error: a column that is not in the group

In a query with `GROUP BY`, every column in the `SELECT` list must be **either** in the `GROUP BY` **or** inside an aggregate. Look at what happens if you also ask for the city:

```sql
SELECT country, city, COUNT(*) AS trips
FROM trips
GROUP BY country;
```

You'll see an error like this:

```text
ERROR 1055 (42000): Expression #2 of SELECT list is not in GROUP BY clause and contains nonaggregated column 'travel_journal.trips.city' which is not functionally dependent on columns in GROUP BY clause; this is incompatible with sql_mode=only_full_group_by
```

The reason is simple. The group "Poland" has two rows, with the same city "Kraków" here, but the group "Japan" has "Tokyo" and "Kyoto". The result has only one row for Japan, so which city should it show? MySQL does not guess. The server setting `ONLY_FULL_GROUP_BY` (on by default) makes it refuse the query. Older MySQL versions, and some tutorials, let the query run and pick a random city. A wrong answer without a warning is worse than an error.

There are two fixes: add the column to the `GROUP BY` (`GROUP BY country, city`), if you want one row per country and city, or use an aggregate such as `MIN(city)` if you need one value.

### HAVING: filtering the groups

`WHERE` filters **rows**, before they are grouped. `HAVING` filters **groups**, after the aggregates are calculated. Which countries did you visit more than once?

```sql
SELECT country, COUNT(*) AS trips
FROM trips
GROUP BY country
HAVING COUNT(*) > 1
ORDER BY country;
```

Output:

```text
+----------+-------+
| country  | trips |
+----------+-------+
| Japan    |     2 |
| Poland   |     2 |
| Portugal |     2 |
+----------+-------+
```

You can use both in one query. They do different jobs. Here, `WHERE` first keeps only the trips that cost more than `300`, and then `HAVING` keeps the countries with at least two of those:

```sql
SELECT country, COUNT(*) AS trips, ROUND(AVG(cost), 2) AS average
FROM trips
WHERE cost > 300
GROUP BY country
HAVING COUNT(*) >= 2
ORDER BY country;
```

Output:

```text
+----------+-------+---------+
| country  | trips | average |
+----------+-------+---------+
| Portugal |     2 |  580.38 |
+----------+-------+---------+
```

Poland dropped out: one of its trips costs `180.00`, so `WHERE` removed that row before the groups were made, and only one Polish trip is left. Japan dropped out too: Kyoto has no cost, so only Tokyo is left in its group. A simple rule: a condition on a **column of a row** goes into `WHERE`, and a condition on an **aggregate** goes into `HAVING`.

### In which order does MySQL work?

You write `SELECT` first, but MySQL does not read the query from the top. It works through the clauses in this order:

1. `FROM`: take the rows of the table.
2. `WHERE`: keep the rows that match.
3. `GROUP BY`: make the groups.
4. `HAVING`: keep the groups that match.
5. `SELECT`: calculate the columns and the aliases of the result.
6. `ORDER BY`: sort.
7. `LIMIT`: cut.

This order explains a lot of rules. `WHERE` runs before the groups exist, so it cannot use an aggregate such as `AVG(cost)`. It also runs before `SELECT`, so it cannot use an alias, as you saw in lesson 3.04. `ORDER BY` runs after `SELECT`, so it can use both aliases and aggregates.

:::note
MySQL is more generous than the standard: it also lets `GROUP BY` and `HAVING` use an alias from the `SELECT` list, although they run before it. This is handy, but other databases refuse it. The aggregate rule for `WHERE` is the same everywhere.
:::

### CASE: choosing a value for each row

`CASE` is the `if / elif / else` of SQL. It checks the conditions in order, and returns the value of the first one that is true. Label every trip as short or long:

```sql
SELECT city,
       nights,
       CASE
         WHEN nights >= 7 THEN 'long'
         WHEN nights >= 4 THEN 'medium'
         ELSE 'short'
       END AS length
FROM trips
ORDER BY id;
```

Output:

```text
+------------+--------+--------+
| city       | nights | length |
+------------+--------+--------+
| Lisbon     |      5 | medium |
| Kraków     |      3 | short  |
| São Paulo  |     10 | long   |
| Lisbon     |      4 | medium |
| Tokyo      |     12 | long   |
| Kraków     |      2 | short  |
| Reykjavik  |      4 | medium |
| Berlin     |      3 | short  |
| Kyoto      |      7 | long   |
| Cape Town  |      9 | long   |
+------------+--------+--------+
```

The conditions are checked from top to bottom. A trip of 9 nights matches the first line, so it is `long`, and the second line is not even tested. If no condition matches and there is no `ELSE`, the result is `NULL`. `END` closes the `CASE`.

`CASE` can also go **inside an aggregate**, so that you count or add only some rows. This gives several numbers in one query, which `WHERE` cannot do:

```sql
SELECT country,
       COUNT(*) AS trips,
       SUM(CASE WHEN nights >= 7 THEN 1 ELSE 0 END) AS long_trips,
       COUNT(CASE WHEN is_favorite THEN 1 END) AS favorites
FROM trips
GROUP BY country
HAVING SUM(CASE WHEN nights >= 7 THEN 1 ELSE 0 END) > 0
    OR COUNT(CASE WHEN is_favorite THEN 1 END) > 0
ORDER BY country;
```

Output:

```text
+--------------+-------+------------+-----------+
| country      | trips | long_trips | favorites |
+--------------+-------+------------+-----------+
| Brazil       |     1 |          1 |         0 |
| Japan        |     2 |          2 |         1 |
| Portugal     |     2 |          0 |         1 |
| South Africa |     1 |          1 |         1 |
+--------------+-------+------------+-----------+
```

There are two patterns. `SUM(CASE WHEN condition THEN 1 ELSE 0 END)` adds 1 for each matching row. `COUNT(CASE WHEN condition THEN 1 END)` does the same, because without `ELSE` the other rows give `NULL`, and `COUNT(column)` does not count `NULL`. The query is long because the `HAVING` repeats the two expressions. Using the aliases `long_trips` and `favorites` there also works in MySQL (see the note above), which is shorter.

You can also group by a `CASE`: write the label expression in the `SELECT` list, and use its alias in the `GROUP BY`.

```sql
SELECT CASE WHEN nights >= 7 THEN 'long' ELSE 'short' END AS length,
       COUNT(*) AS trips,
       ROUND(AVG(cost), 2) AS average
FROM trips
GROUP BY length
ORDER BY length;
```

Output:

```text
+--------+-------+---------+
| length | trips | average |
+--------+-------+---------+
| long   |     4 | 2613.33 |
| short  |     6 |  556.11 |
+--------+-------+---------+
```

### A first subquery

Which trips cost more than the average? You need two steps: first the average, then the comparison. The obvious attempt does not work:

```sql
SELECT city, cost FROM trips WHERE cost > AVG(cost);
```

You'll see an error like this:

```text
ERROR 1111 (HY000): Invalid use of group function
```

This is the order of work again: `WHERE` runs before any aggregate is calculated. The solution is a **subquery**: a `SELECT` written inside parentheses, inside another query. MySQL runs the inner query first, and uses its result:

```sql
SELECT city, cost
FROM trips
WHERE cost > (SELECT AVG(cost) FROM trips)
ORDER BY cost DESC;
```

Output:

```text
+------------+---------+
| city       | cost    |
+------------+---------+
| Tokyo      | 3150.00 |
| São Paulo  | 2480.00 |
| Cape Town  | 2210.00 |
| Reykjavik  | 1290.40 |
+------------+---------+
```

The subquery `(SELECT AVG(cost) FROM trips)` returns one row with one column, a single value, about `1241.85`. It is called a **scalar subquery**. After it runs, the outer query is `WHERE cost > 1241.85`. You can use a scalar subquery wherever a single value fits, also in the `SELECT` list:

```sql
SELECT city,
       cost,
       ROUND(cost - (SELECT AVG(cost) FROM trips), 2) AS above_average
FROM trips
WHERE country = 'Japan'
ORDER BY id;
```

Output:

```text
+-------+---------+---------------+
| city  | cost    | above_average |
+-------+---------+---------------+
| Tokyo | 3150.00 |       1908.15 |
| Kyoto |    NULL |          NULL |
+-------+---------+---------------+
```

Kyoto has `NULL` in both columns, because `NULL` minus a number is `NULL`. Subqueries can do much more, and lesson 3.07 shows more of them. MySQL also has window functions and `WITH ROLLUP` for other kinds of summaries, but you don't need them for this course.

### Putting it together

A report for your journal: for the trips with a known cost, one line for each country, with the number of trips, the total cost and the average cost per night. Show only the countries where you spent more than `1000` in total, and show the three most expensive.

```sql
SELECT country,
       COUNT(*) AS trips,
       SUM(cost) AS total,
       ROUND(SUM(cost) / SUM(nights), 2) AS per_night
FROM trips
WHERE cost IS NOT NULL
GROUP BY country
HAVING SUM(cost) > 1000
ORDER BY total DESC
LIMIT 3;
```

Output:

```text
+--------------+-------+---------+-----------+
| country      | trips | total   | per_night |
+--------------+-------+---------+-----------+
| Japan        |     1 | 3150.00 |    262.50 |
| Brazil       |     1 | 2480.00 |    248.00 |
| South Africa |     1 | 2210.00 |    245.56 |
+--------------+-------+---------+-----------+
```

Follow the order of work: `FROM` and `WHERE` take the trips with a cost, `GROUP BY` makes one group per country, `HAVING` drops the small ones, `SELECT` calculates the four columns, `ORDER BY` and `LIMIT` choose the top three. Notice `SUM(cost) / SUM(nights)`: it divides the total cost of the country by its total number of nights.

## 🛠 Try it

Start from the Set-up of this lesson (`setup-3-05.sql`). Every exercise is independent.

1. Count the trips that cost more than `500`, and add up their cost. Name the columns `trips` and `total`.
   Expected output: one row: `6` and `10291.15`.
2. Show the three countries where you spent the most nights: the country and the sum of `nights` as `nights`. If two countries have the same sum, the one that is first in the alphabet comes first.
   Expected output: three rows: `Japan 19`, `Brazil 10`, `Portugal 9`.
3. For each year, show the year, the number of trips as `trips`, the number of trips with a known cost as `with_cost`, and the total cost as `total`, sorted by year.
   Expected output: two rows: `2024 5 5 7101.25` and `2025 5 4 4075.40`.
4. Put every trip in a price class, as `class`: `cheap` below `500`, `normal` from `500` to below `2000`, `expensive` from `2000`, and `unknown` when the cost is `NULL`. Show the classes with the number of trips in each, sorted by class.
   Expected output: four rows: `cheap 3`, `expensive 3`, `normal 3`, `unknown 1`.
5. Show the city and the nights of the trips that are longer than the average number of nights, sorted by `id`. Use a subquery.
   Expected output: four rows: `São Paulo 10`, `Tokyo 12`, `Kyoto 7`, `Cape Town 9`.

:::solution
```sql
-- 1.
SELECT COUNT(*) AS trips, SUM(cost) AS total
FROM trips
WHERE cost > 500;

-- 2.
SELECT country, SUM(nights) AS nights
FROM trips
GROUP BY country
ORDER BY nights DESC, country
LIMIT 3;

-- 3.
SELECT YEAR(start_date) AS year,
       COUNT(*) AS trips,
       COUNT(cost) AS with_cost,
       SUM(cost) AS total
FROM trips
GROUP BY YEAR(start_date)
ORDER BY year;

-- 4.
SELECT CASE
         WHEN cost IS NULL THEN 'unknown'
         WHEN cost < 500 THEN 'cheap'
         WHEN cost < 2000 THEN 'normal'
         ELSE 'expensive'
       END AS class,
       COUNT(*) AS trips
FROM trips
GROUP BY class
ORDER BY class;

-- 5.
SELECT city, nights
FROM trips
WHERE nights > (SELECT AVG(nights) FROM trips)
ORDER BY id;
```
:::

## 🧾 Recap

- An aggregate (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`) turns many rows into one value. `COUNT(*)` counts rows, `COUNT(column)` skips `NULL`, `COUNT(DISTINCT column)` counts different values.
- Aggregates ignore `NULL`, so `AVG` divides by the number of known values. With no matching rows, `COUNT` is `0` and the others are `NULL`.
- `GROUP BY` makes one row per group. Every column in `SELECT` must be in the `GROUP BY` or inside an aggregate, or you get `ERROR 1055`.
- `WHERE` filters rows before grouping, and `HAVING` filters groups after it.
- MySQL works in the order `FROM`, `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `ORDER BY`, `LIMIT`. It explains why `WHERE` cannot use aggregates or aliases.
- `CASE WHEN ... THEN ... ELSE ... END` chooses a value for each row, and works inside `SUM` and `COUNT` to count with a condition.
- A scalar subquery, `(SELECT AVG(cost) FROM trips)`, runs first and gives one value that the outer query uses.

## ⚠️ Common mistakes

**Using `HAVING` for a row condition.** `HAVING` sees only the grouped result, which has no `nights` column:

```sql
SELECT country, COUNT(*) AS trips
FROM trips
GROUP BY country
HAVING nights > 5;
```

You'll see an error like this:

```text
ERROR 1054 (42S22): Unknown column 'nights' in 'having clause'
```

Filter the rows with `WHERE nights > 5` before the grouping, or use an aggregate in `HAVING`, such as `HAVING SUM(nights) > 5`.

**Calculating an average by hand with `COUNT(*)`.** The result is wrong, and there is no error:

```sql
SELECT SUM(cost) / COUNT(*) AS wrong, AVG(cost) AS right_one
FROM trips;
```

Output:

```text
+-------------+-------------+
| wrong       | right_one   |
+-------------+-------------+
| 1117.665000 | 1241.850000 |
+-------------+-------------+
```

`COUNT(*)` counts Kyoto, but `SUM(cost)` does not include its cost. Use `AVG(cost)`, or `SUM(cost) / COUNT(cost)`.

**Forgetting `ELSE` in a `CASE` that is summed.** Without `ELSE`, the rows that do not match give `NULL`, and a sum of only `NULL` is `NULL`, not `0`:

```sql
SELECT SUM(CASE WHEN nights > 100 THEN 1 END) AS without_else,
       SUM(CASE WHEN nights > 100 THEN 1 ELSE 0 END) AS with_else
FROM trips;
```

Output:

```text
+--------------+-----------+
| without_else | with_else |
+--------------+-----------+
|         NULL |         0 |
+--------------+-----------+
```

Add `ELSE 0`, or wrap the result in `COALESCE(..., 0)`, which replaces `NULL` with `0`.

**A scalar subquery that returns several rows.** A comparison with `>` needs one value:

```sql
SELECT city, cost
FROM trips
WHERE cost > (SELECT cost FROM trips WHERE country = 'Japan');
```

You'll see an error like this:

```text
ERROR 1242 (21000): Subquery returns more than 1 row
```

Japan has two trips, so the subquery gives two values. Make it return one: use an aggregate, `(SELECT MIN(cost) FROM trips WHERE country = 'Japan')`, or a condition that matches one row.

## ❓ Quiz

```quiz
- question: "Ten trips are in the table, and one has `NULL` as its cost. What does `COUNT(cost)` return?"
  options: ["10", "9", "1", "`NULL`"]
  answer: 1
  explanation: "`COUNT(column)` counts only the rows where the column is not `NULL`. `COUNT(*)` would return 10."
- question: "You want only the countries with more than one trip. Which clause holds `COUNT(*) > 1`?"
  options: ["`WHERE`", "`GROUP BY`", "`HAVING`", "`LIMIT`"]
  answer: 2
  explanation: "`HAVING` filters the groups after the aggregates are calculated. `WHERE` runs before the groups exist."
- question: "Why does `WHERE cost > AVG(cost)` give an error?"
  options: ["`WHERE` runs before the aggregates are calculated", "`AVG` works only with `GROUP BY`", "`cost` cannot be compared with a number", "`AVG` ignores `NULL`"]
  answer: 0
  explanation: "MySQL filters the rows with `WHERE` first, so no average exists yet. A subquery calculates it first."
- question: "A query selects `country`, `city` and `COUNT(*)`, and groups only by `country`. Why does MySQL refuse it?"
  options: ["`COUNT(*)` must come first", "`GROUP BY` allows only one column", "`city` must be in `WHERE`", "A country can have several cities, so one `city` per group is not clear"]
  answer: 3
  explanation: "The result has one row per country, and MySQL cannot choose between the cities of a group. Group by `city` too, or use an aggregate."
- question: "What does `CASE WHEN nights >= 7 THEN 'long' END` return for a trip of 3 nights?"
  options: ["`'short'`", "`NULL`", "An error", "An empty text"]
  answer: 1
  explanation: "No condition matches and there is no `ELSE`, so the result is `NULL`."
```
