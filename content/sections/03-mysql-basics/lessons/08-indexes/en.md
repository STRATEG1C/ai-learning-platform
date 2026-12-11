---
title: Indexes
summary: Understand full table scans and indexes, read EXPLAIN, create, inspect and drop indexes, build composite indexes, and know when an index helps and what it costs.
---

## 🎯 Goal

A query that is instant on ten rows can take seconds on ten million. Your application then feels slow, and every user pays. An **index** is the tool that makes many queries fast again, and `EXPLAIN` shows whether MySQL uses it.

In this lesson you will learn:

- explain why a query on a big table is slow, and what a full table scan is
- create, inspect and drop an index, and measure the difference
- read the important columns of `EXPLAIN`: `type`, `key`, `rows` and `Extra`
- build a composite index and use the leftmost-prefix rule
- recognize the queries an index can't help, and the cost of having indexes

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-mysql`). Save this file as `setup-3-08.sql`. It is the same Set-up as in lesson 3.06: it recreates the five tables of the travel journal and fills them with the same rows. The next section adds the big table of this lesson.

```sql
-- file: setup-3-08.sql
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
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-08.sql
docker exec -it journey-mysql mysql -u root -p travel_journal
```

### Why queries get slow

Think of a book with 1,000 pages. To find the word "tuple", you could read every page from the first to the last. Or you could open the **index** at the back, find "tuple" in alphabetical order, and jump to the pages that it lists.

A database has the same choice. Without an index, MySQL answers `WHERE spent_on = '2023-06-15'` by reading **every row** of the table and checking the condition on each one. This is a **full table scan**. With ten trips it takes no time. With a million expenses, it does a million checks, for every query, for every user.

### A table big enough to feel it

To see the problem, we need a lot of rows. You will not type a million expenses: a short Python program writes them for you into a `.sql` file. Save it as `gen_expenses.py`, in the same folder as `setup-3-08.sql`:

```python
# file: gen_expenses.py
import random
from datetime import date, timedelta

ROWS = 1_000_000
BATCH = 1_000
CATEGORIES = ["transport", "lodging", "food", "activities", "other"]
FIRST_DAY = date(2015, 1, 1)
DAYS = 4_000


def make_row(number: int, rng: random.Random) -> str:
    trip_id = rng.randint(1, 10)
    category = rng.choice(CATEGORIES)
    description = f"Receipt {number:07d}"
    amount = rng.randint(500, 50_000) / 100
    spent_on = FIRST_DAY + timedelta(days=rng.randrange(DAYS))
    return (
        f"({trip_id}, '{category}', '{description}', "
        f"{amount:.2f}, '{spent_on}')"
    )


def main() -> None:
    rng = random.Random(42)
    with open("expenses-big.sql", "w", encoding="utf-8") as file:
        for start in range(0, ROWS, BATCH):
            rows = ",\n".join(
                make_row(number, rng)
                for number in range(start + 1, start + BATCH + 1)
            )
            file.write(
                "INSERT INTO expenses\n"
                "  (trip_id, category, description, amount, spent_on)\n"
                f"VALUES\n{rows};\n"
            )
    print(f"Wrote {ROWS} rows to expenses-big.sql")


