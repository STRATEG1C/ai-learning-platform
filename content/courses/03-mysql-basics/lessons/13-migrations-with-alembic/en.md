---
title: Migrations with Alembic
summary: Change the database schema step by step with versioned Alembic migrations, generate them from your SQLAlchemy models, and know what autogenerate gets wrong.
---

## 🎯 Goal

An application never stops changing: today a trip needs a rating, tomorrow a new table. Every copy of the database has to change in the same way, and you cannot do that by hand each time. **Migrations** are small scripts that do it for you and keep a history.

In this lesson you will learn:

- explain why `create_all()` is not enough and what a migration is
- set up Alembic in the project of lesson 3.12
- generate, read and run migrations, and go back with `downgrade`
- add a `NOT NULL` column to a table that has rows, and change data with `op.execute()`
- spot what autogenerate cannot see, such as a renamed column, and fix it by hand

## 📖 Explanation

### Why migrations

In lesson 3.12 you saw that `create_all()` creates only the tables that are missing and never changes an existing one. But the schema of a real application changes all the time. Three copies of the database must change in the same way: yours, your teammate's and the one on the server. The data in them must survive.

A **migration** is a small versioned script that changes the schema by one step. It has two parts: `upgrade()` goes forward, and `downgrade()` undoes the step. The migrations form a chain, from the first one to the newest, which is called the **head**. A database that runs the whole chain has the schema of the head, wherever it is.

**Alembic** is the migration tool of SQLAlchemy. It keeps the chain as files in your project, so the migrations go into git together with the code, and it remembers in the database which step each database is at.

The output of this lesson comes from Alembic 1.20.1, SQLAlchemy 2.1.10, mypy 2.4.1 and MySQL 8.4.13. Newer versions may print slightly different text.

### Set up

Start the container if it is not running (`docker start journey-mysql`). This lesson starts from an **empty** `travel_journal` database and builds the tables with migrations. Save this file as `setup-3-13.sql`:

```sql
-- file: setup-3-13.sql
-- Start from an empty database: no tables at all.
DROP DATABASE IF EXISTS travel_journal;
CREATE DATABASE travel_journal;
USE travel_journal;

-- The user of the running program: it can only change rows.
CREATE USER IF NOT EXISTS 'journal_app'@'%' IDENTIFIED BY 'journal-app-pw';
GRANT SELECT, INSERT, UPDATE, DELETE
  ON travel_journal.* TO 'journal_app'@'%';

-- The user of the migrations: it can also change the schema.
CREATE USER IF NOT EXISTS 'journal_migrator'@'%'
  IDENTIFIED BY 'journal-migrator-pw';
GRANT SELECT, INSERT, UPDATE, DELETE,
  CREATE, ALTER, DROP, INDEX, REFERENCES
  ON travel_journal.* TO 'journal_migrator'@'%';
```

Run it as in lesson 3.03:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-13.sql
```

Why two users? A migration needs more power than the program. `CREATE`, `ALTER` and `DROP` change tables, `INDEX` creates indexes and `REFERENCES` creates foreign keys. Alembic also needs the four CRUD privileges, because it keeps its own table in the database. You could give all this to the user `journal_app` from lesson 3.11, but then a bug or an attack in the running program could drop your tables. The safer habit is to keep `journal_app` small and use `journal_migrator` only when you run migrations.

You work in the project `journal-orm` of lesson 3.12, with the files `config.py`, `db.py` and `models.py` as they were at the end of that lesson. If you do not have it, create a project as in lesson 3.12 (`uv init --package --vcs none journal-orm`, set `requires-python` to `">=3.13"`, `uv add sqlalchemy pymysql cryptography`, `uv add --dev mypy`) and copy these three files from the lesson.

The migrations run as `journal_migrator`. `config.py` already reads the user and the password from environment variables (lesson 3.12), so you only set them in the terminal where you run Alembic. On macOS and Linux:

```bash
export JOURNAL_DB_USER=journal_migrator
export JOURNAL_DB_PASSWORD=journal-migrator-pw
```

On Windows (PowerShell):

```bash
$env:JOURNAL_DB_USER = "journal_migrator"
$env:JOURNAL_DB_PASSWORD = "journal-migrator-pw"
```

If your container uses another host port, set `JOURNAL_DB_PORT` too. To start the lesson again from the beginning, run `setup-3-13.sql` and delete the files in `migrations/versions/` (they appear below).

### Setting up Alembic

Add Alembic to the project and create its files:

```bash
uv add alembic
uv run alembic init migrations
```

`alembic init` creates a folder `migrations` and a file `alembic.ini`:

```text
journal-orm/
├── alembic.ini
├── migrations/
│   ├── README
│   ├── env.py
│   ├── script.py.mako
│   └── versions/
├── pyproject.toml
└── src/
```

You edit only two of them:

- `alembic.ini` is the settings file. It has a line `sqlalchemy.url = driver://user:pass@localhost/dbname`. You would have to put the password in it, and it goes into git, so you do **not** use it. Replace that line with a comment, and leave the rest as generated:

```ini
# file: alembic.ini
# sqlalchemy.url is not used: env.py builds the URL from the environment.
```

- `migrations/env.py` is a Python script that Alembic runs for every command. It connects to the database and hands over the models. You make three changes: import the settings and the models, use the models' metadata as `target_metadata`, and create the engine from `database_url()` of lesson 3.12. The parts that change:

```python
# file: migrations/env.py (the changed parts; the rest stays as generated)
from sqlalchemy import create_engine
from sqlalchemy import pool

from alembic import context
from journal_orm.config import database_url
from journal_orm.models import Base

# ... the generated lines about config and logging ...

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    url = database_url().render_as_string(hide_password=False)
    # ... the rest of the function as generated ...


def run_migrations_online() -> None:
    connectable = create_engine(database_url(), poolclass=pool.NullPool)
    # ... the rest of the function as generated ...
```

`target_metadata` is what makes **autogenerate** possible: Alembic compares the tables described by your models (`Base.metadata`, lesson 3.12) with the tables in the database, and writes the difference as a migration. The `render_as_string(hide_password=False)` call is for the offline mode (see the tip later): `str(url)` would hide the password as `***`. The other files, `README` and `script.py.mako` (the template of new migration files), stay as they are. `versions/` is where your migrations will go.

### The first migration

The database is empty, and the models describe five tables. Ask Alembic to write the migration:

```bash
uv run alembic revision --autogenerate -m "create travel journal tables"
```

Output (the path and the revision id are examples: yours will differ; Alembic also prints a few more `INFO` lines, for example about its autogenerate plugins, which the lesson leaves out):

```text
INFO  [alembic.runtime.migration] Context impl MySQLImpl.
INFO  [alembic.runtime.migration] Will assume non-transactional DDL.
INFO  [alembic.autogenerate.compare.tables] Detected added table 'countries'
INFO  [alembic.autogenerate.compare.tables] Detected added table 'cities'
INFO  [alembic.autogenerate.compare.tables] Detected added table 'trips'
INFO  [alembic.autogenerate.compare.tables] Detected added table 'expenses'
INFO  [alembic.autogenerate.compare.tables] Detected added table 'trip_cities'
Generating /home/you/journal-orm/migrations/versions/0f2898950593_create_travel_journal_tables.py ...  done
```

Alembic detected five new tables and wrote a file in `migrations/versions/`. **Open it and read it.** Autogenerate is a helper, not an authority. Here is the file, shortened (`...` marks lines left out, and long lines are wrapped here to fit the page):

```python
# file: migrations/versions/0f2898950593_create_travel_journal_tables.py
"""create travel journal tables

Revision ID: 0f2898950593
Revises:
Create Date: 2026-12-09 12:35:30.405210

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '0f2898950593'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table('countries',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('name', sa.String(length=100), nullable=False),
    sa.Column('code', sa.CHAR(length=2), nullable=False),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('code'),
    sa.UniqueConstraint('name')
    )
    ...
    op.create_table('trip_cities',
    ...
    sa.PrimaryKeyConstraint('trip_id', 'city_id')
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table('trip_cities')
    op.drop_table('expenses')
    op.drop_table('trips')
    op.drop_table('cities')
    op.drop_table('countries')
```

(In the real file, `upgrade()` and `downgrade()` also contain the comment lines `# ### commands auto generated by Alembic - please adjust! ###`; they are left out here.) What to read:

- `revision` is the **revision id**: a random name of this migration. `down_revision` is the id of the migration before it, here `None` because this is the first one. The ids make the chain: each migration points to its parent.
- `upgrade()` creates the tables. `op.create_table` and the `sa.Column(...)` calls are the Python form of `CREATE TABLE`. The tables are in the right order: parents first.
- `downgrade()` does the opposite, in the **reverse** order: children first, because a table that others refer to cannot be dropped.
- The code is not formatted like ours: single quotes, and some long lines. Leave it as generated.

Your models do not describe everything that the SQL Set-ups of earlier lessons had. For example, the `CHECK` rules of lesson 3.06 are not in the models, so the tables from this migration do not have them. That is not a problem of Alembic: autogenerate builds the tables from what the models say.

Now run the migration:

```bash
uv run alembic upgrade head
```

Output:

```text
INFO  [alembic.runtime.migration] Context impl MySQLImpl.
INFO  [alembic.runtime.migration] Will assume non-transactional DDL.
INFO  [alembic.runtime.migration] Running upgrade  -> 0f2898950593, create travel journal tables
```

`head` means "the newest migration". Alembic ran `upgrade()` and created the tables. It also made one more table, `alembic_version`. Look at the result in MySQL (lesson 3.01 shows how to open the client):

```sql
SHOW TABLES;
SELECT * FROM alembic_version;
```

Output:

```text
+--------------------------+
| Tables_in_travel_journal |
+--------------------------+
| alembic_version          |
| cities                   |
| countries                |
| expenses                 |
| trip_cities              |
| trips                    |
+--------------------------+
+--------------+
| version_num  |
+--------------+
| 0f2898950593 |
+--------------+
```

`alembic_version` always has **one row**: the id of the migration that this database is at. This is how Alembic knows what to run next, and why the same migrations bring every copy of the database to the same schema. Two commands show the state without opening MySQL:

```bash
uv run alembic current
uv run alembic history
```

Output (the `INFO` lines are left out from now on):

```text
0f2898950593 (head)
<base> -> 0f2898950593 (head), create travel journal tables
```

`current` is the revision of the database. `history` is the chain, the newest on top, from `<base>` (nothing) to the head.

### A second migration

The tables are empty. Add some rows with this file (run it as before, with `docker exec`), so that the next steps meet real data:

```sql
-- file: seed-3-13.sql
INSERT INTO countries (name, code) VALUES
  ('Portugal', 'PT'),
  ('Japan', 'JP');

INSERT INTO trips
  (title, country_id, start_date, nights, cost, is_favorite, notes)
VALUES
  ('Lisbon in March', 1, '2024-03-14', 5, 640.00, TRUE, NULL),
  ('Tokyo and Osaka', 2, '2024-10-11', 12, 3150.00, TRUE, NULL),
  ('Kyoto in June', 2, '2025-06-05', 7, NULL, FALSE, 'Planned');
```

Now the schema changes. You want a rating for each trip, which can stay empty until you rate the trip. Change the model, not the database: add one line to `Trip` in `models.py`:

```python
# file: src/journal_orm/models.py (inside the class Trip)
    notes: Mapped[str | None] = mapped_column(Text)
    rating: Mapped[int | None]
```

`Mapped[int | None]` is a nullable column (lesson 3.12). Generate, read and run the migration:

```bash
uv run alembic revision --autogenerate -m "add rating to trips"
uv run alembic upgrade head
```

Alembic prints `Detected added column 'trips.rating'` and writes a file with this body (the header is as before, with `down_revision` set to `'0f2898950593'`):

```python
# file: migrations/versions/b8fc179dde8b_add_rating_to_trips.py
def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('trips', sa.Column('rating', sa.Integer(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('trips', 'rating')
```

Check the real schema and the rows:

```sql
DESCRIBE trips;
SELECT id, title, rating FROM trips;
```

Output (`DESCRIBE` shortened to the end of the table):

```text
| notes       | text         | YES  |     | NULL    |                |
| rating      | int          | YES  |     | NULL    |                |
+-------------+--------------+------+-----+---------+----------------+
+----+-----------------+--------+
| id | title           | rating |
+----+-----------------+--------+
|  1 | Lisbon in March |   NULL |
|  2 | Tokyo and Osaka |   NULL |
|  3 | Kyoto in June   |   NULL |
+----+-----------------+--------+
```

The three rows are still there. A migration changes the **structure** and keeps the data.

### A NOT NULL column on a table with rows

