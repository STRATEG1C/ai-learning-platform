---
title: Transactions & MVCC in PostgreSQL
summary: Use transactions in PostgreSQL, roll back DDL, recover with savepoints, and understand MVCC, isolation levels, row locks and VACUUM.
---

## 🎯 Goal

In lesson 3.09 a transaction made several changes succeed or fail together, and two sessions showed isolation and locks. PostgreSQL keeps those ideas, but it behaves differently in four places: it can roll back table changes, it refuses everything after an error, it gives each session a different view of the data, and it needs a cleaner (`VACUUM`) to remove old row versions.

In this lesson you will learn:

- roll back `CREATE TABLE` and `ALTER TABLE` in PostgreSQL, and recover from an error with a savepoint
- explain MVCC: why an `UPDATE` writes a new version of the row, and why readers don't block writers
- choose an isolation level: `READ COMMITTED`, `REPEATABLE READ` or `SERIALIZABLE`, and retry a failed transaction
- lock rows with `FOR UPDATE`, `NOWAIT` and `SKIP LOCKED`
- explain what `VACUUM` does, and read the dead rows of a table

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-postgres`). Save the file below as `setup-10-08.sql`. It is the travel journal of lesson 10.01, the same tables and rows. The demos change the data, and the Set-up is how you start again.

```sql
-- file: setup-10-08.sql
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
docker exec -i journey-postgres psql -U postgres -d travel_journal -q -v ON_ERROR_STOP=1 < setup-10-08.sql
docker exec -it journey-postgres psql -U postgres -d travel_journal
```

From the section "Two sessions side by side" on, you need **two terminal windows**, each with its own `psql`.

### What you already know

From lesson 3.09: a **transaction** groups statements, and `COMMIT` makes all of them permanent, or `ROLLBACK` undoes all of them. A transaction is **ACID**: atomic (all or nothing), consistent (the rules hold), isolated (sessions don't see each other's unfinished work) and durable (a commit survives a crash). Locks make sessions wait for each other.

In PostgreSQL, you start a transaction with `BEGIN` (the same as `START TRANSACTION`). Without it, every statement is its own transaction and commits at once, as MySQL's autocommit did. `psql` prints the **command tags** `BEGIN`, `UPDATE 1` and `ROLLBACK`, and it changes its prompt while a transaction is open (it shows `*` before the `#`):

```sql
BEGIN;
UPDATE trips SET cost = 700.00 WHERE id = 1;
SELECT cost FROM trips WHERE id = 1;
ROLLBACK;
SELECT cost FROM trips WHERE id = 1;
```

Output:

```text
BEGIN
UPDATE 1
  cost
--------
 700.00
(1 row)
ROLLBACK
  cost
--------
 640.00
(1 row)
```

### Transactional DDL

In lesson 3.09 you saw that MySQL commits at once when you run `CREATE TABLE` or `ALTER TABLE`: the `ROLLBACK` can't undo it. In lesson 3.13 this made a failed migration dangerous: half of it was applied and could not be undone. **PostgreSQL can roll back DDL** (the statements that define tables). A table, a column and even a `DROP TABLE` are changes inside the transaction, like an `UPDATE`:

```sql
BEGIN;
ALTER TABLE trips ADD COLUMN rating INTEGER;
CREATE TABLE wishlist (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  place VARCHAR(100) NOT NULL
);
INSERT INTO wishlist (place) VALUES ('Rome');
DROP TABLE trip_cities;
SELECT to_regclass('wishlist') AS wishlist,
       to_regclass('trip_cities') AS trip_cities;
ROLLBACK;
SELECT to_regclass('wishlist') AS wishlist,
       to_regclass('trip_cities') AS trip_cities,
       (SELECT count(*)
        FROM information_schema.columns
        WHERE table_name = 'trips' AND column_name = 'rating')
         AS rating_columns;
```

Output (the first result is inside the transaction, the second one after `ROLLBACK`):

