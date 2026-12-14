---
title: MySQL Basics
summary: Store and query data with MySQL in Docker, design tables, and connect them to Python with PyMySQL, SQLAlchemy and Alembic, and tour PostgreSQL.
groups:
  mysql: MySQL
  postgresql: PostgreSQL
---

Deep in the mines, data is the treasure. In this section you learn how a relational database keeps information in tables, and how to ask it questions with SQL.

You will run MySQL in Docker, design tables with the right data types, and use the four everyday operations: insert, select, update and delete. Later lessons add filtering, joins, indexes, transactions and schema design.

Then you bring the database to Python: you will talk to MySQL with PyMySQL without opening the door to SQL injection, map tables to Python classes with the SQLAlchemy ORM, and change your schema safely over time with migrations in Alembic.

The section ends with a tour of PostgreSQL, the other big open source database. On the same travel journal you will see what it adds: `RETURNING`, upserts, recursive queries, window functions, `JSONB` and more.

The boss level asks you to design the database schema for the course app itself.
