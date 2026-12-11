---
title: Transactions
summary: Group statements into transactions that succeed or fail together, learn ACID and isolation, watch two sessions with row locks and a deadlock, and use FOR UPDATE, savepoints and rollback.
---

## 🎯 Goal

Some changes in a database are made of several statements, and they only make sense **together**. If the program stops in the middle, the data is left half changed, and wrong. A **transaction** groups statements so that they all happen, or none of them does.

In this lesson you will learn:

- group statements with `START TRANSACTION`, `COMMIT` and `ROLLBACK`
- explain autocommit and the four ACID guarantees in plain words
- see what two sessions see of each other's changes, and how row locks make one wait
- handle a lock wait timeout and a deadlock
- read a row and then change it safely with `SELECT ... FOR UPDATE`

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-mysql`). Save this file as `setup-3-09.sql`. It is the same Set-up as in lesson 3.06: it recreates the five tables of the travel journal and fills them with the same rows.

```sql
-- file: setup-3-09.sql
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
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-09.sql
docker exec -it journey-mysql mysql -u root -p travel_journal
```

Later in this lesson you will need **two** terminal windows with the client open in both. You will be told when.

### Why all or nothing

In the travel journal, `trips.cost` is the total of the expenses of the trip. Check that the two agree for the first two trips, with the join of lesson 3.07:

```sql
SELECT t.id, t.cost, SUM(e.amount) AS expenses
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
WHERE t.id IN (1, 2)
GROUP BY t.id, t.cost
ORDER BY t.id;
```

Output:

```text
+----+--------+----------+
| id | cost   | expenses |
+----+--------+----------+
|  1 | 640.00 |   640.00 |
|  2 | 310.50 |   310.50 |
+----+--------+----------+
```

Now you realize that the expense `Restaurants and cafes` (70.00, with the `id` 7) was not in Kraków: it belongs to the Lisbon trip. To fix the data you need **three** changes: move the expense to trip `1`, subtract 70.00 from the cost of trip `2`, and add 70.00 to the cost of trip `1`.

What if MySQL, the network or your program stops after the first change? The expense is now in the Lisbon trip, but both costs are still the old ones. The data contradicts itself, and nothing tells you. A **transaction** solves this: it is a group of statements that MySQL treats as one unit of work, **all or nothing**.

### Autocommit

Until now, every statement you ran was saved at once, on its own. This is called **autocommit**, and it is on by default. Check it:

```sql
SELECT @@autocommit;
```

Output:

```text
+--------------+
| @@autocommit |
+--------------+
|            1 |
+--------------+
```

`1` means on. With autocommit, each statement is a tiny transaction of its own: it either works completely, or it doesn't, and when it works, the change is saved. That is fine for one statement. It can't help when a task needs three.

### START TRANSACTION, COMMIT and ROLLBACK

`START TRANSACTION` opens a transaction, and autocommit is paused until it ends. The statements that follow are **not saved yet**. Two commands end it:

- **`COMMIT`** saves all the changes of the transaction, for good.
- **`ROLLBACK`** throws all of them away, as if they never happened.

(`BEGIN` means the same as `START TRANSACTION`.) Move the expense, all or nothing:

```sql
START TRANSACTION;
UPDATE expenses SET trip_id = 1 WHERE id = 7;
UPDATE trips SET cost = cost - 70.00 WHERE id = 2;
UPDATE trips SET cost = cost + 70.00 WHERE id = 1;
COMMIT;
```

Each statement prints a `Query OK` line, as before. We leave these lines out here. Check the totals again:

```sql
SELECT t.id, t.cost, SUM(e.amount) AS expenses
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
WHERE t.id IN (1, 2)
GROUP BY t.id, t.cost
ORDER BY t.id;
```

Output:

```text
+----+--------+----------+
| id | cost   | expenses |
+----+--------+----------+
|  1 | 710.00 |   710.00 |
|  2 | 240.50 |   240.50 |
+----+--------+----------+
```

The data is consistent again, with the expense in its right place. If something had gone wrong between `START TRANSACTION` and `COMMIT`, you would have run `ROLLBACK`, and nothing would have changed.

`ROLLBACK` is also a safety net for your own mistakes. Here is a `DELETE` that removes the wrong rows:

```sql
START TRANSACTION;
DELETE FROM expenses WHERE trip_id = 3;
SELECT COUNT(*) AS expenses FROM expenses WHERE trip_id = 3;
```

Output:

```text
+----------+
| expenses |
+----------+
|        0 |
+----------+
```

The expenses of the trip `3` are gone, but only inside your transaction. Undo it:

```sql
ROLLBACK;
SELECT COUNT(*) AS expenses FROM expenses WHERE trip_id = 3;
```

Output:

```text
+----------+
| expenses |
+----------+
|        4 |
+----------+
```

The four rows are back. Remember: you can undo only what has not been committed. After `COMMIT` there is no way back.

:::tip
Before a risky `UPDATE` or `DELETE` on important data, run `START TRANSACTION`, then the statement, then a `SELECT` to check the result. Only then `COMMIT`. If the result is wrong, `ROLLBACK`.
:::

### ACID: what a transaction guarantees

Database people describe a transaction with four words, **ACID**:

- **Atomicity**: all or nothing. The three changes of the move are one unit: either all three are saved, or none.
- **Consistency**: a transaction takes the database from one valid state to another. The rules you wrote (`CHECK`, `UNIQUE`, foreign keys) are always enforced, so a transaction that would break them fails. And your own rules, such as "`cost` is the total of the expenses", are kept by putting the whole change in one transaction.
- **Isolation**: transactions that run at the same time don't see each other's unfinished work. While you move the expense, another user doesn't see a trip with the new expense and the old cost.
- **Durability**: after `COMMIT`, the change is safe. It is written to disk in a log, so even if the server crashes a second later, the change is still there when it starts again.

These guarantees come from the **storage engine**, the part of MySQL that stores the tables. The engine of every table you have made in this course is **InnoDB** (you saw `ENGINE=InnoDB` in lesson 3.06). It is the default, and the one to use. An old engine called MyISAM has no transactions at all: `ROLLBACK` there does nothing.

### An error inside a transaction

What happens when a statement in a transaction fails? Only that statement is undone. The statements before it **stay** in the transaction, waiting for your decision:

```sql
START TRANSACTION;
UPDATE trips SET cost = cost - 150.00 WHERE id = 2;
UPDATE expenses SET trip_id = 99 WHERE id = 6;
```

You'll see an error like this:

```text
ERROR 1452 (23000): Cannot add or update a child row: a foreign key constraint fails (`travel_journal`.`expenses`, CONSTRAINT `fk_expenses_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips` (`id`) ON DELETE CASCADE)
```

The second statement tried to move an expense to a trip that does not exist, and the foreign key refused. But the first statement is still in effect:

```sql
SELECT id, cost FROM trips WHERE id = 2;
```

Output:

```text
+----+-------+
| id | cost  |
+----+-------+
|  2 | 90.50 |
+----+-------+
```

The cost of trip `2` is already lowered, inside the open transaction. MySQL doesn't roll back the earlier statements by itself: **you decide**. Here the right decision is to cancel everything:

```sql
ROLLBACK;
SELECT id, cost FROM trips WHERE id = 2;
```

Output:

```text
+----+--------+
| id | cost   |
+----+--------+
|  2 | 240.50 |
+----+--------+
```

In a program, this is the pattern: run the statements, and if any of them fails, call `ROLLBACK`; if all of them work, call `COMMIT`. (Lesson 3.11 shows it in Python.)

### Two sessions side by side

A **session** is one connection to the server, with its own transaction. Every open client window is a session. To see isolation and locks, you need two of them. Open **two terminal windows** and run the client in each:

```bash
docker exec -it journey-mysql mysql -u root -p travel_journal
```

Call them **session A** and **session B**. In every demo below, run the steps in the order of their numbers, each in the session that the step names. The state of the data carries over from one demo to the next, so do them in order.

#### What the other session sees

Session A starts a transaction and changes the cost of trip `6` (Kraków in winter), but doesn't commit.

**1. Session A:** change a row inside a transaction.

```sql
START TRANSACTION;
UPDATE trips SET cost = 200.00 WHERE id = 6;
```

**2. Session B:** read the row.

```sql
SELECT id, cost FROM trips WHERE id = 6;
```

Output:

```text
+----+--------+
| id | cost   |
+----+--------+
|  6 | 180.00 |
+----+--------+
```

**3. Session A:** read the row.

```sql
SELECT id, cost FROM trips WHERE id = 6;
```

Output:

```text
+----+--------+
| id | cost   |
+----+--------+
|  6 | 200.00 |
+----+--------+
```

Session A sees its own change, and session B doesn't: the change is not committed. This is **isolation**. Now A commits.

**4. Session A:** commit.

```sql
COMMIT;
```

**5. Session B:** read the row again.

```sql
SELECT id, cost FROM trips WHERE id = 6;
```

Output:

```text
+----+--------+
| id | cost   |
+----+--------+
|  6 | 200.00 |
+----+--------+
```

Now B sees the new cost, because the change is committed. B has no transaction of its own here, so every `SELECT` is a tiny transaction that sees the latest committed data.

#### REPEATABLE READ

What if B **is** in a transaction? The default **isolation level** of InnoDB is called `REPEATABLE READ`: inside a transaction, a session keeps seeing the data as it was when its transaction first read it, even if other sessions commit changes later. The reads are *repeatable*. (There are other levels, set with `SET TRANSACTION ISOLATION LEVEL`, but the default is the right one for this course.)

**1. Session B:** start a transaction and read the row.

```sql
START TRANSACTION;
SELECT id, cost FROM trips WHERE id = 6;
```

Output:

```text
+----+--------+
| id | cost   |
+----+--------+
|  6 | 200.00 |
+----+--------+
```

**2. Session A:** change and commit (autocommit is on in A, so one statement is enough).

```sql
UPDATE trips SET cost = 250.00 WHERE id = 6;
```

**3. Session B:** read again, inside the same transaction.

```sql
SELECT id, cost FROM trips WHERE id = 6;
```

Output:

```text
+----+--------+
| id | cost   |
+----+--------+
|  6 | 200.00 |
+----+--------+
```

B still sees `200.00`, although A has already saved `250.00`. B works with a stable picture of the data until its transaction ends:

**4. Session B:** end the transaction, and read again.

```sql
COMMIT;
SELECT id, cost FROM trips WHERE id = 6;
```

Output:

```text
+----+--------+
| id | cost   |
+----+--------+
|  6 | 250.00 |
+----+--------+
```

Now B sees the current value. Without this rule, a report that runs for a minute would mix old and new rows. With it, the report sees one consistent moment.

#### Row locks: the second writer waits

Reading never blocks. But two sessions can't change **the same row** at the same moment. When a transaction changes a row, InnoDB puts a **lock** on that row until the transaction ends. A second session that wants to change the same row must **wait**. Other rows are free.

**1. Session A:** change a row, and keep the transaction open.

```sql
START TRANSACTION;
UPDATE trips SET nights = 3 WHERE id = 6;
```

**2. Session B:** change a **different** row. It works at once.

```sql
UPDATE trips SET notes = 'Snow' WHERE id = 7;
```

Output:

```text
Query OK, 1 row affected
Rows matched: 1  Changed: 1  Warnings: 0
```

**3. Session B** (this waits): change the **same** row as A.

```sql
UPDATE trips SET notes = 'Cold' WHERE id = 6;
```

Nothing is printed, and the prompt doesn't come back: B is waiting for the lock of A. Do not stop it. Go to session A.

**4. Session A:** commit, which releases the lock.

```sql
COMMIT;
```

Now go back to B. Its statement has finished, and it prints the result, with the time that it waited:

Output of step 3 (the time is an example):

```text
Query OK, 1 row affected (1.52 sec)
Rows matched: 1  Changed: 1  Warnings: 0
```

The same happens with `DELETE`, and with any statement that changes a locked row: transactions that touch the same rows form a queue. This is the reason to keep transactions **short**.

:::warning
A row lock stays until `COMMIT` or `ROLLBACK`. Do the work, `COMMIT`, and never leave a transaction open while a user thinks or a program waits for something slow.
:::

#### Lock wait timeout

How long does B wait? By default, 50 seconds. After that, MySQL gives up with an error. To see it without waiting so long, lower the limit **in session B only**, with `SET innodb_lock_wait_timeout = 5;` (5 seconds). This setting applies to the current session until it closes.

**1. Session A:** lock the row again.

```sql
START TRANSACTION;
UPDATE trips SET nights = 2 WHERE id = 6;
```

**2. Session B** (this waits for 5 seconds, and fails): lower the limit, and try to change the same row.

```sql
SET innodb_lock_wait_timeout = 5;
UPDATE trips SET notes = 'Windy' WHERE id = 6;
```

You'll see an error like this:

```text
ERROR 1205 (HY000): Lock wait timeout exceeded; try restarting transaction
```

Error `1205` means that B waited too long. The statement is cancelled, but B's transaction (if it had one) is **still open**, and the other statements in it are not undone: as before, your program must decide what to do, usually `ROLLBACK` and try again later.

**3. Session A:** release the lock.

```sql
ROLLBACK;
```

#### Deadlock

A **deadlock** is a circle of waiting: A waits for a row that B holds, and B waits for a row that A holds. Nobody can ever continue. It happens when two transactions lock the same rows in a **different order**.

**1. Session A:** lock trip `1`.

```sql
START TRANSACTION;
UPDATE trips SET cost = cost + 1 WHERE id = 1;
```

**2. Session B:** lock trip `2`.

```sql
START TRANSACTION;
UPDATE trips SET cost = cost + 1 WHERE id = 2;
```

**3. Session A** (this waits): ask for trip `2`, which B holds.

```sql
UPDATE trips SET cost = cost + 1 WHERE id = 2;
```

A waits for B. Now the circle closes:

**4. Session B:** ask for trip `1`, which A holds.

```sql
UPDATE trips SET cost = cost + 1 WHERE id = 1;
```

You'll see an error like this:

```text
ERROR 1213 (40001): Deadlock found when trying to get lock; try restarting transaction
```

InnoDB notices the circle at once. It chooses one transaction as the **victim**, here B, and rolls back the **whole** transaction of B (this is different from the other errors), which frees its locks. Then A can continue: its waiting statement finishes.

Output of step 3 (the time is an example):

```text
Query OK, 1 row affected (1.51 sec)
Rows matched: 1  Changed: 1  Warnings: 0
```

**5. Session B:** check what is left of B's work.

```sql
SELECT id, cost FROM trips WHERE id IN (1, 2) ORDER BY id;
```

Output:

```text
+----+--------+
| id | cost   |
+----+--------+
|  1 | 710.00 |
|  2 | 240.50 |
+----+--------+
```

The cost of trip `2` is not changed: B's transaction was rolled back. (Trip `1` shows A's change only after A commits, so B sees the old value too.) Clean up in A:

**6. Session A:** undo the change.

```sql
ROLLBACK;
```

Error `1213` is not a bug of your program, and it is not always avoidable. Busy applications get deadlocks from time to time. What an application does is **retry**: start the whole transaction again from `START TRANSACTION`, a few times. To make deadlocks rare, keep transactions short, and touch the rows in the same order everywhere (always the lower trip `id` first, for example).

#### Read, then change: SELECT ... FOR UPDATE

Often a program **reads** a value, decides, and then **changes** it. Between the read and the change, another session could change the row, and the decision is based on old data. `SELECT ... FOR UPDATE` reads the row and **locks** it, as an `UPDATE` would, so nobody else can change it until you finish.

**1. Session A:** read the cost and lock the row.

```sql
START TRANSACTION;
SELECT id, cost FROM trips WHERE id = 6 FOR UPDATE;
```

Output:

```text
+----+--------+
| id | cost   |
+----+--------+
|  6 | 250.00 |
+----+--------+
```

**2. Session B** (this waits): ask for the same lock.

```sql
SELECT id, cost FROM trips WHERE id = 6 FOR UPDATE;
```

B waits. A decides to add 50.00 to the budget, and commits:

**3. Session A:** change the row and commit.

```sql
UPDATE trips SET cost = cost + 50.00 WHERE id = 6;
COMMIT;
```

Now B's `SELECT` finishes, and it shows the **new** value, not the one that was there when it started:

Output of step 2:

```text
+----+--------+
| id | cost   |
+----+--------+
|  6 | 300.00 |
+----+--------+
```

This is how you avoid two sessions that both read `250.00` and both write back a value based on it, so that one change is lost. Use it only when you need it: it makes other sessions wait.

### Statements that commit by themselves

Some statements commit the open transaction **silently**, before they run: `CREATE`, `ALTER`, `DROP` and `TRUNCATE`, all the statements that change the structure. This is an **implicit commit**, and `ROLLBACK` can't undo what it saved:

```sql
START TRANSACTION;
UPDATE trips SET nights = nights + 1 WHERE id = 8;
CREATE TABLE scratch (id INT);
ROLLBACK;
SELECT id, nights FROM trips WHERE id = 8;
```

Output:

```text
+----+--------+
| id | nights |
+----+--------+
|  8 |      4 |
+----+--------+
```

The `nights` of trip `8` was 3, and it is `4` after the `ROLLBACK`: the `CREATE TABLE` saved the `UPDATE`. So never mix structure changes into a transaction that you may want to roll back. Clean up:

```sql
DROP TABLE scratch;
UPDATE trips SET nights = 3 WHERE id = 8;
```

### Savepoints

A **savepoint** is a named point inside a transaction. `ROLLBACK TO SAVEPOINT name` undoes only what came after it, and the transaction stays open. `SAVEPOINT after_trip;` marks the point, and a later `ROLLBACK TO SAVEPOINT after_trip;` goes back to it. Use them when one transaction has a part that may fail and be skipped. Most of the time you won't need them.

### Putting it together

Add a new trip with its city, its stop and two expenses. If any statement fails, nothing must be saved. The statement `SET @trip_id = LAST_INSERT_ID();` saves the id of the new trip in a **user variable**, a named value that lives as long as your session, so later statements can use it:

```sql
START TRANSACTION;

