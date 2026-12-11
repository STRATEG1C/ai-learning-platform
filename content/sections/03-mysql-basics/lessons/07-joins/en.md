---
title: JOINs
summary: Read related tables in one query with INNER JOIN and LEFT JOIN, join three or four tables, summarize with GROUP BY, avoid the row multiplication trap, and use subqueries across tables.
---

## 🎯 Goal

In lesson 3.06 you split the travel journal into tables, and you had to read related data in two steps: find an id, then use it in a second query. A **join** does this in one query, and it is the reason relational databases exist.

In this lesson you will learn:

- combine rows of two or more tables with `INNER JOIN ... ON`, using table aliases
- keep the rows that have no match with `LEFT JOIN`, and find them with `IS NULL`
- decide whether a condition belongs in `ON` or in `WHERE`
- summarize joined rows with `GROUP BY`, and avoid the row multiplication trap
- use `IN`, `EXISTS` and `NOT EXISTS` with a subquery, and choose between a join and a subquery

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-mysql`). Save this file as `setup-3-07.sql`. It is the same Set-up as in lesson 3.06: it recreates the five tables of the travel journal and fills them with the same rows.

```sql
-- file: setup-3-07.sql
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
```

Run it, and open the client, as in lesson 3.06:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-07.sql
docker exec -it journey-mysql mysql -u root -p travel_journal
```

### Why joins

Look at the first three rows of `expenses`:

```sql
SELECT id, trip_id, category, amount
FROM expenses
WHERE id <= 3
ORDER BY id;
```

Output:

```text
+----+---------+-----------+--------+
| id | trip_id | category  | amount |
+----+---------+-----------+--------+
|  1 |       1 | transport | 180.00 |
|  2 |       1 | lodging   | 300.00 |
|  3 |       1 | food      | 120.00 |
+----+---------+-----------+--------+
```

The column `trip_id` says that these expenses belong to trip `1`, but a number is not what you want to read. You want the **title** of the trip, and the title lives in the `trips` table. In lesson 3.06 you looked up the id first and then asked the second table. A **join** asks both tables at once: MySQL puts together the rows that belong together, and you choose the columns from any of the tables.

### INNER JOIN: rows that match

Here is the query that lists the expenses of the first two trips, with the trip title:

```sql
SELECT trips.title, expenses.category, expenses.amount
FROM trips
INNER JOIN expenses ON expenses.trip_id = trips.id
WHERE trips.id IN (1, 2)
ORDER BY expenses.id;
```

Output:

```text
+--------------------+------------+--------+
| title              | category   | amount |
+--------------------+------------+--------+
| Lisbon in March    | transport  | 180.00 |
| Lisbon in March    | lodging    | 300.00 |
| Lisbon in March    | food       | 120.00 |
| Lisbon in March    | activities |  40.00 |
| Kraków city break  | transport  |  90.50 |
| Kraków city break  | lodging    | 150.00 |
| Kraków city break  | food       |  70.00 |
+--------------------+------------+--------+
```

Read it as a sentence: take the rows of `trips`, and join the rows of `expenses` **on** the condition that `expenses.trip_id` equals `trips.id`. The part after `ON` is the **join condition**. It is almost always "the foreign key equals the primary key it points to".

What does MySQL do? Think of it as building one wide row for every pair of rows (one from each table) for which the condition is true. For the trips `1` and `2`, the wide rows look like this (the real work is done smartly, but the result is the same):

```text
trips.id  trips.title        expenses.id  expenses.trip_id  expenses.category
1         Lisbon in March    1            1                 transport
1         Lisbon in March    2            1                 lodging
1         Lisbon in March    3            1                 food
1         Lisbon in March    4            1                 activities
2         Kraków city break  5            2                 transport
2         Kraków city break  6            2                 lodging
2         Kraków city break  7            2                 food
```