main()
```

The program makes one expense at a time: a random trip from the ten trips, a random category, a description such as `Receipt 0000042`, a random amount and a random date within about 11 years. `random.Random(42)` starts the random generator from a fixed number, so you get the same file each time you run the program. It writes the rows in groups of 1,000, one `INSERT` with many rows for each group, as in lesson 3.03. Run it, then load the file into MySQL:

```bash
python gen_expenses.py
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < expenses-big.sql
```

Output:

```text
Wrote 1000000 rows to expenses-big.sql
```

The file is about 57 MB, and the load takes a few seconds. You can delete the file afterwards: if you need the data again, the Set-up and these two commands rebuild it. Check the count:

```sql
SELECT COUNT(*) AS expenses FROM expenses;
```

Output:

```text
+----------+
| expenses |
+----------+
|  1000031 |
+----------+
```

That is the 31 expenses of the Set-up and the million new ones.

### A slow query

How much did you spend on June 15, 2023, over all the trips?

```sql
SELECT COUNT(*) AS expenses, SUM(amount) AS total
FROM expenses
WHERE spent_on = '2023-06-15';
```

Output (the numbers can differ, the time is an example):

```text
+----------+----------+
| expenses | total    |
+----------+----------+
|      239 | 64346.24 |
+----------+----------+
1 row in set (0.08 sec)
```

The last line is the **status line** that the client prints after a query. We left it out of the outputs so far, but here it matters: MySQL measured the time. On the machine that wrote this lesson, the query took about a tenth of a second. Run it twice, because the first run may be slower. Your time will be different.

A tenth of a second looks fine. But this is one query on a quiet laptop. A real application runs many such queries at the same time, on bigger tables, with joins. And as the table grows ten times, the scan takes ten times longer.

### EXPLAIN: how MySQL runs a query

`EXPLAIN` in front of a query shows the **plan**: how MySQL intends to run it. The query is not executed. The `\G` at the end, as in lesson 3.06, prints one line for each column, which is easier to read for such a wide result:

```sql
EXPLAIN
SELECT COUNT(*) AS expenses, SUM(amount) AS total
FROM expenses
WHERE spent_on = '2023-06-15'\G
```

Output (the `rows` and `filtered` numbers are examples):

```text
*************************** 1. row ***************************
           id: 1
  select_type: SIMPLE
        table: expenses
   partitions: NULL
         type: ALL
possible_keys: NULL
          key: NULL
      key_len: NULL
          ref: NULL
         rows: 1000031
     filtered: 10.00
        Extra: Using where
```

You need to know only a few lines:

- **`table`**: the table that this line of the plan is about. A query with a join has one line for each table.
- **`type`**: **how** MySQL finds the rows. This is the most important line. `ALL` means a full table scan: every row is read. Below, you will meet the better values.
- **`possible_keys`**: the indexes that MySQL could use. `NULL` means there is none.
- **`key`**: the index that MySQL really chose. `NULL` means it uses no index.
- **`key_len`** and **`ref`**: how much of the index is used, and what it is compared with. Read them later, with composite indexes.
- **`rows`**: how many rows MySQL **expects** to read. It is an estimate, not a count, so it can be a bit different from run to run.
- **`filtered`**: the percentage of those rows that MySQL expects to keep. Another estimate.
- **`Extra`**: extra remarks. `Using where` means that MySQL checks the `WHERE` condition on the rows after it has read them.

This plan says it all: `type: ALL`, `key: NULL`, and about a million rows to read.

:::tip
When a query is slow, put `EXPLAIN` in front of it before you change anything. The plan shows whether the problem is a missing index, or a query that can't use the one that exists.
:::

### CREATE INDEX

An index is a separate, **sorted** copy of one or more columns of a table, where each entry also points to its row. MySQL keeps it up to date and stores it as a **B-tree**, a tree of sorted pages. To find a value, MySQL starts at the top of the tree and goes down, choosing the right branch at each step. Even for millions of entries this takes only a few steps, like the alphabetical index of the book. You don't need to know more than this.

Create an index on `spent_on`:

```sql
CREATE INDEX idx_expenses_spent_on ON expenses (spent_on);
```

Output (the time is an example):

```text
Query OK, 0 rows affected (0.42 sec)
Records: 0  Duplicates: 0  Warnings: 0
```

The syntax is `CREATE INDEX name ON table (columns)`. A common name is `idx_` and the table and the columns. The statement takes a moment, because MySQL reads the whole table to build the sorted copy. Now look at the plan again:

```sql
EXPLAIN
SELECT COUNT(*) AS expenses, SUM(amount) AS total
FROM expenses
WHERE spent_on = '2023-06-15'\G
```

Output (the `rows` and `filtered` numbers are examples):

```text
*************************** 1. row ***************************
           id: 1
  select_type: SIMPLE
        table: expenses
   partitions: NULL
         type: ref
