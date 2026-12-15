---
title: Your own types & constraints
summary: Define enums and domains, add generated columns, store dates as ranges, and forbid overlapping trips with an exclusion constraint.
---

## 🎯 Goal

A column type and a `CHECK` (lesson 3.06) already protect your data. PostgreSQL lets you go further: you can give a rule a name and reuse it, compute a column from other columns, and even say "no two trips may overlap", and the database enforces it for every program that writes to it.

In this lesson you will learn:

- define an enum type and decide between an enum, a `CHECK` and a lookup table
- create a domain, a type with a built-in rule
- add generated columns, stored and virtual
- store a period as a range value, and test it with `@>` and `&&`
- forbid overlaps with an exclusion constraint, and enable an extension

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-postgres`). Save the file below as `setup-10-06.sql`. It is the travel journal of lesson 10.01, the same tables and rows. This lesson changes the tables step by step, so the Set-up is also how you start again.

```sql
-- file: setup-10-06.sql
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
docker exec -i journey-postgres psql -U postgres -d travel_journal -q -v ON_ERROR_STOP=1 < setup-10-06.sql
docker exec -it journey-postgres psql -U postgres -d travel_journal
```

### Enums

In lesson 3.06 the category of an expense is a `VARCHAR` with a `CHECK (category IN (...))`. PostgreSQL has another way: an **enum** is a type with a fixed list of allowed values, which you create once:

```sql
CREATE TYPE expense_category AS ENUM
  ('transport', 'lodging', 'food', 'activities', 'other');
```

Output:

```text
CREATE TYPE
```

Now change the column to use it. The old `CHECK` is not needed any more, and `USING` tells PostgreSQL how to convert the existing values. This is a change of the schema, like the ones a migration makes (lesson 3.13):

```sql
ALTER TABLE expenses DROP CONSTRAINT chk_expenses_category;
ALTER TABLE expenses
  ALTER COLUMN category TYPE expense_category
  USING category::expense_category;
```

Output:

```text
ALTER TABLE
ALTER TABLE
```

The column works as before: `WHERE category = 'food'` still compares with a text literal. A value that is not in the list is refused:

```sql
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (1, 'souvenirs', 'Tiles', 25.00, '2024-03-17');
```

You'll see an error like this:

```text
ERROR:  invalid input value for enum expense_category: "souvenirs"
LINE 2: VALUES (1, 'souvenirs', 'Tiles', 25.00, '2024-03-17');
                   ^
```

An enum has an **order**: the order of the list, not the alphabet. Sorting and comparing follow the list. Here is the same query sorted by the enum, and then by the text of the values:

```sql
SELECT category, count(*) AS expenses
FROM expenses
GROUP BY category
ORDER BY category;
```

Output:

```text
  category  | expenses
------------+----------
 transport  |        9
 lodging    |        9
 food       |        8
 activities |        5
(4 rows)
```

```sql
SELECT category, count(*) AS expenses
FROM expenses
GROUP BY category
ORDER BY category::text;
```

Output:

```text
  category  | expenses
------------+----------
 activities |        5
 food       |        8
 lodging    |        9
 transport  |        9
(4 rows)
```

The first order is the natural one of the data (travel first, then where you sleep, then food), and you chose it. It also means that `'food' < 'activities'` is true for this type.

**Adding a value** is easy. `BEFORE` or `AFTER` sets where it goes in the order (the default is at the end):

```sql
ALTER TYPE expense_category ADD VALUE 'souvenirs' BEFORE 'other';
SELECT enum_range(NULL::expense_category) AS categories;
```

Output:

```text
ALTER TYPE
                     categories
-----------------------------------------------------
 {transport,lodging,food,activities,souvenirs,other}
(1 row)
```

`enum_range` lists the values in order. Now the insert from before works. (In a transaction block you can't use a new value before the `COMMIT` of that transaction. Here each statement commits by itself.)

```sql
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (1, 'souvenirs', 'Tiles', 25.00, '2024-03-17')
RETURNING category, description;
```

Output:

```text
 category  | description
