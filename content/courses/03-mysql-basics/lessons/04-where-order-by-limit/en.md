---
title: WHERE, ORDER BY & LIMIT
summary: Pick the rows you want with conditions, use functions inside queries, sort the result, and take a few rows at a time with LIMIT and OFFSET.
---

## 🎯 Goal

Real tables are big, and a program rarely needs all the rows. It needs the trips from this year, the five most expensive ones, or "page 2" of a list. In SQL, you describe these with three clauses: `WHERE` picks rows, `ORDER BY` sorts them, and `LIMIT` cuts the result.

In this lesson you will learn:

- filter rows with comparisons, `AND`, `OR`, `NOT`, `BETWEEN`, `IN` and `LIKE`
- predict what a condition does with `NULL` and with upper- and lowercase text
- calculate with text, number and date functions
- sort with `ORDER BY` and take part of the result with `LIMIT` and `OFFSET`

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-mysql`). Save this file as `setup-3-04.sql`. It recreates the `trips` table from lesson 3.02 and fills it with the ten trips of the seed from lesson 3.03, so everybody starts with the same data:

```sql
-- file: setup-3-04.sql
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

Run it as in lesson 3.03, and then open the client with the database selected:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-04.sql
docker exec -it journey-mysql mysql -u root -p travel_journal
```

(On Windows, use the `cmd /c "..."` form from lesson 3.03 for the first command.) You can run this file again at any time to get the ten trips back.

### WHERE: comparing values

You met `WHERE` in lesson 3.03 with a single `=`. A `WHERE` clause holds a **condition**: for every row, MySQL checks it, and only the rows where it is true go into the result. The comparison operators are:

| Operator | Meaning |
|---|---|
| `=` | equal |
| `<>` or `!=` | not equal (both work; `<>` is the SQL standard) |
| `<`, `<=` | less than, less than or equal |
| `>`, `>=` | greater than, greater than or equal |

They work on numbers, on text and on dates. Which trips lasted a week or more?

```sql
SELECT city, nights FROM trips WHERE nights >= 7 ORDER BY id;
```

Output:

```text
+------------+--------+
| city       | nights |
+------------+--------+
| São Paulo  |     10 |
| Tokyo      |     12 |
| Kyoto      |      7 |
| Cape Town  |      9 |
+------------+--------+
```

A date is compared as a date, and you write it as a text in the `YYYY-MM-DD` format. Which trips started in 2025?

```sql
SELECT city, start_date
FROM trips
WHERE start_date >= '2025-01-01'
ORDER BY start_date;
```

Output:

```text
+-----------+------------+
| city      | start_date |
+-----------+------------+
| Kraków    | 2025-01-09 |
| Reykjavik | 2025-02-21 |
| Berlin    | 2025-04-18 |
| Kyoto     | 2025-06-05 |
| Cape Town | 2025-09-12 |
+-----------+------------+
```

Text comparison has a surprise. Try it without a table:

```sql
SELECT 'lisbon' = 'Lisbon', 'Sao Paulo' = 'São Paulo', 'Lisbon' = 'Lisboa';
```

Output:

```text
+---------------------+----------------------------+---------------------+
| 'lisbon' = 'Lisbon' | 'Sao Paulo' = 'São Paulo'  | 'Lisbon' = 'Lisboa' |
+---------------------+----------------------------+---------------------+
|                   1 |                          1 |                   0 |
+---------------------+----------------------------+---------------------+
```

`1` means true and `0` means false. By default, MySQL ignores **case** (`lisbon` equals `Lisbon`) and **accents** (`Sao` equals `São`) when it compares text, but the letters must still be the same (`Lisboa` is a different word). This is good for searching: a user who types `sao paulo` finds the trip.

```sql
SELECT id, city FROM trips WHERE city = 'sao paulo';
```

Output:

```text
+----+------------+
| id | city       |
+----+------------+
|  3 | São Paulo  |
+----+------------+
```

The rule that decides this is the **collation** of the column: the set of rules that says how MySQL compares and sorts text. Our table uses the default of MySQL 8.4, `utf8mb4_0900_ai_ci`, where `ai` means "accent-insensitive" and `ci` means "case-insensitive". You saw it in the `SHOW CREATE TABLE` output of lesson 3.02. It also decides the sort order, which you will see below.

### AND, OR and NOT

To combine conditions, use `AND` (both must be true), `OR` (at least one must be true) and `NOT` (turns true into false). Which trips were long and expensive?

```sql
SELECT city, nights, cost
FROM trips
WHERE nights >= 7 AND cost > 2500
ORDER BY id;
```

Output:

```text
+-------+--------+---------+
| city  | nights | cost    |
+-------+--------+---------+
| Tokyo |     12 | 3150.00 |
+-------+--------+---------+
```

Be careful when you mix `AND` and `OR`: **`AND` binds first**, like multiplication before addition. We want the trips to Japan or Portugal that cost more than 600. This query looks right, but it is not:

```sql
SELECT id, city, country, cost
FROM trips
WHERE country = 'Japan' OR country = 'Portugal' AND cost > 600
ORDER BY id;
```

Output:

```text
+----+--------+----------+---------+
| id | city   | country  | cost    |
+----+--------+----------+---------+
|  1 | Lisbon | Portugal |  640.00 |
|  5 | Tokyo  | Japan    | 3150.00 |
|  9 | Kyoto  | Japan    |    NULL |
+----+--------+----------+---------+
```

MySQL read it as `country = 'Japan'` **or** (`country = 'Portugal'` and `cost > 600`). So every trip to Japan is in the result, whatever its cost, and so is Kyoto, which has no cost at all. Parentheses say what you mean:

```sql
SELECT id, city, country, cost
FROM trips
WHERE (country = 'Japan' OR country = 'Portugal') AND cost > 600
ORDER BY id;
```

Output:

```text
+----+--------+----------+---------+
| id | city   | country  | cost    |
+----+--------+----------+---------+
|  1 | Lisbon | Portugal |  640.00 |
|  5 | Tokyo  | Japan    | 3150.00 |
+----+--------+----------+---------+
```

:::tip
When a `WHERE` has both `AND` and `OR`, always use parentheses, even where they are not needed. The next reader, who may be you in a month, does not have to remember the rule.
:::

`NOT` reverses a condition. `WHERE NOT country = 'Japan'` is the same as `WHERE country <> 'Japan'`, and `NOT` is more useful in front of the words you meet next.

### BETWEEN, IN and LIKE

Three shortcuts make common conditions shorter and easier to read.

`BETWEEN a AND b` means "from `a` to `b`", and **both ends are included**. It is the same as `>= a AND <= b`:

```sql
SELECT city, nights FROM trips WHERE nights BETWEEN 3 AND 5 ORDER BY id;
```

Output:

```text
+-----------+--------+
| city      | nights |
+-----------+--------+
| Lisbon    |      5 |
| Kraków    |      3 |
| Lisbon    |      4 |
| Reykjavik |      4 |
| Berlin    |      3 |
+-----------+--------+
```

`IN (...)` checks a list of values. It replaces a chain of `OR`s. `NOT IN` is the opposite:

```sql
SELECT city, country
FROM trips
WHERE country IN ('Japan', 'Poland', 'Iceland')
ORDER BY id;
```

Output:

```text
+-----------+---------+
| city      | country |
+-----------+---------+
| Kraków    | Poland  |
| Tokyo     | Japan   |
| Kraków    | Poland  |
| Reykjavik | Iceland |
| Kyoto     | Japan   |
+-----------+---------+
```

`LIKE` searches text with a **pattern**. Two characters in a pattern are special: `%` stands for any number of characters (also none), and `_` stands for exactly one character. Everything else must match. Remember that the comparison ignores case and accents:

```sql
SELECT DISTINCT city FROM trips WHERE city LIKE 'K%' ORDER BY city;
SELECT DISTINCT city FROM trips WHERE city LIKE '%o' ORDER BY city;
SELECT DISTINCT city FROM trips WHERE city LIKE '_erlin';
```

Output:

```text
+---------+
| city    |
+---------+
| Kraków  |
| Kyoto   |
+---------+
+------------+
| city       |
+------------+
| Kyoto      |
| São Paulo  |
| Tokyo      |
+------------+
+--------+
| city   |
+--------+
| Berlin |
+--------+
```

The three patterns are: "starts with K", "ends with o", and "any one letter, then `erlin`". The client prints one table per query; here they are shown together.

MySQL also has `REGEXP` for regular expressions, which can describe more complex patterns. It is not needed in this course.

### NULL in a condition

Lesson 3.03 showed that `cost = NULL` never matches. The same idea applies to every condition: if the result is **unknown**, the row is not returned. Kyoto has no cost, so its `cost > 1000` is unknown, not false. This is the surprising part: its opposite is unknown too.

```sql
SELECT COUNT(*) AS expensive FROM trips WHERE cost > 1000;
SELECT COUNT(*) AS cheap FROM trips WHERE cost <= 1000;
SELECT COUNT(*) AS not_expensive FROM trips WHERE NOT (cost > 1000);
```

Output:

```text
+-----------+
| expensive |
+-----------+
|         4 |
+-----------+
+-------+
| cheap |
+-------+
|     5 |
+-------+
+---------------+
| not_expensive |
+---------------+
|             5 |
+---------------+
```

There are ten trips. `cost > 1000` matches 4 of them and `cost <= 1000` matches 5: nine in total. Kyoto is in neither, and `NOT (cost > 1000)` also finds only 5, not 6. (`COUNT(*)` counts rows. Lesson 3.05 explains it.) If you want the trips that are cheap **or** unknown, say it:

```sql
SELECT id, city, cost
FROM trips
WHERE cost <= 1000 OR cost IS NULL
ORDER BY id;
```

Output:

```text
+----+---------+--------+
| id | city    | cost   |
+----+---------+--------+
|  1 | Lisbon  | 640.00 |
|  2 | Kraków  | 310.50 |
|  4 | Lisbon  | 520.75 |
|  6 | Kraków  | 180.00 |
|  8 | Berlin  | 395.00 |
|  9 | Kyoto   |   NULL |
+----+---------+--------+
```

:::warning
A condition on a column that can be `NULL` silently leaves out the rows with `NULL`. When missing values matter, add `OR column IS NULL` or `AND column IS NOT NULL` on purpose.
:::

### Functions in expressions

A **function** takes values in parentheses and returns a new value. You can use functions in the `SELECT` list, in `WHERE` and in `ORDER BY`. You used `ROUND` in lesson 3.03. Here are the most useful ones.

**Text.** `CONCAT` joins texts, `UPPER` and `LOWER` change the case:

```sql
SELECT CONCAT(city, ', ', country) AS place, UPPER(country) AS code_like
FROM trips
WHERE id IN (1, 3)
ORDER BY id;
```

Output:

```text
+--------------------+-----------+
| place              | code_like |
+--------------------+-----------+
| Lisbon, Portugal   | PORTUGAL  |
| São Paulo, Brazil  | BRAZIL    |
+--------------------+-----------+
```

`LENGTH` counts **bytes** and `CHAR_LENGTH` counts **characters**. For plain English letters they are equal, but `ó` needs two bytes in `utf8mb4`, so the two differ for "Kraków". To count letters, use `CHAR_LENGTH`:

```sql
SELECT city, LENGTH(city) AS bytes, CHAR_LENGTH(city) AS letters
FROM trips
WHERE id = 2;
```

Output:

```text
+---------+-------+---------+
| city    | bytes | letters |
+---------+-------+---------+
| Kraków  |     7 |       6 |
+---------+-------+---------+
```

**Numbers.** `ROUND(x, n)` rounds to `n` decimals. You can use a calculation in `WHERE`:

```sql
SELECT city, ROUND(cost / nights) AS per_night
FROM trips
WHERE cost / nights > 250
ORDER BY id;
```

Output:

```text
+-----------+-----------+
| city      | per_night |
+-----------+-----------+
| Tokyo     |       263 |
| Reykjavik |       323 |
+-----------+-----------+
```

**Dates.** `YEAR(date)` and `MONTH(date)` return parts of a date. `DATE_ADD(date, INTERVAL n DAY)` adds days (`MONTH` and `YEAR` also work as units), and `DATEDIFF(a, b)` gives the days from `b` to `a`. So you can calculate the day a trip ended, and ask for the trips of one year:

```sql
SELECT city,
       start_date,
       DATE_ADD(start_date, INTERVAL nights DAY) AS end_date,
       DATEDIFF('2026-01-01', start_date) AS days_before_2026