possible_keys: idx_expenses_spent_on
          key: idx_expenses_spent_on
      key_len: 3
          ref: const
         rows: 239
     filtered: 100.00
        Extra: NULL
```

The plan has changed. `type: ref` means: "find the rows with this value through an index". `key` names our new index, and `rows` fell from a million to a few hundred. MySQL did not change the query, only the way to run it. Run the query itself again:

```sql
SELECT COUNT(*) AS expenses, SUM(amount) AS total
FROM expenses
WHERE spent_on = '2023-06-15';
```

Output (the numbers can differ, the time is an example):

```text
+----------+----------+
| expenses | total    |
+----------+----------+
|      239 | 64346.24 |
+----------+----------+
1 row in set (0.00 sec)
```

The same answer, and the time is now too small to see. MySQL did not read a million rows. It went down the tree, found the entries for that date, and read only those rows. That is the whole idea of an index: **a little work when the data is written, a lot less work when it is read.**

### Showing and dropping indexes

`SHOW INDEX FROM table` lists the indexes of a table. It prints many columns, so here it is filtered to our index and printed one column per line:

```sql
SHOW INDEX FROM expenses WHERE Key_name = 'idx_expenses_spent_on'\G
```

Output (the cardinality is an example):

```text
*************************** 1. row ***************************
        Table: expenses
   Non_unique: 1
     Key_name: idx_expenses_spent_on
 Seq_in_index: 1
  Column_name: spent_on
    Collation: A
  Cardinality: 3888
     Sub_part: NULL
       Packed: NULL
         Null:
   Index_type: BTREE
      Comment:
Index_comment:
      Visible: YES
   Expression: NULL
```

`Key_name` and `Column_name` say which index and column. `Non_unique: 1` means that the value can repeat (a unique index has `0`). `Cardinality` is the estimated number of different values: about 4,000 days, as we generated. `Index_type: BTREE` is the tree that we described.

To remove an index, use `DROP INDEX name ON table`. It doesn't touch the data in the table, only the index, and you can create it again at any time. You will use it in the next sections.

### What type tells you

Here are the values of `type` that you see most often, from the best to the worst:

| `type` | Meaning | Example |
|---|---|---|
| `const` | one row, found by a primary key or a unique index | `WHERE id = 500000` |
| `ref` | the rows with one value, found by an index that is not unique | `WHERE spent_on = '2023-06-15'` |
| `range` | the rows in an interval, found by an index | `WHERE spent_on BETWEEN ...` |
| `ALL` | a full table scan | no usable index |

Two more are good to know. `eq_ref` appears in joins, when each row of one table finds exactly one row in another through its primary key. And `index` is a full scan of an index instead of the table. Let's look at `const` and `range`. The output shows only the lines that matter:

```sql
EXPLAIN SELECT * FROM expenses WHERE id = 500000\G
```

Output (only the lines that matter):

```text
         type: const
possible_keys: PRIMARY
          key: PRIMARY
         rows: 1
```

```sql
EXPLAIN
SELECT * FROM expenses
WHERE spent_on BETWEEN '2023-06-01' AND '2023-06-07'\G
```

Output (only the lines that matter, `rows` is an example):

```text
         type: range
possible_keys: idx_expenses_spent_on
          key: idx_expenses_spent_on
         rows: 1723
