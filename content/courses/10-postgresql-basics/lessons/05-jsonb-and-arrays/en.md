---
title: JSONB & arrays
summary: Store data with a flexible shape in JSONB, read, search, build, change and expand it, and use array columns, and know when plain columns are better.
---

## 🎯 Goal

Not all data fits a fixed set of columns. A trip may have a flight number, a packing list or weather notes, and the next trip has none of them. An API (lesson 2.18) gives you JSON that you may want to keep as it is. PostgreSQL has a real JSON type, and also arrays, for these cases.

In this lesson you will learn:

- choose between `json` and `jsonb`, and store JSON in a column
- read values with `->`, `->>` and `#>>`, and search with `@>` and `?`
- build JSON from rows, and change or expand a JSON value
- decide when JSON is right, and when ordinary columns are better
- use array columns with `ANY`, `@>`, `unnest` and `array_agg`

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-postgres`). Save the file below as `setup-10-05.sql`. It is the travel journal of lesson 10.01, with two new columns on `trips` at the end: `details` (a `JSONB` column, you will see in a moment what that is) and `tags` (a `TEXT[]` column, a list of text). Some trips have details and some don't, on purpose.

```sql
-- file: setup-10-05.sql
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

-- New in this lesson: a JSONB column and a TEXT[] column on trips.
ALTER TABLE trips
  ADD COLUMN details JSONB,
  ADD COLUMN tags TEXT[] NOT NULL DEFAULT '{}';

UPDATE trips SET
  details = '{"flight": {"number": "TP1355", "airline": "TAP"},
              "weather": "rainy", "budget": 700,
              "packing": ["jacket", "camera", "charger"]}',
  tags = '{city,food}'
WHERE id = 1;
UPDATE trips SET
  details = '{"weather": "cold", "budget": 350,
              "packing": ["scarf", "gloves"]}',
  tags = '{city,history}'
WHERE id = 2;
UPDATE trips SET
  details = '{"flight": {"number": "LH506", "airline": "Lufthansa"},
              "budget": 2600, "packing": ["sunscreen", "camera"]}',
  tags = '{beach,food}'
WHERE id = 3;
UPDATE trips SET tags = '{city,food}' WHERE id = 4;
UPDATE trips SET
  details = '{"flight": {"number": "JL402", "airline": "JAL"},
              "rail_pass": true, "budget": 3000,
              "packing": ["camera", "charger", "umbrella"]}',
  tags = '{city,food,culture}'
WHERE id = 5;
UPDATE trips SET tags = '{city,history,winter}' WHERE id = 6;
UPDATE trips SET
  details = '{"weather": "windy", "northern_lights": true,
              "budget": 1300, "packing": ["jacket", "camera"]}',
  tags = '{nature,winter}'
WHERE id = 7;
UPDATE trips SET tags = '{city,history}' WHERE id = 8;
UPDATE trips SET
  details = '{"status": "planned", "packing": ["umbrella"]}',
  tags = '{culture}'
WHERE id = 9;
UPDATE trips SET tags = '{nature,beach}' WHERE id = 10;
```

Run it, and open the client, as in lesson 10.01:

```bash
docker exec -i journey-postgres psql -U postgres -d travel_journal -q -v ON_ERROR_STOP=1 < setup-10-05.sql
docker exec -it journey-postgres psql -U postgres -d travel_journal
```

### Why a JSON column?

**JSON** is the text format of Python dictionaries and lists that you used in lessons 1.26 and 2.18: `{"budget": 700, "packing": ["jacket", "camera"]}`. A JSON column holds one such value per row.

When is that useful? In lesson 3.10 you learned to put data in columns. Some data doesn't fit: it **varies from row to row**. A trip to Lisbon has a flight number, a trip to Kraków has none, a trip to Reykjavik has a note about the northern lights. Making a column for every possible detail leaves most of them empty. A JSON column keeps each trip's details in one value, and every trip can have different keys. The other common case is data that **comes from an API** and that you store as it is.

PostgreSQL has two JSON types:

```sql
SELECT '{"b": 1,  "a": 2, "a": 3}'::json AS j,
       '{"b": 1,  "a": 2, "a": 3}'::jsonb AS jb;
