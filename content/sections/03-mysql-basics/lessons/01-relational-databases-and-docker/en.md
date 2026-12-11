---
title: Relational databases & MySQL in Docker
summary: Learn what a relational database is, run MySQL 8.4 in a Docker container, and send your first SQL queries with the mysql client.
---

## 🎯 Goal

So far your programs have kept data in files. That works for a small tool, but real applications need something stronger: a database. In this lesson you set up the MySQL database that you will use for the rest of the section.

In this lesson you will learn:

- explain why an application uses a database instead of a JSON file
- describe tables, rows, columns and SQL in plain words
- start, stop and remove a MySQL container with Docker
- open the `mysql` client and run your first queries
- fix the most common start-up problems

## 📖 Explanation

### Why not a JSON file?

In lessons 1.26 and 2.B you saved the expense tracker in a JSON file. For one person and a few hundred expenses, that is fine. But think about what happens when the program grows:

- **Searching.** To find all expenses in one category, the program loads the whole file and loops over every item. A database finds rows without reading everything.
- **Many users at once.** If two programs write the same JSON file at the same moment, one change can overwrite the other, or the file can end up broken. A database server takes the requests one by one and keeps the data consistent.
- **Safety.** If the program crashes while writing a JSON file, you may lose the file. A database writes changes in a way that survives a crash.
- **Size.** A JSON file has to fit in memory, because you load all of it. A database can hold millions of rows on disk and return only the few you ask for.

A **database** is a program that stores data in an organized way and answers questions about it. A web application almost always has one.

### Tables, rows and columns

A **relational database** keeps data in **tables**. A table is like a spreadsheet sheet. Each **column** has a name and a type of data, and each **row** is one record. This is the idea of a `trips` table for the travel journal:

| id | city | country | start_date | nights | cost |
|---|---|---|---|---|---|
| 1 | Lisbon | Portugal | 2024-03-14 | 5 | 640.00 |
| 2 | Kraków | Poland | 2024-05-02 | 3 | 310.50 |
| 3 | São Paulo | Brazil | 2024-07-20 | 10 | 2480.00 |

The word "relational" comes from the fact that tables can **relate** to each other. Instead of writing the country name in every trip, you can keep a second table of countries, and let each trip point to one of them. You will build this in lesson 3.06. For now, one table is enough.

### Servers, clients and SQL

A database runs as a **server**: a program that waits for requests. A **client** is a program that sends requests to it. In this section the client is the `mysql` command-line tool. Later your Python code will be a client too.

The requests are written in **SQL** (Structured Query Language), a language made for working with tables. SQL is not Python. A request in SQL is called a **query** or a **statement**, and it ends with a semicolon:

```sql
SELECT 2 + 3;
```

You send the statement to the server, and the server sends back a result.

**MySQL** is one of the most used database servers. Others are **PostgreSQL**, which has more advanced features, and **SQLite**, a small database that lives in one file and has no server. They all understand SQL, with small differences. What you learn here transfers to the others. This course uses **MySQL 8.4**, the long-term support (LTS) version, which means it gets fixes for many years. Every lesson in this section is tested on it.

### Docker in five minutes

You could install MySQL directly on your computer, but versions and settings differ between systems. We use **Docker** instead.

Docker runs programs in isolated boxes. Two words matter:

- An **image** is a ready-made package: the program and everything it needs. `mysql:8.4` is the official MySQL image, version 8.4. The part after the colon is the **tag**, which chooses the version.
- A **container** is a running (or stopped) copy made from an image. You can start, stop and delete containers, and the image stays.

This gives us three advantages. Nothing is installed on your system, everyone has exactly the same MySQL version, and you can delete the whole thing with one command.

### Installing Docker