The trip `1` appears four times, once for each of its four expenses. This is the important thing to understand about joins: **a join repeats the row of the "one" side for each matching row of the "many" side**. Then `SELECT` picks the columns that you asked for, and `WHERE` and `ORDER BY` work on these wide rows as usual.

The word `INNER` is optional: `JOIN` alone means `INNER JOIN`, and most people write `JOIN`. An inner join keeps only the pairs that match. A trip without expenses has no pair, so it does **not** appear in the result. (The trip to Kyoto has no expenses yet, and it is missing from the output above for that reason. The next sections come back to this.)

### Table aliases

Writing `expenses.trip_id = trips.id` gets long. Like a column, a table can have an **alias**, a short name that you give after the table name, with or without `AS`. Once you give an alias, use it everywhere in the query:

```sql
SELECT t.title, e.description, e.amount
FROM expenses AS e
JOIN trips AS t ON t.id = e.trip_id
WHERE e.amount >= 500
ORDER BY e.amount DESC, e.id;
```

Output:

```text
+--------------------+----------------------+---------+
| title              | description          | amount  |
+--------------------+----------------------+---------+
| Tokyo and Osaka    | Return flight        | 1400.00 |
| São Paulo and Rio  | Return flight        | 1200.00 |
| Tokyo and Osaka    | Hotels               | 1100.00 |
| Cape Town          | Return flight        |  980.00 |
| São Paulo and Rio  | Hotel and hostel     |  900.00 |
| Cape Town          | Guesthouse, 9 nights |  760.00 |
| Reykjavik getaway  | Flight               |  520.40 |
+--------------------+----------------------+---------+
```

The aliases `e` and `t` are the first letters of the tables. Keep them short, but meaningful. It doesn't matter which table you write first: the result has the same rows, and `FROM expenses ... JOIN trips` reads naturally here, because we start from the expenses and look up their trip.

### Qualifying column names

When both tables have a column with the same name, MySQL can't know which one you mean. `trips` and `trip_cities` both have a column `nights`:

```sql
SELECT title, nights
FROM trips AS t
JOIN trip_cities AS tc ON tc.trip_id = t.id;
```

You'll see an error like this:

```text
ERROR 1052 (23000): Column 'nights' in field list is ambiguous
```

Error `1052` means that a column name is **ambiguous**. The fix is to **qualify** the name: write the table (or its alias) before the column, with a dot. `t.nights` is the length of the whole trip, and `tc.nights` is the time spent in one city. Qualify every column in a query with a join, even when the name is unique. The query is easier to read, and it keeps working if somebody adds a column with the same name to another table later.

### Joining three or four tables

You can add more `JOIN` lines. Each one connects a new table to a table that is already in the query. To find the **cities** of a trip, and the **country** of each city, follow the keys from the trip to the junction table, to the city, to the country:

```sql
SELECT t.title, c.name AS city, co.name AS country, tc.nights
FROM trips AS t
JOIN trip_cities AS tc ON tc.trip_id = t.id
JOIN cities AS c ON c.id = tc.city_id
JOIN countries AS co ON co.id = c.country_id
WHERE t.id IN (3, 4, 5)
ORDER BY t.id, tc.nights DESC, c.name;
```

Output:

```text
+--------------------+----------------+----------+--------+
| title              | city           | country  | nights |
+--------------------+----------------+----------+--------+
| São Paulo and Rio  | São Paulo      | Brazil   |      6 |
| São Paulo and Rio  | Rio de Janeiro | Brazil   |      4 |
| Lisbon and Porto   | Lisbon         | Portugal |      2 |
| Lisbon and Porto   | Porto          | Portugal |      2 |
| Tokyo and Osaka    | Tokyo          | Japan    |      8 |
| Tokyo and Osaka    | Osaka          | Japan    |      4 |
+--------------------+----------------+----------+--------+
```

