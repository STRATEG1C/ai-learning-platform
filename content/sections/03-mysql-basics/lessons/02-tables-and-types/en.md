---
title: Databases, tables, data types
summary: Create databases and tables, pick the right column types and add a primary key.
---

## 🎯 Goal

After this lesson you will be able to:

- create a database and a table;
- choose a suitable data type for each column;
- define a primary key and basic constraints.

## 📖 Explanation

### Creating a database

```sql
CREATE DATABASE IF NOT EXISTS shop CHARACTER SET utf8mb4;
USE shop;
```

`utf8mb4` stores all Unicode text, including Cyrillic and emoji.

### Creating a table

```sql
CREATE TABLE products (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  in_stock BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
);
```

### Common data types

| Type | Use it for |
|---|---|
| `INT`, `BIGINT` | whole numbers |
| `DECIMAL(10, 2)` | money: exact decimals |
| `VARCHAR(n)` | short text up to `n` characters |
| `TEXT` | long text |
| `BOOLEAN` | true or false (stored as `TINYINT(1)`) |
| `DATE`, `DATETIME` | dates and timestamps |

:::tip
Store money in `DECIMAL`, never in `FLOAT`. Floats cannot represent values like `0.1` exactly.
:::

### Constraints

- `PRIMARY KEY` uniquely identifies a row.
- `NOT NULL` forbids missing values.
- `UNIQUE` forbids duplicates.
- `DEFAULT` fills in a value when you give none.

### Inspecting and changing tables

```sql
SHOW TABLES;
DESCRIBE products;
ALTER TABLE products ADD COLUMN description TEXT;
DROP TABLE products;
```

:::warning
`DROP TABLE` deletes the table and all its data immediately. There is no undo.
:::

## 🛠 Try it

1. Create the database `shop` and the table `products` above.
2. Run `DESCRIBE products;` and read each column.
3. Create a table `customers` with `id`, `email` (unique) and `full_name`.
4. Add a `phone` column to `customers`.

:::solution
```sql
CREATE TABLE customers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL UNIQUE,
  full_name VARCHAR(100) NOT NULL,
  PRIMARY KEY (id)
);

ALTER TABLE customers ADD COLUMN phone VARCHAR(20);
```
:::

## ⚠️ Common mistakes

- Using `FLOAT` for prices.
- Choosing `VARCHAR(10)` for something that grows, like names or addresses.
- Forgetting `USE shop;` and creating tables in the wrong database.

## ❓ Quiz

```quiz
- question: Which type is best for money?
  options: ["FLOAT", "DECIMAL(10, 2)", "VARCHAR(10)"]
  answer: 1
  explanation: "DECIMAL stores exact values."
- question: What does `PRIMARY KEY` guarantee?
  options: ["Each row has a unique, non-null identifier", "The column is encrypted", "The column is indexed alphabetically"]
  answer: 0
- question: Which command shows the columns of a table?
  options: ["SHOW COLUMNS ONLY", "LIST products;", "DESCRIBE products;"]
  answer: 2
```

## 🧾 Recap

- `CREATE DATABASE` and `CREATE TABLE` define your structure.
- Pick types carefully: `DECIMAL` for money, `utf8mb4` for text.
- Constraints keep bad data out.