```text
BEGIN
ALTER TABLE
CREATE TABLE
INSERT 0 1
DROP TABLE
 wishlist | trip_cities
----------+-------------
 wishlist |
(1 row)
ROLLBACK
 wishlist | trip_cities | rating_columns
----------+-------------+----------------
          | trip_cities |              0
(1 row)
```

`to_regclass` gives the name of a table, or `NULL` when it doesn't exist. Inside the transaction `wishlist` existed and `trip_cities` was gone. After the `ROLLBACK`, the new table and the new column are gone, and `trip_cities` is back with its rows. This is why migration tools, such as Alembic (lesson 3.13), run a whole migration inside one transaction on PostgreSQL: if a step fails, nothing is left half-done.

:::note
A few commands can't run in a transaction block, such as `CREATE INDEX CONCURRENTLY` (lesson 10.07) and `VACUUM`. The error message says so.
:::

### An error aborts the transaction

In MySQL (lesson 3.09), when one statement of a transaction failed, the earlier statements stayed, and you could go on. **PostgreSQL is stricter.** After an error, the whole transaction is marked as *aborted*, and every following statement is refused until you end it:

```sql
BEGIN;
UPDATE trips SET cost = 700.00 WHERE id = 1;
UPDATE trips SET nights = 0 WHERE id = 1;
SELECT cost FROM trips WHERE id = 1;
COMMIT;
SELECT cost FROM trips WHERE id = 1;
```

Output:

```text
BEGIN
UPDATE 1
ERROR:  new row for relation "trips" violates check constraint "chk_trips_nights"
DETAIL:  Failing row contains (1, Lisbon in March, 1, 2024-03-14, 0, 700.00, t, null).
ERROR:  current transaction is aborted, commands ignored until end of transaction block
ROLLBACK
  cost
--------
 640.00
(1 row)
```

The second `UPDATE` breaks the `CHECK` of lesson 3.06. The `SELECT` after it is refused with `current transaction is aborted, commands ignored until end of transaction block`. Look at the answer to `COMMIT`: it is `ROLLBACK`. PostgreSQL does not commit an aborted transaction, even if you ask. The first `UPDATE` is undone too, and the cost of trip 1 is `640.00` again.

The reason is safety: a transaction that has failed halfway is in a state that the program did not plan. The program must decide what to do, and the safest default is to undo it all.

### Savepoints

Sometimes you want to **try** something, and go back only that far if it fails. A **savepoint** is a named point inside a transaction. `ROLLBACK TO SAVEPOINT` undoes everything after it, and the transaction is usable again:

```sql
BEGIN;
UPDATE trips SET cost = 350.00 WHERE id = 2;
SAVEPOINT before_notes;
UPDATE trips SET nights = 0 WHERE id = 2;
ROLLBACK TO SAVEPOINT before_notes;
UPDATE trips SET notes = 'Booked' WHERE id = 2;
COMMIT;
SELECT cost, nights, notes FROM trips WHERE id = 2;
```

Output:

```text
BEGIN
UPDATE 1
SAVEPOINT
ERROR:  new row for relation "trips" violates check constraint "chk_trips_nights"
DETAIL:  Failing row contains (2, Kraków city break, 2, 2024-05-02, 0, 350.00, f, null).
ROLLBACK
UPDATE 1
COMMIT
  cost  | nights | notes
--------+--------+--------
 350.00 |      3 | Booked
(1 row)
```