The path is `trips` → `trip_cities` → `cities` → `countries`. Each `ON` is "foreign key = primary key": `tc.trip_id = t.id`, `tc.city_id = c.id`, `c.country_id = co.id`. A trip with two cities gives two rows, and `trip_cities` is what links the two sides of the many-to-many relationship from lesson 3.06. Note the aliases for the two `name` columns (`AS city`, `AS country`), because the result would have two columns called `name`.

:::tip
Build a long join one table at a time. Write the first two tables and run the query, add the next `JOIN` and run it again. When the result looks wrong, you know which `ON` is the reason.
:::

### LEFT JOIN: keep the rows without a match

An inner join drops the rows without a match. Sometimes that is exactly the information you want to keep: a trip with no expenses is still a trip. A **`LEFT JOIN`** keeps **every row of the left table** (the one before the word `JOIN`). When there is no matching row on the right, MySQL still gives one row, and fills the columns of the right table with `NULL`:

```sql
SELECT t.id, t.title, e.category, e.amount
FROM trips AS t
LEFT JOIN expenses AS e ON e.trip_id = t.id
WHERE t.id IN (8, 9)
ORDER BY t.id, e.id;
```

Output:

```text
+----+---------------------+-----------+--------+
| id | title               | category  | amount |
+----+---------------------+-----------+--------+
|  8 | Berlin long weekend | transport |  95.00 |
|  8 | Berlin long weekend | lodging   | 210.00 |
|  8 | Berlin long weekend | food      |  90.00 |
|  9 | Kyoto in June       | NULL      |   NULL |
+----+---------------------+-----------+--------+
```

The Berlin trip has three expenses, so it appears three times. The Kyoto trip has none, so it appears once, with `NULL` in `category` and `amount`. With `INNER JOIN` the Kyoto row would be missing.

This gives a pattern for a question you ask often: **which rows have no match?** Which trips have no expenses? Do a `LEFT JOIN`, and keep the rows where the right side is `NULL`:

```sql
SELECT t.id, t.title
FROM trips AS t
LEFT JOIN expenses AS e ON e.trip_id = t.id
WHERE e.id IS NULL;
```

Output:

```text
+----+---------------+
| id | title         |
+----+---------------+
|  9 | Kyoto in June |
+----+---------------+
```

Test a column that can **never** be `NULL` in a real row, like the primary key `e.id`. Then a `NULL` can only mean "no matching row". (Remember from lesson 3.04 that you test for `NULL` with `IS NULL`, never with `= NULL`.) The same pattern finds the countries that you have not visited yet:

```sql
SELECT co.name
FROM countries AS co
LEFT JOIN trips AS t ON t.country_id = co.id
WHERE t.id IS NULL;
```

Output:

```text
+--------+
| name   |
+--------+
| Norway |
+--------+
```

### ON or WHERE?

For an `INNER JOIN`, a condition gives the same result in `ON` and in `WHERE`. With a `LEFT JOIN`, it **doesn't**. The reason is the order of work: `ON` decides **which rows match**, and the unmatched left rows are added after that. `WHERE` filters the final rows, including the ones that have `NULL`.

Say you want every trip, with its **food** expense if it has one. Put the condition in `ON`:

```sql
SELECT t.id, t.title, e.amount
FROM trips AS t
LEFT JOIN expenses AS e
  ON e.trip_id = t.id AND e.category = 'food'
WHERE t.id IN (6, 7, 9)
ORDER BY t.id;
```

Output:

```text
+----+-------------------+--------+
| id | title             | amount |
+----+-------------------+--------+
|  6 | Kraków in winter  |  40.00 |
|  7 | Reykjavik getaway |   NULL |
|  9 | Kyoto in June     |   NULL |
+----+-------------------+--------+
```

All three trips are there. The trips `7` and `9` have no food expense, so their `amount` is `NULL`. Now move the same condition into `WHERE`:

```sql
SELECT t.id, t.title, e.amount
FROM trips AS t
LEFT JOIN expenses AS e ON e.trip_id = t.id
WHERE t.id IN (6, 7, 9) AND e.category = 'food'
ORDER BY t.id;
```