INSERT INTO cities (name, country_id) VALUES ('Oslo', 8);
SET @city_id = LAST_INSERT_ID();

INSERT INTO trips (title, country_id, start_date, nights, cost)
VALUES ('Oslo long weekend', 8, '2026-02-13', 3, 350.00);
SET @trip_id = LAST_INSERT_ID();

INSERT INTO trip_cities (trip_id, city_id, nights)
VALUES (@trip_id, @city_id, 3);

INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES
  (@trip_id, 'transport', 'Flight', 200.00, '2026-02-13'),
  (@trip_id, 'lodging', 'Hostel, 3 nights', 150.00, '2026-02-13');

COMMIT;
```

Check the result with a join:

```sql
SELECT t.title, c.name AS city, tc.nights, t.cost,
       SUM(e.amount) AS expenses
FROM trips AS t
JOIN trip_cities AS tc ON tc.trip_id = t.id
JOIN cities AS c ON c.id = tc.city_id
JOIN expenses AS e ON e.trip_id = t.id
WHERE t.id = @trip_id
GROUP BY t.title, c.name, tc.nights, t.cost;
```

Output:

```text
+-------------------+------+--------+--------+----------+
| title             | city | nights | cost   | expenses |
+-------------------+------+--------+--------+----------+
| Oslo long weekend | Oslo |      3 | 350.00 |   350.00 |
+-------------------+------+--------+--------+----------+
```

Five statements wrote to four tables, and they are saved as one. A crash after the third statement would leave no half-built trip. In Python, you will do the same with a connection that commits only when all the statements work.

## 🛠 Try it

Start from the Set-up of this lesson (`setup-3-09.sql`). Every exercise is independent.

1. In one transaction, move the expense with the `id` 20 (`Hostel, 2 nights`, 80.00) from trip `6` to trip `2`: change `expenses.trip_id`, lower the `cost` of trip `6` by 80.00 and raise the `cost` of trip `2` by 80.00. Commit, and then show `id` and `cost` of the trips `2` and `6`, sorted by `id`.
   Expected output: two rows: `2` / `390.50` and `6` / `100.00`.
2. Start a transaction, delete all the expenses of trip `5`, and count the expenses of trip `5`. Then roll back, and count again.
   Expected output: `0` before the rollback, and `4` after it.
3. Start a transaction, set the `cost` of trip `1` to `0`, and then try to insert an expense with the amount `-5` (`trip_id` 1, category `food`, any description and date). Roll back, and show the cost of trip `1`.
   Expected output: the `INSERT` fails with an error that starts with `ERROR 3819 (HY000)` and names the constraint `chk_expenses_amount`. After the rollback, the cost is `640.00`.
4. With two sessions, A and B: in A, start a transaction and set the `cost` of trip `1` to `700.00` (no commit). In B, read the cost of trip `1`. In B, run `SET innodb_lock_wait_timeout = 5;` and try to set the cost of trip `1` to `800.00`. In A, commit. In B, read the cost again.
   Expected output: B reads `640.00` first. Its `UPDATE` waits 5 seconds and fails with `ERROR 1205 (HY000)`. After A's commit, B reads `700.00`.

:::solution
```sql
-- 1.
START TRANSACTION;
UPDATE expenses SET trip_id = 2 WHERE id = 20;
UPDATE trips SET cost = cost - 80.00 WHERE id = 6;
UPDATE trips SET cost = cost + 80.00 WHERE id = 2;
COMMIT;
SELECT id, cost FROM trips WHERE id IN (2, 6) ORDER BY id;

