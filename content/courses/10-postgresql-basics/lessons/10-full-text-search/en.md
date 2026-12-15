---
title: Full-text search
summary: Search text the way people think, with word forms, ranking and highlights, using tsvector, tsquery, weights and a GIN index in PostgreSQL.
---

## 🎯 Goal

A user types "walking tours" into a search box, and expects to find the notes that say "walked" and "walks" too, with the best matches first. `LIKE` can't do this. PostgreSQL has a search engine for text built in, and you don't need any extra software to use it.

In this lesson you will learn:

- explain why `LIKE` and `ILIKE` are not a search, and what a `tsvector` and a `tsquery` are
- match text with `@@`, and turn what a user typed into a query with `websearch_to_tsquery`
- sort the results with `ts_rank`, and show the matching words with `ts_headline`
- search several columns, and make one of them count more with `setweight`
- make the search fast with a stored generated column and a GIN index

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-postgres`). Save the file below as `setup-10-10.sql`. It is the travel journal of lesson 10.01, with one change at the end: every trip now has a few sentences of notes, so there is some text to search.

```sql
-- file: setup-10-10.sql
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

-- New in this lesson: a few sentences of notes for every trip.
UPDATE trips SET notes = CASE id
  WHEN 1 THEN
    'We walked up to the castle and rode tram 28 through the old '
    'streets. The rain stopped on the second day, so we ate fresh '
    'fish by the river. Great pastries everywhere.'
  WHEN 2 THEN
    'A cold weekend in the old town. We visited the salt mine and '
    'walked along the river. The restaurants served excellent soup.'
  WHEN 3 THEN
    'Ten busy days: museums and street food in São Paulo, then the '
    'beach in Rio. We hiked to the statue at sunrise and walked on '
    'Copacabana every evening.'
  WHEN 4 THEN
    'We took the train north to Porto and tasted port wine in the '
    'cellars. We walked across the iron bridge. Back in Lisbon it '
    'was warm again, and we walked to the market for lunch.'
  WHEN 5 THEN
    'We rode the bullet train between the cities. We ate ramen '
    'every night, visited temples and walked through busy markets. '
    'The rail pass saved money.'
  WHEN 6 THEN
    'Snow everywhere. We walked around the market square, drank hot '
    'wine and visited a small museum. A cheap hostel and very good '
    'dumplings.'
  WHEN 7 THEN
    'We soaked in the Blue Lagoon and chased the northern lights, '
    'but the sky stayed cloudy. Walking tours in town, and a lot of '
    'coffee.'
  WHEN 8 THEN
    'Museums, street art and a long walk along the old wall. We '
    'rented bikes and cycled through the park. The food markets '
    'were great.'
  WHEN 9 THEN
    'Planned. Temples, tea houses and a day trip to Nara. We want '
    'to walk the old streets early in the morning.'
  WHEN 10 THEN
    'A safari day, penguins at the beach and wine tasting. We hiked '
    'up the mountain and walked along the waterfront. The '
    'guesthouse had a view of the sea.'
END;
```

Run it, and open the client, as in lesson 10.01:

```bash
docker exec -i journey-postgres psql -U postgres -d travel_journal -q -v ON_ERROR_STOP=1 < setup-10-10.sql
docker exec -it journey-postgres psql -U postgres -d travel_journal
```

### Why LIKE is not a search

In lessons 3.04 and 10.02 you searched text with `LIKE` and `ILIKE`. They compare **characters**, not words. That works for a part of a name, and it fails for real text. Look for the trips whose notes say "walking":

```sql
SELECT title
FROM trips
WHERE notes ILIKE '%walking%'
ORDER BY id;
```

Output:

```text
       title
-------------------
 Reykjavik getaway