Output:

```text
+----+-------------------+--------+
| id | title             | amount |
+----+-------------------+--------+
|  6 | Kraków in winter  |  40.00 |
+----+-------------------+--------+
```

Only one trip is left. The unmatched rows have `NULL` in `e.category`, and `NULL = 'food'` is not true, so `WHERE` removes them. The `LEFT JOIN` has become an `INNER JOIN` by accident.

The rule: a condition about the **right** table of a `LEFT JOIN` goes in `ON` if you want to keep the left rows without a match. A condition about the left table (`t.id IN (6, 7, 9)`) goes in `WHERE`.

### Other joins

- **`RIGHT JOIN`** is `LEFT JOIN` seen from the other side: it keeps every row of the right table. You can always swap the two tables and use `LEFT JOIN`, so most people use only `LEFT JOIN`, and so does this course.
- **`CROSS JOIN`** has no `ON`: it pairs **every** row with **every** row. `trips CROSS JOIN countries` gives 10 × 8 = 80 rows. It is rarely what you want. A join whose `ON` condition is forgotten, or wrong, behaves like a cross join and returns far too many rows.
- MySQL has **no `FULL OUTER JOIN`** (all rows of both sides). If you need it, you combine a `LEFT JOIN` and a `RIGHT JOIN` with `UNION`, which glues the results of two queries together.
- A table can be joined **to itself**, with two different aliases: `FROM cities AS a JOIN cities AS b ON a.country_id = b.country_id AND a.id < b.id` lists the pairs of cities in the same country. It is called a **self join**.

### Joins with GROUP BY

A join builds rows, and `GROUP BY` from lesson 3.05 summarizes them, so together they answer most "how much" questions. How many expenses has each trip, and how much did they cost?

```sql
SELECT t.id, t.title,
       COUNT(e.id) AS expenses,
       SUM(e.amount) AS total
FROM trips AS t
LEFT JOIN expenses AS e ON e.trip_id = t.id
GROUP BY t.id, t.title
ORDER BY t.id;
```

Output:

```text
+----+---------------------+----------+---------+
| id | title               | expenses | total   |
+----+---------------------+----------+---------+
|  1 | Lisbon in March     |        4 |  640.00 |
|  2 | Kraków city break   |        3 |  310.50 |
|  3 | São Paulo and Rio   |        4 | 2480.00 |
|  4 | Lisbon and Porto    |        3 |  520.75 |
|  5 | Tokyo and Osaka     |        4 | 3150.00 |
|  6 | Kraków in winter    |        3 |  180.00 |
|  7 | Reykjavik getaway   |        3 | 1290.40 |
|  8 | Berlin long weekend |        3 |  395.00 |
|  9 | Kyoto in June       |        0 |    NULL |
| 10 | Cape Town           |        4 | 2210.00 |
+----+---------------------+----------+---------+
```

Two details. The `LEFT JOIN` keeps the Kyoto trip, with `0` expenses and a `NULL` total. And we use `COUNT(e.id)`, not `COUNT(*)`: `COUNT(*)` counts rows, and the Kyoto trip has one row (with `NULL`s), so it would say `1`. `COUNT(column)` doesn't count `NULL`, so it says `0`.

The total per **country** needs a longer path: country, trips, expenses.

```sql
SELECT co.name AS country,
       COUNT(*) AS expenses,
       SUM(e.amount) AS spent
FROM countries AS co
JOIN trips AS t ON t.country_id = co.id
JOIN expenses AS e ON e.trip_id = t.id
GROUP BY co.id, co.name
ORDER BY spent DESC;
```

Output:

```text
+--------------+----------+---------+
| country      | expenses | spent   |
+--------------+----------+---------+
| Japan        |        4 | 3150.00 |
| Brazil       |        4 | 2480.00 |
| South Africa |        4 | 2210.00 |
| Iceland      |        3 | 1290.40 |
| Portugal     |        7 | 1160.75 |
| Poland       |        6 |  490.50 |
| Germany      |        3 |  395.00 |
+--------------+----------+---------+
```

