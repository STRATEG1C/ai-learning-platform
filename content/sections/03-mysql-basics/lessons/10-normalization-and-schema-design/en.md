---
title: Normalization & schema design
summary: Spot the update, insert and delete anomalies of a messy table, remove them with the normal forms, know when to copy data on purpose, and design a new feature from entities to CREATE TABLE.
---

## 🎯 Goal

A database that works on day one can still be a trap: data that is stored twice drifts apart, and a table that mixes two things cannot be changed safely. **Schema design** is how you decide which tables, columns and keys you need before you write the first row, and **normalization** is the set of rules that keeps that design clean.

In this lesson you will learn:

- recognise update, insert and delete anomalies in a messy table
- bring a table to the first, second and third normal form
- decide when copying data on purpose (denormalization) is fine, and what it costs
- design a new feature step by step, from entities to `CREATE TABLE`
- choose keys, types, constraints and names with a checklist

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-mysql`). Save this file as `setup-3-10.sql`. It is the same Set-up as in lessons 3.06 and 3.09: it recreates the five tables of the travel journal and fills them with the same rows.

```sql
-- file: setup-3-10.sql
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

Run it as in lesson 3.03, then open the client:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-10.sql
docker exec -it journey-mysql mysql -u root -p travel_journal
```

### A messy table

Imagine you did not learn lesson 3.06, and you keep your trips the way people keep them in a spreadsheet: one wide table, one row per trip.

```sql
CREATE TABLE travel_log (
  id INT NOT NULL AUTO_INCREMENT,
  title VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  country_name VARCHAR(100) NOT NULL,
  country_code CHAR(2) NOT NULL,
  cities VARCHAR(200) NOT NULL,
  expense1 DECIMAL(8, 2),
  expense2 DECIMAL(8, 2),
  PRIMARY KEY (id)
);

INSERT INTO travel_log
  (title, start_date, country_name, country_code, cities, expense1, expense2)
VALUES
  ('Lisbon in March', '2024-03-14', 'Portugal', 'PT',
   'Lisbon', 180.00, 300.00),
  ('Lisbon and Porto', '2024-09-05', 'Portugal', 'PT',
   'Lisbon, Porto', 140.75, 260.00),
  ('Kraków city break', '2024-05-02', 'Poland', 'PL',
   'Kraków', 90.50, 150.00),
  ('Kraków in winter', '2025-01-09', 'Poland', 'PL',
   'Kraków', 60.00, NULL),
  ('Reykjavik getaway', '2025-02-21', 'Iceland', 'IS',
   'Reykjavik', 520.40, 480.00);

SELECT id, title, country_code, cities, expense1, expense2
FROM travel_log
ORDER BY id;
```

Output:

```text
+----+--------------------+--------------+---------------+----------+----------+
| id | title              | country_code | cities        | expense1 | expense2 |
+----+--------------------+--------------+---------------+----------+----------+
|  1 | Lisbon in March    | PT           | Lisbon        |   180.00 |   300.00 |
|  2 | Lisbon and Porto   | PT           | Lisbon, Porto |   140.75 |   260.00 |
|  3 | Kraków city break  | PL           | Kraków        |    90.50 |   150.00 |
|  4 | Kraków in winter   | PL           | Kraków        |    60.00 |     NULL |
|  5 | Reykjavik getaway  | IS           | Reykjavik     |   520.40 |   480.00 |
+----+--------------------+--------------+---------------+----------+----------+
```

It looks harmless, and it even works for a while. But three things in it are wrong:

- `cities` holds a **list** inside one cell: `Lisbon, Porto`.
- The country is **repeated** in every trip: `Portugal` and `PT` appear twice, `Poland` and `PL` twice.
- The expenses are **columns** called `expense1` and `expense2`. A trip with three expenses needs a new column.

Let's see what these choices cost.

### Three anomalies

A **data anomaly** is a problem that the table's own design causes when you change data. There are three kinds, named after the statement that triggers them.

First, the everyday queries are awkward. Which trips visited Porto? You must search inside the text, and the search also matches `Porto Alegre` if you ever visit it. What is the total of each trip? You must add the columns, and `NULL` spoils the sum:

```sql
SELECT id, title, expense1 + expense2 AS total
FROM travel_log
ORDER BY id;
```

Output:

```text
+----+--------------------+---------+
| id | title              | total   |
+----+--------------------+---------+
|  1 | Lisbon in March    |  480.00 |
|  2 | Lisbon and Porto   |  400.75 |
|  3 | Kraków city break  |  240.50 |
|  4 | Kraków in winter   |    NULL |
|  5 | Reykjavik getaway  | 1000.40 |
+----+--------------------+---------+
```

Trip 4 has no second expense, so `60.00 + NULL` is `NULL` (lesson 3.03), and the total is lost.

**The update anomaly.** You change a fact that is stored in several rows, and you change only some of them. Suppose you decide to write the country as `Republic of Poland`, and you fix only trip 3:

```sql
UPDATE travel_log SET country_name = 'Republic of Poland' WHERE id = 3;

