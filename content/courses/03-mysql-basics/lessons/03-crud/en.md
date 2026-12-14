---
title: "CRUD: INSERT, SELECT, UPDATE, DELETE"
summary: Add, read, change and remove rows with the four basic SQL statements, understand NULL, and protect your data from a missing WHERE.
---

## 🎯 Goal

A table is only useful when it holds data. Almost every application does four things with its data: it adds new records, shows them, changes them and removes them. In SQL, each of these has its own statement.

In this lesson you will learn:

- add one or many rows with `INSERT`
- read columns and calculated values with `SELECT`
- work with `NULL` and test for it with `IS NULL`
- change and remove rows with `UPDATE` and `DELETE`
- protect yourself from a forgotten `WHERE` and read the common errors

## 📖 Explanation

### The four operations

The four basic operations on data are called **CRUD**:

| Letter | Operation | SQL statement |
|---|---|---|
| **C** | Create new rows | `INSERT` |
| **R** | Read rows | `SELECT` |
| **U** | Update rows | `UPDATE` |
| **D** | Delete rows | `DELETE` |

Web apps are mostly CRUD: a user signs up (create), opens a profile (read), edits it (update) and deletes the account (delete).

### Set up

From now on, every lesson starts with a **Set-up** step, so that you can begin any lesson from a known state. Save this as `setup-3-03.sql`. It deletes the `travel_journal` database with everything in it, creates it again, empty, and creates the `trips` table with the shape from lesson 3.02. The database holds only practice data, so starting again is safe:

```sql
-- file: setup-3-03.sql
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
```

Run it with the command from lesson 3.02 (in the folder of the file):

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-03.sql
```

On Windows: `cmd /c "docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-03.sql"`. Then open the client with the database already selected:

```bash
docker exec -it journey-mysql mysql -u root -p travel_journal
```

### INSERT: adding rows

`INSERT INTO` adds a row. You name the table, the columns and the values, in the same order:

```sql
INSERT INTO trips (city, country, start_date, nights, cost)
VALUES ('Lisbon', 'Portugal', '2024-03-14', 5, 640.00);
```

Output:

```text
Query OK, 1 row affected
```

Some rules for the values:

- **Text and dates** go in single quotes: `'Lisbon'`, `'2024-03-14'`. A date is written as `YYYY-MM-DD`. (Single quotes are the standard in SQL. Double quotes also work in MySQL, but other databases read them as names.)
- **Numbers** have no quotes: `5`, `640.00`.
- **No value** is written `NULL`, with no quotes.

We did not give `id`, `is_favorite` or `notes`. MySQL filled `id` itself, because of `AUTO_INCREMENT`, and used the `DEFAULT` of `is_favorite` (`FALSE`). `notes` has no default, so it is `NULL`. You can ask for the id that was created:

```sql
SELECT LAST_INSERT_ID();
```

Output:

```text
+------------------+
| LAST_INSERT_ID() |
+------------------+
|                1 |
+------------------+
```

This is the number you need when your Python code adds a row and then wants to refer to it. After a multi-row `INSERT`, `LAST_INSERT_ID()` returns the id of the **first** new row, not the last.

**Why name the columns?** SQL allows `INSERT INTO trips VALUES (...)`, with every value in the table's order, but do not use it. If someone later adds or reorders a column, your statement breaks or, worse, puts values in the wrong columns. With named columns, the statement means the same forever.

To add several rows, write several value lists, separated by commas, in one statement. It is shorter and faster than many statements:

```sql
INSERT INTO trips (city, country, start_date, nights, cost)
VALUES
  ('Kraków', 'Poland', '2024-05-02', 3, 310.50),
  ('São Paulo', 'Brazil', '2024-07-20', 10, 2480.00),
  ('Lisbon', 'Portugal', '2024-09-05', 4, 520.75);
```

Output:

```text
Query OK, 3 rows affected
Records: 3  Duplicates: 0  Warnings: 0
```

`3 rows affected` is the number of new rows. The second line is extra information that we will not need.

:::note
Every statement is saved **immediately**. After `Query OK`, the change is permanent, and there is no "undo" button. Lesson 3.09 shows how to group statements so that you can cancel them.
:::

### The seed: ten trips to work with

The next lessons need more data. Save this as `seed-trips.sql`. It starts with `TRUNCATE TABLE trips`, which empties the table and restarts the ids at 1 (you will meet `TRUNCATE` again below), and then adds ten trips. Two cities appear twice, and one planned trip has no cost yet:

```sql
-- file: seed-trips.sql
TRUNCATE TABLE trips;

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