-----------+-------------
 souvenirs | Tiles
(1 row)
INSERT 0 1
```

**Removing a value** is the hard part. PostgreSQL has no `DROP VALUE` (you can rename a value with `ALTER TYPE ... RENAME VALUE`). To remove one, you create a new type, change the columns with `ALTER COLUMN ... TYPE ... USING`, and drop the old type: a migration, as in lesson 3.13.

So, which one?

- An **enum**: a short list that rarely changes and has a natural order (statuses, sizes, categories). It is compact and readable.
- A **`CHECK` with a list**: the simplest. Good for a list that you edit by changing a constraint, and for two or three values.
- A **lookup table**, a small table of the allowed values with a foreign key to it (lessons 3.06 and 3.10): when the list changes often, comes from the users, or each value has data of its own (a label, a colour, an icon). Adding a value is an `INSERT`, and removing one is a `DELETE`.

:::note
MySQL has an `ENUM` column type as well, defined inside the column. In PostgreSQL an enum is a separate type, so many tables can share it.
:::

### Domains

Sometimes the same rule belongs to many columns: "a positive amount of money", "a two-letter country code". A **domain** is a base type with a rule (and a name), that you create once and use as a column type:

```sql
CREATE DOMAIN positive_money AS NUMERIC(8, 2)
  CHECK (VALUE > 0);

CREATE DOMAIN country_code AS CHAR(2)
  CHECK (VALUE ~ '^[A-Z]{2}$');
```

Output:

```text
CREATE DOMAIN
CREATE DOMAIN
```

In the `CHECK` of a domain, `VALUE` stands for the value that is being checked. The operator `~` tests a **regular expression** (a pattern for text): `^[A-Z]{2}$` means "exactly two capital letters". Use the domains in a new table, a wishlist of places:

```sql
CREATE TABLE wishlist (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  place VARCHAR(100) NOT NULL,
  country country_code NOT NULL,
  budget positive_money
);

INSERT INTO wishlist (place, country, budget)
VALUES ('Oslo', 'NO', 900.00);
```

Output:

```text
CREATE TABLE
INSERT 0 1
```

A value that breaks the rule of the domain is refused, with the name of the domain:

```sql
INSERT INTO wishlist (place, country, budget)
VALUES ('Rome', 'IT', -50.00);
```

You'll see an error like this:

```text
ERROR:  value for domain positive_money violates check constraint "positive_money_check"
```

A value `'it'` in lower case fails the same way, with `country_code_check`. The gain over a `CHECK` on each column: the rule is written **once**, the column definitions are short, and you can change the rule in one place with `ALTER DOMAIN`. Use a domain for a rule that appears in more than one table, and a plain `CHECK` for a rule of one column.

### Generated columns

A **generated column** is computed from the other columns of the same row, and the database keeps it correct. You can read it, but you can't write it. There are two kinds:

- **`VIRTUAL`**: computed **when you read** it. It takes no space. This is the **default** in PostgreSQL 18. (Before version 18 it did not exist.)
- **`STORED`**: computed **when the row is written**, and saved on disk like a normal column. This was the only kind before 18.

Add one of each to `trips`: the cost per night, and the title in lower case, for searching:

```sql
ALTER TABLE trips
  ADD COLUMN cost_per_night NUMERIC(8, 2)
    GENERATED ALWAYS AS (cost / nights) VIRTUAL;

ALTER TABLE trips
  ADD COLUMN title_search TEXT
    GENERATED ALWAYS AS (lower(title)) STORED;

SELECT title, cost, nights, cost_per_night
FROM trips
ORDER BY id
LIMIT 4;
```

Output:

```text
ALTER TABLE
ALTER TABLE
       title       |  cost   | nights | cost_per_night
-------------------+---------+--------+----------------
 Lisbon in March   |  640.00 |      5 |         128.00
 Kraków city break |  310.50 |      3 |         103.50
 São Paulo and Rio | 2480.00 |     10 |         248.00
 Lisbon and Porto  |  520.75 |      4 |         130.19