SELECT DISTINCT country_name, country_code
FROM travel_log
ORDER BY country_code;
```

Output:

```text
+--------------------+--------------+
| country_name       | country_code |
+--------------------+--------------+
| Iceland            | IS           |
| Poland             | PL           |
| Republic of Poland | PL           |
| Portugal           | PT           |
+--------------------+--------------+
```

The table now says that the code `PL` belongs to two different countries. Nothing in MySQL can tell you which row is right.

**The insert anomaly.** You cannot store one fact without another. You want to record that you plan to visit Japan, but every row of this table is a trip, and a trip needs a title and a date:

```sql
INSERT INTO travel_log (country_name, country_code) VALUES ('Japan', 'JP');
```

You'll see an error like this:

```text
ERROR 1364 (HY000): Field 'title' doesn't have a default value
```

To store the country you would have to invent a trip, with a fake title and a fake date.

**The delete anomaly.** You lose one fact by deleting another. Iceland appears in one row only. If you delete that trip, the country disappears with it:

```sql
DELETE FROM travel_log WHERE id = 5;

SELECT COUNT(*) AS iceland_rows
FROM travel_log
WHERE country_code = 'IS';
```

Output:

```text
+--------------+
| iceland_rows |
+--------------+
|            0 |
+--------------+
```

All three anomalies have the same root: **one table stores facts about different things** (trips, countries, cities, expenses), and some facts are stored many times. Normalization is the cure.

### Normalization in plain words

**Normalization** is the process of splitting a table into smaller tables, step by step, so that each fact is stored **once**. Each step has a name, a **normal form**, and the forms build on each other: a table in the 2nd normal form is also in the 1st.

Two words first. A **key** is a column, or a group of columns, that identifies a row (lesson 3.06). A column **depends on** a key when the key's value decides the column's value: knowing the trip `id` tells you the trip's title.

Let's walk through the first three forms on the `travel_log` data. To keep the output short, the next tables hold only the two Portugal trips.

### 1NF: one value per cell, no repeating groups

A table is in the **first normal form (1NF)** when every cell holds one single value, and there are no repeating groups of columns. `cities` breaks the first rule, and `expense1`, `expense2` break the second.

The fix is to give every repeated thing its own **row**, in its own table. A trip has many stops and many expenses, so a stop and an expense each become a row that points to its trip:

```sql
CREATE TABLE log_trips (
  id INT NOT NULL AUTO_INCREMENT,
  title VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  country_name VARCHAR(100) NOT NULL,
  country_code CHAR(2) NOT NULL,
  PRIMARY KEY (id)
);

CREATE TABLE log_stops (
  trip_id INT NOT NULL,
  city VARCHAR(100) NOT NULL,
  nights INT NOT NULL,
  country_code CHAR(2) NOT NULL,
  PRIMARY KEY (trip_id, city),
  CONSTRAINT fk_log_stops_trip
    FOREIGN KEY (trip_id) REFERENCES log_trips (id)
);