Run it like the set-up file. The ten rows include the rows that we added by hand, and the file replaces them, so the data is the same for everyone:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < seed-trips.sql
```

The text "São Paulo" and "Kraków" work because the table uses `utf8mb4`. Whenever you want to go back to this data, run `seed-trips.sql` again. The later lessons start from this seed.

### SELECT: reading rows

`SELECT` reads data. The star `*` means "all columns":

```sql
SELECT * FROM trips ORDER BY id;
```

Output:

```text
+----+------------+--------------+------------+--------+---------+-------------+---------+
| id | city       | country      | start_date | nights | cost    | is_favorite | notes   |
+----+------------+--------------+------------+--------+---------+-------------+---------+
|  1 | Lisbon     | Portugal     | 2024-03-14 |      5 |  640.00 |           1 | NULL    |
|  2 | Kraków     | Poland       | 2024-05-02 |      3 |  310.50 |           0 | NULL    |
|  3 | São Paulo  | Brazil       | 2024-07-20 |     10 | 2480.00 |           0 | NULL    |
|  4 | Lisbon     | Portugal     | 2024-09-05 |      4 |  520.75 |           0 | NULL    |
|  5 | Tokyo      | Japan        | 2024-10-11 |     12 | 3150.00 |           1 | NULL    |
|  6 | Kraków     | Poland       | 2025-01-09 |      2 |  180.00 |           0 | NULL    |
|  7 | Reykjavik  | Iceland      | 2025-02-21 |      4 | 1290.40 |           0 | NULL    |
|  8 | Berlin     | Germany      | 2025-04-18 |      3 |  395.00 |           0 | NULL    |
|  9 | Kyoto      | Japan        | 2025-06-05 |      7 |    NULL |           0 | Planned |
| 10 | Cape Town  | South Africa | 2025-09-12 |      9 | 2210.00 |           1 | NULL    |
+----+------------+--------------+------------+--------+---------+-------------+---------+
```

`ORDER BY id` sorts the result by `id`. Without it, MySQL may return rows in any order, so we use it in every example, and lesson 3.04 explains it fully. Notice that the `BOOLEAN` shows as `1` and `0`, and that missing values show as `NULL`.

`SELECT *` is fine for a quick look, but a program should **name the columns** it needs. It transfers less data, and it keeps working when someone adds a column. You can also rename a column in the result with `AS`, and calculate with columns:

```sql
SELECT city, nights, ROUND(cost / nights, 2) AS cost_per_night
FROM trips
ORDER BY id;
```

Output:

```text
+------------+--------+----------------+
| city       | nights | cost_per_night |
+------------+--------+----------------+
| Lisbon     |      5 |         128.00 |
| Kraków     |      3 |         103.50 |
| São Paulo  |     10 |         248.00 |
| Lisbon     |      4 |         130.19 |
| Tokyo      |     12 |         262.50 |
| Kraków     |      2 |          90.00 |
| Reykjavik  |      4 |         322.60 |
| Berlin     |      3 |         131.67 |
| Kyoto      |      7 |           NULL |
| Cape Town  |      9 |         245.56 |
+------------+--------+----------------+
```

The expression `cost / nights` divides, in every row, the cost by the number of nights. `ROUND(x, 2)` rounds to 2 decimals. `AS cost_per_night` is a **column alias**: a new name for the result column. The alias exists only in this result, and the table does not change. Notice the `NULL` for the planned trip: a calculation with an unknown value gives an unknown result.

`DISTINCT` removes repeated rows from the result. Which countries did you visit?

```sql
SELECT DISTINCT country FROM trips ORDER BY country;
```

Output:

```text
+--------------+
| country      |
+--------------+
| Brazil       |
| Germany      |
| Iceland      |
| Japan        |
| Poland       |
| Portugal     |
| South Africa |
+--------------+
```

To read only some rows, add `WHERE`. For now we use it in its simplest form, a column that equals a value. Lesson 3.04 shows the rest:

```sql
SELECT id, city, country, nights FROM trips WHERE id = 3;
```

Output:

```text
+----+------------+---------+--------+
| id | city       | country | nights |
+----+------------+---------+--------+
|  3 | São Paulo  | Brazil  |     10 |
+----+------------+---------+--------+
```

Note the single `=`. In SQL, one equals sign compares. The clause order is fixed: `SELECT`, `FROM`, `WHERE`, `ORDER BY`.

### NULL: the missing value

`NULL` means "no value" or "unknown". It is not zero and not an empty text. The planned trip to Kyoto has `NULL` as its cost, because we do not know it yet.

To find rows with `NULL`, you must use `IS NULL`:

```sql
SELECT id, city, cost FROM trips WHERE cost IS NULL;
```

Output:

```text
+----+-------+------+
| id | city  | cost |
+----+-------+------+
|  9 | Kyoto | NULL |
+----+-------+------+
```

The opposite is `IS NOT NULL`. Why not `= NULL`? Because `NULL` is "unknown", and a comparison with an unknown value is unknown, not true:

```sql
SELECT id, city FROM trips WHERE cost = NULL;
```

Output:

```text
Empty set
```

No row matches, even though Kyoto has no cost. Even `NULL = NULL` is not true:

```sql
SELECT NULL = NULL, 1 + NULL;
```

Output:

```text
+-------------+----------+
| NULL = NULL | 1 + NULL |
+-------------+----------+
|        NULL |     NULL |
+-------------+----------+
```

:::warning
`WHERE cost = NULL` never returns a row, and it does not give an error. Always write `IS NULL` or `IS NOT NULL`.
:::

### UPDATE: changing rows

`UPDATE` changes existing rows. `SET` says which columns get which values, and `WHERE` says which rows. We fill in the cost of the Kyoto trip:

```sql
UPDATE trips SET cost = 1450.00 WHERE id = 9;
```

Output:

```text
Query OK, 1 row affected
Rows matched: 1  Changed: 1  Warnings: 0
```

`Rows matched` is how many rows the `WHERE` found, and `Changed` is how many really got a new value. If you run the same statement again, the value is already there:

```sql
UPDATE trips SET cost = 1450.00 WHERE id = 9;
```

Output:

```text
Query OK, 0 rows affected
Rows matched: 1  Changed: 0  Warnings: 0
```

You can set several columns, separated by commas, and a new value can use the old one:

```sql
UPDATE trips
SET nights = nights + 1, is_favorite = TRUE
WHERE id = 8;
```

Output:

```text
Query OK, 1 row affected
Rows matched: 1  Changed: 1  Warnings: 0
```

A `WHERE` can match many rows, and then all of them change. Both trips to Poland get a note:

```sql
UPDATE trips SET notes = 'Cold in winter' WHERE country = 'Poland';
```

Output:

```text
Query OK, 2 rows affected
Rows matched: 2  Changed: 2  Warnings: 0
```

### DELETE: removing rows

`DELETE FROM` removes the rows that match the `WHERE`. First we add a trip by mistake, and then we remove it:

```sql
INSERT INTO trips (city, country, start_date)
VALUES ('Atlantis', 'Nowhere', '2025-12-24');
SELECT id, city, country, nights FROM trips WHERE id = 11;
```

Output:

```text
+----+----------+---------+--------+
| id | city     | country | nights |
+----+----------+---------+--------+
| 11 | Atlantis | Nowhere |      1 |
+----+----------+---------+--------+
```

The good habit is to **run a `SELECT` with the same `WHERE` first**, and to check that it shows exactly the rows you want to remove. Then change `SELECT ... ` to `DELETE`:

```sql
DELETE FROM trips WHERE id = 11;
```

Output:

```text
Query OK, 1 row affected
```

`TRUNCATE TABLE trips` removes **all** rows at once, and also resets the `AUTO_INCREMENT` counter. It is faster than `DELETE` for a whole table, but it is only for tables that you want to empty completely.

### The missing WHERE

`UPDATE` and `DELETE` without a `WHERE` act on **every row**. `DELETE FROM trips;` empties the table, and `UPDATE trips SET cost = 0;` changes all costs. MySQL does not ask "are you sure?", and there is no undo. Two habits protect you:

1. Write the `WHERE` first. Run the `SELECT` with the same `WHERE`, check the rows, and only then use `UPDATE` or `DELETE`.
2. Start the client with `--safe-updates` (or `-U`). In this mode, MySQL refuses an `UPDATE` or `DELETE` that does not use a key column, such as `id`, in its `WHERE`:

```bash
docker exec -it journey-mysql mysql -U -u root -p travel_journal
```

```sql
DELETE FROM trips;
```

You'll see an error like this:

```text
ERROR 1175 (HY000): You are using safe update mode and you tried to update a table without a WHERE that uses a KEY column. 
```

The statement does nothing. This mode is a good habit on a database that matters. Because it needs a key, it also refuses `WHERE country = 'Poland'`. For the lessons you can work without it, but always check your `WHERE`.

### Errors you will meet

When a statement breaks a rule from lesson 3.02, MySQL refuses it and tells you why. The row is not added, and the table does not change. Here are four typical errors. Adding the same trip twice breaks the `UNIQUE` rule:

```sql
INSERT INTO trips (city, country, start_date)
VALUES ('Lisbon', 'Portugal', '2024-03-14');
```

You'll see an error like this:

```text
ERROR 1062 (23000): Duplicate entry 'Lisbon-2024-03-14' for key 'trips.uq_trips_city_start'
```

The same error with `for key 'trips.PRIMARY'` appears when you give an `id` that exists. A required column left out (`city` has no `DEFAULT`):

```sql
INSERT INTO trips (country, start_date)
VALUES ('Norway', '2025-08-01');
```

You'll see an error like this:

```text
ERROR 1364 (HY000): Field 'city' doesn't have a default value
```

A text that is longer than the column allows (`REPEAT('a', 101)` makes a text of 101 letters):

```sql
INSERT INTO trips (city, country, start_date)
VALUES (REPEAT('a', 101), 'Norway', '2025-08-01');
```

You'll see an error like this:

```text
ERROR 1406 (22001): Data too long for column 'city' at row 1
```

A value that breaks the `CHECK` rule:

```sql
INSERT INTO trips (city, country, start_date, nights)
VALUES ('Oslo', 'Norway', '2025-08-01', 0);
```

You'll see an error like this:

```text
ERROR 3819 (HY000): Check constraint 'chk_trips_nights' is violated.
```

These errors are your friends: they stop bad data from entering the table. Read the message, find the column or the rule, and fix the statement.

:::tip
In lesson 3.11 your Python code will catch these errors and show the user a friendly message. For now, learn to read them.
:::

## 🛠 Try it

Start from the seed: run `seed-trips.sql`. The exercises build on each other in order: exercise 1 adds the Rome trip, and exercise 5 removes it again.

1. Add a trip to Rome, Italy, starting `2025-10-03`, for 4 nights, with a cost of `520.00`. Then read it back with `SELECT id, city, nights FROM trips WHERE id = 11;`.
   Expected output: one row: `11`, `Rome`, `4`.
2. Show the city and the cost per night, rounded to 2 decimals, as `per_night`, of the trips to Portugal, sorted by `id`.
   Expected output: two rows: `Lisbon 128.00` and `Lisbon 130.19`.
3. List every country you have visited, each one only once, sorted alphabetically.
   Expected output: eight rows, from `Brazil` to `South Africa`. `Italy` is in the list, because of exercise 1. (On a fresh seed, you get seven rows, without `Italy`.)
4. Find the trips that have no cost, set the cost of the trip with `id` 9 to `1450.00`, and read the row back.
   Expected output: one row `9 Kyoto` for the first query, then `Rows matched: 1  Changed: 1` and the row with `1450.00`.
5. Remove the Rome trip (after checking it with a `SELECT`), and check that `id = 11` is gone.
   Expected output: the first `SELECT` shows the Rome row, `DELETE` prints `Query OK, 1 row affected`, and the last `SELECT` returns no rows (`Empty set`).

:::solution
```sql
-- 1.
INSERT INTO trips (city, country, start_date, nights, cost)
VALUES ('Rome', 'Italy', '2025-10-03', 4, 520.00);
SELECT id, city, nights FROM trips WHERE id = 11;