```

Output:

```text
             j             |        jb
---------------------------+------------------
 {"b": 1,  "a": 2, "a": 3} | {"a": 3, "b": 1}
(1 row)
```

`::json` is the cast you know from lesson 10.02. The **`json`** type stores the text exactly as you wrote it: the spaces, the order and even the repeated key. The **`jsonb`** type (the `b` is for binary) parses the value and stores it in an internal form. It drops the extra spaces, keeps only the last value of a repeated key, and sorts the keys (shorter keys first, then in alphabetical order). It is a little slower to write, and much faster to read and search, and it can be indexed (lesson 10.07).

Use **`jsonb`**, unless you need to keep the exact text. Everything below is `jsonb`. And since PostgreSQL prints the normalized form, the output you see is not always the text you inserted.

:::note
MySQL has a `JSON` type too. It is also stored in a parsed form, and it has its own functions (`JSON_EXTRACT` and the `->` and `->>` operators). The idea is the same, the names of the functions differ.
:::

### Reading: `->` and `->>`

Look at the details of the trip `Kraków city break`:

```sql
SELECT details
FROM trips
WHERE id = 2;
```

Output:

```text
                              details
--------------------------------------------------------------------
 {"budget": 350, "packing": ["scarf", "gloves"], "weather": "cold"}
(1 row)
```

The **`->`** operator takes a key and returns the value **as JSON**. The **`->>`** operator returns it **as text**. See the difference in the weather of two trips:

```sql
SELECT title,
       details -> 'weather' AS as_json,
       details ->> 'weather' AS as_text
FROM trips
WHERE id IN (1, 4)
ORDER BY id;
```

Output:

```text
      title       | as_json | as_text
------------------+---------+---------
 Lisbon in March  | "rainy" | rainy
 Lisbon and Porto |         |
(2 rows)
```

The first value is JSON, so a string has its double quotes: `"rainy"`. The second is plain text. The trip `Lisbon and Porto` has no details at all (`NULL`), and a key that does not exist also gives `NULL`, not an error. That makes reading JSON forgiving, and also easy to get wrong (see Common mistakes).

You can chain the operators to go deeper, and use a number to read an array (the first item is `0` in JSON, as in Python). `#>>` reads a **path** given as a list of keys, and returns text:

```sql
SELECT details -> 'flight' -> 'number' AS json_number,
       details #>> '{flight,number}' AS path_number,
       details -> 'packing' ->> 0 AS first_item
FROM trips
WHERE id = 1;
```

Output:

```text
 json_number | path_number | first_item
-------------+-------------+------------
 "TP1355"    | TP1355      | jacket
(1 row)
```

To use a value as a number or a date, **cast** the text: `->>` always gives text, even for `700`. Here is the budget compared with the real cost, only for trips that have a budget (the `?` operator is explained in the next section):

```sql
SELECT title,
       (details ->> 'budget')::numeric AS budget,
       cost,
       (details ->> 'budget')::numeric - cost AS left_over
FROM trips
WHERE details ? 'budget'
ORDER BY id;
```

Output:

```text
       title       | budget |  cost   | left_over
-------------------+--------+---------+-----------
 Lisbon in March   |    700 |  640.00 |     60.00
 Kraków city break |    350 |  310.50 |     39.50
 São Paulo and Rio |   2600 | 2480.00 |    120.00
 Tokyo and Osaka   |   3000 | 3150.00 |   -150.00
 Reykjavik getaway |   1300 | 1290.40 |      9.60
(5 rows)
```

Which type is a value? `jsonb_typeof` tells you: `object`, `array`, `string`, `number`, `boolean` or `null`. A key that doesn't exist gives SQL `NULL`.

```sql
SELECT jsonb_typeof(details -> 'budget') AS budget,
       jsonb_typeof(details -> 'weather') AS weather,
       jsonb_typeof(details -> 'packing') AS packing,
       jsonb_typeof(details -> 'flight') AS flight,
       jsonb_typeof(details -> 'nothing') AS nothing
FROM trips
WHERE id = 1;
```