(1 row)
```

One trip. But the notes of nine more trips talk about walking too: "walked", "walk", "walks". A person who searches for "walking" means all of these forms of the word, and `ILIKE` knows only the exact letters. The opposite problem exists as well: `'%walk%'` also finds "sidewalk" and "walkway", which have nothing to do with it.

`LIKE '%...%'` has three more weaknesses:

- **No word forms.** It doesn't know that "street" and "streets", or "museum" and "museums", are one word.
- **No ranking.** A row is a match or not. You can't show the best match first.
- **Slow on big tables.** A pattern that starts with `%` can't use a normal B-tree index (lesson 10.07), so the database reads every row. (The `pg_trgm` extension of lesson 10.07 fixes the speed, not the first two problems.)

**Full-text search** works with words. PostgreSQL cuts the text into words, reduces each word to its base form, and compares those. The next sections show how.

### Documents: to_tsvector

A text that you want to search is a **document**. The function `to_tsvector` turns a document into a **`tsvector`**: a sorted list of the important words, each with its positions. Try it on the first sentence of the Lisbon notes:

```sql
SELECT to_tsvector(
  'english',
  'We walked up to the castle and rode tram 28 through the old streets.'
);
```

Output:

```text
                            to_tsvector
-------------------------------------------------------------------
 '28':10 'castl':6 'old':13 'rode':8 'street':14 'tram':9 'walk':2
(1 row)
```

Read the result:

- The words are in **alphabetical order**, each followed by the **positions** where it was found: `'walk':2` means that the second word of the text is a form of "walk".
- The words are **stems**: the base form that the dictionary of the language finds. "walked" became `walk`, "streets" became `street`, and "castle" became `castl` (a stem is not always a real word: it only has to be the same for all forms of the word).
- Short, common words such as "we", "up", "to", "the", "and" and "through" are gone. They are **stop words**: words so common that searching for them is useless. The positions still count them (`'old':13`), so the distance between words stays right.
- The numbers stay: `'28':10`. The letters are folded to lower case.

The first argument, `'english'`, is the **text search configuration**: it says which language rules to use for stems and stop words. The next sections come back to it. Compare it with the configuration `'simple'`, which only cuts and lower-cases the words:

```sql
SELECT to_tsvector('simple', 'We walked up to the old streets.');
```

Output:

```text
                         to_tsvector
-------------------------------------------------------------
 'old':6 'streets':7 'the':5 'to':4 'up':3 'walked':2 'we':1
(1 row)
```

Nothing is removed and nothing is reduced: `walked` and `streets` stay as they are. This is what you want for names or codes, but not for sentences.

### Queries: to_tsquery and its friends

The search side has the same idea. A **`tsquery`** is a list of words joined by operators: `&` (and), `|` (or), `!` (not) and `<->` (followed by). The words go through the same configuration, so they become stems too. You can write one by hand with `to_tsquery`:

```sql
SELECT to_tsquery('english', 'walking & streets');
```

Output:

```text
    to_tsquery
-------------------
 'walk' & 'street'
(1 row)
```

"walking" became `walk`, which is the stem of "walked" in the document. The operator **`@@`** is the match: it is true when a `tsvector` satisfies a `tsquery`.

```sql
SELECT to_tsvector('english', 'We walked to the castle')
       @@ to_tsquery('english', 'walking') AS found;
```

Output:

```text
 found
-------
 t
(1 row)
```

Now the search of the first section, this time with stems. Every trip has some form of "walk" in its notes, so look at `museum` instead, which finds "museum" and "museums":

```sql
SELECT title
FROM trips
WHERE to_tsvector('english', notes)
      @@ to_tsquery('english', 'museum')
ORDER BY id;
```

Output:

```text
        title
---------------------
 São Paulo and Rio
 Kraków in winter
 Berlin long weekend
(3 rows)
```

`to_tsquery` is strict: it wants the operators, and it fails on a plain phrase such as `old streets` (see "Common mistakes"). That makes it a bad choice for text that a user typed. PostgreSQL has three functions for different kinds of input:

| Function | Input | Example | Result |
|---|---|---|---|
| `to_tsquery` | the query language, written by you | `'walk & (tea \| ramen)'` | exactly what you wrote |
| `plainto_tsquery` | plain words | `'walking old streets'` | all words joined with `&` |
| `websearch_to_tsquery` | what people type in a search box | `'"old streets" or river -rain'` | quotes, `or` and `-` understood |

`websearch_to_tsquery` never fails on bad input, so it is the right function for a search box. Its rules are the ones of web search engines: words are joined with "and", a phrase in double quotes means "these words, next to each other" (`<->`), `or` means "or", and a minus sign in front of a word means "without this word". See what it builds:

```sql
SELECT websearch_to_tsquery('english', '"old streets" or river -rain');
```

Output:

```text
          websearch_to_tsquery
