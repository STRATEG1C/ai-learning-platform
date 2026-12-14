---
title: Keys & relationships
summary: Split the travel journal into related tables, link them with primary and foreign keys, choose ON DELETE rules, and model one-to-many and many-to-many relationships.
---

## 🎯 Goal

One table is fine for a list of trips. But a real journal also has countries, cities and expenses, and these things belong together: a city is in a country, and a trip has many expenses. Relational databases keep them in separate tables and connect them with **keys**.

In this lesson you will learn:

- see why one big table causes trouble, and split the data into several tables
- connect tables with primary keys and foreign keys, and read the two errors that protect the data
- choose what happens to the child rows when a parent row is deleted
- model one-to-many and many-to-many relationships, with a junction table
- read the data of a related table in two steps, before lesson 3.07 joins tables

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-mysql`). This lesson builds the real schema of the travel journal: five tables, filled with the data of the trips that you know. Save the file below as `setup-3-06.sql`. It **replaces** the single `trips` table of lessons 3.02 to 3.05 with a new `trips` table, and the later lessons use these tables. Don't read every line now: each part is explained in this lesson.

```sql
-- file: setup-3-06.sql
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

Run it, and open the client, as in lesson 3.05:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-06.sql
docker exec -it journey-mysql mysql -u root -p travel_journal
```

Check that the five tables exist:

```sql
SHOW TABLES;
```

Output:

```text
+--------------------------+
| Tables_in_travel_journal |
+--------------------------+
| cities                   |
| countries                |
| expenses                 |
| trip_cities              |
| trips                    |
+--------------------------+
```

The file starts again from an empty database, then creates the tables, then fills them. The order of the tables is not random, and you will see why at the end of the lesson. You can run the file again at any time.

### Why one table is not enough

In lessons 3.02 to 3.05, `trips` had a `city` and a `country` column. That works for ten rows, but it has problems. Here is a small copy, to try them:

```sql
DROP TABLE IF EXISTS trips_flat;

CREATE TABLE trips_flat (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  city VARCHAR(100) NOT NULL,
  country VARCHAR(100) NOT NULL
);

INSERT INTO trips_flat (city, country)
VALUES ('Lisbon', 'Portugal'), ('Porto', 'Portugal'), ('Faro', 'Portugl');

SELECT country, COUNT(*) AS trips
FROM trips_flat
GROUP BY country
ORDER BY country;

DROP TABLE trips_flat;
```

Output:

```text
+----------+-------+
| country  | trips |
+----------+-------+
| Portugal |     2 |
| Portugl  |     1 |
+----------+-------+
```

There are three problems:

- **Repeated data.** The text `Portugal` is stored again in every trip. A country name that changes must be changed in every row.
- **Typos make "new" countries.** Nothing stops `Portugl`, and now the data says that you visited two countries. Every report is wrong.
- **One value per column.** A trip such as "Tokyo and Osaka" visits two cities, but a `city` column holds one value. You could write `'Tokyo, Osaka'`, but then you cannot search for `Osaka`. A trip also has a **list** of expenses, and a column can't hold a list. Adding columns `expense1`, `expense2`, … is not a solution.

The answer is to give each kind of thing its own table, and to store a **reference** where one thing belongs to another. This lesson shows the tools. Lesson 3.10 gives the full theory (normalization) for deciding where each piece of data goes.

### Primary keys again

You know the **primary key** from lesson 3.02: a column whose value is different in every row, and never `NULL`. It identifies one row. Other tables will use it as the address of the row.

There are two kinds of key:

- A **natural key** is a value that already exists in the real world and is unique: a country code, an email address, a passport number.
- A **surrogate key** is a number that the database invents, with no meaning outside the table. In MySQL it is an `AUTO_INCREMENT` column, usually called `id`.

The course uses a surrogate `id` in every table. A natural key looks attractive, but real-world values change: a company changes its email domain, a country changes its name, and a "unique" value turns out to repeat. If the key changes, every row in other tables that refers to it must change too. An `id` never changes, is short (an `INT` is faster to compare than a text), and is the same in every table, so the code is simple.

Natural values are still useful. We don't throw them away: we keep them as ordinary columns with a `UNIQUE` rule. In `countries`, the `name` and the two-letter `code` are `UNIQUE`, so a country can't be added twice, but the `id` is the key.

### Foreign keys

A **foreign key** is a column in one table that holds the primary key of a row in another table. The table with the foreign key is the **child**. The table it points to is the **parent**. In `cities`, the column `country_id` refers to `countries.id`:

```sql
SHOW CREATE TABLE cities\G
```

Output:

```text
*************************** 1. row ***************************
       Table: cities