Norway and the Kyoto trip are not here, because the inner joins drop countries without trips and trips without expenses. The total per **category**, only for trips that started in 2025, filters on one table and groups by a column of another:

```sql
SELECT e.category, SUM(e.amount) AS total
FROM expenses AS e
JOIN trips AS t ON t.id = e.trip_id
WHERE t.start_date >= '2025-01-01'
GROUP BY e.category
ORDER BY total DESC;
```

Output:

```text
+------------+---------+
| category   | total   |
+------------+---------+
| transport  | 1655.40 |
| lodging    | 1530.00 |
| activities |  490.00 |
| food       |  400.00 |
+------------+---------+
```

### The row multiplication trap

Remember: a join repeats rows. This is harmless until you join **two "many" sides** to the same row. Say you want, for each trip, the total of its expenses and the number of its cities. The tables `expenses` and `trip_cities` both belong to the trip, so you join both:

```sql
SELECT t.title,
       SUM(e.amount) AS total,
       COUNT(tc.city_id) AS cities
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
JOIN trip_cities AS tc ON tc.trip_id = t.id
WHERE t.id IN (1, 3)
GROUP BY t.id, t.title
ORDER BY t.id;
```

Output:

```text
+--------------------+---------+--------+
| title              | total   | cities |
+--------------------+---------+--------+
| Lisbon in March    |  640.00 |      4 |
| São Paulo and Rio  | 4960.00 |      8 |
+--------------------+---------+--------+
```

Both rows are wrong. Lisbon in March has four expenses and one city, but `cities` says `4`. Its total is right only by luck: the single city repeats each expense once. São Paulo and Rio has two cities, and the real total of its expenses is `2480.00`, not `4960.00`. It has 2 cities, not 8. There is no error and no warning, only wrong numbers.

The reason is the picture of the wide rows. For the trip `3`, the join builds one row for every **pair** of an expense and a city: 4 expenses × 2 cities = 8 rows. Each expense is now repeated twice, and each city four times, and `SUM` and `COUNT` count every repeat.

The fix is to **aggregate first**, and join the results. Each aggregate query has one row per trip, so there is nothing to multiply:

```sql
SELECT t.title, x.total, y.cities
FROM trips AS t
JOIN (SELECT trip_id, SUM(amount) AS total
      FROM expenses
      GROUP BY trip_id) AS x ON x.trip_id = t.id
JOIN (SELECT trip_id, COUNT(*) AS cities
      FROM trip_cities
      GROUP BY trip_id) AS y ON y.trip_id = t.id
WHERE t.id IN (1, 3)
ORDER BY t.id;
```

Output:

```text
+--------------------+---------+--------+
| title              | total   | cities |
+--------------------+---------+--------+
| Lisbon in March    |  640.00 |      1 |
| São Paulo and Rio  | 2480.00 |      2 |
+--------------------+---------+--------+
```

A subquery in the `FROM` clause is called a **derived table**: MySQL runs it first and treats its result like a table. It must have an alias (`x` and `y` here). The simplest fix of all is to run two separate queries, and let your program put the numbers together.

:::warning
When a total is too high and you have more than one `JOIN` to "many" tables, check for the row multiplication trap first. A quick test is to compare with the total of a query that has a single join. Using `COUNT(DISTINCT ...)` repairs a count, but never a `SUM`.
:::

### Subqueries across tables

A subquery can also read another table. The first form is `IN (SELECT ...)`: the subquery returns a list of values, and the condition is true when the value is in the list. Which trips had an `activities` expense?

```sql
SELECT id, title
FROM trips
WHERE id IN (SELECT trip_id
             FROM expenses
             WHERE category = 'activities')
ORDER BY id;
```