(4 rows)
```

The column was computed for the old rows too, and it is `NULL` where the cost is `NULL`. The word `VIRTUAL` can be left out, since it is the default. This query asks PostgreSQL which kind each generated column is (`attgenerated` is `v` for virtual and `s` for stored; you don't need to remember this catalog):

```sql
SELECT attname AS column_name,
       CASE attgenerated WHEN 'v' THEN 'virtual'
                         WHEN 's' THEN 'stored' END AS kind
FROM pg_attribute
WHERE attrelid = 'trips'::regclass AND attgenerated <> ''
ORDER BY attnum;
```

Output:

```text
  column_name   |  kind
----------------+---------
 cost_per_night | virtual
 title_search   | stored
(2 rows)
```

You can't write to a generated column. The database says so, and it names the column:

```sql
UPDATE trips SET cost_per_night = 50 WHERE id = 1;
```

You'll see an error like this:

```text
ERROR:  column "cost_per_night" can only be updated to DEFAULT
DETAIL:  Column "cost_per_night" is a generated column.
```

An `INSERT` with a value for it fails in the same way (`cannot insert a non-DEFAULT value`). Only `DEFAULT` is allowed.

Which one to choose? A virtual column costs no space and is always up to date, but it is calculated on every read. A stored column is read quickly, and can be used in an index (lesson 10.07), which a virtual column can't yet in PostgreSQL 18. So: `VIRTUAL` for cheap calculations, `STORED` when you search or sort by it a lot. The limits for both:

- the expression can use only the **same row**: no other tables, no subqueries
- it can use only **immutable** functions (the same input always gives the same output): `lower()` and `+` yes, `now()` no
- it can't use another generated column
- a virtual column can use only built-in types and functions, not your own (an enum, a domain)

The stored column makes a case-insensitive search simple:

```sql
SELECT title
FROM trips
WHERE title_search LIKE '%lisbon%'
ORDER BY id;
```

Output:

```text
      title
------------------
 Lisbon in March
 Lisbon and Porto
(2 rows)
```

:::note
MySQL 8 has generated columns too, and `VIRTUAL` is also its default.
:::

### Range types

A trip is a period: it begins on a date and ends on a date. Two columns (`start_date` and a length) are not easy to compare. PostgreSQL has **range types**, and `daterange` is a period of dates in one value. You write it as text:

```text
[2024-03-14,2024-03-19)
```

The bracket on each side says whether that end is **included** (`[` and `]`) or **excluded** (`(` and `)`). Here the first day is included and the last one is not: the trip has 5 nights, from March 14 to March 19, and the 19th is the day the traveller leaves. This `[)` form (**half-open**) is the usual choice. A trip that ends on the 19th and the next one that starts on the 19th don't overlap, and the length is simply `upper - lower`.

```sql
SELECT '[2024-03-14,2024-03-19)'::daterange AS trip,
       lower('[2024-03-14,2024-03-19)'::daterange) AS first_day,
       upper('[2024-03-14,2024-03-19)'::daterange) AS end_day,
       upper('[2024-03-14,2024-03-19)'::daterange)
         - lower('[2024-03-14,2024-03-19)'::daterange) AS nights;
```

Output:

```text
          trip           | first_day  |  end_day   | nights
-------------------------+------------+------------+--------
 [2024-03-14,2024-03-19) | 2024-03-14 | 2024-03-19 |      5
(1 row)
```

`lower()` and `upper()` give the two ends. For dates, PostgreSQL always keeps the `[)` form: if you write `'[2024-03-14,2024-03-18]'`, it is stored as `[2024-03-14,2024-03-19)`.

The two operators you need:

- `range @> value`: does the range **contain** the value (or another range)?
- `range && range`: do the two ranges **overlap**, which means that they share at least one day?

```sql
SELECT '[2024-03-14,2024-03-19)'::daterange @> DATE '2024-03-18'
         AS contains_18th,
       '[2024-03-14,2024-03-19)'::daterange @> DATE '2024-03-19'
         AS contains_19th,
       '[2024-03-14,2024-03-19)'::daterange
         && '[2024-03-19,2024-03-25)'::daterange AS next_trip,
       '[2024-03-14,2024-03-19)'::daterange
         && '[2024-03-18,2024-03-25)'::daterange AS overlapping_trip;