The first and the third `UPDATE` are kept. The failed one was undone by the savepoint, and the transaction went on. (`RELEASE SAVEPOINT name` forgets a savepoint that you don't need any more.) Python libraries use savepoints for "nested" transactions. You use them yourself when a part of a bigger job is allowed to fail.

### MVCC: many versions of a row

How can PostgreSQL show two sessions different data at the same time, without making them wait? With **MVCC**, *multi-version concurrency control*. The idea is simple: **an `UPDATE` does not change a row. It writes a new version of the row, and the old version stays** where it was. Each version is marked with the id of the transaction that created it (`xmin`). A session looks at the versions and takes the ones that were committed when its own view began. A session that started earlier still sees the old version, a newer one sees the new version.

You can see the versions. `ctid` is the physical place of a row version (page number, position in the page), and `xmin` is the id of the transaction that wrote it:

```sql
SELECT ctid, xmin, id, cost FROM trips WHERE id = 1;
UPDATE trips SET cost = 650.00 WHERE id = 1;
SELECT ctid, xmin, id, cost FROM trips WHERE id = 1;
```

Output (the `xmin` numbers are examples; the new `ctid` depends on the table):

```text
 ctid  | xmin | id |  cost
-------+------+----+--------
 (0,1) | 1217 |  1 | 640.00
(1 row)
UPDATE 1
  ctid  | xmin | id |  cost
--------+------+----+--------
 (0,15) | 1225 |  1 | 650.00
(1 row)
```

After the update, the row has a **new place** and a new `xmin`. The old version is still in the table, invisible to new queries, until it is no longer needed. This is the heart of PostgreSQL's design, and it gives two big benefits:

- **Readers don't block writers, and writers don't block readers.** A `SELECT` reads the versions it is allowed to see and takes no lock that stops an `UPDATE`. Reports can run while the application writes.
- **A `ROLLBACK` is cheap.** The new versions of an aborted transaction are simply never visible. (This is why it was so quick in the transactional DDL example.)

The price is the old versions: they take space until a cleaner removes them. That is `VACUUM`, at the end of this lesson.

### Two sessions side by side

To see MVCC at work, open **two terminal windows** and run the client in each, as in lesson 3.09:

```bash
docker exec -it journey-postgres psql -U postgres -d travel_journal
```

Call them **session A** and **session B**. In every demo below, run the steps in the order of their numbers, in the session that each step names. The state of the data carries over from one demo to the next, so do them in order. Start from the Set-up if you get lost.

#### Readers and writers

Session A changes the cost of trip `6` but does not commit.

**1. Session A:** change a row inside a transaction.

```sql
BEGIN;
UPDATE trips SET cost = 700.00 WHERE id = 6;
```

**2. Session B:** read the row. The answer comes at once, with the old version.

```sql
SELECT id, cost FROM trips WHERE id = 6;
```

Output:

```text
 id |  cost
----+--------
  6 | 180.00
(1 row)
```

**3. Session B:** change a **different** row. This works at once too.

```sql
UPDATE trips SET notes = 'Snow' WHERE id = 7;
```

Output:

```text
UPDATE 1
```

**4. Session B** (this waits): change the **same** row as A. Two writers on one row must go one after the other, so B waits for A. Nothing is printed until A ends.

```sql
UPDATE trips SET nights = 3 WHERE id = 6;
```

**5. Session A:** commit, which releases the lock.

```sql
COMMIT;
```

Output of step 4 (it shows in session B now):

```text
UPDATE 1
```

This is the row lock of lesson 3.09: it works the same way in PostgreSQL, and a waiting statement continues when the other transaction commits or rolls back. Keep transactions short.

#### READ COMMITTED: the default

PostgreSQL's default **isolation level** is `READ COMMITTED`: **each statement** sees the data that was committed when the statement started. In MySQL the default was `REPEATABLE READ` (lesson 3.09), where a whole transaction kept one view. Here, two reads in the same transaction can differ:

**1. Session B:** start a transaction and read the row.

```sql
BEGIN;
SHOW transaction_isolation;
SELECT cost FROM trips WHERE id = 6;
```

Output:

```text
BEGIN
 transaction_isolation
-----------------------
 read committed
(1 row)
  cost
--------
 700.00
(1 row)
```

**2. Session A:** change the row (no `BEGIN`, so it commits at once).

```sql
UPDATE trips SET cost = 750.00 WHERE id = 6;
```

Output:

```text
UPDATE 1
```

**3. Session B:** read again, in the same transaction.

```sql
SELECT cost FROM trips WHERE id = 6;
```

Output:

```text
  cost
--------
 750.00
(1 row)
```

B sees `750.00`: its second `SELECT` is a new statement and takes a new view. (A *non-repeatable read*: the same query gave two answers in one transaction.) For many programs this is fine, and it is the reason PostgreSQL never makes a reader wait. But a report that reads several tables in one transaction may get a mix of old and new data.

**4. Session B:** end the transaction.

```sql
COMMIT;
```

#### REPEATABLE READ

For one view of the data during the whole transaction, ask for the next level. You choose it when you start the transaction:

**1. Session B:** start a `REPEATABLE READ` transaction and read the row.

```sql
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT cost FROM trips WHERE id = 6;
```

Output:

```text
BEGIN
  cost
--------
 750.00
(1 row)
```

**2. Session A:** change the row again.

```sql
UPDATE trips SET cost = 800.00 WHERE id = 6;
```

**3. Session B:** read again. The view is the one from the first read.

```sql
SELECT cost FROM trips WHERE id = 6;
```

Output:

```text
  cost
--------
 750.00
(1 row)
```

B still sees `750.00`: the transaction works on a **snapshot**, a view fixed at its first query, and A's commit is not part of it. What if B now tries to change the row that A changed after the snapshot? B would overwrite a version that it has never seen:

**4. Session B:** change the same row.

```sql
UPDATE trips SET notes = 'Windy' WHERE id = 6;
```

You'll see an error like this:

```text
ERROR:  could not serialize access due to concurrent update
```

PostgreSQL refuses and aborts B's transaction. This is not a bug, but a rule of the level: the application must **start the transaction again** and try once more.

**5. Session B:** end the failed transaction, and read the row with a new one.

```sql
ROLLBACK;
SELECT cost FROM trips WHERE id = 6;
```

Output:

```text
ROLLBACK
  cost
--------
 800.00
(1 row)
```

#### SERIALIZABLE and the retry

The third level, `SERIALIZABLE`, goes one step further: the result must be the same as if the transactions had run **one after the other**, in some order. It protects from the bugs that the other levels allow. Here is one. A trip has a rule that **the expenses must not add up to more than 200**. Trip `6` has expenses of 60, 80 and 40, so the total is 180, and there is room for 15 more. Two users add an expense of 15 at the same moment. Each one checks the total first, and with the default level:

**1. Session A:** read the total.

```sql
BEGIN;
SELECT sum(amount) AS total FROM expenses WHERE trip_id = 6;
```

Output:

```text
BEGIN
 total
--------
 180.00
(1 row)
```

**2. Session B:** read the total. It is `180.00` too.

```sql
BEGIN;
SELECT sum(amount) AS total FROM expenses WHERE trip_id = 6;
```

Output:

```text
BEGIN
 total
--------
 180.00
(1 row)
```

**3. Session A:** 180 + 15 is below 200, so add the expense, and commit.

```sql
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (6, 'food', 'Dinner', 15.00, '2025-01-10');
COMMIT;
```

**4. Session B:** B still thinks the total is 180, so it adds an expense, and commits.

```sql
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (6, 'food', 'Lunch', 15.00, '2025-01-10');
COMMIT;
```

Check the result:

```sql
SELECT sum(amount) AS total FROM expenses WHERE trip_id = 6;
```

Output:

```text
 total
--------
 210.00
(1 row)
```

The total is `210.00`, over the limit, and no error was raised: each transaction was correct on its own, and they never touched the same row. This is called **write skew**. Remove the two new expenses, and try again with `SERIALIZABLE`:

```sql
DELETE FROM expenses
WHERE trip_id = 6 AND description IN ('Dinner', 'Lunch');
```

Output:

```text
DELETE 2
```

**1. Session A:** start a `SERIALIZABLE` transaction and read the total.

```sql
BEGIN ISOLATION LEVEL SERIALIZABLE;
SELECT sum(amount) AS total FROM expenses WHERE trip_id = 6;
```

Output:

```text
BEGIN
 total
--------
 180.00
(1 row)
```

**2. Session B:** the same.

```sql
BEGIN ISOLATION LEVEL SERIALIZABLE;
SELECT sum(amount) AS total FROM expenses WHERE trip_id = 6;
```

Output:

```text
BEGIN
 total
--------
 180.00
(1 row)
```

**3. Session A:** add the expense, and commit.

```sql
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (6, 'food', 'Dinner', 15.00, '2025-01-10');
COMMIT;
```

**4. Session B:** add the other expense, and commit.

```sql
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (6, 'food', 'Lunch', 15.00, '2025-01-10');
COMMIT;
```

You'll see an error like this:

```text
ERROR:  could not serialize access due to read/write dependencies among transactions
DETAIL:  Reason code: Canceled on identification as a pivot, during write.
HINT:  The transaction might succeed if retried.
ROLLBACK
```

PostgreSQL watched what each transaction read and wrote, saw that B's decision depended on data that A changed, and stopped B, here at the `INSERT` (it can also happen at `COMMIT`). The transaction of B is aborted, so the `COMMIT` that follows answers `ROLLBACK`: nothing of B was saved. The `HINT` says what to do: **retry the whole transaction**. This is the contract of `SERIALIZABLE` (and of `REPEATABLE READ` errors): the database is allowed to refuse, and the program must run the transaction again from `BEGIN`, a few times at most. On the second try, B sees the new total:

**5. Session B:** the retry.

```sql
BEGIN ISOLATION LEVEL SERIALIZABLE;
SELECT sum(amount) AS total FROM expenses WHERE trip_id = 6;
ROLLBACK;
```

Output:

```text
BEGIN
 total
--------
 195.00
(1 row)
ROLLBACK
```

The total is `195.00`, so B's program sees that there is no room for 15 more, and does not insert. (Lesson 10.11 shows a retry loop in Python.)

:::tip
Which level? Use the default `READ COMMITTED` for most code. Use `REPEATABLE READ` for a report that must see one consistent view. Use `SERIALIZABLE` when correctness depends on data that other transactions can change, and you can retry. The next section shows a simpler fix for the same bug: a lock.
:::

### Row locks

You know row locks from lesson 3.09: an `UPDATE` or `DELETE` locks the rows it changes until `COMMIT`, and `SELECT ... FOR UPDATE` locks rows that you only read, because you plan to change them. PostgreSQL adds two options for a locked row. `NOWAIT` fails at once instead of waiting. `SKIP LOCKED` ignores the locked rows, and takes the next ones. The second one is a classic way to build a **job queue**: many workers take one job each, and none waits for another. Make a small queue:

```sql
CREATE TABLE jobs (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  task TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
);

INSERT INTO jobs (task)
VALUES ('send receipt'), ('resize photo'), ('export report');
```

Output:

```text
CREATE TABLE
INSERT 0 3
```

**1. Session A:** take the first pending job, and lock it.

```sql
BEGIN;
SELECT id, task
FROM jobs
WHERE status = 'pending'
ORDER BY id
LIMIT 1
FOR UPDATE;
```

Output:

```text
BEGIN
 id |     task
----+--------------
  1 | send receipt
(1 row)
```

**2. Session B:** take a job too, and skip the locked ones. B gets the next job, and does not wait.

```sql
BEGIN;
SELECT id, task
FROM jobs
WHERE status = 'pending'
ORDER BY id
LIMIT 1
FOR UPDATE SKIP LOCKED;
```

Output:

```text
BEGIN
 id |     task
----+--------------
  2 | resize photo
(1 row)
```

**3. Session B:** ask for the job of A with `NOWAIT`.

```sql
SELECT id, task FROM jobs WHERE id = 1 FOR UPDATE NOWAIT;
```

You'll see an error like this:

```text
ERROR:  could not obtain lock on row in relation "jobs"
```

**4. Session A:** the job is done.

```sql
UPDATE jobs SET status = 'done' WHERE id = 1;
COMMIT;
```

**5. Session B:** the error aborted B's transaction (as in the section about errors), so B can only roll back.

```sql
UPDATE jobs SET status = 'done' WHERE id = 2;
ROLLBACK;
```

Output:

```text
ERROR:  current transaction is aborted, commands ignored until end of transaction block
ROLLBACK
```

B's `UPDATE` was refused, and the lock on job `2` is released by the `ROLLBACK`. A real worker would use `SKIP LOCKED` (no error) and then update the job it got, in the same transaction.

### Putting it together: a lock against write skew

Now the bug of the expenses again, fixed with a lock instead of `SERIALIZABLE`. The idea is to lock the **parent row**, the trip, before reading the total. A second user who wants to add an expense to the same trip must wait for the first one to finish, and then sees the new total. First, remove the expense of the last demo, so trip `6` is at `180.00` again:

```sql
DELETE FROM expenses
WHERE trip_id = 6 AND description IN ('Dinner', 'Lunch');
```

Output:

```text
DELETE 1
```

**1. Session A:** lock trip `6`, and add an expense of 15.

```sql
BEGIN;
SELECT id FROM trips WHERE id = 6 FOR UPDATE;
SELECT sum(amount) AS total FROM expenses WHERE trip_id = 6;
```

Output:

```text
BEGIN
 id
----
  6
(1 row)
 total
--------
 180.00
(1 row)
```

**2. Session B** (this waits): the same lock. B waits for A.

```sql
BEGIN;
SELECT id FROM trips WHERE id = 6 FOR UPDATE;
```

**3. Session A:** add the expense (180 + 15 is allowed), and commit.

```sql
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (6, 'food', 'Lunch', 15.00, '2025-01-10');
COMMIT;
```

Output of step 2 (it shows in session B now):

```text
BEGIN
 id
----
  6
(1 row)
```

**4. Session B:** now B reads the total. It includes the expense of A.

```sql
SELECT sum(amount) AS total FROM expenses WHERE trip_id = 6;
ROLLBACK;
```

Output:

```text
 total
--------
 195.00
(1 row)
ROLLBACK
```

B sees `195.00` and does not add the expense. This is less work than a retry loop, and the same data is protected. Its limit: every program that adds expenses must follow the same rule, and take the same lock.

### VACUUM: cleaning up the old versions

Every `UPDATE` and `DELETE` leaves an old row version behind: a **dead tuple** (a *tuple* is a row version). Dead tuples take space, and scans must read them. **Vacuuming** finds the dead tuples that no transaction can see any more, and marks their space as free for new rows. PostgreSQL does it for you: a background process, **autovacuum**, watches every table and cleans the ones that changed a lot. (It also runs `ANALYZE`, lesson 10.07, and keeps the map that makes index-only scans possible.)

```sql
SHOW autovacuum;
```

Output:

```text
 autovacuum
------------
 on
(1 row)
```

You can see the dead tuples of a table in the view `pg_stat_user_tables`. All these updates of the `trips` table left some:

```sql
SELECT relname, n_live_tup, n_dead_tup
FROM pg_stat_user_tables
WHERE relname = 'trips';
```

Output (the numbers are examples; the counters update with a small delay):

```text
 relname | n_live_tup | n_dead_tup
---------+------------+------------
 trips   |         10 |         10
(1 row)
```

The table has 10 live rows, and a number of dead ones: the old versions that the updates above left behind. Ten rows are far too few for autovacuum to start. Run the cleaner yourself, and look again:

```sql
VACUUM trips;
SELECT relname, n_live_tup, n_dead_tup
FROM pg_stat_user_tables
WHERE relname = 'trips';
```

Output (the numbers are examples):

```text
VACUUM
 relname | n_live_tup | n_dead_tup
---------+------------+------------
 trips   |         10 |          0
(1 row)
```

The dead rows are gone. `VACUUM ANALYZE trips;` also refreshes the statistics. `VACUUM` does not return the space to the operating system: the free space is reused by the table itself, and normal vacuum does not block reads or writes. (`VACUUM FULL` rewrites the whole table and does return space, but it locks the table while it works. Use it rarely.)

One thing can stop the cleaner: **a transaction that stays open for a long time**. Its snapshot may still need the old versions, so vacuum can't remove them, and the table grows. This is another reason to keep transactions short, and never to leave one open while a program waits for a user or a slow service. (A connection pool, lesson 10.11, makes sure that connections are returned with their transactions ended.)

## 🛠 Try it

Start from the Set-up of this lesson (`setup-10-08.sql`). Exercises 3 and 4 need two sessions. Every exercise is independent.

1. In one transaction, create a table `notes` with one column `body TEXT`, insert a row, and check with `to_regclass('notes')` that the table exists. Then roll back, and check again.
   Expected output: `notes` in the first check, an empty cell (`NULL`) in the second.
2. In one transaction, set the cost of trip `1` to `1.00`, make a savepoint, set the `nights` of trip `1` to `0` (this fails), go back to the savepoint, set the cost of trip `2` to `2.00`, and commit. Show the costs of trips `1` and `2`.
   Expected output: trip `1` has `1.00`, trip `2` has `2.00`.
3. Session B starts a `REPEATABLE READ` transaction and reads the cost of trip `3`. Session A then sets the cost of trip `3` to `100.00` (in autocommit). Session B reads again, then ends its transaction and reads once more.
   Expected output: B reads `2480.00`, then `2480.00` again, and `100.00` after its transaction ended.
4. Make a table `jobs` as in this lesson. Session A takes a job with `FOR UPDATE SKIP LOCKED` (without `COMMIT`). Session B does the same.
   Expected output: A gets job `1`, B gets job `2`.

:::solution
```sql
-- 1.
BEGIN;
CREATE TABLE notes (body TEXT);
INSERT INTO notes VALUES ('Visit Sintra');
SELECT to_regclass('notes') AS notes;
ROLLBACK;
SELECT to_regclass('notes') AS notes;

-- 2.
BEGIN;
UPDATE trips SET cost = 1.00 WHERE id = 1;
SAVEPOINT s1;
UPDATE trips SET nights = 0 WHERE id = 1;
ROLLBACK TO SAVEPOINT s1;
UPDATE trips SET cost = 2.00 WHERE id = 2;
COMMIT;
SELECT id, cost FROM trips WHERE id IN (1, 2) ORDER BY id;

-- 3. (two sessions, in this order)
-- Session B:
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT cost FROM trips WHERE id = 3;
-- Session A:
UPDATE trips SET cost = 100.00 WHERE id = 3;
-- Session B:
SELECT cost FROM trips WHERE id = 3;
COMMIT;
SELECT cost FROM trips WHERE id = 3;

-- 4. (two sessions, in this order)
CREATE TABLE jobs (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  task TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
);
INSERT INTO jobs (task)
VALUES ('send receipt'), ('resize photo'), ('export report');
-- Session A:
BEGIN;
SELECT id, task FROM jobs WHERE status = 'pending'
ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED;
-- Session B:
BEGIN;
SELECT id, task FROM jobs WHERE status = 'pending'
ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED;
```
:::

## 🧾 Recap

- `BEGIN` starts a transaction, `COMMIT` and `ROLLBACK` end it. In PostgreSQL even DDL (`CREATE`, `ALTER`, `DROP TABLE`) can be rolled back, so a migration is all or nothing.
- After an error, a transaction is aborted: every statement is refused until `ROLLBACK`, and `COMMIT` only rolls back. `SAVEPOINT` and `ROLLBACK TO SAVEPOINT` undo a part and let the transaction go on.
- MVCC: an `UPDATE` writes a new version of the row and keeps the old one for sessions that still need it. Readers and writers don't block each other, but two writers on one row wait.
- The default `READ COMMITTED` gives each statement a new view. `REPEATABLE READ` keeps one snapshot, and `SERIALIZABLE` also stops anomalies such as write skew. Both can fail with a serialization error, and then the program retries the whole transaction.
- `SELECT ... FOR UPDATE` locks rows. `NOWAIT` fails at once, and `SKIP LOCKED` skips the locked rows, which makes a job queue.
- Old row versions (dead tuples) pile up. Autovacuum cleans them; `VACUUM` does it by hand; `pg_stat_user_tables` shows `n_dead_tup`. Long-open transactions stop the cleaning.

## ⚠️ Common mistakes

**Running `VACUUM` inside a transaction block.** It can't:

```sql
BEGIN;
VACUUM trips;
ROLLBACK;
```

You'll see an error like this:

```text
BEGIN
ERROR:  VACUUM cannot run inside a transaction block
ROLLBACK
```

Run `VACUUM` on its own, outside `BEGIN`.

**Choosing the isolation level too late.** The level is fixed by the first query of the transaction:

```sql
BEGIN;
SELECT count(*) FROM trips;
SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;
ROLLBACK;
```

You'll see an error like this:

```text
BEGIN
 count
-------
    10
(1 row)
ERROR:  SET TRANSACTION ISOLATION LEVEL must be called before any query
ROLLBACK
```

Write it in the first line: `BEGIN ISOLATION LEVEL SERIALIZABLE;`, or run `SET TRANSACTION ...` right after `BEGIN`.

**Rolling back to a savepoint that was released.** `RELEASE SAVEPOINT` forgets the name, and the savepoint can't be used any more:

```sql
BEGIN;
SAVEPOINT step_one;
RELEASE SAVEPOINT step_one;
ROLLBACK TO SAVEPOINT step_one;
ROLLBACK;
```

You'll see an error like this:

```text
BEGIN
SAVEPOINT
RELEASE
ERROR:  savepoint "step_one" does not exist
ROLLBACK
```

Release a savepoint only when you are sure that you don't need to go back to it.

## ❓ Quiz

```quiz
- question: "A transaction runs `UPDATE`, then a statement that fails, and then a `SELECT`. What does PostgreSQL do with the `SELECT`?"
  options: ["It runs, and shows the data after the first `UPDATE`", "It is refused: the transaction is aborted until `ROLLBACK`", "It runs, and shows the old data", "It waits until the program fixes the error"]
  answer: 1
  explanation: "After an error, every statement fails with \"current transaction is aborted\" until the transaction ends. A savepoint is the way to recover inside it."
- question: "What does an `UPDATE` do in PostgreSQL, according to MVCC?"
  options: ["It writes a new version of the row and keeps the old one for a while", "It overwrites the row in place", "It locks the table for readers", "It copies the whole table"]
  answer: 0
  explanation: "The old version stays until no transaction needs it, so readers see a consistent view without waiting. `VACUUM` removes the old versions later."
- question: "Session B (`READ COMMITTED`) runs `BEGIN` and a `SELECT`. Then A commits a change. What does a second `SELECT` in B return?"
  options: ["The old value, as in the first `SELECT`", "An error about a serialization failure", "Nothing, because B waits for A", "The new value, committed by A"]
  answer: 3
  explanation: "Each statement in `READ COMMITTED` takes a new view of the committed data. Use `REPEATABLE READ` for one view in the whole transaction."
- question: "A `SERIALIZABLE` transaction fails with \"could not serialize access\". What should the program do?"
  options: ["Ignore it, and commit", "Switch the database to autocommit", "Run the whole transaction again from `BEGIN`", "Run `VACUUM`"]
  answer: 2
  explanation: "The database refuses a transaction that could break the one-after-the-other order. A new try, with a new snapshot, usually works."
- question: "Which clause lets many workers take different jobs from one table without waiting for each other?"
  options: ["`FOR UPDATE NOWAIT`", "`FOR UPDATE SKIP LOCKED`", "`LOCK TABLE jobs`", "the `SERIALIZABLE` level"]
  answer: 1
  explanation: "`SKIP LOCKED` ignores rows that another transaction has locked, so each worker gets a different row. `NOWAIT` makes the statement fail instead."
```
