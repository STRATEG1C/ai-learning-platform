---
title: Databases, tables & data types
summary: Create and drop databases, design the trips table with the right data types and constraints, change it with ALTER TABLE, and keep the schema in a .sql file.
---

## 🎯 Goal

Before a database can hold data, you must describe its shape: which tables exist, which columns each has, and what kind of data every column accepts. This description is called the **schema**, and a careful schema prevents many bugs before they happen.

In this lesson you will learn:

- create, switch to and drop databases
- create a table and choose a data type for each column
- add rules to columns with constraints such as `NOT NULL` and `PRIMARY KEY`
- inspect and change a table with `DESCRIBE` and `ALTER TABLE`
- save a schema in a `.sql` file and run it with Docker

## 📖 Explanation

Start the container if it is not running (`docker start journey-mysql`), and open the client as in lesson 3.01: `docker exec -it journey-mysql mysql -u root -p`.

### Databases

One MySQL server holds many **databases**. A database is a named group of tables, usually one per application. You already know the command that lists them:

```sql
SHOW DATABASES;
```

Output:

```text
+--------------------+
| Database           |
+--------------------+
| information_schema |
| mysql              |
| performance_schema |
| sys                |
| travel_journal     |
+--------------------+
```

`CREATE DATABASE` makes a new one. We make a practice database that we can delete later:

```sql
CREATE DATABASE playground CHARACTER SET utf8mb4;
```

Output:

```text
Query OK, 1 row affected (0.01 sec)
```

`Query OK` means that the statement worked, and `1 row affected` counts the change. The timing in brackets is an example. Now we tell the client which database to work in:

```sql
USE playground;
SELECT DATABASE();
```

Output:

```text
+------------+
| DATABASE() |
+------------+
| playground |
+------------+
```

`USE` sets the **current database**. Every table you create or query now belongs to it, until you run `USE` again. `DATABASE()` shows the current one. To delete a database with everything inside, use `DROP DATABASE`:

```sql
DROP DATABASE playground;
```

:::warning
`DROP DATABASE` has no undo and no "are you sure?". All tables and rows inside are gone at once. Read the name twice.
:::

What if the database does not exist, or already exists? MySQL stops with an error:

```sql
DROP DATABASE playground;
```

You'll see an error like this:

```text
ERROR 1008 (HY000): Can't drop database 'playground'; database doesn't exist
```

For scripts that you run many times, add `IF EXISTS` to `DROP`, and `IF NOT EXISTS` to `CREATE`. Then the statement does nothing, without an error, when there is nothing to do:

```sql
DROP DATABASE IF EXISTS playground;
CREATE DATABASE IF NOT EXISTS travel_journal;
SHOW WARNINGS;
```

Output:

```text
+-------+------+---------------------------------------------------------+
| Level | Code | Message                                                 |
+-------+------+---------------------------------------------------------+
| Note  | 1007 | Can't create database 'travel_journal'; database exists |
+-------+------+---------------------------------------------------------+
```

The second statement skipped the creation, because `travel_journal` exists since lesson 3.01. MySQL tells you this with a **warning**, and `SHOW WARNINGS` shows it. A warning is not an error.

### Character sets

A **character set** decides which characters a text column can store. We used `CHARACTER SET utf8mb4` above. It is the MySQL version of UTF-8, the encoding you met with files in lesson 1.25. It stores every language, "São Paulo", "Kraków" and emoji. In MySQL 8.4 it is already the default, which you can check:

```sql
USE travel_journal;
SELECT @@character_set_database;
```

Output:

```text
+--------------------------+
| @@character_set_database |
+--------------------------+
| utf8mb4                  |
+--------------------------+
```

:::note
In MySQL, the older name `utf8` means a limited version that cannot store emoji. Use `utf8mb4`, and you never have the problem.
:::

### Your first table

A **table** is created with `CREATE TABLE`: the name, then the columns in brackets. Each column has a name and a **data type**. We start with a small `trips` table:

```sql
CREATE TABLE trips (
  id INT,
  city VARCHAR(100),
  country VARCHAR(100)
);
SHOW TABLES;
DESCRIBE trips;
```

Output:

```text
+--------------------------+
| Tables_in_travel_journal |
+--------------------------+
| trips                    |
+--------------------------+
+---------+--------------+------+-----+---------+-------+
| Field   | Type         | Null | Key | Default | Extra |
+---------+--------------+------+-----+---------+-------+
| id      | int          | YES  |     | NULL    |       |
| city    | varchar(100) | YES  |     | NULL    |       |
| country | varchar(100) | YES  |     | NULL    |       |
+---------+--------------+------+-----+---------+-------+
```

`SHOW TABLES` lists the tables of the current database. `DESCRIBE trips` shows each column: its type, whether it accepts `NULL` (no value), and more. You will use `DESCRIBE` all the time.

This table works, but it accepts nonsense: a trip without a city, or two rows with the same id. To fix that, we need better types and rules.

### Data types

The type of a column limits what you can store in it, and decides how much space it takes. These are the types you need first:

| Type | Stores | Example in `trips` |
|---|---|---|
| `INT` | whole numbers, about ±2.1 billion | `nights` |
| `DECIMAL(p, s)` | exact decimal numbers | `cost` |
| `VARCHAR(n)` | text of up to `n` characters | `city`, `country` |
| `TEXT` | long text, no limit that you choose | `notes` |
| `DATE` | a calendar date, written `'2024-03-14'` | `start_date` |
| `BOOLEAN` | true or false | `is_favorite` |

Some details for each:

- **Integers.** `INT` uses 4 bytes. `TINYINT` (1 byte, up to 127), `SMALLINT` (2 bytes) and `BIGINT` (8 bytes) exist for smaller and bigger numbers. When unsure, use `INT`.
- **`DECIMAL(p, s)`** keeps exactly `p` digits in total, `s` of them after the decimal point. `DECIMAL(8, 2)` holds numbers up to `999999.99`. Use it for money.
- **`VARCHAR(n)` and `TEXT`.** Use `VARCHAR` for short text with a clear limit (names, codes). Use `TEXT` for long free text such as notes.
- **`DATETIME` and `TIMESTAMP`** store a date and a time, for example `'2024-03-14 18:30:00'`. `DATETIME` keeps the value as you wrote it. `TIMESTAMP` is stored in UTC, converts to the session's time zone, and only works until the year 2038.
- **`BOOLEAN`** is another name for `TINYINT(1)`. MySQL stores `TRUE` as `1` and `FALSE` as `0`.

Why `DECIMAL` for money, and not `FLOAT` or `DOUBLE`? You met the reason in lesson 1.05: floating-point numbers are binary approximations, and `0.1 + 0.2` is not exactly `0.3`. The same happens in SQL when the numbers are floats. In MySQL, a number like `0.1` is an exact decimal, and a number written with an exponent, like `0.1E0`, is a float:

```sql
SELECT 0.1 + 0.2;
SELECT 0.1E0 + 0.2E0;
```

Output:

```text
+-----------+
| 0.1 + 0.2 |
+-----------+
|       0.3 |
+-----------+
+---------------------+
| 0.1E0 + 0.2E0       |
+---------------------+
| 0.30000000000000004 |
+---------------------+
```

A bill that is one cent wrong is a bug. `DECIMAL` stores exactly what you write.

Two more types exist that we do not use yet. `ENUM` limits a column to a list of words, and `JSON` stores a JSON document. Both have their place, but plain columns are the better start.

### Constraints

A **constraint** is a rule that MySQL checks for you. Every `INSERT` and `UPDATE` must follow the rules, or it fails. This protects your data from bugs in the programs that write to it.

- **`NOT NULL`**: the column must have a value. Without it, a column accepts `NULL`.
- **`DEFAULT value`**: the value to use when an `INSERT` does not give one. `nights INT NOT NULL DEFAULT 1` means "one night, unless said otherwise".
- **`PRIMARY KEY`**: every row needs a unique id, so you can point to exactly one row. A primary key must be unique and `NOT NULL`. Lesson 3.06 explains keys in depth.
- **`AUTO_INCREMENT`**: MySQL fills an `INT` column with 1, 2, 3, and so on, for each new row. You do not choose the ids yourself.
- **`UNIQUE`**: no two rows may have the same value (or the same combination of values). We will use it so that the same city and start date cannot be saved twice.
- **`CHECK`**: a condition that every row must satisfy. We will use `nights >= 1`, so a trip can not have zero or negative nights.