```

Output:

```text
 contains_18th | contains_19th | next_trip | overlapping_trip
---------------+---------------+-----------+------------------
 t             | f             | f         | t
(1 row)
```

To use ranges on `trips`, make the period a generated column. It is stored, because we want to use it in a constraint (the next section). `daterange(a, b)` builds a range, with `[)` by default:

```sql
ALTER TABLE trips
  ADD COLUMN dates daterange
    GENERATED ALWAYS AS (daterange(start_date, start_date + nights))
    STORED;

SELECT title, dates
FROM trips
ORDER BY id
LIMIT 4;
```

Output:

```text
ALTER TABLE
       title       |          dates
-------------------+-------------------------
 Lisbon in March   | [2024-03-14,2024-03-19)
 Kraków city break | [2024-05-02,2024-05-05)
 São Paulo and Rio | [2024-07-20,2024-07-30)
 Lisbon and Porto  | [2024-09-05,2024-09-09)
(4 rows)
```

Which trip was on March 15, and which trips overlap the first two months of 2025?

```sql
SELECT title, dates
FROM trips
WHERE dates @> DATE '2024-03-15';
```

Output:

```text
      title      |          dates
-----------------+-------------------------
 Lisbon in March | [2024-03-14,2024-03-19)
(1 row)
```

```sql
SELECT title, dates
FROM trips
WHERE dates && '[2025-01-01,2025-03-01)'
ORDER BY id;
```

Output:

```text
       title       |          dates
-------------------+-------------------------
 Kraków in winter  | [2025-01-09,2025-01-11)
 Reykjavik getaway | [2025-02-21,2025-02-25)
(2 rows)
```

PostgreSQL also has `int4range`, `numrange`, `tsrange` (timestamps) and `tstzrange` (timestamps with a time zone). They work in the same way.

### Exclusion constraints

A `UNIQUE` constraint says "no two rows have the **same** value". An **exclusion constraint** is the general form: "no two rows have values that **relate in this way**". With `&&` it says "no two ranges overlap". You can't plan two trips for the same days:

```sql
ALTER TABLE trips
  ADD CONSTRAINT no_trip_overlap
  EXCLUDE USING gist (dates WITH &&);
```

Output:

```text
ALTER TABLE
```

`USING gist` is the kind of index that checks the rule (**GiST**: an index for ranges and shapes; lesson 10.07 is about indexes). The constraint creates this index for you. Now try to add a trip in the middle of the Lisbon trip:

```sql
INSERT INTO trips (title, country_id, start_date, nights)
VALUES ('Lisbon again', 1, '2024-03-16', 3);
```

You'll see an error like this:

```text
ERROR:  conflicting key value violates exclusion constraint "no_trip_overlap"
DETAIL:  Key (dates)=([2024-03-16,2024-03-19)) conflicts with existing key (dates)=([2024-03-14,2024-03-19)).
```

The message shows the new range and the existing range that it conflicts with. Because the range is half-open, a trip that starts on the 19th, the day the first one ends, is allowed:

```sql
INSERT INTO trips (title, country_id, start_date, nights)
VALUES ('Lisbon again', 1, '2024-03-19', 2)
RETURNING title, dates;
```

Output:

```text
    title     |          dates
--------------+-------------------------
 Lisbon again | [2024-03-19,2024-03-21)