----------------------------------------
 'old' <-> 'street' | 'river' & !'rain'
(1 row)
```

Search the notes with it. The first query wants the two words in a row, the second one means "wine, but not market":

```sql
SELECT title
FROM trips
WHERE to_tsvector('english', notes)
      @@ websearch_to_tsquery('english', '"old streets"')
ORDER BY id;
```

Output:

```text
      title
-----------------
 Lisbon in March
 Kyoto in June
(2 rows)
```

```sql
SELECT title
FROM trips
WHERE to_tsvector('english', notes)
      @@ websearch_to_tsquery('english', 'wine -market')
ORDER BY id;
```

Output:

```text
   title
-----------
 Cape Town
(1 row)
```

Without the quotes, `old streets` would mean "`old` and `street` anywhere in the notes", and the Berlin trip ("the old wall", "street art") would match too. A word that is a stop word in the language, such as "the", gives an **empty query**. PostgreSQL tells you with a notice, and nothing matches:

```sql
SELECT title
FROM trips
WHERE to_tsvector('english', notes)
      @@ websearch_to_tsquery('english', 'the')
ORDER BY id;
```

Output:

```text
NOTICE:  text-search query contains only stop words or doesn't contain lexemes, ignored
 title
-------
(0 rows)
```

:::note
`to_tsvector` returns `NULL` for a `NULL` document, and `NULL @@ query` is not true, so a trip without notes is simply never found. That is the right result. When you join several columns into one document (see "Searching several columns"), use `coalesce(notes, '')`: otherwise a `NULL` in one column makes the whole document `NULL`.
:::

The same works for any text column. Here are the expenses that mention a "hotel" (the stem also finds "Hotels"):

```sql
SELECT id, description
FROM expenses
WHERE to_tsvector('english', description)
      @@ websearch_to_tsquery('english', 'hotel')
ORDER BY id;
```

Output:

```text
 id |   description
----+------------------
  2 | Hotel, 5 nights
  9 | Hotel and hostel
 13 | Hotel, 4 nights
 16 | Hotels
 26 | Hotel, 3 nights
(5 rows)
```

### Configurations and languages

The configuration decides what a word is, which words are stop words, and how a word is reduced. Two ways to choose it:

- Name it in every call, as you did above: `to_tsvector('english', ...)`. This is the better way: the query says what it does, and (as you will see) indexes need it.
- Set a default for the session: `SET default_text_search_config = 'english';`. Without it, the default of your server is used, and it depends on how the server was installed. `SHOW default_text_search_config;` tells you.

The document and the query must use the **same** configuration. Otherwise the stems don't agree: the `english` vector contains `walk`, the `simple` query asks for `walked`, and nothing matches.

```sql
SELECT to_tsvector('english', notes)
       @@ websearch_to_tsquery('simple', 'walked') AS found
FROM trips
WHERE id = 1;
```

Output:

```text
 found
-------
 f
(1 row)
```

The notes of trip 1 have "walked", but the `simple` query looks for the word `walked`, and the `english` document only has `walk`.

The language matters because stems are different in every language: the English rules know that "streets" belongs to "street", and they know nothing about Portuguese or German words. PostgreSQL 18 comes with configurations for many languages (`SELECT cfgname FROM pg_ts_config;` lists them), such as `german`, `french` and `portuguese`. Use the one that fits your text, and `simple` when the text has no single language.

### Ranking: the best match first

A search that returns forty rows in the order of the ids is not useful. **`ts_rank(vector, query)`** gives a number: the more a document matches the query, the higher it is. The query of `wine or market` finds five trips. Sort them by rank:

```sql
SELECT title,
       round(ts_rank(to_tsvector('english', notes), q)::numeric, 3) AS rank
FROM trips, websearch_to_tsquery('english', 'wine or market') AS q
WHERE to_tsvector('english', notes) @@ q
ORDER BY rank DESC, id;
```

Output:

```text
        title        | rank