```

The primary key is an index too, so a search by `id` is the fastest of all: one row. A date interval uses the index to jump to the first date and then reads on, in order, to the last one.

### The indexes MySQL creates for you

You never asked for an index on `id`, and you have used one all the time. MySQL creates some indexes by itself:

- the **primary key** always has an index (lesson 3.02)
- every **`UNIQUE`** rule has one (lessons 3.02 and 3.06): this is how MySQL checks quickly that a value is not there yet
- every **foreign key** has one (lesson 3.06): the column that refers to another table, such as `expenses.trip_id`

The list for `expenses` comes from `information_schema`, a read-only database in every MySQL server that describes all the others. You don't need to remember it:

```sql
SELECT index_name, column_name, non_unique
FROM information_schema.statistics
WHERE table_schema = 'travel_journal' AND table_name = 'expenses'
ORDER BY index_name;
```

Output:

```text
+-----------------------+-------------+------------+
| INDEX_NAME            | COLUMN_NAME | NON_UNIQUE |
+-----------------------+-------------+------------+
| fk_expenses_trip      | trip_id     |          1 |
| idx_expenses_spent_on | spent_on    |          1 |
| PRIMARY               | id          |          0 |
+-----------------------+-------------+------------+
```

`PRIMARY` and `fk_expenses_trip` came with the table, and `idx_expenses_spent_on` is ours. The index on the foreign key is the reason why `WHERE trip_id = 3` and a join on `trip_id` don't scan the table.

### When an index does not help

An index is a tool for some queries, not a cure for all of them. Four cases where it does nothing.

**1. A function on the column.** The index holds the values of `spent_on`, sorted. It doesn't hold `YEAR(spent_on)`. If you put a function around the column, MySQL must calculate it for every row, so it can't use the index. Here is June 2023, written with functions:

```sql
EXPLAIN
SELECT * FROM expenses
WHERE YEAR(spent_on) = 2023 AND MONTH(spent_on) = 6\G
```

Output (only the lines that matter, `rows` is an example):

```text
         type: ALL
possible_keys: NULL
          key: NULL
         rows: 1000031
```

We have an index on `spent_on`, but `possible_keys` is `NULL` and `type` is `ALL`. Say the same thing as a **range** of dates, and the column stands alone:

```sql
EXPLAIN
SELECT * FROM expenses
WHERE spent_on >= '2023-06-01' AND spent_on < '2023-07-01'\G
```

Output (only the lines that matter, `rows` is an example):

```text
         type: range
possible_keys: idx_expenses_spent_on
          key: idx_expenses_spent_on
         rows: 7398
```

Both queries return the same rows. Run them and compare the times:

```sql
SELECT SUM(amount) AS total
FROM expenses
WHERE YEAR(spent_on) = 2023 AND MONTH(spent_on) = 6;

SELECT SUM(amount) AS total
FROM expenses
WHERE spent_on >= '2023-06-01' AND spent_on < '2023-07-01';
```

Output (the time is an example):

```text
+------------+
| total      |
+------------+
| 1890075.53 |
+------------+
1 row in set (0.09 sec)
+------------+
| total      |
+------------+
| 1890075.53 |
+------------+
1 row in set (0.00 sec)
```

The same total twice, but the first query read the whole table, and the second one only the entries of June. The rule: keep the indexed column **bare** on one side of the comparison, and do the calculation on the other side.

**2. `LIKE` that starts with a wildcard.** An index is sorted from the first character, like a dictionary. It helps you find the words that **start** with `Receipt 0123`, but not the words that **end** with `0123`. Create an index on `description` to see it:

```sql
CREATE INDEX idx_expenses_description ON expenses (description);
```

Output (the time is an example):

```text
Query OK, 0 rows affected (0.86 sec)
Records: 0  Duplicates: 0  Warnings: 0
```

```sql
EXPLAIN SELECT * FROM expenses WHERE description LIKE 'Receipt 0123%'\G
```

Output (only the lines that matter, `rows` is an example):

```text
         type: range
possible_keys: idx_expenses_description
          key: idx_expenses_description
         rows: 1000
```

```sql
EXPLAIN SELECT * FROM expenses WHERE description LIKE '%0123'\G
```

Output (only the lines that matter, `rows` is an example):

```text
         type: ALL
possible_keys: NULL
          key: NULL
         rows: 1000031