CREATE TABLE log_expenses (
  id INT NOT NULL AUTO_INCREMENT,
  trip_id INT NOT NULL,
  amount DECIMAL(8, 2) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_log_expenses_trip
    FOREIGN KEY (trip_id) REFERENCES log_trips (id)
);

INSERT INTO log_trips
  (id, title, start_date, country_name, country_code)
VALUES
  (1, 'Lisbon in March', '2024-03-14', 'Portugal', 'PT'),
  (2, 'Lisbon and Porto', '2024-09-05', 'Portugal', 'PT');

INSERT INTO log_stops (trip_id, city, nights, country_code) VALUES
  (1, 'Lisbon', 5, 'PT'),
  (2, 'Lisbon', 2, 'PT'),
  (2, 'Porto', 2, 'PT');

INSERT INTO log_expenses (trip_id, amount) VALUES
  (1, 180.00), (1, 300.00), (2, 140.75), (2, 260.00);
```

Now `WHERE city = 'Porto'` is an exact search, and a third expense is one more row, not a new column. `SUM(amount)` adds all the expenses of a trip and ignores `NULL` (lesson 3.05). Look at the stops:

```sql
SELECT * FROM log_stops ORDER BY trip_id, city;
```

Output:

```text
+---------+--------+--------+--------------+
| trip_id | city   | nights | country_code |
+---------+--------+--------+--------------+
|       1 | Lisbon |      5 | PT           |
|       2 | Lisbon |      2 | PT           |
|       2 | Porto  |      2 | PT           |
+---------+--------+--------+--------------+
```

The key of `log_stops` is two columns together, `(trip_id, city)`: one trip visits one city at most once. That is a **composite key**, and it leads to the next form.

### 2NF: every column depends on the whole key

A table is in the **second normal form (2NF)** when it is in 1NF and every non-key column depends on the **whole** key, not only on a part of it. The rule matters only for tables with a composite key.

Check `log_stops`. `nights` depends on the whole key: the nights of trip 2 in Porto need both values. But `country_code` depends only on `city`: Lisbon is in Portugal whatever the trip is. That is a **partial dependency**, and you can see its result in the output above: `Lisbon` and `PT` are stored once for each trip that visits Lisbon.

The fix: a column that depends on part of the key moves to a table whose key is that part.

```sql
CREATE TABLE log_cities (
  name VARCHAR(100) NOT NULL,
  country_code CHAR(2) NOT NULL,
  PRIMARY KEY (name)
);

INSERT INTO log_cities (name, country_code)
SELECT DISTINCT city, country_code FROM log_stops;

ALTER TABLE log_stops DROP COLUMN country_code;
```

The `INSERT ... SELECT` copies the existing facts into the new table, once per city (`DISTINCT`, lesson 3.04), and `ALTER TABLE` removes the repeated column (lesson 3.02). The new table has a one-column key, so it cannot have a partial dependency.

### 3NF: no column depends on another non-key column

A table is in the **third normal form (3NF)** when it is in 2NF and no non-key column depends on another non-key column. The rule is often said as "every column depends on the key, the whole key and nothing but the key".

Check `log_trips`. Its key is `id`, and `title` and `start_date` depend on it. But `country_name` depends on `country_code`: if you know the code `PT`, you know the name. The chain is `id` → `country_code` → `country_name`, and this is a **transitive dependency**. It is the cause of the update anomaly you saw: the name is stored once for every trip.

The fix is the same idea again: the pair of columns that depend on each other become their own table.

```sql
CREATE TABLE log_countries (
  code CHAR(2) NOT NULL,
  name VARCHAR(100) NOT NULL,
  PRIMARY KEY (code)
);

INSERT INTO log_countries (code, name)
SELECT DISTINCT country_code, country_name FROM log_trips;

ALTER TABLE log_trips DROP COLUMN country_name;
```

Now a country is stored once. Rename it in one place, and every trip sees the change:

```sql
UPDATE log_countries SET name = 'Portugal (PT)' WHERE code = 'PT';

