---
title: "Boss: design the course app's database schema"
summary: "Design the tables for the Python Journey app: users, lessons and progress."
---

## 🎯 Goal

Design a database schema for the course app that you are using right now, and write it as working SQL.

## 📖 Explanation

### The task

The Phase 2 version of Python Journey must store users, lessons and each user's progress. Create a file `schema.sql` that builds the database from scratch.

Requirements:

- users sign in with a unique email and have a display name;
- lessons have a slug, a type (`lesson` or `boss`), XP and a duration;
- each user can complete each lesson at most once, and we record when;
- the total XP of a user must be computable from the data with one query.

```sql
-- file: schema.sql
CREATE DATABASE IF NOT EXISTS journey CHARACTER SET utf8mb4;
USE journey;

CREATE TABLE users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL UNIQUE,
  display_name VARCHAR(50) NOT NULL,
  PRIMARY KEY (id)
);
```

:::note
Relationships between tables (foreign keys) have their own lesson later in this section. For now, use plain `INT` columns for references and explain in a comment how they relate.
:::

## 🛠 Try it

Acceptance checklist:

- [ ] `schema.sql` runs on an empty MySQL server without errors
- [ ] there are at least three tables: `users`, `lessons`, `progress`
- [ ] every table has a primary key
- [ ] emails are unique, and no required column allows `NULL`
- [ ] a user cannot complete the same lesson twice
- [ ] you can insert sample rows and run a `SELECT` that returns total XP per user

:::solution
A starting point for the progress table:

```sql
CREATE TABLE progress (
  user_id INT UNSIGNED NOT NULL,
  lesson_id INT UNSIGNED NOT NULL,
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, lesson_id)
);
```

The composite primary key stops a user from completing the same lesson twice.
:::

## ⚠️ Common mistakes

- Storing a user's total XP in the `users` table. It can go out of date; compute it instead.
- Forgetting that a composite key needs both columns in the table definition.
- Using `FLOAT` or `VARCHAR` for numbers you need to add up.

## 🧾 Recap

You turned requirements into tables, keys and constraints. In later lessons you will add real relationships, indexes and migrations to this design.