Output:

```text
+----+--------------------+
| id | title              |
+----+--------------------+
|  1 | Lisbon in March    |
|  3 | São Paulo and Rio  |
|  5 | Tokyo and Osaka    |
|  7 | Reykjavik getaway  |
| 10 | Cape Town          |
+----+--------------------+
```

The second form is `EXISTS`. Its subquery usually refers to a column of the **outer** query (here `t.id`), so it runs once for every outer row, and `EXISTS` is true when the subquery returns at least one row. What it selects doesn't matter, so `SELECT 1` is the habit. `NOT EXISTS` is true when it returns none. This finds the trips with no expenses again, without a join:

```sql
SELECT t.id, t.title
FROM trips AS t
WHERE NOT EXISTS (SELECT 1
                  FROM expenses AS e
                  WHERE e.trip_id = t.id);
```

Output:

```text
+----+---------------+
| id | title         |
+----+---------------+
|  9 | Kyoto in June |
+----+---------------+
```

:::warning
Be careful with `NOT IN`. If the subquery returns even one `NULL`, `x NOT IN (...)` is never true, and the query returns no rows at all, without an error. Here `expenses.trip_id` can't be `NULL`, but in general prefer `NOT EXISTS`, which has no such surprise.
:::

**Join or subquery?** Use a join when you need columns from the other table in the result. Use `IN` or `EXISTS` when the other table only decides **whether** a row is included, because a subquery never repeats rows. Which trips had an expense of 500 or more? With a join, a trip appears once for every big expense:

```sql
SELECT t.title
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
WHERE e.amount >= 500
ORDER BY t.id, e.id;
```

Output:

```text
+--------------------+
| title              |
+--------------------+
| São Paulo and Rio  |
| São Paulo and Rio  |
| Tokyo and Osaka    |
| Tokyo and Osaka    |
| Reykjavik getaway  |
| Cape Town          |
| Cape Town          |
+--------------------+
```

You could add `DISTINCT`, but `EXISTS` says what you mean, "trips for which such an expense exists", and each trip appears once:

```sql
SELECT t.title
FROM trips AS t
WHERE EXISTS (SELECT 1
              FROM expenses AS e
              WHERE e.trip_id = t.id AND e.amount >= 500)
ORDER BY t.id;
```

Output:

```text
+--------------------+
| title              |
+--------------------+
| São Paulo and Rio  |
| Tokyo and Osaka    |
| Reykjavik getaway  |
| Cape Town          |
+--------------------+
```

### Putting it together