```

The first search is a `range` through the index. The second, with `%` at the start, is a full scan. If you need to search inside text, look at full-text search, which is outside this lesson. Remove the index again:

```sql
DROP INDEX idx_expenses_description ON expenses;
```

**3. A column with few different values.** The column `category` has only five values, so each value matches about a fifth of the table. Time a query before and after an index:

```sql
SELECT AVG(amount) AS average FROM expenses WHERE category = 'food';
```

Output (the number can differ, the time is an example):

```text
+------------+
| average    |
+------------+
| 252.856866 |
+------------+
1 row in set (0.10 sec)
```

```sql
CREATE INDEX idx_expenses_category ON expenses (category);
```

Output (the time is an example):

```text
Query OK, 0 rows affected (0.66 sec)
Records: 0  Duplicates: 0  Warnings: 0
```

```sql
SELECT AVG(amount) AS average FROM expenses WHERE category = 'food';
```

Output (the number can differ, the time is an example):

```text
+------------+
| average    |
+------------+
| 252.856866 |
+------------+
1 row in set (0.10 sec)
```

The time hardly changes. MySQL uses the index, but it still has to visit 200,000 rows, one by one. An index pays off when it **narrows the search to a small part of the table**. The word for this is **selectivity**: a column with many different values (a date, a receipt number) is selective, and a column with a few (a category, a yes/no flag) is not. Remove it:

```sql
DROP INDEX idx_expenses_category ON expenses;
```

**4. A small table.** Reading ten rows is as fast as using an index. `trips` has no index on `start_date`, and it doesn't need one:

```sql
EXPLAIN SELECT * FROM trips WHERE start_date = '2025-06-05'\G
```

Output (only the lines that matter):

```text
         type: ALL
possible_keys: NULL
          key: NULL
         rows: 10
```

A full scan of 10 rows takes no time. Add indexes where tables are big, or will be.

### Composite indexes

An index can cover **several columns**. This is a **composite index**. Think of a phone book: the names are sorted by last name, and **inside** each last name by first name. You can find "Smith" quickly, and "Smith, Anna" quickly. But you can't find "Anna" quickly, because the Annas are spread all over the book.

A composite index works in the same way. Replace the index on `spent_on` by one on `category` and `spent_on`, **in this order**:

```sql
DROP INDEX idx_expenses_spent_on ON expenses;
CREATE INDEX idx_expenses_category_spent_on
  ON expenses (category, spent_on);
```

Output (the time is an example):

```text
Query OK, 0 rows affected (0.00 sec)
Records: 0  Duplicates: 0  Warnings: 0
Query OK, 0 rows affected (0.86 sec)
Records: 0  Duplicates: 0  Warnings: 0
```

Now the plans. Both columns, with `=`. This time the output includes `key_len` and `ref`: `ref: const,const` means that both columns are compared with constants:

```sql
EXPLAIN
SELECT * FROM expenses
WHERE category = 'food' AND spent_on = '2023-06-15'\G
```

Output (only the lines that matter):

```text
   type: ref
    key: idx_expenses_category_spent_on
key_len: 85
    ref: const,const
```

Only the first column, `category`. `key_len` is shorter (82 instead of 85): MySQL uses only the first part of the index:

```sql
EXPLAIN SELECT * FROM expenses WHERE category = 'food'\G
```

Output (only the lines that matter):

```text
   type: ref
    key: idx_expenses_category_spent_on
key_len: 82
    ref: const
```

Only the **second** column, `spent_on`:

```sql
EXPLAIN SELECT * FROM expenses WHERE spent_on = '2023-06-15'\G
```

Output (only the lines that matter, `rows` is an example):

```text
         type: ALL
possible_keys: NULL
          key: NULL
         rows: 1000031
```

A full scan, although `spent_on` is in the index. This is the **leftmost-prefix rule**: MySQL can use a composite index `(a, b, c)` for conditions on `a`, on `a` and `b`, and on `a`, `b` and `c`, always starting from the **left**. It can't use it for `b` alone, or for `c` alone. The order of the conditions in `WHERE` does not matter (`spent_on = ... AND category = ...` works as well), but the order of the columns in `CREATE INDEX` does. A composite index also works with a range on the last column used: `category = 'food' AND spent_on >= ... AND spent_on < ...` gives `type: range`.

How to choose the order? Put first the columns that you compare with `=` in most queries. If you often search by `spent_on` alone, you need its own index, or `spent_on` as the first column. One composite index replaces the single index on its first column (`category` alone is covered by this one), so you rarely need both.

### What an index costs

An index is not free, and this is why you don't index every column:

- **Writes get slower.** Every `INSERT` writes the row **and** an entry in each index. A `DELETE` removes them all, and an `UPDATE` of an indexed column moves the entry. Five indexes mean about five times more places to change.
- **Disk space.** An index is a copy of the columns. Look at the size of the table with its indexes. `ANALYZE TABLE` refreshes the numbers that MySQL keeps, and the query reads them (in megabytes):

```sql
ANALYZE TABLE expenses;
```

Output:

```text
+-------------------------+---------+----------+----------+
| Table                   | Op      | Msg_type | Msg_text |
+-------------------------+---------+----------+----------+
| travel_journal.expenses | analyze | status   | OK       |
+-------------------------+---------+----------+----------+
```

```sql
SELECT table_name, ROUND(data_length / 1048576) AS data_mb,
       ROUND(index_length / 1048576) AS index_mb