### The finished trips table

Now we put everything together. Instead of typing a long statement in the client, we save it in a file. Create a file `schema.sql` on your computer:

```sql
-- file: schema.sql
-- The schema of the travel journal.

DROP TABLE IF EXISTS trips;

CREATE TABLE trips (
  id INT NOT NULL AUTO_INCREMENT,
  city VARCHAR(100) NOT NULL,
  country VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  nights INT NOT NULL DEFAULT 1,
  cost DECIMAL(8, 2),                  -- NULL until the cost is known
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  PRIMARY KEY (id),
  CONSTRAINT uq_trips_city_start UNIQUE (city, start_date),
  CONSTRAINT chk_trips_nights CHECK (nights >= 1)
);
```

Read it from the top. `--` starts a **comment**: MySQL ignores the rest of the line. `cost` has no `NOT NULL`, because a planned trip has no cost yet. `PRIMARY KEY (id)` makes `id` the primary key. The `UNIQUE` and `CHECK` rules get a name with `CONSTRAINT name`, so that error messages say which rule failed.

The file starts with `DROP TABLE IF EXISTS trips`, so you can run it again at any time to get a clean, empty table. Run the file from your terminal, in the folder where you saved it:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < schema.sql
```

On Windows, use `cmd`, which passes the file to the command as it is:

```bash
cmd /c "docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < schema.sql"
```

This is different from the interactive command in three ways:

- `-i` (no `t`): the command only reads the file, so it needs no keyboard session.
- `-e MYSQL_PWD=journey` gives the password through an environment variable. With `-p`, the client would ask for a password from the keyboard, and that does not mix with a file as input. Putting the password in `-p...` on the command line works, but prints a warning.
- `travel_journal` at the end is the database to use, like `USE`.

When it works, you see no output. For a script, no output is good news. Now look at the table:

```sql
USE travel_journal;
DESCRIBE trips;
```

Output:

```text
+-------------+--------------+------+-----+---------+----------------+
| Field       | Type         | Null | Key | Default | Extra          |
+-------------+--------------+------+-----+---------+----------------+
| id          | int          | NO   | PRI | NULL    | auto_increment |
| city        | varchar(100) | NO   | MUL | NULL    |                |
| country     | varchar(100) | NO   |     | NULL    |                |
| start_date  | date         | NO   |     | NULL    |                |
| nights      | int          | NO   |     | 1       |                |
| cost        | decimal(8,2) | YES  |     | NULL    |                |
| is_favorite | tinyint(1)   | NO   |     | 0       |                |
| notes       | text         | YES  |     | NULL    |                |
+-------------+--------------+------+-----+---------+----------------+
```

`PRI` marks the primary key. `MUL` on `city` means that the `UNIQUE` rule starts with this column, and the city alone can repeat. Only the pair (`city`, `start_date`) must be unique. `DESCRIBE` also shows `tinyint(1)` for the `BOOLEAN`.

To see the exact statement that MySQL keeps for a table, use `SHOW CREATE TABLE`. The ending `\G` shows the result vertically, which is easier to read for a long value:

```sql
SHOW CREATE TABLE trips\G
```

Output:

```text
*************************** 1. row ***************************
       Table: trips