SELECT t.title, c.name AS country
FROM log_trips AS t
JOIN log_countries AS c ON c.code = t.country_code
ORDER BY t.id;
```

Output:

```text
+------------------+---------------+
| title            | country       |
+------------------+---------------+
| Lisbon in March  | Portugal (PT) |
| Lisbon and Porto | Portugal (PT) |
+------------------+---------------+
```

The same repair removes the other anomalies. A country can exist without a trip (insert), deleting a trip keeps the country (delete), and there is one name to update (update).

You can remove the practice tables now:

```sql
DROP TABLE log_expenses, log_stops, log_cities, log_trips, log_countries;
DROP TABLE travel_log;
```

:::note
There are higher forms too, such as **BCNF** and the 4th and 5th normal forms. They fix rare problems that appear with several overlapping keys or independent many-to-many facts. For most applications, 3NF is the goal, and a design in 3NF is usually already in the higher forms. (A different approach, NoSQL document databases, stores nested data in one document on purpose. It is outside this section.)
:::

### The 3.06 schema is in 3NF

Look again at the schema from lesson 3.06. Every table stores one kind of thing, and every non-key column depends only on its key:

| Table | Key | Other columns, all about the key |
|---|---|---|
| `countries` | `id` | `name`, `code` |
| `cities` | `id` | `name`, `country_id` (the city's country: a reference, not a copy) |
| `trips` | `id` | `title`, `country_id`, `start_date`, `nights`, `cost`, `is_favorite`, `notes` |
| `trip_cities` | `(trip_id, city_id)` | `nights` (the nights in that city on that trip: needs both parts of the key) |
| `expenses` | `id` | `trip_id`, `category`, `description`, `amount`, `spent_on` |

The country name is in one row of `countries`. The cities of a trip are rows in `trip_cities`, and the expenses of a trip are rows in `expenses`. This is the result of the three steps: the repeating groups became rows (1NF), the facts about a city moved to `cities` (2NF), and the facts about a country moved to `countries` (3NF). Lesson 3.06 reached it by common sense, and now you know the rules behind it.

Two details need an honest look. `trips.country_id` and the country of the trip's cities are two separate facts: a trip has a country even before you add a city, and the schema does not let one trip visit two countries. That is a design choice, and 3.06 made it for simplicity. And two columns of `trips` look suspicious: `cost` and `nights`. They are the topic of the next section.

### Denormalization: copying data on purpose

**Denormalization** means storing a fact in more than one place **on purpose**, after you normalized. It is not a mistake when you know why you do it, and what it costs.

Look at `trips.cost`. It repeats the sum of the amounts of the trip's expenses, and `trips.nights` repeats the sum of `trip_cities.nights`. The Set-up data keeps them in step, and you can check it with a query that finds the trips where the stored cost and the real sum differ:

```sql
SELECT t.id, t.cost, SUM(e.amount) AS expenses_total
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
GROUP BY t.id, t.cost
HAVING t.cost <> SUM(e.amount)
ORDER BY t.id;
```

Output:

```text
Empty set
```

An empty result (the client prints `Empty set`) means that every stored cost is correct. Now add an expense, as an application that forgot about `cost` would do:

```sql
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (1, 'food', 'Pastel de nata tour', 25.00, '2024-03-18');