FROM trips
WHERE YEAR(start_date) = 2025 AND MONTH(start_date) <= 4
ORDER BY start_date;
```

Output:

```text
+-----------+------------+------------+------------------+
| city      | start_date | end_date   | days_before_2026 |
+-----------+------------+------------+------------------+
| Kraków    | 2025-01-09 | 2025-01-11 |              357 |
| Reykjavik | 2025-02-21 | 2025-02-25 |              314 |
| Berlin    | 2025-04-18 | 2025-04-21 |              258 |
+-----------+------------+------------+------------------+
```

`CURDATE()` returns today's date, so `DATEDIFF(CURDATE(), start_date)` is "how many days ago". Its result changes every day. For example, on a day in 2026:

```sql
SELECT CURDATE(), DATEDIFF(CURDATE(), '2025-01-09') AS days_ago;
```

Output, for example:

```text
+------------+----------+
| CURDATE()  | days_ago |
+------------+----------+
| 2026-12-09 |      699 |
+------------+----------+
```

### ORDER BY: sorting the result

Without `ORDER BY`, the order of the rows is not defined: MySQL may return them in any order, and the order may change when the table changes. Add `ORDER BY` whenever the order matters. The default is ascending (`ASC`, small to large, A to Z). `DESC` reverses it:

```sql
SELECT city, cost FROM trips ORDER BY cost DESC;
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
| Lisbon     |  640.00 |
| Lisbon     |  520.75 |
| Berlin     |  395.00 |
| Kraków     |  310.50 |
| Kraków     |  180.00 |
| Kyoto      |    NULL |
+------------+---------+
```

Notice where the `NULL` of Kyoto went. In MySQL, `NULL` counts as the smallest value: it comes **first** in `ASC` and **last** in `DESC`.

You can sort by several columns, separated by commas. The second column breaks ties of the first one, and each column has its own direction:

```sql
SELECT country, city, start_date
FROM trips
ORDER BY country ASC, start_date DESC;
```

Output:

```text
+--------------+------------+------------+
| country      | city       | start_date |
+--------------+------------+------------+
| Brazil       | São Paulo  | 2024-07-20 |
| Germany      | Berlin     | 2025-04-18 |
| Iceland      | Reykjavik  | 2025-02-21 |
| Japan        | Kyoto      | 2025-06-05 |
| Japan        | Tokyo      | 2024-10-11 |
| Poland       | Kraków     | 2025-01-09 |
| Poland       | Kraków     | 2024-05-02 |
| Portugal     | Lisbon     | 2024-09-05 |
| Portugal     | Lisbon     | 2024-03-14 |
| South Africa | Cape Town  | 2025-09-12 |
+--------------+------------+------------+
```

Poland, Japan and Portugal have two trips each: inside the same country, the newest trip comes first. The collation matters here as well: case and accents do not change the order, so "Kraków" sorts next to "Krakow", not after "Z".

You can also sort by an expression, or by the alias that you gave it in the `SELECT` list:

```sql
SELECT city, ROUND(cost / nights, 2) AS per_night
FROM trips
ORDER BY per_night DESC;
```

Output:

```text
+------------+-----------+
| city       | per_night |
+------------+-----------+
| Reykjavik  |    322.60 |
| Tokyo      |    262.50 |
| São Paulo  |    248.00 |
| Cape Town  |    245.56 |
| Berlin     |    131.67 |
| Lisbon     |    130.19 |
| Lisbon     |    128.00 |
| Kraków     |    103.50 |
| Kraków     |     90.00 |
| Kyoto      |      NULL |
+------------+-----------+
```

:::tip
To put the `NULL`s **last** in an ascending sort, sort by `cost IS NULL` first (it is `0` for rows with a cost and `1` for the others), and then by `cost`: `ORDER BY cost IS NULL, cost`.
:::

An alias works in `ORDER BY`, but not in `WHERE`: lesson 3.05 explains why.

### LIMIT and OFFSET

`LIMIT n` returns at most `n` rows. With `ORDER BY`, it answers "top N" questions. Which are the three most expensive trips?

```sql
SELECT city, cost FROM trips ORDER BY cost DESC LIMIT 3;
```

Output:

```text
+------------+---------+
| city       | cost    |
+------------+---------+
| Tokyo      | 3150.00 |
| São Paulo  | 2480.00 |
| Cape Town  | 2210.00 |
+------------+---------+
```

`OFFSET m` skips the first `m` rows, so you can read the result **page by page**. With pages of four trips, page 1 is `OFFSET 0`, page 2 is `OFFSET 4`, and page 3 is `OFFSET 8`:

```sql
SELECT id, city, start_date
FROM trips
ORDER BY start_date, id
LIMIT 4 OFFSET 4;
```

Output:

```text
+----+-----------+------------+
| id | city      | start_date |
+----+-----------+------------+
|  5 | Tokyo     | 2024-10-11 |
|  6 | Kraków    | 2025-01-09 |
|  7 | Reykjavik | 2025-02-21 |
|  8 | Berlin    | 2025-04-18 |
+----+-----------+------------+
```

This is page 2. A web API does exactly this when it returns a long list in pages: lesson 5.05 builds one. You will also see the short form `LIMIT 4, 4`. There the **offset comes first**, which is easy to mix up, so prefer `LIMIT ... OFFSET ...`.

:::warning
`LIMIT` without `ORDER BY` returns some rows, but which ones is not guaranteed. A "page" that is not sorted can show the same trip on two pages and skip another. Always sort first, and add a unique column such as `id` at the end of the `ORDER BY`, so that trips with the same date always come in the same order.
:::

### The order of the clauses

The clauses of a `SELECT` have a fixed order: `SELECT`, `FROM`, `WHERE`, `ORDER BY`, `LIMIT`. Writing them in another order is a syntax error (see the last common mistake below).

Here is a query that uses everything: the three European trips with the lowest price per night, shown with the place, the length and the price.

```sql
SELECT CONCAT(city, ' (', country, ')') AS trip,
       nights,
       ROUND(cost / nights, 2) AS per_night