Output:

```text
 budget | weather | packing | flight | nothing
--------+---------+---------+--------+---------
 number | string  | array   | object |
(1 row)
```

:::warning
JSON has its own `null` (`{"a": null}`), and it is **not** the same as SQL `NULL`. `->` returns the JSON `null` as a value, and `->>` returns SQL `NULL` for it. Use `->>` when you test for "no value".

```sql
SELECT '{"a": null}'::jsonb -> 'a' AS arrow,
       '{"a": null}'::jsonb ->> 'a' IS NULL AS text_is_null,
       jsonb_typeof('{"a": null}'::jsonb -> 'a') AS kind;
```

Output:

```text
 arrow | text_is_null | kind
-------+--------------+------
 null  | t            | null
(1 row)
```
:::

### Searching: `@>` and `?`

To find rows by what is **inside** their JSON, you have two operators. **`@>`** is **containment**: "does the left value contain the right value?". The right side is a small JSON that describes what you look for:

```sql
SELECT title
FROM trips
WHERE details @> '{"flight": {"airline": "TAP"}}';
```

Output:

```text
      title
-----------------
 Lisbon in March
(1 row)
```

It works at any depth, and for arrays: an array contains another when it has all its items, in any order.

```sql
SELECT title
FROM trips
WHERE details @> '{"packing": ["camera", "charger"]}'
ORDER BY id;
```

Output:

```text
      title
-----------------
 Lisbon in March
 Tokyo and Osaka
(2 rows)
```

The **`?`** operator asks "does this **key** exist at the top level?":

```sql
SELECT title
FROM trips
WHERE details ? 'rail_pass';
```

Output:

```text
      title
-----------------
 Tokyo and Osaka
(1 row)
```

These operators are the reason to choose `jsonb`: a **GIN index** (lesson 10.07 shows how) makes `@>` and `?` fast, even with millions of rows.

### Building JSON from rows

You can also go the other way: build JSON from table rows. This is what a web API does before it answers (Section 4 builds one). Three functions do most of the work:

- `jsonb_build_object('key', value, ...)` builds an object from key and value pairs
- `jsonb_agg(value)` is an aggregate (lesson 3.05) that collects the values of a group into an array
- `to_jsonb(x)` turns any value, even a whole row, into JSON

A trip with all its expenses, as one JSON value. `jsonb_pretty` prints it in several lines, so you can read it:

```sql
SELECT jsonb_pretty(
         jsonb_build_object(
           'id', t.id,
           'title', t.title,
           'expenses', jsonb_agg(
             jsonb_build_object('description', e.description,
                                'amount', e.amount)
             ORDER BY e.id)
         )
       ) AS trip
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
WHERE t.id = 2
GROUP BY t.id;
```

Output:

```text
                        trip
----------------------------------------------------
 {                                                 +
     "id": 2,                                      +
     "title": "Kraków city break",                 +
     "expenses": [                                 +
         {                                         +
             "amount": 90.50,                      +
             "description": "Train tickets"        +
         },                                        +
         {                                         +
             "amount": 150.00,                     +
             "description": "Apartment, 3 nights"  +
         },                                        +
         {                                         +
             "amount": 70.00,                      +
             "description": "Restaurants and cafes"+
         }                                         +
     ]                                             +
 }
(1 row)
```

The `+` signs at the end of the lines are how `psql` shows a value with line breaks: they are not part of the JSON. The `ORDER BY` inside `jsonb_agg` sets the order of the array. Note that the amounts keep their two decimals, because they are `NUMERIC`.

And `to_jsonb` turns a whole row into an object, with the column names as keys:

```sql
SELECT to_jsonb(c) AS country
FROM countries AS c
WHERE id = 1;
```

Output:

```text
                   country
---------------------------------------------
 {"id": 1, "code": "PT", "name": "Portugal"}
(1 row)
```

### Changing JSON

JSON values are not changed in place. Each function returns a **new** value, and you save it with `UPDATE` (lesson 10.02). The tools are:

- `jsonb_set(value, path, new_value)` replaces (or adds) the value at a path
- `||` merges two objects: the right side wins
- `-` removes a key

```sql
\x
SELECT jsonb_set(details, '{budget}', '400') AS set_budget,
       details || '{"budget": 400, "weather": "snow"}' AS merged,
       details - 'weather' AS no_weather
FROM trips
WHERE id = 2;
\x
```

Output:

```text
Expanded display is on.
-[ RECORD 1 ]------------------------------------------------------------------
set_budget | {"budget": 400, "packing": ["scarf", "gloves"], "weather": "cold"}
merged     | {"budget": 400, "packing": ["scarf", "gloves"], "weather": "snow"}
no_weather | {"budget": 350, "packing": ["scarf", "gloves"]}
Expanded display is off.
```

The block uses the expanded display (`\x`, lesson 10.01), so the three columns are easy to read. The original is the same in the table, because nothing was saved. The path is a list of keys in curly braces, so you can reach a nested value, and the new value must be **JSON**: a number as `'400'`, but a string with its double quotes, `'"TP1356"'`:

```sql
SELECT jsonb_set(details, '{flight,number}', '"TP1356"') -> 'flight'
         AS flight
FROM trips
WHERE id = 1;
```

Output:

```text
                 flight
----------------------------------------
 {"number": "TP1356", "airline": "TAP"}
(1 row)
```

To save a change, put the same expression in `UPDATE ... SET details = ...`. A change of one key rewrites the whole value, and that is one of the costs of JSON (see below).

### Expanding JSON into rows

A JSON array is one value. To work with its items as rows, use `jsonb_array_elements` (items as JSON) or `jsonb_array_elements_text` (items as text). They return many rows, so they go in `FROM`, as `generate_series` did in lesson 10.03. A function in `FROM` can use the columns of the tables before it (this is the implicit `LATERAL`, so a comma is enough):

```sql
SELECT t.title, item
FROM trips AS t,
     jsonb_array_elements_text(t.details -> 'packing') AS item
WHERE t.id IN (2, 9)
ORDER BY t.id, item;
```

Output:

```text
       title       |   item
-------------------+----------
 Kraków city break | gloves
 Kraków city break | scarf
 Kyoto in June     | umbrella
(3 rows)
```

A trip without a packing list (a `NULL`) simply gives no rows. Now the questions that JSON alone could not answer are easy: how many trips pack each thing? Here with the explicit `CROSS JOIN LATERAL` from lesson 10.03, which means the same:

```sql
SELECT item, count(*) AS trips
FROM trips AS t
CROSS JOIN LATERAL
  jsonb_array_elements_text(t.details -> 'packing') AS item
GROUP BY item
ORDER BY trips DESC, item;
```

Output:

```text
   item    | trips
-----------+-------
 camera    |     4
 charger   |     2
 jacket    |     2
 umbrella  |     2
 gloves    |     1
 scarf     |     1
 sunscreen |     1
(7 rows)
```

For an object, `jsonb_each` gives one row for each key, with its value:

```sql
SELECT key, value
FROM trips AS t, jsonb_each(t.details)
WHERE t.id = 7;
```

Output:

```text
       key       |        value
-----------------+----------------------
 budget          | 1300
 packing         | ["jacket", "camera"]
 weather         | "windy"
 northern_lights | true
(4 rows)
```

Use `jsonb_each_text` if you want the values as text. (PostgreSQL also has a path language, `jsonb_path_query`, for complex searches. It is a topic of its own.)

### When JSON, and when columns?

The rules of lesson 3.10 still hold. Put data in **columns** when you filter, sort, join or constrain it, or when every row has it: dates, prices, the country of a trip. Columns have types, `NOT NULL`, `CHECK` and foreign keys, and the database protects them for you.

Use **JSON** for the parts that vary, or that you only store and show: optional details, settings, an API answer that you keep. And know the cost:

- no foreign keys and no `CHECK` on what is inside: a typo in a key name is accepted
- weaker types: `"700"` and `700` are different, and nothing stops a mix
- an update of one key writes the whole value again
- queries are longer, and the planner knows less about the data

