---
title: PostgreSQL Basics
summary: "Take the travel journal to PostgreSQL: RETURNING and upserts, CTEs, window functions, JSONB, indexes and EXPLAIN, MVCC, full-text search and psycopg."
groups:
  first-steps: First steps
  queries: Queries and data types
  under-the-hood: Under the hood
  server-side: Logic in the database
  python: PostgreSQL from Python
---

Further down the mines lies PostgreSQL, the other big open source database. Most of the SQL you know from MySQL works here too, and PostgreSQL adds a lot of its own.

You run PostgreSQL in Docker, work in `psql`, and load the same travel journal as in MySQL Basics. Then you see what PostgreSQL adds: `RETURNING` and upserts, recursive CTEs and `generate_series`, window functions, `JSONB` and arrays, custom types and constraints.

Under the hood, you read query plans with `EXPLAIN`, choose the right index, and learn how MVCC lets many transactions work at once. You also put logic into the database with views, functions and triggers, search text with full-text search, and finally use PostgreSQL from Python with psycopg, SQLAlchemy and Alembic.

This course builds on MySQL Basics: take that one first if SQL is new to you.