-- 2.
SELECT city, ROUND(cost / nights, 2) AS per_night
FROM trips
WHERE country = 'Portugal'
ORDER BY id;

-- 3.
SELECT DISTINCT country FROM trips ORDER BY country;

-- 4.
SELECT id, city FROM trips WHERE cost IS NULL;
UPDATE trips SET cost = 1450.00 WHERE id = 9;
SELECT id, city, cost FROM trips WHERE id = 9;

-- 5.
SELECT id, city FROM trips WHERE id = 11;
DELETE FROM trips WHERE id = 11;
SELECT id, city FROM trips WHERE id = 11;
```
:::

## 🧾 Recap

- CRUD stands for create, read, update, delete: `INSERT`, `SELECT`, `UPDATE`, `DELETE`.
- `INSERT INTO trips (columns) VALUES (...), (...)` adds rows. Always name the columns. `AUTO_INCREMENT` and `DEFAULT` fill the rest.
- `SELECT` reads columns, aliases with `AS`, and calculations. `DISTINCT` removes repeats, `WHERE id = 3` picks rows and `ORDER BY` sorts.
- `NULL` means "unknown". Use `IS NULL` and `IS NOT NULL`, never `= NULL`.
- `UPDATE ... SET ... WHERE ...` and `DELETE FROM ... WHERE ...` change and remove rows. `Rows matched` and `Changed` tell what happened.
- Without a `WHERE`, `UPDATE` and `DELETE` act on every row. Run the `SELECT` with the same `WHERE` first, and consider `--safe-updates`.

## ⚠️ Common mistakes

**Text without quotes.** MySQL reads a word without quotes as a column name:

```sql
INSERT INTO trips (city, country, start_date)
VALUES (Oslo, 'Norway', '2025-08-01');
```

You'll see an error like this:

```text
ERROR 1054 (42S22): Unknown column 'Oslo' in 'field list'
```

Put text and dates in single quotes: `'Oslo'`.

**A date in the wrong format.** SQL expects `YYYY-MM-DD`:

```sql
INSERT INTO trips (city, country, start_date)
VALUES ('Oslo', 'Norway', '01.08.2025');
```

You'll see an error like this:

```text
ERROR 1292 (22007): Incorrect date value: '01.08.2025' for column 'start_date' at row 1
```

Write `'2025-08-01'`.

**Using `==` like in Python.**

```sql
SELECT city FROM trips WHERE id == 3;
```

You'll see an error like this:

```text
ERROR 1064 (42000): You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '== 3' at line 1
```

In SQL, one `=` compares: `WHERE id = 3`.

**Forgetting the `WHERE` in an `UPDATE`.** You want to set one cost, but you change all of them:

```sql
UPDATE trips SET cost = 0;
```

Output:

```text
Query OK, 11 rows affected
Rows matched: 11  Changed: 11  Warnings: 0
```

All ten costs are now `0.00`, and there is no undo. Run `seed-trips.sql` to get your data back. In a real database, you would need a backup. That is why you run the `SELECT` first.

## ❓ Quiz

```quiz
- question: "A trip has `NULL` as its cost. What does `WHERE cost = NULL` return?"
  options: ["That trip", "All trips that have a cost", "No rows, and no error", "An error about `NULL`"]
  answer: 2
  explanation: "A comparison with `NULL` is never true, so no row matches. Use `IS NULL` to find the trip."