SELECT t.id, t.cost, SUM(e.amount) AS expenses_total
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
GROUP BY t.id, t.cost
HAVING t.cost <> SUM(e.amount)
ORDER BY t.id;
```

Output:

```text
+----+--------+----------------+
| id | cost   | expenses_total |
+----+--------+----------------+
|  1 | 640.00 |         665.00 |
+----+--------+----------------+
```

This is the update anomaly again: the trip says 640.00, and its expenses say 665.00. Which one is right? Nobody knows. That is **the cost of denormalization**: every change of the source data must also change the copy, or the two drift apart, and the database cannot warn you.

What does a stored total give in return? Speed and simplicity: you read one column instead of adding up many rows. For a trip with five expenses, this does not matter. For a report that adds millions of rows, it can.

How do you keep the copy in step?

- **One transaction.** The code that adds an expense also updates `cost`, in one transaction (lesson 3.09), so that both changes succeed or both fail. Every place that changes expenses must do it, and that is the weak point.
- **Compute it, don't store it.** If the number of rows is small, drop the column and use the query: `SUM(e.amount)` with `GROUP BY`. There is nothing to keep in step. Start here, and denormalize only when you measure a problem.
- **Let the database do it.** MySQL has triggers and generated columns, but they are outside this section. A generated column can only use the columns of its own row, so it cannot sum another table.

Fix the trip now, with a transaction that repairs the copy from the source:

```sql
START TRANSACTION;

UPDATE trips
SET cost = (SELECT SUM(amount) FROM expenses WHERE trip_id = trips.id)
WHERE id = 1;

COMMIT;

SELECT id, cost FROM trips WHERE id = 1;
```

Output:

```text
+----+--------+
| id | cost   |
+----+--------+
|  1 | 665.00 |
+----+--------+
```

There is a second, different kind of copy that is fine: a **snapshot**, a value that must keep the state of a moment. The `amount` of an expense is the price you **paid**. If a hotel later raises its price, or an exchange rate changes, the old expense must not change. A shop does the same: an order line stores the unit price at the time of purchase, even though the product has a current price. This copy is not a duplicate to keep in step, because it is a different fact: "what it cost then".

:::tip
Ask one question about every copied value: "when the original changes, should the copy change too?" If yes, it is a duplicate that you must keep in step, or remove. If no, it is a snapshot, and storing it is correct.
:::

### A design process for a new feature

Now the other direction: you start with no table, and a new feature arrives. Here is a process of six steps. The feature: **travel companions**, the people who join your trips.

**1. Find the entities and their attributes.** An **entity** is a thing the feature needs to remember. Here it is a *companion*, with a name and maybe an email. The trip already exists.

**2. Find the relationships and their kind.** A trip has many companions, and a companion joins many trips: **N:M** (lesson 3.06), so it needs a junction table. And one more: a companion pays for many expenses, while an expense is paid by one person at most: **1:N**.

**3. Choose the keys.** Use a surrogate `id` (`INT AUTO_INCREMENT`) for `companions`. The junction table uses the pair `(trip_id, companion_id)` as its primary key, which also forbids a duplicate link.

**4. Choose the types, `NULL` rules and defaults.** Ask for each column: can it be unknown (`NULL`) or must it have a value (`NOT NULL`)? A name is required. An email is optional. A flag such as `is_organizer` gets a default, `FALSE`, so that inserts can leave it out.

**5. Add the constraints.** `UNIQUE` for what must not repeat (an email), `CHECK` for rules about values (lesson 3.06), and foreign keys with the right `ON DELETE`.

**6. Name things consistently.** The naming rules of this course are in the box below.

Now the statements. First the entity, with the `UNIQUE` email:

```sql
CREATE TABLE companions (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT uq_companions_email UNIQUE (email)
);
```

`email` can be `NULL`, because not everyone has one, and a `UNIQUE` column accepts many `NULL`s: `NULL` is "unknown", and two unknowns are not equal. `created_at` records when the row was added, and `DEFAULT CURRENT_TIMESTAMP` fills it in for you.

Next, the junction table. The `ON DELETE` rules are decisions, not defaults:

```sql
CREATE TABLE trip_companions (
  trip_id INT NOT NULL,
  companion_id INT NOT NULL,
  is_organizer BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (trip_id, companion_id),
  CONSTRAINT fk_trip_companions_trip
    FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE CASCADE,
  CONSTRAINT fk_trip_companions_companion
    FOREIGN KEY (companion_id) REFERENCES companions (id) ON DELETE RESTRICT
);
```

- When a **trip** is deleted, its links are meaningless, so `CASCADE` removes them (as `trip_cities` does).
- When a **companion** is deleted but still has trips, the history of those trips would change quietly. `RESTRICT` makes MySQL refuse, so the code must decide what to do (as `trip_cities` does for cities).

The 1:N relationship needs only a foreign key column in the "many" side, `expenses`. The column is `NULL` for expenses that nobody recorded, and `ON DELETE SET NULL` keeps the expense when the person is deleted, which is the only reasonable choice: the money was spent.

```sql
ALTER TABLE expenses
  ADD COLUMN paid_by INT NULL,
  ADD CONSTRAINT fk_expenses_paid_by
    FOREIGN KEY (paid_by) REFERENCES companions (id) ON DELETE SET NULL;