FROM information_schema.tables
WHERE table_schema = 'travel_journal' AND table_name = 'expenses';
```

Output (the sizes are examples):

```text
+------------+---------+----------+
| TABLE_NAME | data_mb | index_mb |
+------------+---------+----------+
| expenses   |      60 |       39 |
+------------+---------+----------+
```

`data_mb` is the table, and `index_mb` is all the indexes except the primary key. The two indexes of `expenses` (the foreign key and our composite index) already take a good part of the table's size.

:::warning
Don't add an index "just in case". Every index you add makes each `INSERT`, `UPDATE` and `DELETE` do more work, for the whole life of the table. Add an index when a real query needs it, and check with `EXPLAIN` that MySQL uses it.
:::

So which columns deserve an index? Look at the queries that your application runs often, and index what they use to **find** rows:

- the columns in `WHERE` that are selective: dates, ids, emails, receipt numbers
- the columns in `JOIN ... ON`: usually foreign keys, and MySQL has already indexed those
- the columns in `ORDER BY`, when you take only the first rows (`LIMIT`): an index is already sorted, so MySQL can skip the sorting

Here is the last point. With our composite index, the rows of one category are already sorted by date:

```sql
EXPLAIN
SELECT * FROM expenses
WHERE category = 'food'
ORDER BY spent_on
LIMIT 5\G
```

Output (only the lines that matter):

```text
 type: ref
  key: idx_expenses_category_spent_on
Extra: NULL
```

`Extra` is `NULL`, so there is no sorting step: MySQL reads the first five entries of the index and stops. Sorting by a column without an index is different:

```sql
EXPLAIN SELECT * FROM expenses ORDER BY amount LIMIT 5\G
```

Output (only the lines that matter, `rows` is an example):

```text
 type: ALL
  key: NULL
 rows: 996516
Extra: Using filesort
```

`Using filesort` means that MySQL reads every row and sorts them itself (the name is old: it is not about files). Don't add an index just because you see it, but watch it on big tables.

Two more terms, for later. `EXPLAIN ANALYZE` runs the query and shows the real times next to the estimates. A **covering index** is an index that holds every column that the query needs, so MySQL doesn't read the table at all (`Extra: Using index`).

### Putting it together

A report for one month: the five biggest food expenses of June 2023. The query filters by category and a date range, and the composite index serves it. First the plan:

```sql
EXPLAIN
SELECT id, spent_on, amount
FROM expenses
WHERE category = 'food'
  AND spent_on >= '2023-06-01' AND spent_on < '2023-07-01'
ORDER BY amount DESC, id
LIMIT 5\G
```

Output (only the lines that matter, `rows` is an example):

```text
 type: range
  key: idx_expenses_category_spent_on
 rows: 1517
Extra: Using index condition; Using filesort
```

MySQL finds the food expenses of the month with a `range` on the index (`Using index condition` means that it filters the entries inside the index, before reading the rows), and sorts those few rows. Now the query:

```sql
SELECT id, spent_on, amount
FROM expenses
WHERE category = 'food'
  AND spent_on >= '2023-06-01' AND spent_on < '2023-07-01'