- question: "`UPDATE` shows `Rows matched: 3  Changed: 2`. What does it mean?"
  options: ["Three rows were found, and two of them got a new value", "Two rows were found, and three were changed", "Three rows were changed and two were skipped", "Two columns changed in three rows"]
  answer: 0
  explanation: "`Rows matched` counts the rows that the `WHERE` found. `Changed` counts those where the new value was different from the old one."
- question: "You want to run `DELETE FROM trips WHERE country = 'Japan';`. What is the safest first step?"
  options: ["Run `TRUNCATE TABLE trips;`", "Run `SELECT * FROM trips WHERE country = 'Japan';`", "Run `DELETE` without `WHERE`, to test it", "Restart the container"]
  answer: 1
  explanation: "A `SELECT` with the same `WHERE` shows the rows that the `DELETE` would remove, without changing anything."
- question: "Why should an `INSERT` name its columns?"
  options: ["It is required by MySQL", "It makes the statement run faster", "It stays correct when the table gets a new column", "It lets you skip the quotes"]
  answer: 2
  explanation: "With named columns, each value goes to the column you meant, even after the table's columns change."
- question: "Which statement adds a trip so that `nights` becomes `1`, with the table from this lesson?"
  options: ["Give no `nights`: the `DEFAULT` is used", "Give `nights` as `NULL`", "Give `nights` as an empty text", "It is not possible"]
  answer: 0
  explanation: "`nights` is `NOT NULL DEFAULT 1`. If an `INSERT` leaves it out, MySQL uses 1. A `NULL` is refused."
```