```

Insert some people and fill the links to test the design:

```sql
INSERT INTO companions (name, email) VALUES
  ('Anna Kovalenko', 'anna@example.com'),
  ('Marek Nowak', 'marek@example.com'),
  ('Sofia Costa', NULL),
  ('Tomás Ferreira', NULL);

INSERT INTO trip_companions (trip_id, companion_id, is_organizer) VALUES
  (1, 1, TRUE), (1, 3, FALSE),
  (2, 2, TRUE),
  (4, 1, TRUE), (4, 3, FALSE), (4, 4, FALSE);

UPDATE expenses SET paid_by = 1 WHERE id IN (1, 2);

SELECT t.title, c.name, tc.is_organizer
FROM trip_companions AS tc
JOIN trips AS t ON t.id = tc.trip_id
JOIN companions AS c ON c.id = tc.companion_id
ORDER BY t.id, c.id;
```

Output:

```text
+--------------------+-----------------+--------------+
| title              | name            | is_organizer |
+--------------------+-----------------+--------------+
| Lisbon in March    | Anna Kovalenko  |            1 |
| Lisbon in March    | Sofia Costa     |            0 |
| Kraków city break  | Marek Nowak     |            1 |
| Lisbon and Porto   | Anna Kovalenko  |            1 |
| Lisbon and Porto   | Sofia Costa     |            0 |
| Lisbon and Porto   | Tomás Ferreira  |            0 |
+--------------------+-----------------+--------------+
```

Two people have no email, and MySQL accepted both. The constraints now protect the data. A second person with the same email is refused, and so is a person who is already in the trip:

```sql
INSERT INTO companions (name, email) VALUES ('Anna K.', 'anna@example.com');
```

You'll see an error like this:

```text
ERROR 1062 (23000): Duplicate entry 'anna@example.com' for key 'companions.uq_companions_email'
```

And deleting a companion who still has trips is refused, which is the `RESTRICT` rule at work:

```sql
DELETE FROM companions WHERE id = 1;
```

You'll see an error like this:

```text
ERROR 1451 (23000): Cannot delete or update a parent row: a foreign key constraint fails (`travel_journal`.`trip_companions`, CONSTRAINT `fk_trip_companions_companion` FOREIGN KEY (`companion_id`) REFERENCES `companions` (`id`) ON DELETE RESTRICT)
```

Here is the result as a text diagram. Each arrow starts at the table that holds a foreign key, and points to the table it refers to:

```text
cities ----------> countries
trips -----------> countries
trip_cities -----> trips
trip_cities -----> cities
expenses --------> trips
expenses --------> companions   (paid_by, can be NULL)
trip_companions -> trips
trip_companions -> companions
```

The tables that nothing points away from are the "parents" you create first: `countries` and `companions`. `trip_cities` and `trip_companions` are the two junction tables: one for the N:M relationship between trips and cities, and one between trips and companions.

:::note
MySQL created an index on `trip_companions.companion_id` for the foreign key by itself (lesson 3.08), so "all trips of a companion" is fast. The primary key `(trip_id, companion_id)` already serves "all companions of a trip".
:::

### Naming rules

A design is easier to read when the names follow rules. The ones this course uses:

- Tables are **plural** nouns in `snake_case`: `trips`, `expenses`. A junction table is named after the two things: `trip_companions`.
- Every table has a primary key called `id`, except the junction tables, where it is the pair of foreign keys.
- A foreign key is `<singular table>_id`: `trip_id`, `country_id`. When the role is not obvious, the name says it: `paid_by`.
- Booleans start with `is_` or `has_`: `is_favorite`. Dates end with `_on` or `_date`, and moments with `_at`: `spent_on`, `created_at`.
- Constraints are named with a prefix: `pk_`, `uq_` for unique, `fk_` for foreign keys, `chk_` for checks, then the table and the column: `fk_expenses_paid_by`. Then an error message tells you at once which rule failed.

Use a column only for **one** meaning. A column that holds a price for some rows and a discount for others will confuse everyone, and the database cannot check it.

## 🛠 Try it

Start from the Set-up of this lesson (`setup-3-10.sql`). Exercises 2 and 4 continue from the exercise before them.

1. Insert an expense for trip `3`: category `food`, description `Taxi`, amount `35.00`, date `2024-07-27`. Then run the check query from the lesson, which lists the trips whose `cost` differs from the sum of their expenses.
   Expected output: one row: `3`, `2480.00`, `2515.00`.
2. Repair trip `3` so that `cost` is again the sum of its expenses, and run the check query again.
   Expected output: an empty result (`Empty set`).
3. Design tags for trips. Create the table `tags` (an `id`, and a `name` of up to 30 characters that is required and unique) and the junction table `trip_tags` (`trip_id` and `tag_id`, with a primary key on the pair). A deleted trip or a deleted tag must remove its links. Insert the tags `beach` and `food`, link both to trip `1`, and list the tag names of trip `1`, sorted by name.
   Expected output: two rows: `beach` and `food`.
4. Try to link trip `1` to the tag with `id` 99, and then link trip `1` to the tag `1` a second time.
   Expected output: the first statement fails with an error that starts with `ERROR 1452 (23000)`. The second fails with `ERROR 1062 (23000): Duplicate entry '1-1' for key 'trip_tags.PRIMARY'`.

:::solution
```sql
-- 1.
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (3, 'food', 'Taxi', 35.00, '2024-07-27');