On Windows and macOS, install **Docker Desktop**. Download it from the official page, [docs.docker.com/get-started/get-docker](https://docs.docker.com/get-started/get-docker/), and follow the installer. On Windows it may ask you to enable WSL 2; accept, and restart if it asks. On Linux, install **Docker Engine** from the same page.

Start Docker Desktop and wait until it says that it is running. Then check the install in a terminal:

```bash
docker --version
```

If you see a version number, Docker is ready. If you see "command not found" or an error about the Docker daemon, Docker Desktop is not running yet.

### Starting MySQL

One command creates and starts your database container. On macOS and Linux:

```bash
docker run -d \
  --name journey-mysql \
  -e MYSQL_ROOT_PASSWORD=journey \
  -e MYSQL_DATABASE=travel_journal \
  -e LANG=C.UTF-8 \
  -p 3306:3306 \
  -v journey-mysql-data:/var/lib/mysql \
  mysql:8.4
```

On Windows (PowerShell), write the same command on one line:

```bash
docker run -d --name journey-mysql -e MYSQL_ROOT_PASSWORD=journey -e MYSQL_DATABASE=travel_journal -e LANG=C.UTF-8 -p 3306:3306 -v journey-mysql-data:/var/lib/mysql mysql:8.4
```

Every part has a job:

| Part | Meaning |
|---|---|
| `docker run` | create a new container from an image and start it |
| `-d` | "detached": run in the background, and give the terminal back |
| `--name journey-mysql` | the name of the container. Every lesson uses this name |
| `-e MYSQL_ROOT_PASSWORD=journey` | `-e` sets an environment variable inside the container. The MySQL image reads this one as the password of the `root` user, the administrator |
| `-e MYSQL_DATABASE=travel_journal` | the image creates an empty database with this name at the first start |
| `-e LANG=C.UTF-8` | tells the programs in the container, such as the `mysql` client, to use UTF-8 for text. Without it, the client falls back to an old character set, and names like "Kraków" are stored as wrong letters |
| `-p 3306:3306` | publish a port: `host:container`. Traffic to port 3306 on your computer goes to port 3306 in the container, where MySQL listens |
| `-v journey-mysql-data:/var/lib/mysql` | mount a **named volume** called `journey-mysql-data` at the folder where MySQL keeps its files. Docker stores the volume outside the container, so the data survives |
| `mysql:8.4` | the image and its tag |

The first time, Docker downloads the image, which can take a minute. When it finishes, it prints the id of the new container. Yours will be different:

```text
b1f0e4c2d7a8493e5c0a6f1d2e3b4a5968778695a4b3c2d1e0f9a8b7c6d5e4f3
```

The password `journey` is fine for learning on your own computer. A real server needs a strong secret password. We keep it simple here, and use only the `root` administrator account for now.

### Is it running?

List the running containers:

```bash
docker ps
```

Output (for example; ids and times differ):

```text
CONTAINER ID   IMAGE       COMMAND                  CREATED          STATUS          PORTS                                         NAMES
94108ffb6d60   mysql:8.4   "docker-entrypoint.s…"   25 seconds ago   Up 25 seconds   0.0.0.0:3306->3306/tcp, [::]:3306->3306/tcp   journey-mysql
```

`Up` in the `STATUS` column means that the container runs. But MySQL needs a few seconds to prepare the first time, and `Up` does not mean that it is ready. Read the container's log:

```bash
docker logs --tail 2 journey-mysql
```

Wait until the last line says `ready for connections` and `port: 3306`. For example (the times and the version number differ):

```text
2026-12-09T10:16:47.564583Z 0 [System] [MY-011323] [Server] X Plugin ready for connections. Bind-address: '::' port: 33060, socket: /var/run/mysqld/mysqlx.sock
2026-12-09T10:16:47.564604Z 0 [System] [MY-010931] [Server] /usr/sbin/mysqld: ready for connections. Version: '8.4.13'  socket: '/var/run/mysqld/mysqld.sock'  port: 3306  MySQL Community Server - GPL.
```

During the first start you may also see an earlier "ready for connections" line with `port: 0`. That is a temporary server that sets up the database. The real one is the line with `port: 3306`.

### Stop, start and remove

You do not need to keep the container running all day:

```bash
docker stop journey-mysql
docker start journey-mysql
```

`docker stop` shuts MySQL down cleanly, and `docker start` brings the same container back, with the same data. After you restart your computer, containers are stopped, so you start it again with `docker start journey-mysql`. Add `-a` to `docker ps` to also see stopped containers: `docker ps -a`.

To remove the container, stop it first:

```bash
docker stop journey-mysql
docker rm journey-mysql
```

Removing the container does **not** remove the named volume, so your data is still there. If you run the same `docker run` command again, the new container finds the old data. You can see the volume with `docker volume ls`. To delete the data for real, remove the volume too:

```bash
docker volume rm journey-mysql-data
```

:::warning
`docker volume rm` deletes your databases for good. Without `-v` in `docker run`, the data would go to an unnamed volume with a random name, and it is hard to find again. That is why we name the volume.
:::

Because the volume already holds data, the `-e` settings are used only the first time. If you change `MYSQL_ROOT_PASSWORD` in a later `docker run`, the old password still works.

### The mysql client

Now open the `mysql` client inside the running container:

```bash
docker exec -it journey-mysql mysql -u root -p
```

- `docker exec` runs a command inside a running container.
- `-it` connects your keyboard and screen to that command, which a client needs.
- `mysql -u root -p` starts the client as the user `root` (`-u`) and asks for the password (`-p`). Type `journey` and press Enter. The password is not shown while you type.

You see a welcome text and a prompt that looks like `mysql>`. This prompt is not part of the statement: do not type it. Now run your first statements, each ending with `;`:

```sql
SELECT VERSION();
```

Output:

```text
+-----------+
| VERSION() |
+-----------+
| 8.4.13    |
+-----------+
1 row in set (0.00 sec)
```

The client draws the result as a table. Below it, the status line `1 row in set (0.00 sec)` tells you how many rows came back and how long the query took. The time changes on every run. From now on, the lessons leave the status lines out unless they teach something. The version number on your computer may end with a different number.

`SELECT` asks for data. It does not need a table: it can calculate.

```sql
SELECT 2 + 3;
```

Output:

```text
+-------+
| 2 + 3 |
+-------+
|     5 |
+-------+
```

The server has databases inside it. List them:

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

Four databases belong to MySQL itself. `travel_journal` is yours, created by `MYSQL_DATABASE`. If you forget the semicolon, the prompt changes to `->`, which means "I am waiting for the rest of the statement". Type `;` and press Enter. To leave the client, type `exit`.

You can also work with graphical tools such as MySQL Workbench, DBeaver or database extensions for VS Code, by connecting to `localhost`, port `3306`, user `root`. This section does not need them.

### When port 3306 is already taken

If MySQL is already installed on your computer, it may use port 3306, and `docker run` fails with an error like this:

```text
docker: Error response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint journey-mysql (d946092e333bd319f62a37897ec9188c09e1367200ed8ef41357fda8bc94e7aa): Bind for 0.0.0.0:3306 failed: port is already allocated
```

The part to read is `Bind for 0.0.0.0:3306 failed`. Choose another **host** port, the number on the left of `-p`, for example `-p 3307:3306`. The container side stays `3306`. Because the container may have been created already, remove it first with `docker rm journey-mysql`. The `docker exec` command does not use the port, so the lessons work as written. Only a program that connects over the network, such as your Python code later, needs the number `3307`.

## 🛠 Try it

1. Run `docker ps` and check that a container named `journey-mysql` has a status that starts with `Up`.
   Expected: one row, with the name `journey-mysql` and the port `3306`.
2. Open the client and ask for the version, then for the result of `7 * 6`.
   Expected: `8.4.` followed by a number, and then a table with `42`.
3. Show the databases and check that `travel_journal` is in the list.
   Expected: five databases, the same as in the lesson.
4. Print the text `Hello, MySQL!` with a column named `greeting`. Use `AS` to name the column and single quotes around the text.
   Expected: a table with the header `greeting` and one row `Hello, MySQL!`.
5. Leave the client, stop the container, start it again and check that it is running.
   Expected: `docker ps` shows `Up` again, and `SHOW DATABASES;` still lists `travel_journal`.

:::solution
```bash
# 1.
docker ps
```

```sql
-- 2. (inside the mysql client)
SELECT VERSION();
SELECT 7 * 6;

-- 3.
SHOW DATABASES;

-- 4.
SELECT 'Hello, MySQL!' AS greeting;
```

Output of 4:

```text
+---------------+
| greeting      |
+---------------+
| Hello, MySQL! |
+---------------+
```

```bash
# 5. (after typing exit in the client)
docker stop journey-mysql
docker start journey-mysql
docker ps
```
:::

## 🧾 Recap

- A database stores data on disk, searches it quickly, serves many programs at once and survives crashes, which a JSON file does not do.
- A relational database keeps data in tables made of columns and rows, and tables can relate to each other.
- The MySQL server waits for requests, and a client such as `mysql` sends SQL statements to it.
- An image is a package and a container is a copy of it that runs: `docker run -d --name journey-mysql ... mysql:8.4`.
- `docker ps`, `docker logs`, `docker stop` and `docker start` control the container, and the named volume keeps the data when the container is removed.
- `docker exec -it journey-mysql mysql -u root -p` opens the client, and every SQL statement ends with `;`.

## ⚠️ Common mistakes

**Connecting before MySQL is ready.** Right after the first `docker run`, the client may fail, because the server is still setting up:

```text
ERROR 2002 (HY000): Can't connect to local MySQL server through socket '/var/run/mysqld/mysqld.sock' (2)
```

Run `docker logs --tail 2 journey-mysql` and wait for `ready for connections` with `port: 3306`, then try again.

**Running `docker run` twice.** The name `journey-mysql` is already used by your container:

```text
docker: Error response from daemon: Conflict. The container name "/journey-mysql" is already in use by container "94108ffb6d60f72f929058d1ae1fd160d3739bd6f90415f79d233aa4965c773a". You have to remove (or rename) that container to be able to reuse that name.
```

You do not need `docker run` again. Use `docker start journey-mysql` to start the existing container.

**Typing `mysql` in your normal terminal.** The client lives inside the container, not on your computer:

```text
zsh: command not found: mysql
```

The exact message depends on your shell. In Windows PowerShell it says that `mysql` is "not recognized".

Start the command with `docker exec -it journey-mysql`, so that it runs inside the container.

**Using the wrong password.** The password is the one from the **first** `docker run`, because the volume keeps it:

```text
ERROR 1045 (28000): Access denied for user 'root'@'localhost' (using password: YES)
```

Check that you type `journey`. If you changed `MYSQL_ROOT_PASSWORD` later, the old password is still the right one. To start from scratch, remove the container and the volume.

## ❓ Quiz

```quiz
- question: "Two programs write to the same JSON file at the same moment. Why is a database server better here?"
  options: ["It takes requests one by one and keeps the data consistent", "It makes the disk faster", "It stores each program's data in a separate file", "It converts the JSON file to SQL"]
  answer: 0
  explanation: "A database server controls all access to the data, so simultaneous writes do not overwrite each other or break the file."
- question: "What is the difference between an image and a container?"
  options: ["A container is a package; an image is a copy of it that runs", "An image is a package with a program; a container is a copy made from it", "An image runs on the server; a container runs on your computer", "They are two names for the same thing"]
  answer: 1
  explanation: "You start many containers from one image. The image stays the same when you delete a container."
- question: "In `-p 3307:3306`, which port is the one on your computer?"
  options: ["3306", "Both of them", "3307"]
  answer: 2
  explanation: "The format is host:container. Traffic to port 3307 on your computer goes to port 3306 in the container."
- question: "You run `docker stop journey-mysql`, then `docker rm journey-mysql`. What happens to the data in `travel_journal`?"
  options: ["It is deleted with the container", "It stays in the named volume", "It moves to your home folder", "It stays only until you restart Docker"]
  answer: 1
  explanation: "The data lives in the volume `journey-mysql-data`, which is separate from the container. Only `docker volume rm` deletes it."
- question: "You type `SELECT VERSION()` without a semicolon and press Enter. What do you see?"
  options: ["An error about the version", "The version number, as usual", "A `->` prompt that waits for more input", "The client closes"]
  answer: 2
  explanation: "The client runs a statement only when it reads the `;`. Until then it shows `->` and waits."
```