FROM trips
WHERE country IN ('Portugal', 'Poland', 'Iceland', 'Germany')
  AND cost IS NOT NULL
ORDER BY per_night, id
LIMIT 3;
```

Output:

```text
+-------------------+--------+-----------+
| trip              | nights | per_night |
+-------------------+--------+-----------+
| Kraków (Poland)   |      2 |     90.00 |
| Kraków (Poland)   |      3 |    103.50 |
| Lisbon (Portugal) |      5 |    128.00 |
+-------------------+--------+-----------+
```

Read it from the top: `FROM` says the table, `WHERE` keeps four countries, `ORDER BY` sorts by the price per night, `LIMIT` keeps three rows.

## 🛠 Try it

Start from the Set-up of this lesson (`setup-3-04.sql`). Every exercise is independent, so you can run each one on the fresh ten trips.

1. List the city and the cost of the trips that cost from `500` to `1500` (both ends included), cheapest first.
   Expected output: three rows: `Lisbon 520.75`, `Lisbon 640.00`, `Reykjavik 1290.40`.
2. List the id, the city and the start date of the trips to a city that starts with `K` and began in 2025, sorted by id.
   Expected output: two rows: `6 Kraków 2025-01-09` and `9 Kyoto 2025-06-05`.
3. List the id, the city and the cost of the trips that cost less than `400` **or** have no cost yet, sorted by id.
   Expected output: four rows: `2 Kraków 310.50`, `6 Kraków 180.00`, `8 Berlin 395.00` and `9 Kyoto NULL`.
4. For the trips that started in 2024, show the city, the start date and the end date (the start date plus the nights), as `end_date`, sorted by start date.
   Expected output: five rows, from `Lisbon 2024-03-14 2024-03-19` to `Tokyo 2024-10-11 2024-10-23`.
5. Show the id, the city and the start date of **page 2** of the trips, with the newest trip first, if a page holds three trips. Break ties by `id`, also from the newest.
   Expected output: three rows: `7 Reykjavik 2025-02-21`, `6 Kraków 2025-01-09` and `5 Tokyo 2024-10-11`.

:::solution
```sql
-- 1.
SELECT city, cost
FROM trips
WHERE cost BETWEEN 500 AND 1500
ORDER BY cost;