ORDER BY amount DESC, id
LIMIT 5;
```

Output (the time is an example):

```text
+--------+------------+--------+
| id     | spent_on   | amount |
+--------+------------+--------+
| 454612 | 2023-06-18 | 499.59 |
|  28551 | 2023-06-22 | 499.13 |
| 142107 | 2023-06-17 | 499.13 |
| 473046 | 2023-06-03 | 498.84 |
| 315879 | 2023-06-30 | 498.48 |
+--------+------------+--------+
5 rows in set (0.00 sec)
```

Finally, go back to the state of the Set-up. Dropping the index is the opposite of creating it, and the data stays:

```sql
DROP INDEX idx_expenses_category_spent_on ON expenses;
```

In a real project you would keep an index that your queries use. We drop it so that the exercises start from the same state.

## 🛠 Try it

Start from the Set-up of this lesson (`setup-3-08.sql`) and the big table (`python gen_expenses.py`, then the `docker exec` command that loads `expenses-big.sql`). The exercises build on each other, in order.

1. `EXPLAIN` the query `SELECT * FROM expenses WHERE description = 'Receipt 0123456'`. Create the index `idx_expenses_description` on `description`, and run the same `EXPLAIN` again.
   Expected output: first `type: ALL` and `key: NULL`; then `type: ref` and `key: idx_expenses_description`.
2. Create the index `idx_expenses_spent_on` on `spent_on`. `EXPLAIN` the query that uses `YEAR(spent_on) = 2022`, and then the query with the same meaning that uses the dates `2022-01-01` and `2023-01-01`.
   Expected output: the first plan has `type: ALL` and `key: NULL`. The second has `type: range` and `key: idx_expenses_spent_on`.
3. Create a composite index `idx_expenses_category_amount` on `category` and `amount`. `EXPLAIN` the query with `category = 'food' AND amount > 490`, and then the query with only `amount > 490`.
   Expected output: the first plan has `type: range` and `key: idx_expenses_category_amount`. The second has `type: ALL` and `key: NULL`.
4. List the indexes of `expenses` with the query of this lesson. Then drop the three indexes that you created, and list them again.
   Expected output: the first list has 6 rows: `fk_expenses_trip`, `idx_expenses_category_amount` (two rows, one for each column), `idx_expenses_description`, `idx_expenses_spent_on` and `PRIMARY`. The second list has 2 rows: `fk_expenses_trip` and `PRIMARY`.

:::solution
```sql
-- 1.
EXPLAIN SELECT * FROM expenses
WHERE description = 'Receipt 0123456'\G
CREATE INDEX idx_expenses_description ON expenses (description);
EXPLAIN SELECT * FROM expenses
WHERE description = 'Receipt 0123456'\G

-- 2.
CREATE INDEX idx_expenses_spent_on ON expenses (spent_on);
EXPLAIN SELECT * FROM expenses WHERE YEAR(spent_on) = 2022\G
EXPLAIN SELECT * FROM expenses
WHERE spent_on >= '2022-01-01' AND spent_on < '2023-01-01'\G

-- 3.
CREATE INDEX idx_expenses_category_amount
  ON expenses (category, amount);
EXPLAIN SELECT * FROM expenses
WHERE category = 'food' AND amount > 490\G
EXPLAIN SELECT * FROM expenses WHERE amount > 490\G