A report for the journal: for each trip, the country, the total of its expenses, and the cost saved in `trips.cost`. The expenses are aggregated in a derived table first, and a `LEFT JOIN` keeps the trip with no expenses:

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
+---------------------+--------------+---------+---------+
| title               | country      | cost    | spent   |
+---------------------+--------------+---------+---------+
| Lisbon in March     | Portugal     |  640.00 |  640.00 |
| Kraków city break   | Poland       |  310.50 |  310.50 |
| São Paulo and Rio   | Brazil       | 2480.00 | 2480.00 |
| Lisbon and Porto    | Portugal     |  520.75 |  520.75 |
| Tokyo and Osaka     | Japan        | 3150.00 | 3150.00 |
| Kraków in winter    | Poland       |  180.00 |  180.00 |
| Reykjavik getaway   | Iceland      | 1290.40 | 1290.40 |
| Berlin long weekend | Germany      |  395.00 |  395.00 |
| Kyoto in June       | Japan        |    NULL |    NULL |
| Cape Town           | South Africa | 2210.00 | 2210.00 |
+---------------------+--------------+---------+---------+
```

For every trip with expenses, `cost` and `spent` agree, and for Kyoto both are `NULL`. Notice the mix: an inner join for the country (every trip has one), and a left join for the expenses (a trip may have none). Choose the join type for each relationship.

## 🛠 Try it

Start from the Set-up of this lesson (`setup-3-07.sql`). Every exercise is independent.

1. List the category and the amount of every expense of the trip with the title `Kraków city break`, together with the title. Sort by the expense `id`.
   Expected output: 3 rows: `transport` `90.50`, `lodging` `150.00`, `food` `70.00`, each with the title `Kraków city break`.
2. Show the title, the city and the nights in each city for every stop in Japan (the country of the **city**). Join `trips`, `trip_cities`, `cities` and `countries`. Sort by trip `id`, then by `nights` descending.
   Expected output: 3 rows: `Tokyo and Osaka` / `Tokyo` / `8`, `Tokyo and Osaka` / `Osaka` / `4`, `Kyoto in June` / `Kyoto` / `7`.
3. Show every country with the number of its trips, including the countries with none. Sort by the number of trips, descending, then by name.
   Expected output: 8 rows. Japan, Poland and Portugal have `2` trips, Norway has `0`.
4. Show the title of the trips `3` and `4` with the number of their cities and the total of their expenses, without the row multiplication trap.
   Expected output: 2 rows: `São Paulo and Rio` with `2` cities and `2480.00`, `Lisbon and Porto` with `2` cities and `520.75`.
5. List the trips that have no expense in the category `food`, with `NOT EXISTS`. Sort by `id`.
   Expected output: 2 rows: `7` `Reykjavik getaway` and `9` `Kyoto in June`.

:::solution
```sql
-- 1.
SELECT t.title, e.category, e.amount
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
WHERE t.title = 'Kraków city break'
ORDER BY e.id;

-- 2.
SELECT t.title, c.name AS city, tc.nights
FROM trips AS t
JOIN trip_cities AS tc ON tc.trip_id = t.id
JOIN cities AS c ON c.id = tc.city_id
JOIN countries AS co ON co.id = c.country_id
WHERE co.name = 'Japan'
ORDER BY t.id, tc.nights DESC;

-- 3.
SELECT co.name AS country, COUNT(t.id) AS trips
FROM countries AS co
LEFT JOIN trips AS t ON t.country_id = co.id
GROUP BY co.id, co.name
ORDER BY trips DESC, co.name;

-- 4.
SELECT t.title, y.cities, x.total
FROM trips AS t
JOIN (SELECT trip_id, SUM(amount) AS total
      FROM expenses
      GROUP BY trip_id) AS x ON x.trip_id = t.id
JOIN (SELECT trip_id, COUNT(*) AS cities
      FROM trip_cities
      GROUP BY trip_id) AS y ON y.trip_id = t.id
WHERE t.id IN (3, 4)
ORDER BY t.id;

-- 5.
SELECT t.id, t.title
FROM trips AS t
WHERE NOT EXISTS (SELECT 1
                  FROM expenses AS e
                  WHERE e.trip_id = t.id AND e.category = 'food')
