---
title: "CRUD: INSERT / SELECT / UPDATE / DELETE"
summary: Create, read, update and delete rows with the four core SQL statements.
---

## 🎯 Goal

After this lesson you will be able to:

- add rows with `INSERT`;
- read them with `SELECT`;
- change them with `UPDATE` and remove them with `DELETE`.

## 📖 Explanation

CRUD stands for **C**reate, **R**ead, **U**pdate, **D**elete. We use the `products` table from the previous lesson.

### INSERT

```sql
INSERT INTO products (name, price)
VALUES ('Notebook', 3.50);

INSERT INTO products (name, price, in_stock)
VALUES ('Pen', 1.20, TRUE), ('Backpack', 45.00, FALSE);
```

Columns you skip get their `DEFAULT`; `AUTO_INCREMENT` fills `id`.

### SELECT

```sql
SELECT * FROM products;
SELECT name, price FROM products;
SELECT name FROM products WHERE price < 5;
```

:::tip
In real code, list the columns you need instead of `*`. The query stays correct when columns are added later.
:::

### UPDATE

```sql
UPDATE products
SET price = 3.75
WHERE name = 'Notebook';
```

### DELETE

```sql
DELETE FROM products
WHERE in_stock = FALSE;
```

:::warning
`UPDATE` or `DELETE` **without** `WHERE` changes every row. Write the `WHERE` first, and run the same condition in a `SELECT` before you modify data.
:::

### Using it from Python

```python
# file: crud_demo.py
# Shows the idea only; PyMySQL is covered in a later lesson.
query = "UPDATE products SET price = %s WHERE id = %s"
params = (3.75, 1)
print(query % params)
```

## 🛠 Try it

1. Insert three products of your own.
2. Select only the names of products that are in stock.
3. Raise the price of every product under `5` by 10%.
4. Delete the products that are not in stock, after checking them with `SELECT`.

:::solution
```sql
SELECT name FROM products WHERE in_stock = TRUE;

UPDATE products SET price = price * 1.10 WHERE price < 5;

SELECT * FROM products WHERE in_stock = FALSE;
DELETE FROM products WHERE in_stock = FALSE;
```
:::

## ⚠️ Common mistakes

- Missing `WHERE` on `UPDATE` or `DELETE`.
- Using double quotes for text: write `'Pen'` with single quotes.
- Using `= NULL`. Write `IS NULL` instead.

## ❓ Quiz

```quiz
- question: Which statement adds a new row?
  options: ["INSERT INTO", "UPDATE", "SELECT"]
  answer: 0
- question: What happens if you run `DELETE FROM products;`?
  options: ["Nothing; WHERE is required", "Every row is deleted", "The table is dropped"]
  answer: 1
  explanation: "Without WHERE, DELETE removes all rows, though the table itself stays."
- question: How do you check for a missing value?
  options: ["= NULL", "IS NULL", "== NULL"]
  answer: 1
```

## 🧾 Recap

- `INSERT`, `SELECT`, `UPDATE`, `DELETE` cover everyday data work.
- Always use `WHERE` when changing or deleting, and test it with `SELECT` first.