Create Table: CREATE TABLE `trips` (
  `id` int NOT NULL AUTO_INCREMENT,
  `city` varchar(100) NOT NULL,
  `country` varchar(100) NOT NULL,
  `start_date` date NOT NULL,
  `nights` int NOT NULL DEFAULT '1',
  `cost` decimal(8,2) DEFAULT NULL,
  `is_favorite` tinyint(1) NOT NULL DEFAULT '0',
  `notes` text,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_trips_city_start` (`city`,`start_date`),
  CONSTRAINT `chk_trips_nights` CHECK ((`nights` >= 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
```

MySQL writes the names in backticks. You need backticks only when a name is a reserved word, such as `order`, or contains a space. Better to choose other names.

### Changing and dropping a table

Requirements change, so tables change. `ALTER TABLE` modifies an existing table. Add a column:

```sql
ALTER TABLE trips ADD COLUMN rating TINYINT;
DESCRIBE trips;
```

Output:

```text
+-------------+--------------+------+-----+---------+----------------+
| Field       | Type         | Null | Key | Default | Extra          |
+-------------+--------------+------+-----+---------+----------------+
| id          | int          | NO   | PRI | NULL    | auto_increment |
| city        | varchar(100) | NO   | MUL | NULL    |                |
| country     | varchar(100) | NO   |     | NULL    |                |
| start_date  | date         | NO   |     | NULL    |                |
| nights      | int          | NO   |     | 1       |                |
| cost        | decimal(8,2) | YES  |     | NULL    |                |
| is_favorite | tinyint(1)   | NO   |     | 0       |                |
| notes       | text         | YES  |     | NULL    |                |
| rating      | tinyint      | YES  |     | NULL    |                |
+-------------+--------------+------+-----+---------+----------------+
```

To change the definition of a column, use `MODIFY COLUMN` and write the **whole** new definition. To rename it, use `RENAME COLUMN`. To remove it, use `DROP COLUMN`:

```sql
ALTER TABLE trips MODIFY COLUMN rating TINYINT NOT NULL DEFAULT 3;
ALTER TABLE trips RENAME COLUMN rating TO stars;
ALTER TABLE trips DROP COLUMN stars;
```

:::warning
`DROP COLUMN` deletes the column and all its data. Also, `MODIFY COLUMN` replaces the full definition: if you forget `NOT NULL` or the `DEFAULT`, they are removed.
:::

The table is back to the shape from `schema.sql`. To delete a whole table with its rows, use `DROP TABLE`. We try it on a scratch table:

```sql
CREATE TABLE scratch (id INT);
DROP TABLE scratch;
DROP TABLE IF EXISTS scratch;
```

The last line does nothing and shows no error, because of `IF EXISTS`. Like `DROP DATABASE`, `DROP TABLE` cannot be undone.

### SQL style

Keywords are **not** case-sensitive: `select`, `Select` and `SELECT` are the same. We write keywords in UPPERCASE and names in lowercase, so that you can tell them apart at a glance. Use these rules:

- names in `snake_case`, like `start_date`, as in Python
- table names in the **plural** (`trips`), because a table holds many rows
- one column definition per line in `CREATE TABLE`
- every statement ends with `;`

Besides `--` (with a space after it), MySQL accepts `#` and `/* ... */` for comments. Comments explain **why**, not what.

## 🛠 Try it

Each exercise runs in the client. Start with the `playground` database not existing, as at the end of the explanation.

1. Create the database `playground` with the character set `utf8mb4`, make it the current database, and show its name with `SELECT DATABASE();`.
   Expected output: a table with the header `DATABASE()` and one row `playground`.
2. In `playground`, create a table `places` with: an integer `id` that is the primary key and fills automatically, a text `name` of up to 80 characters that is required, and a `visited` yes/no column that is required and `FALSE` by default. Run `DESCRIBE places;`.
   Expected output: a table with these three rows: `id int NO PRI NULL auto_increment`, `name varchar(80) NO NULL` and `visited tinyint(1) NO 0`.
3. Add an optional column `country` with up to 60 characters, and remove the column `visited`. Run `DESCRIBE places;` again.
   Expected output: the columns `id`, `name` and `country`. `country` is `varchar(60)`, `YES`, `NULL`.
4. Delete the `playground` database in a way that does not fail if it is missing, and run `SHOW DATABASES;`.
   Expected output: five databases, with `travel_journal` as the last one and no `playground`.

:::solution
```sql
-- 1.
CREATE DATABASE playground CHARACTER SET utf8mb4;
USE playground;
SELECT DATABASE();

-- 2.
CREATE TABLE places (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  visited BOOLEAN NOT NULL DEFAULT FALSE
);
DESCRIBE places;

-- 3.
ALTER TABLE places ADD COLUMN country VARCHAR(60);
ALTER TABLE places DROP COLUMN visited;
DESCRIBE places;

-- 4.
DROP DATABASE IF EXISTS playground;
SHOW DATABASES;
```
:::

## 🧾 Recap

- `CREATE DATABASE`, `USE` and `DROP DATABASE` manage databases, and `IF [NOT] EXISTS` makes scripts safe to repeat.
- `utf8mb4` is the character set that stores every language and emoji, and it is the default in MySQL 8.4.
- Choose the type for each column: `INT`, `DECIMAL(p, s)` for money, `VARCHAR(n)`, `TEXT`, `DATE`, `DATETIME` / `TIMESTAMP` and `BOOLEAN`.
- Constraints protect the data: `NOT NULL`, `DEFAULT`, `PRIMARY KEY AUTO_INCREMENT`, `UNIQUE` and `CHECK`.
- `SHOW TABLES`, `DESCRIBE` and `SHOW CREATE TABLE` show the schema, and `ALTER TABLE` and `DROP TABLE` change it.
- Save the schema in a `.sql` file, with `--` comments, and run it with `docker exec -i -e MYSQL_PWD=... < file.sql`.

## ⚠️ Common mistakes

**Forgetting the current database.** Right after you connect without a database, a table statement fails:

```sql
CREATE TABLE cities (id INT);
```

You'll see an error like this:

```text
ERROR 1046 (3D000): No database selected
```

Run `USE travel_journal;` first, or start the client with the database name: `docker exec -it journey-mysql mysql -u root -p travel_journal`.

**Creating a table that already exists.**

```sql
CREATE TABLE trips (id INT);
```

You'll see an error like this:

```text
ERROR 1050 (42S01): Table 'trips' already exists
```

Use `CREATE TABLE IF NOT EXISTS`, or `DROP TABLE IF EXISTS` first, as `schema.sql` does. With `IF NOT EXISTS`, an existing table is **not** updated to your new definition: use `ALTER TABLE` for that.

**Writing `VARCHAR` without a length.**

```sql
CREATE TABLE tags (name VARCHAR);
```

You'll see an error like this:

```text
ERROR 1064 (42000): You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near ')' at line 1
```

`VARCHAR` always needs the maximum length: `VARCHAR(50)`.

**A number that does not fit the type.** A `DECIMAL(8, 2)` column has room for six digits before the point:

```sql
CREATE TABLE prices (amount DECIMAL(8, 2));
INSERT INTO prices VALUES (1234567.89);
```

You'll see an error like this:

```text
ERROR 1264 (22003): Out of range value for column 'amount' at row 1
```

Choose the precision for the largest number you expect, for example `DECIMAL(10, 2)`. The statement `INSERT` is the topic of the next lesson.

## ❓ Quiz

```quiz
- question: "Which column can hold the value `1234567.89`?"
  options: ["`DECIMAL(8, 2)`", "`DECIMAL(9, 2)`", "`DECIMAL(8, 3)`"]
  answer: 1
  explanation: "`DECIMAL(9, 2)` has 7 digits before the point and 2 after. `DECIMAL(8, 2)` has only 6 digits before the point, and `DECIMAL(8, 3)` only 5."
- question: "Why is `DECIMAL` better than `FLOAT` for prices?"
  options: ["It uses less disk space", "It stores exactly the digits you write", "It accepts text such as `12 EUR`", "It is faster for all calculations"]
  answer: 1
  explanation: "`FLOAT` is a binary approximation, so values like 0.1 are not exact. `DECIMAL` keeps the exact decimal value, which money needs."
- question: "A setup script must run many times without errors, even when `playground` does not exist. Which statement helps?"
  options: ["`DROP DATABASE playground;`", "`DROP DATABASE IF EXISTS playground;`", "`DELETE DATABASE playground;`", "`USE playground;`"]
  answer: 1
  explanation: "`IF EXISTS` turns the missing database into a harmless warning, so the script goes on."
- question: "What does `id INT NOT NULL AUTO_INCREMENT` do when you add a row without giving an id?"
  options: ["The statement fails, because `id` is required", "MySQL stores `NULL` in `id`", "MySQL fills `id` with the next free number"]
  answer: 2
  explanation: "`AUTO_INCREMENT` makes MySQL choose the next number, so `NOT NULL` is no problem."
- question: "Which statement removes the column `notes` from `trips`, and its data?"
  options: ["`ALTER TABLE trips DROP COLUMN notes;`", "`DROP TABLE trips.notes;`", "`ALTER TABLE trips MODIFY COLUMN notes;`", "`DELETE COLUMN notes FROM trips;`"]
  answer: 0
  explanation: "`ALTER TABLE ... DROP COLUMN` removes a column. `DROP TABLE` removes a whole table."
```