ORDER BY t.id;
```
:::

## 🧾 Recap

- A join combines the rows of two tables on a condition, `JOIN ... ON child.fk = parent.id`. It repeats the row of the "one" side for each matching row of the "many" side.
- Give tables short aliases and qualify every column. An unqualified name that exists in two tables gives `ERROR 1052`.
- You can chain joins to follow the keys: `trips` → `trip_cities` → `cities` → `countries`.
- `INNER JOIN` drops rows without a match. `LEFT JOIN` keeps every left row, with `NULL` on the right, and `WHERE right.id IS NULL` finds the rows without a match.
- In a `LEFT JOIN`, a condition on the right table goes in `ON`. In `WHERE` it removes the `NULL` rows and turns the join into an inner join.
- Joining two "many" tables to one row multiplies rows and inflates `SUM` and `COUNT`. Aggregate each side first in a derived table.
- `IN (SELECT ...)` and `EXISTS` test whether a row exists in another table without repeating rows. Prefer `NOT EXISTS` to `NOT IN`.

## ⚠️ Common mistakes

**Forgetting the join condition.** Without `ON`, MySQL pairs every row with every row:

```sql
SELECT COUNT(*) AS rows_returned
FROM trips
CROSS JOIN expenses;
```

Output:

```text
+---------------+
| rows_returned |
+---------------+
|           310 |
+---------------+
```

10 trips × 31 expenses is 310 rows, and the data is meaningless. A normal `JOIN` without `ON` does the same in MySQL, and so does an `ON` that doesn't connect the tables. If a join returns many more rows than the tables hold, check the `ON`.

**Counting with `COUNT(*)` after a `LEFT JOIN`.** The trip without expenses gets one row, so it is counted as `1`. Use `COUNT(e.id)`, a column of the right table, to count only real matches.

**Putting a right-table condition in `WHERE` after a `LEFT JOIN`.** The rows without a match have `NULL`, and `WHERE` removes them, so the query returns fewer trips than you expect. Put the condition in `ON`.

**Summing after joining two "many" tables.** The total is multiplied, and MySQL doesn't warn you. Compare with a simple query, and aggregate each table in its own derived table.

**Joining on the wrong columns.** Any two columns of a matching type can be compared, and MySQL accepts it. Here the `id` of a trip is compared with the `id` of an expense, and the result looks fine, but it pairs unrelated rows:

```sql
SELECT t.title, e.description
FROM trips AS t
JOIN expenses AS e ON e.id = t.id
WHERE t.id <= 2
ORDER BY t.id;
```

Output:

```text
+--------------------+-----------------+
| title              | description     |
+--------------------+-----------------+
| Lisbon in March    | Return flight   |
| Kraków city break  | Hotel, 5 nights |
+--------------------+-----------------+
```

The foreign key is `e.trip_id`. A join almost always compares a foreign key with the primary key it points to.

## ❓ Quiz

```quiz
- question: "A trip has no expenses. What does an `INNER JOIN` with `expenses` do with it?"
  options: ["It appears once, with `NULL` in the expense columns", "It is missing from the result", "MySQL returns error 1052", "It appears with an amount of `0`"]
  answer: 1
  explanation: "An inner join keeps only the pairs that match. A trip with no expense has no pair, so use `LEFT JOIN` to keep it."
- question: "What does `LEFT JOIN expenses AS e ...` with `WHERE e.id IS NULL` return?"
  options: ["The expenses that have a `NULL` amount", "Every trip, because `IS NULL` is always true", "The trips whose expenses are all `NULL`", "The trips that have no matching expense"]
  answer: 3
  explanation: "The primary key `e.id` is never `NULL` in a real row. It is `NULL` only in the row that `LEFT JOIN` adds for a trip without a match."
- question: "A `LEFT JOIN` has `WHERE e.category = 'food'`. What happens to a trip without a food expense?"
  options: ["It disappears from the result", "It stays, with `NULL` in `category`", "MySQL returns an error", "It stays, with the amount `0`"]
  answer: 0
  explanation: "The unmatched row has `NULL` in `e.category`, and `NULL = 'food'` is not true. `WHERE` removes the row. Put the condition in `ON` to keep it."
- question: "A trip has 3 expenses and 2 cities. You join `expenses` and `trip_cities` to the trip. How many rows does the join build for this trip?"
  options: ["5", "3", "6", "2"]
  answer: 2
  explanation: "The join builds one row for every pair of an expense and a city: 3 × 2 = 6. This is why `SUM` and `COUNT` come out too high."
- question: "You need the trips with at least one expense of 500 or more, each trip once, and no expense columns. What fits best?"
  options: ["`CROSS JOIN` with `expenses`", "`EXISTS` with a subquery", "`INNER JOIN` and `SUM`", "`LEFT JOIN` without `WHERE`"]
  answer: 1
  explanation: "`EXISTS` only asks whether a matching expense exists, so a trip is never repeated. A join returns the trip once for each big expense."
```