A good rule: if you find yourself writing `details ->> 'x'` in many `WHERE` and `JOIN` clauses, `x` should be a column. A good design has both: `trips` has columns for the things every trip has, and `details` for the rest.

### Arrays

PostgreSQL also has **array** columns: a list of values of one type in one cell. The `tags` column is `TEXT[]`. You can write an array in two ways: with `ARRAY[...]`, or as text in curly braces, which PostgreSQL converts to an array:

```sql
SELECT ARRAY['beach', 'food'] AS from_array,
       '{beach,food}'::text[] AS from_text,
       ARRAY['beach', 'food'] = '{beach,food}'::text[] AS same;
```

Output:

```text
  from_array  |  from_text   | same
--------------+--------------+------
 {beach,food} | {beach,food} | t
(1 row)
```

Here are the tags of three trips (the trip `Kyoto in June` has one tag):

```sql
SELECT title, tags
FROM trips
WHERE id IN (1, 6, 9)
ORDER BY id;
```

Output:

```text
      title       |         tags
------------------+-----------------------
 Lisbon in March  | {city,food}
 Kraków in winter | {city,history,winter}
 Kyoto in June    | {culture}
(3 rows)
```

The tools you need:

- `value = ANY(tags)`: is the value one of the items?
- `tags @> ARRAY[...]`: does the array contain all of these items? (the same `@>` as in JSON)
- `tags[1]` and `array_length(tags, 1)`: an item by its position and the length. **Array positions start at 1**, not 0 (the `1` in `array_length` is the dimension).
- `unnest(tags)`: one row for each item, like `jsonb_array_elements`
- `array_agg(x)`: the aggregate that collects values into an array, like `jsonb_agg`

```sql
SELECT title
FROM trips
WHERE 'beach' = ANY(tags)
ORDER BY id;
```

Output:

```text
       title
-------------------
 São Paulo and Rio
 Cape Town
(2 rows)
```

```sql
SELECT title
FROM trips
WHERE tags @> ARRAY['city', 'food']
ORDER BY id;
```

Output:

```text
      title
------------------
 Lisbon in March
 Lisbon and Porto
 Tokyo and Osaka
(3 rows)
```

```sql
SELECT title,
       tags[1] AS first_tag,
       array_length(tags, 1) AS tag_count
FROM trips
WHERE id IN (1, 6, 9)
ORDER BY id;
```

Output:

```text
      title       | first_tag | tag_count
------------------+-----------+-----------
 Lisbon in March  | city      |         2
 Kraków in winter | city      |         3
 Kyoto in June    | culture   |         1
(3 rows)
```

`unnest` and `array_agg` work in opposite directions. How many trips has each tag, and which trips does each country have?

```sql
SELECT tag, count(*) AS trips
FROM trips, unnest(tags) AS tag
GROUP BY tag
ORDER BY trips DESC, tag;
```

Output:

```text
   tag   | trips
---------+-------
 city    |     6
 food    |     4
 history |     3
 beach   |     2
 culture |     2
 nature  |     2
 winter  |     2
(7 rows)
```

```sql
SELECT co.name,
       array_agg(t.title ORDER BY t.start_date) AS trips
FROM countries AS co
JOIN trips AS t ON t.country_id = co.id
GROUP BY co.name
HAVING count(*) > 1
ORDER BY co.name;
```

Output:

```text
   name   |                  trips
----------+------------------------------------------
 Japan    | {"Tokyo and Osaka","Kyoto in June"}
 Poland   | {"Kraków city break","Kraków in winter"}
 Portugal | {"Lisbon in March","Lisbon and Porto"}
(3 rows)
```

An array is the simplest answer for a short list of plain values that belong to one row and that you mostly show or search, like tags. Use a **junction table** (lesson 3.06) when the items are things of their own: they have more data (a tag with a description), many rows share them and you want one place to rename them, or you need a foreign key so that no typo gets in. An array can't have foreign keys to another table.

### Putting it together