Create Table: CREATE TABLE `cities` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `country_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cities_country_name` (`country_id`,`name`),
  CONSTRAINT `fk_cities_country` FOREIGN KEY (`country_id`) REFERENCES `countries` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
```

The last part declares the rule: `FOREIGN KEY (country_id) REFERENCES countries (id)`. In words: the value of `country_id` must be an `id` that exists in `countries`. The `CONSTRAINT fk_cities_country` part only gives the rule a name, which appears in error messages. The foreign key column must have the same type as the key it points to (both are `INT` here).

This rule is called **referential integrity**: a reference always points to a row that exists. The database checks it for you, in every statement, from any program. First check: add a city to a country that does not exist.

```sql
INSERT INTO cities (name, country_id) VALUES ('Atlantis', 99);
```

You'll see an error like this:

```text
ERROR 1452 (23000): Cannot add or update a child row: a foreign key constraint fails (`travel_journal`.`cities`, CONSTRAINT `fk_cities_country` FOREIGN KEY (`country_id`) REFERENCES `countries` (`id`))
```

Error `1452` means that a **child row has no parent**. The city is not added. Read the message: it names the table, the rule and the column. The second check goes the other way, deleting a parent that still has children. Portugal has cities, so it can't be deleted:

```sql
DELETE FROM countries WHERE name = 'Portugal';
```

You'll see an error like this:

```text
ERROR 1451 (23000): Cannot delete or update a parent row: a foreign key constraint fails (`travel_journal`.`cities`, CONSTRAINT `fk_cities_country` FOREIGN KEY (`country_id`) REFERENCES `countries` (`id`))
```

Error `1451` means that a **parent still has children**. Without this rule, the cities of Portugal would point to a country that does not exist. The same protection works when you change the `id` of a parent.

### ON DELETE: what happens to the children?

The `1451` error is the default behaviour, called `RESTRICT`: "refuse to delete". You can choose another rule with `ON DELETE` in the foreign key. There are three common choices:

| Rule | When a parent row is deleted… | Use it when… |
|---|---|---|
| `RESTRICT` (the default) | MySQL refuses | the children matter by themselves: a country with cities and trips |
| `CASCADE` | the child rows are deleted too | the children make no sense without the parent: the expenses of a trip |
| `SET NULL` | the child's foreign key becomes `NULL` | the link is optional and the child must stay (the column must allow `NULL`) |

(MySQL also accepts `NO ACTION`, which behaves like `RESTRICT`.) To see all three, here are three tiny scratch tables. Each child points to its own parent row:

```sql
DROP TABLE IF EXISTS demo_restrict, demo_cascade, demo_set_null, demo_parent;

CREATE TABLE demo_parent (id INT NOT NULL PRIMARY KEY);

CREATE TABLE demo_restrict (
  id INT NOT NULL PRIMARY KEY,
  parent_id INT NOT NULL,
  FOREIGN KEY (parent_id) REFERENCES demo_parent (id) ON DELETE RESTRICT
);

CREATE TABLE demo_cascade (
  id INT NOT NULL PRIMARY KEY,
  parent_id INT NOT NULL,
  FOREIGN KEY (parent_id) REFERENCES demo_parent (id) ON DELETE CASCADE
);

CREATE TABLE demo_set_null (
  id INT NOT NULL PRIMARY KEY,
  parent_id INT,
  FOREIGN KEY (parent_id) REFERENCES demo_parent (id) ON DELETE SET NULL
);