SELECT t.id, t.cost, SUM(e.amount) AS expenses_total
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
GROUP BY t.id, t.cost
HAVING t.cost <> SUM(e.amount)
ORDER BY t.id;

-- 2.
UPDATE trips
SET cost = (SELECT SUM(amount) FROM expenses WHERE trip_id = trips.id)
WHERE id = 3;

SELECT t.id, t.cost, SUM(e.amount) AS expenses_total
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
GROUP BY t.id, t.cost
HAVING t.cost <> SUM(e.amount)
ORDER BY t.id;

-- 3.
CREATE TABLE tags (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(30) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_tags_name UNIQUE (name)
);

CREATE TABLE trip_tags (
  trip_id INT NOT NULL,
  tag_id INT NOT NULL,
  PRIMARY KEY (trip_id, tag_id),
  CONSTRAINT fk_trip_tags_trip
    FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE CASCADE,
  CONSTRAINT fk_trip_tags_tag
    FOREIGN KEY (tag_id) REFERENCES tags (id) ON DELETE CASCADE
);

INSERT INTO tags (name) VALUES ('beach'), ('food');
INSERT INTO trip_tags (trip_id, tag_id) VALUES (1, 1), (1, 2);

SELECT g.name
FROM trip_tags AS tt
JOIN tags AS g ON g.id = tt.tag_id
WHERE tt.trip_id = 1
ORDER BY g.name;