This is the kind of value an API returns for one trip: the columns, a tag array, a number taken out of the JSON, and a total from another table, all in one JSON object:

```sql
SELECT jsonb_pretty(
         jsonb_build_object(
           'title', t.title,
           'country', co.name,
           'tags', to_jsonb(t.tags),
           'budget', (t.details ->> 'budget')::numeric,
           'spent', (SELECT SUM(e.amount)
                     FROM expenses AS e
                     WHERE e.trip_id = t.id)
         )
       ) AS trip
FROM trips AS t
JOIN countries AS co ON co.id = t.country_id
WHERE t.id = 1;
```

Output:

```text
              trip
---------------------------------
 {                              +
     "tags": [                  +
         "city",                +
         "food"                 +
     ],                         +
     "spent": 640.00,           +
     "title": "Lisbon in March",+
     "budget": 700,             +
     "country": "Portugal"      +
 }
(1 row)
```

Normal columns (`title`, the country), an array (`tags`), a JSON value (`budget`) and an aggregate over a related table (`spent`) become one document. In Section 4, FastAPI turns a result like this into the JSON response, and Python does the same with a dictionary.

## 🛠 Try it

Start from the Set-up of this lesson (`setup-10-05.sql`). Every exercise is independent.

1. Show the title and the flight number (as text) of the trips that have a flight in their details. Sort by `id`.
   Expected output: 3 rows: `Lisbon in March` `TP1355`, `São Paulo and Rio` `LH506`, `Tokyo and Osaka` `JL402`.
2. Show the titles of the trips with a budget above `1000`, from the largest budget to the smallest. Compare numbers, not text.
   Expected output: 3 rows: `Tokyo and Osaka`, `São Paulo and Rio`, `Reykjavik getaway`.
3. Show the titles of the trips whose packing list contains `camera`, sorted by `id`.
   Expected output: 4 rows: `Lisbon in March`, `São Paulo and Rio`, `Tokyo and Osaka`, `Reykjavik getaway`.
4. Build one JSON object with the keys `title` and `total` (the sum of the expenses) for the trip with id `2`, with `jsonb_build_object`.
   Expected output: `{"title": "Kraków city break", "total": 310.50}`.
5. Show the number of trips of each tag, sorted by the number (largest first) and then by the tag.
   Expected output: 7 rows. The first is `city` `6`, then `food` `4`, `history` `3`. The other four tags (`beach`, `culture`, `nature`, `winter`) have `2` each.

:::solution
```sql
-- 1.
SELECT title, details #>> '{flight,number}' AS flight_number
FROM trips
WHERE details ? 'flight'
ORDER BY id;

-- 2.
SELECT title
FROM trips
WHERE (details ->> 'budget')::numeric > 1000
ORDER BY (details ->> 'budget')::numeric DESC;

-- 3.
SELECT title
FROM trips
WHERE details @> '{"packing": ["camera"]}'
ORDER BY id;

-- 4.
SELECT jsonb_build_object('title', t.title,
                          'total', SUM(e.amount)) AS trip
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
WHERE t.id = 2
GROUP BY t.id;

-- 5.
SELECT tag, count(*) AS trips
FROM trips, unnest(tags) AS tag
GROUP BY tag
ORDER BY trips DESC, tag;
```
:::

## 🧾 Recap

- Use a JSON column for data whose shape varies or that comes from an API. Choose `jsonb`: it is parsed, normalized and can be indexed. `json` keeps the exact text.
- `->` returns JSON, `->>` returns text, `#>>` follows a path. Cast the text to compare numbers or dates, and a missing key gives `NULL`.
- `@>` tests containment and `?` tests whether a key exists. A GIN index makes them fast.
- `jsonb_build_object`, `jsonb_agg` and `to_jsonb` build JSON from rows. `jsonb_set`, `||` and `-` return a changed copy, and `UPDATE` saves it.
- `jsonb_array_elements` and `jsonb_each` turn a JSON value into rows, in `FROM`.
- Data that you filter, join or constrain belongs in columns. Arrays (`TEXT[]`) work for short lists of plain values with `ANY`, `@>`, `unnest` and `array_agg`; use a junction table when the items need their own data or a foreign key.