INSERT INTO demo_parent (id) VALUES (1), (2), (3);
INSERT INTO demo_restrict (id, parent_id) VALUES (1, 1);
INSERT INTO demo_cascade (id, parent_id) VALUES (1, 2);
INSERT INTO demo_set_null (id, parent_id) VALUES (1, 3);
```

Parent 1 has a `RESTRICT` child, so it can't be deleted:

```sql
DELETE FROM demo_parent WHERE id = 1;
```

You'll see an error like this:

```text
ERROR 1451 (23000): Cannot delete or update a parent row: a foreign key constraint fails (`travel_journal`.`demo_restrict`, CONSTRAINT `demo_restrict_ibfk_1` FOREIGN KEY (`parent_id`) REFERENCES `demo_parent` (`id`) ON DELETE RESTRICT)
```

Parent 2 has a `CASCADE` child. The delete works, and the child disappears with it:

```sql
DELETE FROM demo_parent WHERE id = 2;
SELECT COUNT(*) AS cascade_children FROM demo_cascade;
```

Output:

```text
+------------------+
| cascade_children |
+------------------+
|                0 |
+------------------+
```

Parent 3 has a `SET NULL` child. The delete works, and the child stays, but it points to nothing:

```sql
DELETE FROM demo_parent WHERE id = 3;
SELECT id, parent_id FROM demo_set_null;
```

Output:

```text
+----+-----------+
| id | parent_id |
+----+-----------+
|  1 |      NULL |
+----+-----------+
```

Clean up the scratch tables:

```sql
DROP TABLE demo_restrict, demo_cascade, demo_set_null, demo_parent;
```

:::warning
`CASCADE` is convenient and dangerous: one `DELETE` can remove thousands of rows in other tables, and there is no undo. Use it only where the children are really part of the parent. When in doubt, keep `RESTRICT`: an error is better than silent data loss.
:::

In our schema, `expenses.trip_id` uses `CASCADE`: an expense without its trip is meaningless. `trips.country_id` and `cities.country_id` use the default `RESTRICT`, so you can't delete a country that you have visited.

### Relationships between tables

Tables are related in three ways.

**One to many (1:N).** One row of the parent has many children, and each child has one parent. One country has many cities, and one trip has many expenses. You build it with a foreign key in the **child** table, as `cities.country_id` and `expenses.trip_id`. It is the most common relationship.

**Many to many (N:M).** A trip visits many cities, and a city appears in many trips: "Lisbon and Porto" and "Lisbon in March" both visit Lisbon. You can't put a foreign key in either table: the column would need a list. The solution is a third table, a **junction table**, with one row for each pair. Here it is `trip_cities`:

```sql
SHOW CREATE TABLE trip_cities\G
```

Output:

```text
*************************** 1. row ***************************
       Table: trip_cities