Now you want a `status` for each trip, `done` or `planned`, and it must never be empty. A `NOT NULL` column raises a question: what value do the existing rows get? Try the obvious way and see what MySQL does. Add `status: Mapped[str] = mapped_column(String(20))` to `Trip`, and autogenerate: you get `op.add_column('trips', sa.Column('status', sa.String(length=20), nullable=False))`. MySQL accepts this on a table with rows, and does not complain: it fills every old row with its **implicit default**, which for text is an **empty string**. All three trips would have `status = ''`, a value that you never chose. Some other databases refuse in this case; MySQL hides the problem.

There are two ways to do it right:

- **A `server_default`:** the database fills the old rows with a value that you choose. This is the shortest way, when one value is right for all old rows.
- **Three steps:** add the column as nullable, fill it with an `UPDATE`, then change it to `NOT NULL`. Use this when the value must be calculated for each row.

Here is the first way. Add the line with a `server_default` to `Trip`:

```python
# file: src/journal_orm/models.py (inside the class Trip)
    rating: Mapped[int | None]
    status: Mapped[str] = mapped_column(String(20), server_default="done")
```

Generate and run the migration (`alembic revision --autogenerate -m "add status to trips"`, then `alembic upgrade head`). The generated line, wrapped:

```python
# file: migrations/versions/3ce004d3522d_add_status_to_trips.py
def upgrade() -> None:
    """Upgrade schema."""
    op.add_column(
        'trips',
        sa.Column(
            'status', sa.String(length=20),
            server_default='done', nullable=False
        ),
    )
```

Check:

```sql
SELECT id, title, status FROM trips;
```

Output:

```text
+----+-----------------+--------+
| id | title           | status |
+----+-----------------+--------+
|  1 | Lisbon in March | done   |
|  2 | Tokyo and Osaka | done   |
|  3 | Kyoto in June   | done   |
+----+-----------------+--------+
```