---------------------+-------
 Lisbon and Porto    | 0.061
 Kraków in winter    | 0.061
 Tokyo and Osaka     | 0.030
 Berlin long weekend | 0.030
 Cape Town           | 0.030
(5 rows)
```

The query is built once in the `FROM` clause and called `q`, so the `WHERE` and the `ts_rank` both use it. The rank is a `real` number with many digits, so the query rounds it (`::numeric` is the cast of lesson 10.02). The two trips that talk about both wine and a market come first. `ts_rank` looks at how often the words occur, and how close they are. The values mean nothing in themselves: only compare them inside one query. The final `, id` in `ORDER BY` makes the order stable when ranks are equal.

### Highlighting: ts_headline

A result list is much better when it shows **where** the words are. **`ts_headline(config, text, query)`** returns a fragment of the original text, with the matching words wrapped in `<b>` tags (`<b>wine</b>`). Use the original text, not the `tsvector`:

```sql
SELECT ts_headline(
  'english',
  notes,
  websearch_to_tsquery('english', 'wine market')
) AS headline
FROM trips
WHERE id = 4;
```

Output:

```text
                                                              headline
------------------------------------------------------------------------------------------------------------------------------------
 <b>wine</b> in the cellars. We walked across the iron bridge. Back in Lisbon it was warm again, and we walked to the <b>market</b>
(1 row)
```

The fourth argument is a string of options. `StartSel` and `StopSel` change the tags (to Markdown bold here), `MaxWords` and `MinWords` set the length of the fragment, and `MaxFragments` allows several fragments joined with ` ... `:

```sql
SELECT ts_headline(
  'english',
  notes,
  websearch_to_tsquery('english', 'wine market'),
  'StartSel=**, StopSel=**, MaxFragments=2, MaxWords=12, MinWords=5'
) AS headline
FROM trips
WHERE id = 4;
```

Output:

```text
                                                headline
--------------------------------------------------------------------------------------------------------
 Porto and tasted port **wine** in the cellars. We walked across ... walked to the **market** for lunch
(1 row)
```

:::warning
`ts_headline` does not escape anything. If you put its result in a web page, text such as `<script>` in a note would reach the page as it is. Choose markers that can't appear in the text (for example `StartSel=[[` and `StopSel=]]`), escape the whole headline in your application, and only then replace the markers with real `<mark>` tags.
:::

### Searching several columns

A trip has a title and notes. A match in the title is worth more than a match in the notes. The function **`setweight(vector, 'A')`** marks all the words of a vector with a weight, from `A` (the highest) to `D`. You build the document from the columns, with `||` joining two vectors:

```sql
SELECT title,
       round(ts_rank(doc, q)::numeric, 3) AS rank
FROM trips,
     LATERAL (
       SELECT setweight(to_tsvector('english', title), 'A')
              || setweight(to_tsvector('english', coalesce(notes, '')), 'B')
              AS doc
     ) AS d,
     websearch_to_tsquery('english', 'lisbon walk') AS q
WHERE doc @@ q
ORDER BY rank DESC, id;
```

Output:

```text
      title       | rank
------------------+-------
 Lisbon in March  | 0.602
 Lisbon and Porto | 0.526
(2 rows)
```

Both trips have "Lisbon" and a form of "walk". "Lisbon in March" has "Lisbon" in the title, with the weight `A`, so it goes first. Without the weights, "Lisbon and Porto" would be first, because it has two "walked" in its notes. `setweight` is how you tell PostgreSQL which column matters most. (`LATERAL` lets the subquery see the columns of `trips`; here it only gives the document a name.)

### Making it fast

The queries so far compute `to_tsvector(...)` for **every row** each time you search. That is fine for ten trips, and slow for a big table. The fix has two parts, both from earlier lessons:

1. Compute the vector **once**, and store it in a column: a **stored generated column** (lesson 10.06). PostgreSQL keeps it up to date when the title or the notes change.
2. Put a **GIN index** (lesson 10.07) on that column. GIN stores, for every word, the list of the rows that contain it, which is exactly what a word search needs.

```sql
ALTER TABLE trips
  ADD COLUMN search tsvector
    GENERATED ALWAYS AS (
      setweight(to_tsvector('english', title), 'A')
      || setweight(to_tsvector('english', coalesce(notes, '')), 'B')
    ) STORED;