-- 2.
START TRANSACTION;
DELETE FROM expenses WHERE trip_id = 5;
SELECT COUNT(*) AS expenses FROM expenses WHERE trip_id = 5;
ROLLBACK;
SELECT COUNT(*) AS expenses FROM expenses WHERE trip_id = 5;

-- 3.
START TRANSACTION;
UPDATE trips SET cost = 0 WHERE id = 1;
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (1, 'food', 'Refund', -5.00, '2024-03-18');
ROLLBACK;
SELECT id, cost FROM trips WHERE id = 1;
```

Exercise 4 needs the two sessions, so the steps are written with the session first:

```text
-- 4.
A: START TRANSACTION;
A: UPDATE trips SET cost = 700.00 WHERE id = 1;
B: SELECT id, cost FROM trips WHERE id = 1;
B: SET innodb_lock_wait_timeout = 5;
B: UPDATE trips SET cost = 800.00 WHERE id = 1;
A: COMMIT;
B: SELECT id, cost FROM trips WHERE id = 1;
```
:::

## 🧾 Recap

- A transaction groups statements that must happen all or nothing. `START TRANSACTION` opens it, `COMMIT` saves it, `ROLLBACK` undoes it. With autocommit on (the default), every statement outside a transaction is saved at once.
- ACID: **A**tomicity (all or nothing), **C**onsistency (the rules always hold), **I**solation (other sessions don't see unfinished work), **D**urability (a committed change survives a crash). InnoDB provides them.
- A failing statement doesn't roll back the earlier ones: your code decides between `COMMIT` and `ROLLBACK`.
- The default level, `REPEATABLE READ`, shows a transaction the same rows until it ends. A changed row is locked until its transaction ends, and the second writer waits. A long wait gives `ERROR 1205`.
- A deadlock (`ERROR 1213`) rolls back one transaction at once. The application retries it. Short transactions and a fixed order of rows make deadlocks rare.
- `SELECT ... FOR UPDATE` reads and locks a row before you change it. `CREATE`, `ALTER` and `DROP` commit implicitly. `SAVEPOINT` marks a point to roll back to.

## ⚠️ Common mistakes

**Forgetting to end a transaction.** A session that ran `START TRANSACTION` and an `UPDATE`, and then nothing, keeps its row locks. Other sessions that need the same rows wait for it, until `ERROR 1205`. End every transaction with `COMMIT` or `ROLLBACK`, also when something fails. Closing the client without `COMMIT` rolls the transaction back.

**Expecting `ROLLBACK` to undo a committed change.** After `COMMIT`, or after an implicit commit, there is nothing to roll back:

```sql
START TRANSACTION;
UPDATE trips SET notes = 'Check the visa' WHERE id = 9;
COMMIT;
ROLLBACK;
SELECT id, notes FROM trips WHERE id = 9;
```

Output:

```text
+----+----------------+
| id | notes          |
+----+----------------+
|  9 | Check the visa |
+----+----------------+
```

The note is saved, and the `ROLLBACK` did nothing. Plan the rollback **before** you commit.

**Thinking that an error cancels the whole transaction.** After the foreign key error in this lesson, the earlier statements were still waiting. Only a deadlock cancels the whole transaction. In your program, catch the error and call `ROLLBACK` yourself.

**A long transaction that waits for a person.** Opening a transaction, and then waiting for the user to click, keeps row locks for minutes, and other users get `ERROR 1205`. Collect the input first, then open the transaction, run the statements and `COMMIT` at once.

## ❓ Quiz

```quiz
- question: "A transaction is committed. Can you undo it with `ROLLBACK`?"
  options: ["Yes, until you close the session", "Yes, but only for `UPDATE` statements", "No, a committed change is saved for good", "Only when autocommit is on"]
  answer: 2
  explanation: "`COMMIT` makes the changes permanent. `ROLLBACK` can undo only the statements since the last `START TRANSACTION`, and only if they are not committed yet."