-- 2.
SELECT id, city, start_date
FROM trips
WHERE city LIKE 'K%' AND YEAR(start_date) = 2025
ORDER BY id;

-- 3.
SELECT id, city, cost
FROM trips
WHERE cost < 400 OR cost IS NULL
ORDER BY id;

-- 4.
SELECT city,
       start_date,
       DATE_ADD(start_date, INTERVAL nights DAY) AS end_date
FROM trips
WHERE YEAR(start_date) = 2024
ORDER BY start_date;

-- 5.
SELECT id, city, start_date
FROM trips
ORDER BY start_date DESC, id DESC
LIMIT 3 OFFSET 3;
```
:::

## 🧾 Recap

- `WHERE` keeps the rows for which the condition is true. Compare with `=`, `<>`, `<`, `<=`, `>`, `>=`. Dates are written as `'YYYY-MM-DD'`.
- By default, text comparison ignores case and accents, because of the collation `utf8mb4_0900_ai_ci`.
- `AND` binds before `OR`. Use parentheses when you mix them. `BETWEEN a AND b` includes both ends, `IN (...)` checks a list, and `LIKE` uses `%` (any characters) and `_` (one character).
- A condition that is unknown for `NULL` does not return the row, and neither does its `NOT`. Add `IS NULL` or `IS NOT NULL` when it matters.
- Functions work in `SELECT`, `WHERE` and `ORDER BY`: `CONCAT`, `UPPER`, `CHAR_LENGTH`, `ROUND`, `YEAR`, `DATE_ADD`, `DATEDIFF`, `CURDATE`.
- `ORDER BY` sorts by columns, expressions or aliases, with `ASC` or `DESC`. `NULL` is first in `ASC`. `LIMIT n OFFSET m` takes a page, and it needs an `ORDER BY`.

## ⚠️ Common mistakes

**A `LIKE` pattern without `%`.** Without a wildcard, `LIKE` works like `=`:

```sql
SELECT city FROM trips WHERE city LIKE 'Kyo';
```

Output:

```text
Empty set
```

`'Kyo'` is not `'Kyoto'`. Write `LIKE 'Kyo%'`.

**`BETWEEN` with the ends in the wrong order.** The smaller value goes first:

```sql
SELECT city, nights FROM trips WHERE nights BETWEEN 7 AND 3;
```

Output:

```text
Empty set
```

No number is at least 7 and at most 3, and MySQL does not warn you. Write `BETWEEN 3 AND 7`.

**Using an alias in `WHERE`.** An alias works in `ORDER BY`, but not in `WHERE`:

```sql
SELECT city, ROUND(cost / nights, 2) AS per_night
FROM trips
WHERE per_night > 250;
```

You'll see an error like this:

```text
ERROR 1054 (42S22): Unknown column 'per_night' in 'where clause'
```

Repeat the expression: `WHERE cost / nights > 250`. Lesson 3.05 explains the reason.

**Clauses in the wrong order.** `LIMIT` is always the last clause:

```sql
SELECT city, cost FROM trips LIMIT 3 ORDER BY cost DESC;
```

You'll see an error like this:

```text
ERROR 1064 (42000): You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near 'ORDER BY cost DESC' at line 1
```

Write `ORDER BY cost DESC LIMIT 3`.

## ❓ Quiz

```quiz
- question: "The cost of the Kyoto trip is `NULL`. Which condition returns this trip?"
  options: ["`cost = NULL`", "`NOT (cost > 1000)`", "`cost IS NULL`", "`cost <= 0`"]
  answer: 2
  explanation: "Only `IS NULL` is true for a `NULL`. Comparisons with `NULL`, and their `NOT`, are unknown, and an unknown row is not returned."