-- 4.
INSERT INTO trip_tags (trip_id, tag_id) VALUES (1, 99);
INSERT INTO trip_tags (trip_id, tag_id) VALUES (1, 1);
```
:::

## 🧾 Recap

- A table that stores facts about several things and repeats data causes update, insert and delete anomalies.
- Normalization splits a table so that each fact is stored once: 1NF (one value per cell, no repeating groups, so repeats become rows), 2NF (every column depends on the whole key), 3NF (no column depends on another non-key column).
- The 3.06 schema is in 3NF: countries, cities, trips, expenses and the junction table each hold one kind of thing.
- Denormalization copies data on purpose, as `trips.cost` does. A copy that must follow its source costs you the work of keeping it in step (a transaction), or it drifts; a snapshot, such as `expenses.amount`, is a different fact and is correct.
- Design a feature in steps: entities and attributes, relationships (1:N, N:M), keys, types and `NULL` rules, constraints and foreign keys with a chosen `ON DELETE`, names.
- Follow naming rules, so that tables, keys and constraints can be read at once.

## ⚠️ Common mistakes

**Storing a list in one column.**

```sql
CREATE TABLE trip_labels (
  trip_id INT NOT NULL,
  labels VARCHAR(200) NOT NULL
);

INSERT INTO trip_labels VALUES (1, 'beach,food');
```

The table accepts it, but you cannot find the trips with the label `food` without `LIKE '%food%'`, which also matches `seafood`, and you cannot enforce that a label exists. Use a `labels` table and a junction table with one row for each pair, as `tags` in exercise 3.

**Numbered columns: `expense1`, `expense2`, `expense3`.** Every new item needs a schema change, most cells are `NULL`, and sums need every column. Use a child table with one row per item.

**Copying a value and forgetting about it.** A stored total, a copied name or a `country_name` next to a `country_id` will drift. Before you add a copy, decide how it is kept in step, or compute the value with a query.

**Normalizing everything to the end.** A table for every single value, such as a `currencies` table for a value that never changes and is never queried by itself, adds joins and no safety. Split when a fact is repeated or changes on its own, not only because you can.

**Choosing `ON DELETE CASCADE` everywhere.** `CASCADE` is right for data that is only a part of its parent, such as expenses and links. For data with meaning of its own, such as a person or a city, deleting a row must not silently delete others. Choose `RESTRICT`, or `SET NULL` when the child can live without the parent.

## ❓ Quiz

```quiz
- question: "A table stores the country name in every trip row. You rename the country in one row only. Which problem is this?"
  options: ["An insert anomaly", "An update anomaly", "A delete anomaly", "A primary key violation"]
  answer: 1
  explanation: "The same fact is stored in many rows, so a change in one row leaves the other rows with the old value. This is the update anomaly."
- question: "A table has the key `(order_id, product_id)`, and the column `product_name`, which depends only on `product_id`. Which normal form does it break?"
  options: ["1NF", "2NF", "3NF", "None: the table is fine"]
  answer: 1
  explanation: "A column depends on only a part of a composite key. That is a partial dependency, which the 2nd normal form forbids."
- question: "In `trips`, the column `country_name` depends on `country_code`, and `country_code` depends on `id`. What is this called, and what is the fix?"
  options: ["A partial dependency: use a composite key", "A repeating group: add `country_name2`", "A transitive dependency: move the country to its own table", "A snapshot: keep it as it is"]
  answer: 2
  explanation: "A non-key column depends on another non-key column, which 3NF forbids. The two columns move to a table keyed by the code."
- question: "`expenses.amount` stores the price you paid, even if the hotel's price changes later. Why is this copy correct?"
  options: ["Because `DECIMAL` columns never change", "Because the foreign key updates it automatically", "Because 3NF allows one copy for each table", "Because it records what was paid at that time"]
  answer: 3
  explanation: "A snapshot is a different fact from the current price. It must not follow the original, so it is not a duplicate to keep in step."
- question: "You add the `trip_companions` junction table. What should `ON DELETE` do for `companion_id`, and why?"
  options: ["`RESTRICT`, so a person with trips is not deleted silently", "`CASCADE`, so trips disappear with the person", "`SET NULL`, because the column is a primary key", "Nothing: a junction table has no `ON DELETE`"]
  answer: 0
  explanation: "Deleting a person who joined trips would change the history of those trips. `RESTRICT` makes the code decide first."
```