- question: "Session B has a transaction open and has read a row. Session A then commits a change to that row. What does B see when it reads the row again, with the default `REPEATABLE READ`?"
  options: ["The old value, until its transaction ends", "The new value", "An error", "`NULL`"]
  answer: 0
  explanation: "`REPEATABLE READ` gives a transaction the same view of the data until it ends. B sees the new value only after its own `COMMIT` or `ROLLBACK`."
- question: "A transaction ran two `UPDATE` statements, and then a third statement failed with a foreign key error. What is the state of the transaction?"
  options: ["MySQL has rolled back the two updates", "The two updates are still pending, and your code decides", "The whole transaction is committed", "The session is closed"]
  answer: 1
  explanation: "A failing statement undoes only itself. The earlier statements stay in the open transaction until you call `COMMIT` or `ROLLBACK`."
- question: "MySQL ends a transaction with `ERROR 1213`, a deadlock. What should the application do?"
  options: ["Ignore it, because the data is saved", "Retry only the last statement", "Raise the lock wait timeout", "Retry the whole transaction from its start"]
  answer: 3
  explanation: "InnoDB rolls back the whole transaction of the victim, so the application starts it again from `START TRANSACTION`. A deadlock is normal on a busy server."
- question: "A transaction runs an `UPDATE`, then `CREATE TABLE`, then `ROLLBACK`. What happens to the `UPDATE`?"
  options: ["It is saved, because `CREATE TABLE` committed it", "It is undone by the `ROLLBACK`", "MySQL reports an error at `ROLLBACK`", "It is undone, and the new table is dropped"]
  answer: 0
  explanation: "`CREATE`, `ALTER` and `DROP` commit the open transaction silently. After that, `ROLLBACK` has nothing left to undo."
```