(1 row)
INSERT 0 1
```

Often the rule is "no overlap **for the same traveller**" (or the same room, or the same hotel). That needs two conditions: `traveller_id WITH =` and `dates WITH &&`. A first try fails, because GiST doesn't know how to compare plain integers:

```sql
CREATE TABLE bookings (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  traveller_id INTEGER NOT NULL,
  place VARCHAR(100) NOT NULL,
  dates daterange NOT NULL,
  EXCLUDE USING gist (traveller_id WITH =, dates WITH &&)
);
```

You'll see an error like this:

```text
ERROR:  data type integer has no default operator class for access method "gist"
HINT:  You must specify an operator class for the index or define a default operator class for the data type.
```

The fix is an **extension**: a package of extra features that you add to a database. PostgreSQL comes with many (and the Docker image includes them). The extension `btree_gist` teaches GiST the usual `=` for common types. You install it once per database, with `CREATE EXTENSION`:

```sql
CREATE EXTENSION btree_gist;

CREATE TABLE bookings (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  traveller_id INTEGER NOT NULL,
  place VARCHAR(100) NOT NULL,
  dates daterange NOT NULL,
  CONSTRAINT no_double_booking
    EXCLUDE USING gist (traveller_id WITH =, dates WITH &&)
);

INSERT INTO bookings (traveller_id, place, dates) VALUES
  (1, 'Lisbon', '[2024-03-14,2024-03-19)'),
  (2, 'Lisbon', '[2024-03-14,2024-03-19)');
```

Output:

```text
CREATE EXTENSION
CREATE TABLE
INSERT 0 2
```

Two travellers can be in Lisbon on the same days, but the same traveller can't be in two places:

```sql
INSERT INTO bookings (traveller_id, place, dates)
VALUES (1, 'Porto', '[2024-03-17,2024-03-20)');
```

You'll see an error like this:

```text
ERROR:  conflicting key value violates exclusion constraint "no_double_booking"
DETAIL:  Key (traveller_id, dates)=(1, [2024-03-17,2024-03-20)) conflicts with existing key (traveller_id, dates)=(1, [2024-03-14,2024-03-19)).
```

`\dx` lists the installed extensions. The set-up of this lesson starts from an empty `public` schema, and that removes the extension too, so run `CREATE EXTENSION btree_gist;` again after you run the Set-up.

### Deferrable constraints

By default, a constraint is checked at the end of **each statement**. A constraint that is declared `DEFERRABLE INITIALLY DEFERRED` is checked at the end of the **transaction** (lesson 3.09), at the `COMMIT`. This is useful when a set of changes is correct only as a whole, for example when two rows swap their values of a `UNIQUE` column, or two rows point to each other with foreign keys. It works for `UNIQUE`, primary key, foreign key and exclusion constraints, and not for `CHECK`. You will rarely need it, but now you know it exists.

### Putting it together

How much did the trips of 2025 cost, by category, in the order of the enum? The range selects the trips that overlap the year, and the enum sorts the categories as we defined them:

```sql
SELECT e.category, SUM(e.amount) AS spent
FROM expenses AS e
JOIN trips AS t ON t.id = e.trip_id
WHERE t.dates && '[2025-01-01,2026-01-01)'
GROUP BY e.category
ORDER BY e.category;
```

Output:

```text
  category  |  spent
------------+---------
 transport  | 1655.40
 lodging    | 1530.00
 food       |  400.00
 activities |  490.00