CREATE INDEX idx_trips_search ON trips USING gin (search);
```

Output:

```text
ALTER TABLE
CREATE INDEX
```

Look at the stored vector of the Kyoto trip. Each word now carries its weight, as a letter after the position:

```sql
SELECT search
FROM trips
WHERE id = 9;
```

Output:

```text
                                                                              search
------------------------------------------------------------------------------------------------------------------------------------------------------------------
 'day':10B 'earli':21B 'hous':7B 'june':3A 'kyoto':1A 'morn':24B 'nara':13B 'old':19B 'plan':4B 'street':20B 'tea':6B 'templ':5B 'trip':11B 'walk':17B 'want':15B
(1 row)
```

The search itself becomes short, and the same for every table:

```sql
SELECT title,
       round(ts_rank(search, q)::numeric, 3) AS rank
FROM trips, websearch_to_tsquery('english', 'temples or tea') AS q
WHERE search @@ q
ORDER BY rank DESC, id;
```

Output:

```text
      title      | rank
-----------------+-------
 Kyoto in June   | 0.243
 Tokyo and Osaka | 0.122
(2 rows)
```

Two details of the column definition matter:

- **`STORED` is required.** In PostgreSQL 18 a generated column is `VIRTUAL` by default, and an index on a virtual column is refused (see "Common mistakes").
- **The configuration is written in the expression** (`to_tsvector('english', ...)`). A generated column and an index may only use **immutable** functions, whose result depends only on their arguments. `to_tsvector('english', ...)` is immutable. `to_tsvector(notes)` is not, because it would depend on the setting `default_text_search_config`.

To see the index work, you need a table that is big enough for the planner to want it. Add 300,000 expenses with made-up descriptions of meals (`setseed` and `generate_series` are from lesson 10.03 and 10.07, so the rows are the same on your computer), and give `expenses` the same kind of column:

```sql
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
SELECT 1 + floor(random() * 10)::int,
       'food',
       (ARRAY['Fresh', 'Spicy', 'Local', 'Cheap', 'Late', 'Early',
              'Sweet', 'Grilled', 'Smoked', 'Fried'])
         [1 + floor(random() * 10)::int]
       || ' ' ||
       (ARRAY['fish', 'soup', 'coffee', 'bread', 'noodles', 'cake', 'tea',
              'pizza', 'salad', 'ice cream', 'sandwiches', 'dumplings',
              'pastries', 'rice', 'wine', 'beer', 'juice', 'cheese',
              'sausages', 'tacos'])
         [1 + floor(random() * 20)::int]
       || ' at the ' ||
       (ARRAY['station', 'market', 'harbour', 'square', 'park', 'hotel',
              'beach', 'castle'])
         [1 + floor(random() * 8)::int],
       round((2 + random() * 40)::numeric, 2),
       DATE '2024-01-01' + floor(random() * 700)::int
FROM (SELECT setseed(0.42)) AS seed,
     generate_series(1, 300000);

ALTER TABLE expenses
  ADD COLUMN search tsvector
    GENERATED ALWAYS AS (to_tsvector('english', description)) STORED;

VACUUM ANALYZE expenses;
```

Output:

```text
INSERT 0 300000
ALTER TABLE
VACUUM
```

Now ask for "grilled sausages". First compute the vector for every row, as the earlier queries did. `EXPLAIN (ANALYZE, BUFFERS OFF)` is from lesson 10.07:

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT count(*) AS found
FROM expenses
WHERE to_tsvector('english', description)
      @@ websearch_to_tsquery('english', 'grilled sausages');
```

Output (shortened to the lines that matter; the numbers are examples):

```text
->  Parallel Seq Scan on expenses  (cost=0.00..37743.89 rows=3 width=0) (actual time=0.595..204.393 rows=487.67 loops=3)
  Filter: (to_tsvector('english'::regconfig, (description)::text) @@ '''grill'' & ''sausag'''::tsquery)
  Rows Removed by Filter: 99523
Execution Time: 206.405 ms
```

Every row was read, and `to_tsvector` ran 300,000 times: about 200 milliseconds on the machine that wrote this lesson. With the stored column, there is no computation, but the plan still reads the whole table. Now add the index and ask again:

```sql
CREATE INDEX idx_expenses_search ON expenses USING gin (search);
```

Output:

```text
CREATE INDEX
```

```sql
EXPLAIN (ANALYZE, BUFFERS OFF)
SELECT count(*) AS found
FROM expenses
WHERE search @@ websearch_to_tsquery('english', 'grilled sausages');
```

Output (shortened to the lines that matter; the numbers are examples):

```text
->  Bitmap Heap Scan on expenses  (cost=41.69..3318.13 rows=1545 width=0) (actual time=0.916..1.993 rows=1463.00 loops=1)
  Recheck Cond: (search @@ '''grill'' & ''sausag'''::tsquery)
  ->  Bitmap Index Scan on idx_expenses_search  (cost=0.00..41.30 rows=1545 width=0) (actual time=0.791..0.791 rows=1463.00 loops=1)
        Index Cond: (search @@ '''grill'' & ''sausag'''::tsquery)
Execution Time: 2.047 ms
```

`Bitmap Index Scan on idx_expenses_search` is the GIN index: it finds the rows that have both words, and the table is read only for them (the plans are explained in lesson 10.07). The query takes about 2 milliseconds. The result is the same as before:

```sql
SELECT count(*) AS found
FROM expenses
WHERE search @@ websearch_to_tsquery('english', 'grilled sausages');
```

Output:

```text
 found
-------
  1463
(1 row)
```

:::tip
If you don't want an extra column, you can index the **expression** instead (lesson 10.07): `CREATE INDEX ... USING gin (to_tsvector('english', description));`. The query must then contain exactly the same expression, `to_tsvector('english', description) @@ ...`, or PostgreSQL can't use the index. The stored column has the advantages that it is shorter to write, that you can read the vector, and that it is hard to get wrong.
:::

### What full-text search does not do

Full-text search compares **stems**, so it handles word forms and not mistakes. A person who types "lizbon" finds nothing:

```sql
SELECT title
FROM trips
WHERE search @@ websearch_to_tsquery('english', 'lizbon')
ORDER BY id;
```

Output:

```text
 title
-------
(0 rows)
```

The same is true for a word that is only started ("lisb"). For typos, the `pg_trgm` extension of lesson 10.07 compares **trigrams** (groups of three letters) and gives a **similarity** from 0 to 1. It is often used next to full-text search: first the words, then similar names if nothing was found.

```sql
CREATE EXTENSION pg_trgm;

SELECT title,
       round(similarity(title, 'Lizbon in March')::numeric, 2) AS similarity
FROM trips
WHERE similarity(title, 'Lizbon in March') > 0.3
ORDER BY similarity DESC, id;
```

Output:

```text
CREATE EXTENSION
      title      | similarity
-----------------+------------
 Lisbon in March |       0.68
(1 row)
```

Two last remarks. Full-text search in PostgreSQL is good enough for most applications with up to some millions of documents, and it has the great advantage that the search index is always consistent with your data, in the same transaction. If you need typo tolerance and instant suggestions for every key press, facets, or search over very large amounts of text, a separate search engine such as Elasticsearch or Meilisearch is worth its extra server and the work of keeping it in step with the database. MySQL has `FULLTEXT` indexes with `MATCH ... AGAINST` for the same job, with different syntax and fewer options.

### Putting it together

A search function for the travel journal ties the pieces together: parse what the user typed, match the weighted column, rank, and show a headline. Before you write it for Python, here is the SQL, with the text of the search as the only variable part:

```sql
SELECT title,
       round(ts_rank(search, q)::numeric, 3) AS rank,
       ts_headline(
         'english', notes, q,
         'StartSel=[, StopSel=], MaxFragments=1, MaxWords=10, MinWords=5'
       ) AS headline
FROM trips, websearch_to_tsquery('english', 'temples tea') AS q
WHERE search @@ q
ORDER BY rank DESC, id;
```

Output:

```text
     title     | rank  |                        headline
---------------+-------+---------------------------------------------------------
 Kyoto in June | 0.396 | Planned. [Temples], [tea] houses and a day trip to Nara
(1 row)
```