The three-step way, written by hand, looks like this (the whole body of `upgrade()`; not part of the lesson's project):

```python
def upgrade() -> None:
    op.add_column("trips", sa.Column("currency", sa.String(3), nullable=True))
    op.execute("UPDATE trips SET currency = 'EUR'")
    op.alter_column(
        "trips", "currency", existing_type=sa.String(3), nullable=False
    )
```

`op.alter_column` on MySQL needs `existing_type`: MySQL has to rewrite the whole column definition, and without it Alembic stops with `All MySQL CHANGE/MODIFY COLUMN operations require the existing type.`

:::warning
In MySQL, each `CREATE`, `ALTER` and `DROP` commits at once and cannot be rolled back. That is why Alembic prints "Will assume non-transactional DDL". If a migration fails halfway, the first steps **stay applied** and `alembic_version` is not updated, so you must repair the database by hand before you run it again. Keep migrations small: one change each.
:::

### Going back with downgrade

`alembic downgrade -1` runs `downgrade()` of the current revision: one step back. Try it:

```bash
uv run alembic downgrade -1
uv run alembic current
```

Output:

```text
INFO  [alembic.runtime.migration] Running downgrade 3ce004d3522d -> b8fc179dde8b, add status to trips
b8fc179dde8b
```

The `status` column is gone (`DESCRIBE trips` no longer shows it), and the database is at the revision before. `current` has no `(head)`, because the head is one step ahead. Go forward again:

```bash
uv run alembic upgrade head
```

`-1` means "one step back" and `+1` one step forward; you can also give a revision id, or `base` for "before the first migration". A downgrade is a tool for your own development database. It cannot give back data that the `upgrade()` removed: if a migration drops a column, going back creates the column again, but empty.

### A data migration

Sometimes the data must change, not the structure. Create an **empty** migration, without `--autogenerate`:

```bash
uv run alembic revision -m "mark trips without cost as planned"
```

Alembic writes a file whose `upgrade()` and `downgrade()` contain only `pass`. Fill them in. A trip without a cost is not done yet:

```python
# file: migrations/versions/ed8937fd3c6f_mark_trips_without_cost_as_planned.py
def upgrade() -> None:
    """Upgrade schema."""
    op.execute("UPDATE trips SET status = 'planned' WHERE cost IS NULL")


def downgrade() -> None:
    """Downgrade schema."""
    op.execute("UPDATE trips SET status = 'done' WHERE status = 'planned'")
```

`op.execute()` sends any SQL. Run `uv run alembic upgrade head`, then `SELECT id, title, cost, status FROM trips;`:

```text
+----+-----------------+---------+---------+
| id | title           | cost    | status  |
+----+-----------------+---------+---------+
|  1 | Lisbon in March |  640.00 | done    |
|  2 | Tokyo and Osaka | 3150.00 | done    |
|  3 | Kyoto in June   |    NULL | planned |
+----+-----------------+---------+---------+
```

To insert several rows, `op.bulk_insert()` is shorter than many `INSERT` statements (you will use it in the exercises). Keep data migrations simple and put them in their own revision, apart from structure changes.

### What autogenerate cannot see

Autogenerate compares two lists of tables and columns. It does not know what you **meant**. The classic case is a rename. In `Trip`, rename `notes` to `memo`:

```python
# file: src/journal_orm/models.py (inside the class Trip)
    memo: Mapped[str | None] = mapped_column(Text)
```

Then run `uv run alembic revision --autogenerate -m "rename notes to memo"`:

```text
INFO  [alembic.autogenerate.compare.tables] Detected added column 'trips.memo'
INFO  [alembic.autogenerate.compare.tables] Detected removed column 'trips.notes'
```

Alembic sees one new and one missing column. This is the body that it wrote:

```python
def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('trips', sa.Column('memo', sa.Text(), nullable=True))
    op.drop_column('trips', 'notes')
```

It is a **drop and an add**: the new column is empty, and the old one, with the note `Planned`, is deleted. After this upgrade, `memo` would be `NULL` in all three rows. Always read the file before you run it. The same goes for a renamed table, and for some changes of types and constraints that autogenerate does not detect, or detects badly.

Fix the file by hand. Replace both functions with `op.alter_column` calls that rename the column (and delete the unused `from sqlalchemy.dialects import mysql` import if it is there):

```python
# file: migrations/versions/5687bf725ae3_rename_notes_to_memo.py
def upgrade() -> None:
    """Upgrade schema."""
    op.alter_column(
        "trips",
        "notes",
        new_column_name="memo",
        existing_type=sa.Text(),
        existing_nullable=True,
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.alter_column(
        "trips",
        "memo",
        new_column_name="notes",
        existing_type=sa.Text(),
        existing_nullable=True,
    )
```

Run `uv run alembic upgrade head`, then `SELECT id, memo FROM trips;`:

```text
+----+---------+
| id | memo    |
+----+---------+
|  1 | NULL    |
|  2 | NULL    |
|  3 | Planned |
+----+---------+
```

The note is kept. Now a useful check: `uv run alembic check` compares the models with the database and fails if a migration is missing. When all is in order, it prints `No new upgrade operations detected.`

:::tip
`uv run alembic upgrade head --sql` does not touch the database. It prints the SQL that it would run, so you can read it, or give it to someone else to run. It has no database to ask for the current revision, so you give a range, for example `uv run alembic upgrade ed8937fd3c6f:head --sql`.
:::

### The rules, and the type check

Alembic only works well with a few habits:

- **Migrations go into git** with the code that needs them: the `migrations/` folder and `alembic.ini`. A teammate who pulls your code runs `alembic upgrade head`.
- **Never edit a migration that has already run** somewhere (on a teammate's computer or on a server). Alembic will not run it again, so the databases that ran the old version and those that run the new one would differ, and nobody would know it. Write a **new** migration that fixes the problem.
- **One migration for one change**, with a message that says what it does. A small migration is easy to read and to repair, and in MySQL it limits the damage of a failure.
- **Read every generated file** before you run it.

You will often have two developers who each create a migration from the same parent. That makes a **branch** in the chain, and `alembic merge` joins the branches. The case is not covered here.

The migration files are typed Python too. The current templates write `upgrade() -> None`, and the generated `env.py` passes after the changes above, so you can check everything:

```bash
uv run mypy --strict src migrations
```

Output (the number of files depends on how many migrations you have):

```text
Success: no issues found in 10 source files
```

### A database that already exists

What if the tables were made with `create_all()` or by an SQL file, as in lesson 3.12, and you add Alembic later? `alembic upgrade head` would try to create tables that exist and fail. There are two ways. The first is to start from an **empty** database, as this lesson did. It is the clean way for a new project or a development database that you can throw away. The second keeps the data: write the first migration for the tables as they are now (autogenerate it on an empty database, as here), then run `uv run alembic stamp 0f2898950593` on the existing database. `stamp` writes the revision id into `alembic_version` **without running anything**: it says "this database is already at that step". After that, `alembic upgrade head` runs only the migrations that come later. On a database made by the Set-up of lesson 3.12, this applies the four later migrations of this lesson and keeps all its rows.

## 🛠 Try it

Continue with the project at the end of the lesson (the database is at the head). The exercises build on each other.

1. In `models.py`, add a model `Tag` for a table `tags` with an integer primary key `id` and a text column `name` (`String(30)`, not null). Generate a migration with the message `create tags table`, read it, and run it. Then show the table with `DESCRIBE tags;`.
   Expected output:
   ```text
   +-------+-------------+------+-----+---------+----------------+
   | Field | Type        | Null | Key | Default | Extra          |
   +-------+-------------+------+-----+---------+----------------+
   | id    | int         | NO   | PRI | NULL    | auto_increment |
   | name  | varchar(30) | NO   |     | NULL    |                |
   +-------+-------------+------+-----+---------+----------------+
   ```
2. Go one step back with `alembic downgrade -1`, and run `SHOW TABLES;`. Then go forward to the head again.
   Expected output of `SHOW TABLES;` after the downgrade (no `tags`):
   ```text
   +--------------------------+
   | Tables_in_travel_journal |
   +--------------------------+
   | alembic_version          |
   | cities                   |
   | countries                |
   | expenses                 |
   | trip_cities              |
   | trips                    |
   +--------------------------+
   ```
3. Create an empty migration `add first tags` that inserts the tags `beach` and `city` with `op.bulk_insert()`. Run it, and show the table with `SELECT id, name FROM tags ORDER BY name;`.
   Expected output:
   ```text
   +----+-------+
   | id | name  |
   +----+-------+
   |  1 | beach |
   |  2 | city  |
   +----+-------+
   ```
4. Rename the column `tags.name` to `label`: change the model, autogenerate, and correct the migration so that the data is kept. Show `SELECT label FROM tags ORDER BY label;`.
   Expected output:
   ```text
   +-------+
   | label |
   +-------+
   | beach |
   | city  |
   +-------+
   ```

:::solution
```python
# 1. The model, added to models.py.
class Tag(Base):
    __tablename__ = "tags"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(30))
```

```bash
# 1. Generate and run the migration, then look at the table.
uv run alembic revision --autogenerate -m "create tags table"
uv run alembic upgrade head

# 2. One step back, check, and forward again.
uv run alembic downgrade -1
uv run alembic upgrade head

# 3. An empty migration, then fill in the two functions below.
uv run alembic revision -m "add first tags"
uv run alembic upgrade head
```

```python
# 3. The body of the data migration.
def upgrade() -> None:
    """Upgrade schema."""
    tags = sa.table("tags", sa.column("name", sa.String))
    op.bulk_insert(tags, [{"name": "beach"}, {"name": "city"}])


def downgrade() -> None:
    """Downgrade schema."""
    op.execute("DELETE FROM tags WHERE name IN ('beach', 'city')")
```

```python
# 4. In the model, rename the attribute (the column name changes too).
    label: Mapped[str] = mapped_column(String(30))
```

```bash
# 4. Autogenerate, replace the bodies as below, and run it.
uv run alembic revision --autogenerate -m "rename tags name to label"
uv run alembic upgrade head
```

```python
# 4. The corrected migration: a rename, not a drop and an add.
def upgrade() -> None:
    """Upgrade schema."""
    op.alter_column(
        "tags",
        "name",
        new_column_name="label",
        existing_type=sa.String(30),
        existing_nullable=False,
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.alter_column(
        "tags",
        "label",
        new_column_name="name",
        existing_type=sa.String(30),
        existing_nullable=False,
    )
```
:::

## 🧾 Recap

- `create_all()` never changes existing tables. A migration is a versioned script with `upgrade()` and `downgrade()`, and Alembic keeps the chain in files and the current revision in the table `alembic_version`.
- Set up with `alembic init`, then edit `env.py` (`target_metadata = Base.metadata`, the URL from the environment) and not `alembic.ini`. A separate migration user keeps the running app's privileges small.
- `alembic revision --autogenerate -m "..."` writes a migration from the difference between the models and the database; `alembic upgrade head` runs it; `current` and `history` show the state.
- A `NOT NULL` column on a table with rows needs a `server_default`, or three steps (add nullable, fill, make `NOT NULL`). `alembic downgrade -1` goes one step back, and `op.execute()` changes data.
- Autogenerate sees a rename as drop plus add and loses the data, so read every file and fix it with `op.alter_column(..., new_column_name=...)`.
- Migrations go into git, a migration that has run is never edited, and each migration makes one change. An existing database is brought in with `alembic stamp`.

## ⚠️ Common mistakes

**Running migrations as the app user.** If the terminal still has `JOURNAL_DB_USER=journal_app`, Alembic cannot change tables:

```text
sqlalchemy.exc.OperationalError: (pymysql.err.OperationalError) (1142, "ALTER command denied to user 'journal_app'@'192.168.65.1' for table 'trips'")
```

Set `JOURNAL_DB_USER` and `JOURNAL_DB_PASSWORD` to the migration user, as in the Set-up. Nothing was changed, because MySQL refused the first statement.

**Generating a migration when the database is behind.** Autogenerate compares with the database, so the database must be at the head first:

```text
ERROR [alembic.util.messaging] Target database is not up to date.
FAILED: Target database is not up to date.
```

Run `alembic upgrade head`, then generate the new migration.

**Forgetting `target_metadata`.** If `env.py` still has `target_metadata = None`, autogenerate does not know the models:

```text
ERROR [alembic.util.messaging] Can't proceed with --autogenerate option; environment script /home/you/journal-orm/migrations/env.py does not provide a MetaData object or sequence of objects to the context.
```

Set `target_metadata = Base.metadata` and import `Base` from your models.

**Editing a migration that has already run.** You find a mistake in a migration that you ran yesterday, fix the file and run `alembic upgrade head`. Nothing happens: `alembic_version` says that the revision is done. Your database keeps the old schema, and the databases that run the new file get another one. Write a **new** migration with the fix.

**Running the first migration on tables that already exist.** If the tables came from `create_all()` or an SQL file, the first migration tries to create them again:

```text
sqlalchemy.exc.OperationalError: (pymysql.err.OperationalError) (1050, "Table 'countries' already exists")
```

Do not drop the tables. Mark the database as being at the first revision with `alembic stamp 0f2898950593`, and then run `alembic upgrade head`.

## ❓ Quiz

```quiz
- question: "You add a column to a model, and the table already exists. How does the real table get the column?"
  options: ["`create_all()` adds it at the next start", "SQLAlchemy adds it at the first query", "A migration changes the table, run with `alembic upgrade head`", "MySQL reads the model and adds it by itself"]
  answer: 2
  explanation: "`create_all()` never changes an existing table. A migration with `op.add_column` does it, and `upgrade head` runs it."
- question: "What does the table `alembic_version` contain?"
  options: ["One row with the id of the last migration that was applied", "One row for each migration file in the project", "A copy of every table that a migration changed", "The SQL text of each migration that has run"]
  answer: 0
  explanation: "It holds a single revision id. Alembic compares it with the chain of files to know which migrations still have to run."
- question: "You rename a column in the model and autogenerate. What does Alembic write?"
  options: ["`op.alter_column` with `new_column_name`", "An error, because a rename is not allowed", "Nothing, because the model has the same table", "`op.add_column` and `op.drop_column`, which loses the data"]
  answer: 3
  explanation: "Autogenerate compares names, so it sees a new column and a missing one. Rewrite the migration with `op.alter_column` to keep the data."
- question: "The database is at the head. What does `alembic downgrade -1` do?"
  options: ["It deletes the newest migration file", "It runs `downgrade()` of the newest migration, so the database goes back one step", "It drops all tables and starts again", "It runs `upgrade()` of the first migration"]
  answer: 1
  explanation: "`-1` means one step back: Alembic runs `downgrade()` of the current revision and writes the previous id to `alembic_version`."
- question: "A migration has already run on a teammate's computer, and you find a mistake in it. What do you do?"
  options: ["Write a new migration that fixes the problem", "Edit the old file and run `upgrade head` again", "Delete `alembic_version` and run all migrations again", "Edit the old file, and ask the teammate to rename it"]
  answer: 0
  explanation: "Alembic does not run a revision twice, so an edited file would not reach the databases that ran it. A new migration reaches all of them."
```
