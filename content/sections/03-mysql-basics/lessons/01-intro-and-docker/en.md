---
title: Relational databases & running MySQL in Docker
summary: Understand tables, rows and SQL, then run a MySQL server in a Docker container.
---

## 🎯 Goal

After this lesson you will be able to:

- explain what a relational database is and what SQL does;
- start a MySQL server with Docker;
- connect to it and run your first query.

## 📖 Explanation

### What is a relational database?

A relational database stores data in **tables**. A table has **columns** (the fields) and **rows** (the records). You talk to the database in **SQL** (Structured Query Language).

| id | name | email |
|---|---|---|
| 1 | Ada | ada@example.com |
| 2 | Linus | linus@example.com |

Each row is one user; each column is one fact about the user.

### Running MySQL with Docker

Docker runs software in isolated containers, so you do not install MySQL on your machine. Install Docker Desktop, then run:

```bash
docker run --name course-mysql \
  -e MYSQL_ROOT_PASSWORD=secret \
  -e MYSQL_DATABASE=course \
  -p 3306:3306 \
  -v course-mysql-data:/var/lib/mysql \
  -d mysql:8.4
```

What the flags mean:

- `--name` gives the container a name;
- `-e` sets environment variables (the root password and a first database);
- `-p 3306:3306` makes the server reachable on port 3306;
- `-v` stores data in a named volume, so it survives a restart;
- `-d` runs it in the background.

:::warning
`secret` is fine for learning on your own computer. Never use a password like this on a server.
:::

### Connecting

```bash
docker exec -it course-mysql mysql -uroot -p course
```

Enter the password. The prompt becomes `mysql>`. Try:

```sql
SELECT VERSION();
SHOW DATABASES;
SELECT 2 + 3 AS result;
```

:::note
SQL keywords are case-insensitive, but writing them in uppercase makes queries easier to read. Every statement ends with `;`.
:::

## 🛠 Try it

1. Start the container and check it with `docker ps`.
2. Connect with the `mysql` client and run `SELECT VERSION();`.
3. Stop the container with `docker stop course-mysql`, start it again with `docker start course-mysql`.
4. Run `SELECT NOW();` and describe the result.

:::solution
```sql
SELECT NOW();
```

It returns the current date and time of the server, for example `2026-11-12 10:30:00`.
:::

## ⚠️ Common mistakes

- Port 3306 already in use because MySQL is installed locally: use `-p 3307:3306` and connect to port 3307.
- Connecting right after `docker run`. The server needs 10–20 seconds to start; check `docker logs course-mysql`.
- Removing the container with `docker rm` and expecting data to survive without a volume.

## ❓ Quiz

```quiz
- question: What does a row in a table represent?
  options: ["One record", "One field of a record", "The whole database"]
  answer: 0
- question: What does the `-p 3306:3306` flag do?
  options: ["Sets the password", "Pulls the image", "Publishes the container port on the host"]
  answer: 2
  explanation: "It maps host port 3306 to container port 3306."
- question: Why use a Docker volume for MySQL?
  options: ["To make queries faster", "To keep data after the container is removed", "To change the password"]
  answer: 1
```

## 🧾 Recap

- Relational databases keep data in tables of rows and columns; SQL is the language.
- `docker run mysql:8.4` starts a server; a volume keeps the data.
- `docker exec -it ... mysql` opens an interactive client.