## ⚠️ Common mistakes

**Comparing the result of `->` with text.** `->` returns JSON, so the text is read as JSON too:

```sql
SELECT title
FROM trips
WHERE details -> 'weather' = 'rainy';
```

You'll see an error like this:

```text
ERROR:  invalid input syntax for type json
LINE 3: WHERE details -> 'weather' = 'rainy';
                                     ^
DETAIL:  Token "rainy" is invalid.
CONTEXT:  JSON data, line 1: rainy
```

Use `->>` to compare with text: `details ->> 'weather' = 'rainy'`. Or compare JSON with JSON: `details -> 'weather' = '"rainy"'`.

**Comparing a number from `->>` without a cast.** `->>` always returns text:

```sql
SELECT title
FROM trips
WHERE details ->> 'budget' > 1000;
```

You'll see an error like this:

```text
ERROR:  operator does not exist: text > integer
LINE 3: WHERE details ->> 'budget' > 1000;
                                   ^
HINT:  No operator matches the given name and argument types. You might need to add explicit type casts.
```

Cast first: `(details ->> 'budget')::numeric > 1000`. Compared as text, `'350'` would be larger than `'1000'`.

**A typo in a key name.** JSON has no schema, so a wrong key is not an error, it is `NULL`:

```sql
SELECT title, details ->> 'budjet' AS budget
FROM trips
WHERE id = 1;
```

Output (the trip has a budget of `700`, but the cell is empty):

```text
      title      | budget
-----------------+--------
 Lisbon in March |
(1 row)
```

Check the spelling, and test important queries on a row where you know the answer. This is why keys you use often are better as columns.

**Counting array positions from 0.** SQL arrays start at `1`:

```sql
SELECT title, tags[0] AS first_tag
FROM trips
WHERE id = 1;
```

Output (an empty cell, no error):

```text
      title      | first_tag
-----------------+-----------
 Lisbon in March |
(1 row)
```

Use `tags[1]` for the first tag. (In JSON arrays, as in Python, the first item is `0`.)

## ❓ Quiz

```quiz
- question: "What is the main difference between `json` and `jsonb`?"
  options: ["`jsonb` stores a parsed, normalized form that can be indexed", "`json` can store nested objects and `jsonb` can't", "`jsonb` keeps the exact text with its spaces", "`json` is faster to search"]
  answer: 0
  explanation: "`jsonb` parses the value once: it sorts the keys, removes extra spaces and can use a GIN index. `json` only keeps the text you wrote."
- question: "What type does `details ->> 'budget'` return?"
  options: ["`numeric`", "`jsonb`", "A JSON number", "`text`"]
  answer: 3
  explanation: "`->>` always returns text, even when the value is a number in the JSON. Cast it, for example `::numeric`, to calculate with it."
- question: "What does `'{\"a\": 1, \"b\": [1, 2]}'::jsonb @> '{\"b\": [2]}'` return?"
  options: ["`false`, because the arrays are different", "An error", "`true`", "`NULL`"]
  answer: 2
  explanation: "`@>` checks containment. The array `[1, 2]` contains `[2]`, so the left object contains the right one."
- question: "You run `SELECT jsonb_set(details, '{budget}', '500') FROM trips WHERE id = 2;`. What is stored in the table afterwards?"
  options: ["The budget is `500`", "The old details, unchanged", "A `NULL` in `details`", "An error is raised"]
  answer: 1
  explanation: "`jsonb_set` returns a new value and `SELECT` changes nothing. To save it, use `UPDATE trips SET details = jsonb_set(...)`."
- question: "Each tag needs a description, and many trips share the same tags. What fits best?"
  options: ["A `TEXT[]` column on `trips`", "A `jsonb` column on `trips`", "A `tags` table and a junction table", "A longer `tags` text with commas"]
  answer: 2
  explanation: "Items with their own data, shared by many rows, are things of their own: a table and a junction table (lesson 3.06) give one place for each tag and foreign keys."
```