Create Table: CREATE TABLE `trip_cities` (
  `trip_id` int NOT NULL,
  `city_id` int NOT NULL,
  `nights` int NOT NULL DEFAULT '1',
  PRIMARY KEY (`trip_id`,`city_id`),
  KEY `fk_trip_cities_city` (`city_id`),
  CONSTRAINT `fk_trip_cities_city` FOREIGN KEY (`city_id`) REFERENCES `cities` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_trip_cities_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_trip_cities_nights` CHECK ((`nights` >= 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
```

Each row of `trip_cities` says: this trip visited this city. The table has two foreign keys, and one of them (`trip_id`) uses `CASCADE`: when a trip is deleted, its stops go with it. The other, `city_id`, uses `RESTRICT`: you can't delete a city that your trips used.

The **primary key** is `PRIMARY KEY (trip_id, city_id)`, a **composite primary key** made of two columns. The pair must be unique, and each column alone can repeat. It means that a city can appear only once in a trip. Try to add Lisbon to the first trip again:

```sql
INSERT INTO trip_cities (trip_id, city_id, nights) VALUES (1, 1, 2);
```

You'll see an error like this:

```text
ERROR 1062 (23000): Duplicate entry '1-1' for key 'trip_cities.PRIMARY'
```

A junction table can also have **its own data**, which belongs to the pair and to neither side. Here it is `nights`: the number of nights of this trip in this city. Trip 5 has 8 nights in Tokyo and 4 in Osaka.

(You may see `KEY fk_trip_cities_city (city_id)` in the output. MySQL creates an index for every foreign key by itself. Lesson 3.08 explains indexes.)

**One to one (1:1).** One row of a table matches at most one row of another table, for example a trip and its optional "packing list" details. It is rare. You build it as a 1:N with a `UNIQUE` foreign key, or by using the same `id` as the primary key in both tables. Most of the time, one table is simpler.

Here is the whole schema as a picture. An arrow goes from a child to its parent, and `trip_cities` is a child of both `cities` and `trips`:

```text
        countries
         ^     ^
         |     |
     cities   trips <---- expenses
         ^     ^
         |     |
       trip_cities
```

Read it as: a city has one country, a trip has one country, an expense has one trip, and `trip_cities` connects trips to cities.

### Reading related data without joins

Tables are now separate, so a trip shows `country_id = 4` instead of a name. To read related data, you do it in **two steps**: look up the id, then use it in a second query. Which trips went to Japan?

```sql
SELECT id FROM countries WHERE name = 'Japan';
```

Output:

```text
+----+
| id |
+----+
|  4 |
+----+
```

The id is `4`. Now ask `trips` for the rows with that `country_id`:

```sql
SELECT id, title, start_date FROM trips WHERE country_id = 4 ORDER BY id;
```

Output:

```text
+----+-----------------+------------+
| id | title           | start_date |
+----+-----------------+------------+
|  5 | Tokyo and Osaka | 2024-10-11 |
|  9 | Kyoto in June   | 2025-06-05 |
+----+-----------------+------------+
```

The same works for the children of a trip. The expenses of trip 5, added up per category with `GROUP BY` from lesson 3.05:

```sql
SELECT category, SUM(amount) AS total
FROM expenses
WHERE trip_id = 5
GROUP BY category
ORDER BY category;
```

Output:

```text
+------------+---------+
| category   | total   |
+------------+---------+
| activities |  200.00 |
| food       |  450.00 |
| lodging    | 1100.00 |
| transport  | 1400.00 |
+------------+---------+
```

The total is `3150.00`, the same as `cost` of trip 5 in `trips`. This works, but it needs one query for each step, and your program must carry the id from one to the next. Lesson 3.07 teaches `JOIN`, which connects the tables in a single query, with names instead of ids.

### The order: parents before children

Why does the Set-up file create `countries` first and `expenses` last? A foreign key must point to a table that **already exists**, so a parent is created before its children. The data has the same rule: a trip can be added only after its country exists. The order of creation in our file is `countries`, `cities`, `trips`, `trip_cities`, `expenses`.

Dropping goes the other way, children first. The parent can't be dropped while a child refers to it:

```sql
DROP TABLE countries;
```

You'll see an error like this:

```text
ERROR 3730 (HY000): Cannot drop table 'countries' referenced by a foreign key constraint 'fk_cities_country' on table 'cities'.
```

:::note
You can switch the checks off with `SET FOREIGN_KEY_CHECKS = 0;`. Don't do it as a habit. It lets you break the rules this lesson explains, and nobody will warn you.
:::

## 🛠 Try it

Start from the Set-up of this lesson (`setup-3-06.sql`). Every exercise is independent.

1. Add the country Spain (code `ES`), and then a city Madrid that belongs to it. Use `LAST_INSERT_ID()` for the `country_id`. Read the new city back with `SELECT id, name, country_id FROM cities WHERE name = 'Madrid';`.
   Expected output: one row: `12`, `Madrid`, `9`.
2. Try to add a trip `'Ghost trip'` that starts on `2026-01-10` and belongs to the country with `id` 99.
   Expected output: an error that starts with `ERROR 1452 (23000)` and names the table `trips`.
3. Try to delete the country Japan, then delete the country Norway.
   Expected output: the first `DELETE` gives `ERROR 1451 (23000)`, because Japan has cities and trips. The second prints `Query OK, 1 row affected`, because Norway has no children.
4. Count the expenses and the `trip_cities` rows of the trip with `id` 8. Delete the trip, and count them again.
   Expected output: `3` expenses and `1` stop before. After `Query OK, 1 row affected`, both counts are `0`, because of `ON DELETE CASCADE`.
5. In two steps, find the `id` of Germany, then the `id` and the title of its trips, and then the total of the expenses of the trip you found.
   Expected output: `6`; then one row `8`, `Berlin long weekend`; then `395.00`.

:::solution
```sql
-- 1.
INSERT INTO countries (name, code) VALUES ('Spain', 'ES');
INSERT INTO cities (name, country_id) VALUES ('Madrid', LAST_INSERT_ID());
SELECT id, name, country_id FROM cities WHERE name = 'Madrid';

-- 2.
INSERT INTO trips (title, country_id, start_date)
VALUES ('Ghost trip', 99, '2026-01-10');

-- 3.
DELETE FROM countries WHERE name = 'Japan';
DELETE FROM countries WHERE name = 'Norway';

-- 4.
SELECT COUNT(*) AS expenses FROM expenses WHERE trip_id = 8;
SELECT COUNT(*) AS stops FROM trip_cities WHERE trip_id = 8;
DELETE FROM trips WHERE id = 8;
SELECT COUNT(*) AS expenses FROM expenses WHERE trip_id = 8;
SELECT COUNT(*) AS stops FROM trip_cities WHERE trip_id = 8;

-- 5.
SELECT id FROM countries WHERE name = 'Germany';
SELECT id, title FROM trips WHERE country_id = 6;
SELECT SUM(amount) AS total FROM expenses WHERE trip_id = 8;
```
:::

## 🧾 Recap

- Separate tables avoid repeated data, typos and lists in one column. Each kind of thing gets a table, and rows refer to each other by key.
- The course uses a surrogate `AUTO_INCREMENT` `id` as the primary key. Natural values such as a country code stay as `UNIQUE` columns.
- A foreign key, `FOREIGN KEY (country_id) REFERENCES countries (id)`, keeps every reference pointing to a real row. A missing parent gives `ERROR 1452`, and deleting a parent with children gives `ERROR 1451`.
- `ON DELETE` chooses the rule: `RESTRICT` refuses (the default), `CASCADE` deletes the children, `SET NULL` clears the link.
- 1:N uses a foreign key in the child table. N:M uses a junction table such as `trip_cities`, with a composite primary key and its own columns, such as `nights`.
- Without joins, you read related data in two steps: find the id, then query the other table with it. Tables are created parents first and dropped children first.

## ⚠️ Common mistakes

**A foreign key column of another type than the key.** Here the key is `INT` and the new column is `BIGINT`:

```sql
CREATE TABLE bad_cities (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  country_id BIGINT NOT NULL,
  CONSTRAINT fk_bad_country FOREIGN KEY (country_id) REFERENCES countries (id)
);
```

You'll see an error like this:

```text
ERROR 3780 (HY000): Referencing column 'country_id' and referenced column 'id' in foreign key constraint 'fk_bad_country' are incompatible.
```

Use exactly the same type: `country_id INT NOT NULL`. (For an `UNSIGNED` key, the column must be `UNSIGNED` too.)

**Emptying a parent table with `TRUNCATE`.** `TRUNCATE` does not run the row-by-row checks, so MySQL refuses it when a foreign key points to the table:

```sql
TRUNCATE TABLE countries;
```

You'll see an error like this:

```text
ERROR 1701 (42000): Cannot truncate a table referenced in a foreign key constraint (`travel_journal`.`cities`, CONSTRAINT `fk_cities_country`)
```

Delete the children first and use `DELETE` for the parent, or start again with an empty database, as the Set-up file does.

**Thinking that a foreign key checks the meaning.** MySQL checks only that the parent **exists**. Faro is in Portugal, but a wrong `country_id` that exists is accepted without a word:

```sql
INSERT INTO cities (name, country_id) VALUES ('Faro', 4);
SELECT name, country_id FROM cities WHERE name = 'Faro';
```

Output:

```text
+------+------------+
| name | country_id |
+------+------------+
| Faro |          4 |
+------+------------+
```

The id `4` is Japan. Always look up the id before you use it, and fix a wrong value with `UPDATE cities SET country_id = 1 WHERE name = 'Faro';`.

**Using `CASCADE` everywhere.** It is tempting, because it removes the `1451` errors. But with `ON DELETE CASCADE` on `trips.country_id`, one `DELETE` of a country would silently remove every trip to it, and with them all the expenses. Use `CASCADE` only for rows that are part of the parent, and let `RESTRICT` protect the rest.

## ❓ Quiz

```quiz
- question: "No country has `id` 99. What happens when you insert a city with `country_id = 99`?"
  options: ["The city is added with `country_id` set to `NULL`", "MySQL adds a country 99 and then the city", "MySQL refuses the row with error 1452", "The city is added, and the error appears later"]
  answer: 2
  explanation: "The foreign key checks that the parent row exists. A child row without a parent is refused with error 1452."
- question: "The expenses of a trip make no sense without the trip. Which `ON DELETE` rule fits `expenses.trip_id`?"
  options: ["`CASCADE`", "`RESTRICT`", "`SET NULL`", "No rule"]
  answer: 0
  explanation: "`CASCADE` deletes the expenses together with their trip. `SET NULL` would leave expenses that belong to no trip."
- question: "A trip visits several cities, and a city is visited on several trips. How do you store it?"
  options: ["A `city` column in `trips` with a list of names", "A `trip_id` column in `cities`", "A `city_id` column in `trips` that holds several ids", "A third table with one row for each trip and city pair"]
  answer: 3
  explanation: "A many-to-many relationship needs a junction table. Each row links one trip to one city, and it can hold its own data, such as `nights`."
- question: "What does `PRIMARY KEY (trip_id, city_id)` guarantee in `trip_cities`?"
  options: ["No city is in two different trips", "The same city can't be added twice to the same trip", "Every trip has at least one city", "Every city is used by a trip"]
  answer: 1
  explanation: "A composite key is unique as a pair. The same trip and city together can appear only once, but each column alone can repeat."
- question: "Why does the course use an `AUTO_INCREMENT` `id` as the primary key, instead of a country name?"
  options: ["A text can't be a primary key", "A name is unique only for the first row", "MySQL needs the column to be called `id`", "An `id` never changes, so the references to it stay valid"]
  answer: 3
  explanation: "Real-world values such as names can change or repeat. A surrogate `id` is short and stable, so rows in other tables keep pointing to the right row."
```