- question: "What does `WHERE country = 'Japan' OR country = 'Poland' AND nights > 5` return?"
  options: ["The trips to Japan, and the trips to Poland that are longer than 5 nights", "The trips to Japan or Poland that are longer than 5 nights", "Only the trips that are in Japan and in Poland", "A syntax error"]
  answer: 0
  explanation: "`AND` binds first, so the condition means `Japan OR (Poland AND nights > 5)`. Add parentheses to get the other meaning."
- question: "What does `SELECT 'Sao Paulo' = 'São Paulo'` return with the default collation?"
  options: ["`0`, because the accents differ", "`0`, because `ã` is another letter", "`NULL`, because of the accent", "`1`, because accents and case are ignored"]
  answer: 3
  explanation: "The default collation `utf8mb4_0900_ai_ci` is accent-insensitive and case-insensitive, so the two texts are equal."
- question: "A page has 5 trips. Which clause returns page 3 of an ordered result?"
  options: ["`LIMIT 5 OFFSET 15`", "`LIMIT 5 OFFSET 10`", "`LIMIT 10 OFFSET 5`", "`LIMIT 3 OFFSET 5`"]
  answer: 1
  explanation: "Pages 1 and 2 hold 10 trips, so you skip 10 rows with `OFFSET 10` and take the next 5 with `LIMIT 5`."
- question: "What does `LENGTH('Kraków')` return in `utf8mb4`?"
  options: ["6", "8", "7", "14"]
  answer: 2
  explanation: "`LENGTH` counts bytes. `ó` takes two bytes, so six letters need seven bytes. `CHAR_LENGTH` would return 6."
```