(4 rows)
```

The database now knows a lot about your data: the allowed categories, the kinds of values, the computed columns, and the rule that trips don't overlap. Every program that uses it, today or in the future, gets these rules for free.

## 🛠 Try it

Start from the Set-up of this lesson (`setup-10-06.sql`). Every exercise is independent.

1. Create an enum type `trip_status` with the values `planned`, `booked` and `done` (in this order). Show its values with `enum_range`, and check with a comparison whether `'booked'` is smaller than `'done'`.
   Expected output: `{planned,booked,done}`, and `t`.
2. Create a domain `star_rating` (an `INTEGER` between `1` and `5`), and a table `reviews` with an `id` (identity, primary key), a `trip_id` (a foreign key to `trips`) and a `rating star_rating`. Insert a review of trip `1` with rating `4`, then one with rating `6`.
   Expected output: the first `INSERT` works, the second fails with `value for domain star_rating violates check constraint "star_rating_check"`.
3. Add a virtual generated column `end_date` to `trips`: the start date plus the number of nights. Show the title and `end_date` of trips `1` and `2`.
   Expected output: 2 rows: `Lisbon in March` `2024-03-19`, `Kraków city break` `2024-05-05`.
4. Without any new column, find the trips that overlap the period from `2024-09-01` up to (not including) `2024-10-15`. Build the range of each trip with `daterange(start_date, start_date + nights)`. Show the title.
   Expected output: 2 rows: `Lisbon and Porto`, `Tokyo and Osaka`.
5. Install `btree_gist`. Create a table `hotel_stays` (an `id`, a `hotel` and a `stay` of type `daterange`) with an exclusion constraint named `no_double_stay`: the same hotel can't have overlapping stays. Insert `Casa Azul` for `[2024-03-14,2024-03-17)` and `[2024-03-17,2024-03-19)`, and `Hotel Sol` for `[2024-03-14,2024-03-19)`. Then insert `Casa Azul` for `[2024-03-16,2024-03-18)`.
   Expected output: the first three rows are accepted (`INSERT 0 3`), and the last insert fails with `conflicting key value violates exclusion constraint "no_double_stay"`.

:::solution
```sql
-- 1.
CREATE TYPE trip_status AS ENUM ('planned', 'booked', 'done');
SELECT enum_range(NULL::trip_status) AS statuses,
       'booked'::trip_status < 'done'::trip_status AS is_smaller;

-- 2.
CREATE DOMAIN star_rating AS INTEGER
  CHECK (VALUE BETWEEN 1 AND 5);

CREATE TABLE reviews (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  trip_id INTEGER NOT NULL REFERENCES trips (id),
  rating star_rating NOT NULL
);

INSERT INTO reviews (trip_id, rating) VALUES (1, 4);
INSERT INTO reviews (trip_id, rating) VALUES (1, 6);

-- 3.
ALTER TABLE trips
  ADD COLUMN end_date DATE
    GENERATED ALWAYS AS (start_date + nights) VIRTUAL;

SELECT title, end_date
FROM trips
WHERE id IN (1, 2)
ORDER BY id;

-- 4.
SELECT title
FROM trips
WHERE daterange(start_date, start_date + nights)
      && '[2024-09-01,2024-10-15)'
ORDER BY start_date;

-- 5.
CREATE EXTENSION btree_gist;

CREATE TABLE hotel_stays (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  hotel VARCHAR(100) NOT NULL,
  stay daterange NOT NULL,
  CONSTRAINT no_double_stay
    EXCLUDE USING gist (hotel WITH =, stay WITH &&)
);

INSERT INTO hotel_stays (hotel, stay) VALUES
  ('Casa Azul', '[2024-03-14,2024-03-17)'),
  ('Casa Azul', '[2024-03-17,2024-03-19)'),
  ('Hotel Sol', '[2024-03-14,2024-03-19)');

INSERT INTO hotel_stays (hotel, stay)
VALUES ('Casa Azul', '[2024-03-16,2024-03-18)');
```
:::

## 🧾 Recap

- An enum (`CREATE TYPE ... AS ENUM`) is a type with a fixed list of values. It sorts in the order of the list, and `ALTER TYPE ... ADD VALUE` adds a value. There is no `DROP VALUE`. Use a `CHECK` for a small simple list, and a lookup table when the list changes often or has data.
- A domain (`CREATE DOMAIN`) is a type with a rule, defined once and used in many columns. A value that breaks it is refused.
- A generated column is computed from the same row and can't be written. In PostgreSQL 18, `VIRTUAL` (the default) is computed on read, and `STORED` on write and can be indexed.
- A range such as `daterange` holds a period in one value. `[)` is the usual form. `lower()` and `upper()` give the ends, `@>` tests containment and `&&` tests overlap.
- An exclusion constraint (`EXCLUDE USING gist (dates WITH &&)`) forbids rows that overlap. For "the same traveller" add `traveller_id WITH =`, which needs the extension `btree_gist` (`CREATE EXTENSION`).
- A `DEFERRABLE INITIALLY DEFERRED` constraint is checked at the `COMMIT`, not after each statement.

## ⚠️ Common mistakes

**Trying to remove an enum value.** There is no such command:

```sql
ALTER TYPE expense_category DROP VALUE 'other';
```

You'll see an error like this:

```text
ERROR:  dropping an enum value is not implemented
LINE 1: ALTER TYPE expense_category DROP VALUE 'other';
                                    ^