In an app, the text `'temples tea'` comes from the search box: your Python code passes it as a parameter (`%s`, as in lesson 3.11 and 10.11), and the rest of the query stays the same.

## 🛠 Try it

Start each exercise from the Set-up of this lesson (`setup-10-10.sql`). Every exercise is independent.

1. Show the titles of the trips whose notes talk about `beach` (any form of the word), sorted by `id`. Use `to_tsvector`, `websearch_to_tsquery` and `@@`.
   Expected output: 2 rows: `São Paulo and Rio`, `Cape Town`.
2. Show the titles of the trips whose notes have a form of `wine` but not `hot`, sorted by `id` (use the minus sign of a search box).
   Expected output: 2 rows: `Lisbon and Porto`, `Cape Town`.
3. Show the title and the rank (rounded to 3 decimals) of the trips whose notes match `market or museum`, the best match first, and `id` as the tie-breaker.
   Expected output: 5 rows. The first two are `Kraków in winter` and `Berlin long weekend`, both with the rank `0.061`; the other three have `0.030`.
4. Show the headline of the notes of trip `10` for the query `safari penguins`, with `<<` and `>>` around the matching words, `MaxWords=10` and `MinWords=5`.
   Expected output: one row with the two words marked: `<<safari>> day, <<penguins>> at the beach`.
5. Add the stored generated column `search` and the GIN index from this lesson, then print the titles that match `lisbon` with their rank (3 decimals), best match first.
   Expected output: 2 rows: `Lisbon and Porto` (`0.669`) and `Lisbon in March` (`0.608`). The notes of "Lisbon and Porto" say "Lisbon" too, so the word counts in the title (weight `A`) and in the notes (weight `B`).

:::solution
```sql
-- 1.
SELECT title
FROM trips
WHERE to_tsvector('english', notes)
      @@ websearch_to_tsquery('english', 'beach')
ORDER BY id;

-- 2.
SELECT title
FROM trips
WHERE to_tsvector('english', notes)
      @@ websearch_to_tsquery('english', 'wine -hot')
ORDER BY id;

-- 3.
SELECT title,
       round(ts_rank(to_tsvector('english', notes), q)::numeric, 3) AS rank
FROM trips, websearch_to_tsquery('english', 'market or museum') AS q
WHERE to_tsvector('english', notes) @@ q
ORDER BY rank DESC, id;

-- 4.
SELECT ts_headline(
  'english', notes,
  websearch_to_tsquery('english', 'safari penguins'),
  'StartSel=<<, StopSel=>>, MaxWords=10, MinWords=5'
) AS headline
FROM trips
WHERE id = 10;

-- 5.
ALTER TABLE trips
  ADD COLUMN search tsvector
    GENERATED ALWAYS AS (
      setweight(to_tsvector('english', title), 'A')
      || setweight(to_tsvector('english', coalesce(notes, '')), 'B')
    ) STORED;
CREATE INDEX idx_trips_search ON trips USING gin (search);

SELECT title, round(ts_rank(search, q)::numeric, 3) AS rank
FROM trips, websearch_to_tsquery('english', 'lisbon') AS q
WHERE search @@ q
ORDER BY rank DESC, id;
```
:::

## 🧾 Recap

- `LIKE` and `ILIKE` compare characters: no word forms, no ranking, and a pattern with a leading `%` can't use a B-tree. Full-text search compares **stems** of words.
- `to_tsvector('english', text)` makes a sorted list of stems with positions and without stop words. `to_tsquery`, `plainto_tsquery` and `websearch_to_tsquery` make a query, and `@@` matches them. Use `websearch_to_tsquery` for what a user typed.
- The document and the query need the same configuration (`english`, `simple`, and the other languages); name it in every call.
- `ts_rank(vector, query)` gives the order, and `ts_headline(config, text, query, options)` shows the matching words in the original text.
- `setweight(vector, 'A')` makes a column count more, and `||` joins vectors into one document: use `coalesce` for columns that can be `NULL`.
- Store the vector in a `STORED` generated column and add `USING gin`; the plan then shows a `Bitmap Index Scan`. Typos need `pg_trgm`, and a big search service may need a separate search engine.

## ⚠️ Common mistakes

**Giving plain words to `to_tsquery`.** It expects the operators of the query language between the words:

```sql
SELECT to_tsquery('english', 'old streets');
```

You'll see an error like this:

```text
ERROR:  syntax error in tsquery: "old streets"
```

Use `websearch_to_tsquery` (or `plainto_tsquery`) for text from a user, or write `old & streets`.

**Using the function without a configuration in an index or a generated column.** `to_tsvector(notes)` depends on a setting of the session, so PostgreSQL does not trust it to give the same result for the same row:

```sql
CREATE INDEX idx_bad ON trips USING gin (to_tsvector(notes));
```

You'll see an error like this:

```text
ERROR:  functions in index expression must be marked IMMUTABLE
```

Write `to_tsvector('english', notes)`. A generated column fails in the same way, with `ERROR:  generation expression is not immutable`.

**Making the generated column `VIRTUAL`.** A column without `STORED` is virtual in PostgreSQL 18, and an index on it is not possible:

```sql
ALTER TABLE trips
  ADD COLUMN search_virtual tsvector
    GENERATED ALWAYS AS (to_tsvector('english', title)) VIRTUAL;
CREATE INDEX idx_trips_virtual ON trips USING gin (search_virtual);
```

You'll see an error like this:

```text
ALTER TABLE
ERROR:  indexes on virtual generated columns are not supported
```

Add `STORED`, as in the lesson.

**Searching with another configuration than the one of the document.** The stems don't agree, and nothing matches, without any error:

```sql
SELECT title
FROM trips
WHERE search @@ websearch_to_tsquery('simple', 'walking')
ORDER BY id;
```

Output:

```text
 title
-------
(0 rows)
```

The column `search` was built with `english`, so the query needs `english` as well. If a search returns nothing and you don't know why, print both sides: `SELECT search FROM trips WHERE id = 1;` and `SELECT websearch_to_tsquery('simple', 'walking');`.

## ❓ Quiz

```quiz
- question: "The notes say \"We walked along the river\". Which search finds this row with full-text search in the `english` configuration?"
  options: ["`websearch_to_tsquery('english', 'walking')`", "`websearch_to_tsquery('english', 'wal')`", "`websearch_to_tsquery('english', 'we')`", "`websearch_to_tsquery('simple', 'walking')`"]
  answer: 0
  explanation: "Both \"walked\" and \"walking\" are reduced to the stem `walk`. A part of a word is not a stem, \"we\" is a stop word, and the `simple` query does not reduce words."
- question: "A user types `\"old streets\" -rain` in a search box. Which function should build the query?"
  options: ["`to_tsquery`", "`websearch_to_tsquery`", "`to_tsvector`", "`ts_headline`"]
  answer: 1
  explanation: "`websearch_to_tsquery` understands quotes and the minus sign and never fails on odd input. `to_tsquery` would raise a syntax error."
- question: "A trip has the word \"Lisbon\" in its title and in the notes of another trip. How do you make the title count more?"
  options: ["Use `ILIKE` on the title", "Add `DESC` to the `ORDER BY`", "Use the `simple` configuration for the title", "Give the title vector the weight `A` with `setweight`"]
  answer: 3
  explanation: "`setweight(vector, 'A')` marks the words of the title, and `ts_rank` counts weight `A` more than `B`."
- question: "Which definition makes a search column that a GIN index can use?"
  options: ["`GENERATED ALWAYS AS (to_tsvector(title)) STORED`", "`GENERATED ALWAYS AS (to_tsvector('english', title)) VIRTUAL`", "`GENERATED ALWAYS AS (to_tsvector('english', title)) STORED`", "`GENERATED ALWAYS AS (lower(title)) STORED`"]
  answer: 2
  explanation: "The configuration must be named (immutable), and the column must be `STORED`, because PostgreSQL 18 cannot index a virtual column."
- question: "A person types `lizbon` instead of `Lisbon`. What does full-text search do?"
  options: ["It finds Lisbon, because the letters are close", "It finds nothing: a typo is a different word, and `pg_trgm` is the tool for it", "It raises an error for an unknown word", "It finds Lisbon after the query is ranked"]
  answer: 1
  explanation: "Full-text search compares stems, not letters. The `pg_trgm` extension finds similar spellings."
```