-- 4.
SELECT index_name, column_name, non_unique
FROM information_schema.statistics
WHERE table_schema = 'travel_journal' AND table_name = 'expenses'
ORDER BY index_name;
DROP INDEX idx_expenses_description ON expenses;
DROP INDEX idx_expenses_spent_on ON expenses;
DROP INDEX idx_expenses_category_amount ON expenses;
SELECT index_name, column_name, non_unique
FROM information_schema.statistics
WHERE table_schema = 'travel_journal' AND table_name = 'expenses'
ORDER BY index_name;
```
:::

## 🧾 Recap

- Without an index, MySQL reads every row for a query: a full table scan, which gets slower as the table grows. An index is a sorted structure (a B-tree) that lets MySQL jump to the rows.
- `CREATE INDEX idx_name ON table (column)` builds an index, `SHOW INDEX FROM table` lists them, and `DROP INDEX idx_name ON table` removes one.
- `EXPLAIN` shows the plan: `type` (`const`, `ref`, `range`, `ALL`), the `key` that is used, the estimated `rows` and `Extra`. The `rows` numbers are estimates.
- MySQL creates indexes for the primary key, for `UNIQUE` rules and for foreign keys.
- A composite index `(a, b)` works for `a`, and for `a` and `b`, but not for `b` alone. The column order matters.
- An index doesn't help with a function on the column (`YEAR(col)`), `LIKE '%text'`, a column with few different values, or a small table.
- Indexes slow down `INSERT`, `UPDATE` and `DELETE` and use disk space. Index the columns that you use in `WHERE`, `JOIN ... ON` and `ORDER BY`, not every column.

## ⚠️ Common mistakes

**Indexing every column.** Each index is a copy of the data that every write must update, so the table gets bigger and slower to change. Index the columns of the real, frequent queries, and check with `EXPLAIN` that MySQL uses the index.

**Creating the same index name twice.** An index name must be unique inside the table:

```sql
CREATE INDEX idx_expenses_spent_on ON expenses (spent_on);
CREATE INDEX idx_expenses_spent_on ON expenses (spent_on);
```

You'll see an error like this:

```text
ERROR 1061 (42000): Duplicate key name 'idx_expenses_spent_on'
```

Check `SHOW INDEX` first. Also note that MySQL does not stop you from creating a second index with another name on the same columns: it only wastes space.

**Dropping an index that a foreign key needs.** The index that MySQL created for a foreign key can't be removed while the foreign key exists:

```sql
DROP INDEX fk_expenses_trip ON expenses;
```

You'll see an error like this:

```text
ERROR 1553 (HY000): Cannot drop index 'fk_expenses_trip': needed in a foreign key constraint
```

The index is what makes the foreign key check fast. Leave it where it is.

**Trusting one timing, or the `rows` number.** The first run of a query can be slower, because MySQL must load the data into memory, and another program on your computer can change the time. Run the query several times. And `rows` in `EXPLAIN` is an estimate: use it to compare plans, not as a count.

## ❓ Quiz

```quiz
- question: "What does `type: ALL` in the `EXPLAIN` output mean?"
  options: ["MySQL uses every index of the table", "MySQL returns all the columns of the rows", "MySQL reads every row of the table", "MySQL finds the rows by the primary key"]
  answer: 2
  explanation: "`ALL` is a full table scan: no index is used, and MySQL checks every row. It is the plan to look for on big tables."
- question: "There is an index on `spent_on`. Which condition can use it?"
  options: ["`spent_on > '2023-01-01'`", "`YEAR(spent_on) = 2023`", "`MONTH(spent_on) = 6`", "`DAY(spent_on) = 15`"]
  answer: 0
  explanation: "The index holds the plain values of `spent_on`. A function around the column hides them, so MySQL must scan the table."
- question: "A composite index is on `(category, spent_on)`. Which search can't use it?"
  options: ["`category` alone", "`category` and `spent_on`", "`spent_on` and `category`", "`spent_on` alone"]
  answer: 3
  explanation: "A composite index works from the left. `spent_on` is the second column, so a search on it alone can't use the index. The order of the conditions in `WHERE` doesn't matter."
- question: "Why not create an index on every column of a table?"
  options: ["MySQL allows only a few indexes", "Each index uses space and slows down writes", "Indexes make `SELECT` queries slower", "An index changes the order of the rows"]
  answer: 1
  explanation: "Every `INSERT`, `UPDATE` and `DELETE` must also change each index, and an index is a copy of the data on disk. Index only what your queries need."
- question: "A column has only two values, `TRUE` and `FALSE`. Why is an index on it rarely useful?"
  options: ["A boolean column can't have an index", "MySQL ignores columns that can be `NULL`", "Each value matches a big part of the table, so the search is not narrowed", "Indexes work only on text columns"]
  answer: 2
  explanation: "An index pays off when it leads to a small part of the table. With two values, half of the rows match, and MySQL must still visit them."
```