```

Create a new type without the value, change the columns with `ALTER COLUMN ... TYPE ... USING`, and drop the old type. Or use a lookup table for a list that changes.

**Using a generated column in another generated column.** The expression can use only normal columns:

```sql
ALTER TABLE trips
  ADD COLUMN double_night NUMERIC
    GENERATED ALWAYS AS (cost_per_night * 2) VIRTUAL;
```

You'll see an error like this:

```text
ERROR:  cannot use generated column "cost_per_night" in column generation expression
DETAIL:  A generated column cannot reference another generated column.
```

Repeat the calculation from the normal columns: `(cost / nights) * 2`.

**Writing the last day with `]` and forgetting what it means.** The range is stored with an excluded end, so the length changes:

```sql
SELECT '[2024-03-14,2024-03-19]'::daterange AS trip,
       upper('[2024-03-14,2024-03-19]'::daterange)
         - lower('[2024-03-14,2024-03-19]'::daterange) AS nights;
```

Output, which is not what you wanted (the trip has 5 nights, not 6):

```text
          trip           | nights
-------------------------+--------
 [2024-03-14,2024-03-20) |      6
(1 row)
```

For trips, write the day of the departure with `)`: `[2024-03-14,2024-03-19)`.

**Thinking that a domain refuses `NULL`.** A `CHECK` passes when its result is `NULL`, and `NULL > 0` is `NULL`:

```sql
INSERT INTO wishlist (place, country, budget)
VALUES ('Rome', 'IT', NULL);
```

Output, which is not what you wanted (the row is accepted):

```text
INSERT 0 1
```

Add `NOT NULL` to the column (or to the domain) when a value is required.

## ❓ Quiz

```quiz
- question: "An enum is defined as `('low', 'medium', 'high')`. How does `ORDER BY` sort a column of this type?"
  options: ["Alphabetically: high, low, medium", "In the order of the definition: low, medium, high", "In the order in which the rows were inserted", "It can't be sorted, only compared"]
  answer: 1
  explanation: "Every value of an enum has a position in the list, and comparing and sorting use it."
- question: "How do you remove a value from an existing enum type?"
  options: ["`ALTER TYPE ... DROP VALUE`", "`DELETE FROM` the type", "You can't change an enum at all", "Create a new type, convert the columns with `USING`, and drop the old type"]
  answer: 3
  explanation: "PostgreSQL can add and rename values, but it has no command to drop one. A migration to a new type is the way."
- question: "In PostgreSQL 18, what does `GENERATED ALWAYS AS (cost / nights)` create, with no `STORED` or `VIRTUAL`?"
  options: ["A stored column", "A virtual column, computed when you read it", "A column that you can also write to", "An error: you must choose"]
  answer: 1
  explanation: "`VIRTUAL` is the default in PostgreSQL 18. Before that version, only `STORED` existed."
- question: "A trip has the dates `[2024-03-14,2024-03-19)`. Which of these is true?"
  options: ["It contains `2024-03-19`", "It overlaps `[2024-03-19,2024-03-25)`", "It contains `2024-03-18`", "Its length is 6 days"]
  answer: 2
  explanation: "The `)` excludes the end. The 18th is inside, the 19th is not, the next trip doesn't overlap, and the length is 5."
- question: "Why do you need `CREATE EXTENSION btree_gist` for `EXCLUDE USING gist (traveller_id WITH =, dates WITH &&)`?"
  options: ["GiST doesn't know how to compare plain integers with `=`", "`&&` works only after you install it", "Exclusion constraints are disabled by default", "Ranges need it to be stored"]
  answer: 0
  explanation: "Ranges work with GiST out of the box, but the `=` on an integer column needs the operator class that the extension adds."
```
