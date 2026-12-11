---
title: SQLAlchemy ORM
summary: Map the travel journal tables to Python classes with SQLAlchemy 2.x, query and change rows with a session, load related rows without the N+1 problem, and know when to write plain SQL.
---

## 🎯 Goal

In lesson 3.11 you wrote SQL by hand and turned rows into dataclasses yourself. For a big application this is a lot of repeated work. An **ORM** does it for you: you describe your tables as Python classes, and you work with objects instead of rows.

In this lesson you will learn:

- explain what an ORM does for you, and what it hides
- connect with an engine and define typed models for the travel journal tables
- connect models with `relationship()`, for one-to-many and many-to-many
- query, add, change and delete objects with a session
- avoid the N+1 problem with `selectinload`, and use plain SQL with `text()` when it is better

## 📖 Explanation

### Set up

Start the container if it is not running (`docker start journey-mysql`). Save this file as `setup-3-12.sql`. It is the Set-up of lessons 3.06 and 3.11, with one difference at the end: the app user also gets the `CREATE` privilege, because this lesson lets Python create a table.

```sql
-- file: setup-3-12.sql
-- Start from an empty database.
DROP DATABASE IF EXISTS travel_journal;
CREATE DATABASE travel_journal;
USE travel_journal;

-- Create the tables, parents first.
CREATE TABLE countries (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  code CHAR(2) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_countries_name UNIQUE (name),
  CONSTRAINT uq_countries_code UNIQUE (code)
);

CREATE TABLE cities (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  country_id INT NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_cities_country_name UNIQUE (country_id, name),
  CONSTRAINT fk_cities_country
    FOREIGN KEY (country_id) REFERENCES countries (id)
);

CREATE TABLE trips (
  id INT NOT NULL AUTO_INCREMENT,
  title VARCHAR(100) NOT NULL,
  country_id INT NOT NULL,
  start_date DATE NOT NULL,
  nights INT NOT NULL DEFAULT 1,
  cost DECIMAL(8, 2),
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  PRIMARY KEY (id),
  CONSTRAINT uq_trips_title_start UNIQUE (title, start_date),
  CONSTRAINT chk_trips_nights CHECK (nights >= 1),
  CONSTRAINT fk_trips_country
    FOREIGN KEY (country_id) REFERENCES countries (id)
);

CREATE TABLE trip_cities (
  trip_id INT NOT NULL,
  city_id INT NOT NULL,
  nights INT NOT NULL DEFAULT 1,
  PRIMARY KEY (trip_id, city_id),
  CONSTRAINT chk_trip_cities_nights CHECK (nights >= 1),
  CONSTRAINT fk_trip_cities_trip
    FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE CASCADE,
  CONSTRAINT fk_trip_cities_city
    FOREIGN KEY (city_id) REFERENCES cities (id) ON DELETE RESTRICT
);

CREATE TABLE expenses (
  id INT NOT NULL AUTO_INCREMENT,
  trip_id INT NOT NULL,
  category VARCHAR(20) NOT NULL,
  description VARCHAR(150) NOT NULL,
  amount DECIMAL(8, 2) NOT NULL,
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
  ('Lisbon in March', 1, '2024-03-14', 5, 640.00, TRUE, NULL),
  ('Kraków city break', 2, '2024-05-02', 3, 310.50, FALSE, NULL),
  ('São Paulo and Rio', 3, '2024-07-20', 10, 2480.00, FALSE, NULL),
  ('Lisbon and Porto', 1, '2024-09-05', 4, 520.75, FALSE, NULL),
  ('Tokyo and Osaka', 4, '2024-10-11', 12, 3150.00, TRUE, NULL),
  ('Kraków in winter', 2, '2025-01-09', 2, 180.00, FALSE, NULL),
  ('Reykjavik getaway', 5, '2025-02-21', 4, 1290.40, FALSE, NULL),
  ('Berlin long weekend', 6, '2025-04-18', 3, 395.00, FALSE, NULL),
  ('Kyoto in June', 4, '2025-06-05', 7, NULL, FALSE, 'Planned'),
  ('Cape Town', 7, '2025-09-12', 9, 2210.00, TRUE, NULL);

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

-- The user of the Python program: it can change rows and create tables.
CREATE USER IF NOT EXISTS 'journal_app'@'%' IDENTIFIED BY 'journal-app-pw';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE
  ON travel_journal.* TO 'journal_app'@'%';
```

Run it as in lesson 3.03:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-12.sql
```

The output of this lesson comes from Python 3.13 and 3.14, SQLAlchemy 2.1.10, PyMySQL 1.2.4 and MySQL 8.4.13. Newer versions may print slightly different SQL.

### What an ORM is

An **ORM** (object-relational mapper) connects two worlds: a **table** becomes a **class**, a **row** becomes an **object**, and a **column** becomes an **attribute**. Instead of writing `SELECT title FROM trips WHERE id = 5` and unpacking a tuple, you write `session.get(Trip, 5)` and read `trip.title`.

What does it save you?

- **Repeated code.** No more `_trip_from_row()` for each table, and no more `INSERT` statements with five `%s`.
- **Safe parameters.** The ORM always passes values as parameters, so ordinary queries cannot suffer from SQL injection (lesson 3.11).
- **Relations as attributes.** `trip.expenses` is a list of `Expense` objects, and the ORM writes the `JOIN` or the second `SELECT`.
- **One tracking of changes.** You change an attribute, and the ORM knows which `UPDATE` to send.

And what does it hide? The SQL. A line such as `trip.expenses` can run a query, and a loop over trips can run hundreds of them without any sign in your code. The ORM is a tool for people who know SQL: you still need to know what it sends, and this lesson shows you how to look.

**SQLAlchemy** is the most used ORM of Python. It has two layers. **Core** is the lower one: it builds SQL statements from Python objects, and talks to the database. The **ORM** is built on Core, and adds the classes, objects and the session. This lesson is mostly about the ORM, and touches Core where you need it.

### The project

Create a uv project, as in lesson 2.14, and add the packages. `cryptography` is the package from lesson 3.11 that the default MySQL login needs when there is no TLS:

```bash
uv init --package --vcs none journal-orm
cd journal-orm
```

Open `pyproject.toml` and change `requires-python` to `">=3.13"`. Then:

```bash
uv add sqlalchemy pymysql cryptography
uv add --dev mypy
```

The project at the end of the lesson looks like this:

```text
journal-orm/
├── pyproject.toml
└── src/
    └── journal_orm/
        ├── __init__.py
        ├── config.py
        ├── db.py
        ├── models.py
        └── ... small demo modules, such as engine_demo.py
```

Set the password variable, as in lesson 3.11, in the terminal where you run the code. On macOS and Linux:

```bash
export JOURNAL_DB_PASSWORD=journal-app-pw
```

On Windows (PowerShell):

```bash
$env:JOURNAL_DB_PASSWORD = "journal-app-pw"
```

If your container uses another host port, set `JOURNAL_DB_PORT` too.

### The engine

The **engine** is the object that knows how to reach the database. It keeps a pool of connections (lesson 3.11 mentioned pools) and hands them out when needed. You create it from a **URL**:

```text
mysql+pymysql://journal_app:journal-app-pw@localhost:3306/travel_journal?charset=utf8mb4
```

The parts are: the **dialect** (`mysql`, the kind of database) plus the **driver** (`pymysql`), then the user, the password, the host, the port and the database, and options after the `?`. A password with special characters such as `@` or `/` would break this text, so the project builds the URL from parts, with the settings from the environment, as in lesson 3.11:

```python
# file: src/journal_orm/config.py
import os

from sqlalchemy import URL


def database_url() -> URL:
    return URL.create(
        "mysql+pymysql",
        username=os.environ.get("JOURNAL_DB_USER", "journal_app"),
        password=os.environ["JOURNAL_DB_PASSWORD"],
        host=os.environ.get("JOURNAL_DB_HOST", "localhost"),
        port=int(os.environ.get("JOURNAL_DB_PORT", "3306")),
        database=os.environ.get("JOURNAL_DB_NAME", "travel_journal"),
        query={"charset": "utf8mb4"},
    )
```

```python
# file: src/journal_orm/db.py
from sqlalchemy import Engine, create_engine

from .config import database_url


def make_engine(*, echo: bool = False) -> Engine:
    return create_engine(database_url(), echo=echo)
```

The `*` in the signature makes `echo` a keyword-only parameter. With **`echo=True`**, SQLAlchemy prints every SQL statement it sends. This is the way to see what the ORM does, and you will use it often. Try it with plain SQL, written with `text()` (more about it at the end of the lesson):

```python
# file: src/journal_orm/engine_demo.py
from sqlalchemy import text

from .db import make_engine

engine = make_engine(echo=True)
with engine.connect() as connection:
    result = connection.execute(text("SELECT VERSION()"))
    print(result.scalar_one())
```

```bash
uv run python -m journal_orm.engine_demo
```

Output (the dates, the times and the version are examples):

```text
2026-12-09 12:30:17,361 INFO sqlalchemy.engine.Engine SELECT DATABASE()
2026-12-09 12:30:17,361 INFO sqlalchemy.engine.Engine [raw sql] {}
2026-12-09 12:30:17,362 INFO sqlalchemy.engine.Engine SELECT @@sql_mode
2026-12-09 12:30:17,362 INFO sqlalchemy.engine.Engine [raw sql] {}
2026-12-09 12:30:17,363 INFO sqlalchemy.engine.Engine SELECT @@lower_case_table_names
2026-12-09 12:30:17,363 INFO sqlalchemy.engine.Engine [raw sql] {}
2026-12-09 12:30:17,364 INFO sqlalchemy.engine.Engine BEGIN (implicit)
2026-12-09 12:30:17,364 INFO sqlalchemy.engine.Engine SELECT VERSION()
2026-12-09 12:30:17,364 INFO sqlalchemy.engine.Engine [generated in 0.00007s] {}
8.4.13
2026-12-09 12:30:17,365 INFO sqlalchemy.engine.Engine ROLLBACK
```

Every log line starts with the date, the time and `INFO sqlalchemy.engine.Engine`. The first three statements run when the first connection opens: SQLAlchemy asks the server about the current database and a few settings. Then you see `BEGIN (implicit)`: SQLAlchemy starts a transaction by itself (lesson 3.09), then your statement, and `[generated in ...]` is the time that it spent building the statement. At the end of the `with` block the connection returns to the pool, and SQLAlchemy sends `ROLLBACK`, because nothing was committed.

From now on, the outputs leave out the prefix of the log lines and the three statements of the first connection, to keep the lines short.

### Models

A **model** is a class that describes one table. All models inherit from one base class, which collects them. Here is the first one, `Country`, for the `countries` table (an excerpt of the file you will write below):

```python
class Base(DeclarativeBase):
    pass


class Country(Base):
    __tablename__ = "countries"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True)
    code: Mapped[str] = mapped_column(CHAR(2), unique=True)
```

This is the SQLAlchemy 2.x **typed style**. Read it piece by piece:

- `class Base(DeclarativeBase)` is the base of all models. It keeps a `metadata` object with the description of all tables.
- `__tablename__` is the name of the table.
- `Mapped[int]` is the type of the attribute. The type checker uses it (`country.id` is an `int`), and SQLAlchemy uses it to choose the column type: `int` becomes `INTEGER`, `str` becomes `VARCHAR`, `date` becomes `DATE`, `bool` becomes `BOOLEAN`.
- `mapped_column(...)` adds what the type cannot say: `primary_key=True` (and an integer key is `AUTO_INCREMENT` by default), `unique=True`, a default, a foreign key, or an exact type such as `String(100)` (MySQL needs a length for `VARCHAR`) or `Numeric(8, 2)` for `DECIMAL(8, 2)`.
- **NULL comes from the type.** `Mapped[str]` is `NOT NULL`. `Mapped[str | None]` is a nullable column. This matches how Python treats `None`, and the type checker will stop you from using a possibly missing value as a text.
- `default=1` is a **Python-side default**: SQLAlchemy fills the value in when it inserts a row. It does not create a `DEFAULT` in the table. For that, use `server_default`.

The `relationship()` function connects two models. It does not add a column. A foreign key column stores the link in the table, and the relationship gives you the objects on both sides:

```python
class City(Base):
    __tablename__ = "cities"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    country_id: Mapped[int] = mapped_column(ForeignKey("countries.id"))

    country: Mapped[Country] = relationship(back_populates="cities")
```

`ForeignKey("countries.id")` is the foreign key of lesson 3.06. `Country` needs the other half, `cities: Mapped[list["City"]] = relationship(back_populates="country")`. The two `back_populates` names point to each other, so both sides stay in step: when you add a city to `country.cities`, `city.country` is set to that country at once. The quotes in `list["City"]` make a **forward reference**, because the class `City` does not exist yet when `Country` is defined.

This is **one-to-many**: one country has many cities, and the foreign key is on the "many" side.

Now the many-to-many link between trips and cities. In lesson 3.06 the junction table `trip_cities` holds the column `nights`, which is data about the **link**: the nights of this trip in this city. SQLAlchemy has two ways to map this:

- `relationship(secondary=...)` maps a junction table directly, with **no class** for it. The two sides get lists of each other (`trip.cities`). Use it when the junction table holds only the two foreign keys.
- An **association class** is a normal model for the junction table. You get one object for each link, and it can carry columns such as `nights`.

Because `trip_cities` has `nights`, this lesson uses the **association class**: `TripCity`, with two relationships (`trip` and `city`), and a list `stops` on each of the other models. With `secondary`, the `nights` column would be hard to reach.

The whole file, with the five models of lesson 3.06:

```python
# file: src/journal_orm/models.py
from datetime import date
from decimal import Decimal

from sqlalchemy import CHAR, ForeignKey, Numeric, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Country(Base):
    __tablename__ = "countries"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True)
    code: Mapped[str] = mapped_column(CHAR(2), unique=True)

    cities: Mapped[list["City"]] = relationship(back_populates="country")
    trips: Mapped[list["Trip"]] = relationship(back_populates="country")

    def __repr__(self) -> str:
        return f"Country({self.name!r})"


class City(Base):
    __tablename__ = "cities"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    country_id: Mapped[int] = mapped_column(ForeignKey("countries.id"))

    country: Mapped[Country] = relationship(back_populates="cities")
    stops: Mapped[list["TripCity"]] = relationship(back_populates="city")

    def __repr__(self) -> str:
        return f"City({self.name!r})"


class Trip(Base):
    __tablename__ = "trips"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(100))
    country_id: Mapped[int] = mapped_column(ForeignKey("countries.id"))
    start_date: Mapped[date]
    nights: Mapped[int] = mapped_column(default=1)
    cost: Mapped[Decimal | None] = mapped_column(Numeric(8, 2))
    is_favorite: Mapped[bool] = mapped_column(default=False)
    notes: Mapped[str | None] = mapped_column(Text)

    country: Mapped[Country] = relationship(back_populates="trips")
    stops: Mapped[list["TripCity"]] = relationship(
        back_populates="trip", cascade="all, delete-orphan"
    )
    expenses: Mapped[list["Expense"]] = relationship(
        back_populates="trip", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"Trip({self.title!r})"


class TripCity(Base):
    __tablename__ = "trip_cities"

    trip_id: Mapped[int] = mapped_column(
        ForeignKey("trips.id", ondelete="CASCADE"), primary_key=True
    )
    city_id: Mapped[int] = mapped_column(
        ForeignKey("cities.id", ondelete="RESTRICT"), primary_key=True
    )
    nights: Mapped[int] = mapped_column(default=1)

    trip: Mapped[Trip] = relationship(back_populates="stops")
    city: Mapped[City] = relationship(back_populates="stops")


class Expense(Base):
    __tablename__ = "expenses"

    id: Mapped[int] = mapped_column(primary_key=True)
    trip_id: Mapped[int] = mapped_column(
        ForeignKey("trips.id", ondelete="CASCADE")
    )
    category: Mapped[str] = mapped_column(String(20))
    description: Mapped[str] = mapped_column(String(150))
    amount: Mapped[Decimal] = mapped_column(Numeric(8, 2))
    spent_on: Mapped[date]

    trip: Mapped[Trip] = relationship(back_populates="expenses")

    def __repr__(self) -> str:
        return f"Expense({self.description!r}, {self.amount})"
```

Some details:

- `TripCity` has **two** columns in its primary key, as the table does (a composite key, lesson 3.06).
- `ForeignKey("trips.id", ondelete="CASCADE")` repeats the `ON DELETE` rule of the table. When the table already exists, this does nothing. SQLAlchemy uses it when it **creates** the table.
- `cascade="all, delete-orphan"` is an ORM rule, separate from the database rule: when you delete a `Trip` through the session, the ORM also deletes its stops and expenses, and an expense removed from `trip.expenses` is deleted. A `Trip` owns its stops and expenses, and a `Country` does not own its trips, so `country.trips` has no cascade.
- `__repr__` makes objects readable when you print them. The models are not dataclasses, so you must write it yourself.
- The models are only a **description**. The tables are those that the Set-up created. SQLAlchemy does not check that they match, so a column that you forget or misspell in a model fails only when you run a query.

### Relationships at work

With the models, a trip knows its country, its stops and its expenses:

```python
# file: src/journal_orm/relations_demo.py
from sqlalchemy.orm import Session

from .db import make_engine
from .models import Trip

with Session(make_engine()) as session:
    trip = session.get(Trip, 5)
    assert trip is not None
    print(trip.title, trip.cost, trip.country.name)
    for stop in sorted(trip.stops, key=lambda stop: stop.city.name):
        print(f"{stop.city.name}: {stop.nights} nights")
    print(sorted(t.title for t in trip.country.trips))
    print(len(trip.expenses))
```

```bash
uv run python -m journal_orm.relations_demo
```

Output:

```text
Tokyo and Osaka 3150.00 Japan
Osaka: 4 nights
Tokyo: 8 nights
['Kyoto in June', 'Tokyo and Osaka']
4
```

`session.get(Trip, 5)` loads the trip with the primary key `5`, or returns `None`, so the `assert` keeps the type checker happy. Then you move through the data with plain attribute access: from the trip to its country, to the cities of its stops, and back from the country to all its trips. This is the idea of an ORM at its best. The next sections explain the session, and what these attribute reads cost.

### The session

The **session** is the object that you talk to. It holds the objects that you loaded or added, remembers what you changed, and talks to the database through the engine. Use it as a context manager, as in the examples: when the block ends, the session is closed, and a transaction that was not committed is rolled back.

The main methods:

- `session.get(Trip, 5)` loads one object by primary key. It returns the **same object** if you ask for it again in the same session.
- `session.add(obj)` marks a new object for insertion (`add_all` takes a list).
- `session.commit()` sends the pending changes and commits the transaction.
- `session.rollback()` throws the changes away.
- `session.delete(obj)` marks an object for deletion.
- `session.flush()` sends the pending changes without committing. Inside the transaction, queries see them.

To query, build a statement with `select()` and run it with the session. `select(Trip)` selects whole objects, and `select(Trip.title, Trip.nights)` selects columns. The methods `where()`, `order_by()`, `limit()` and `join()` are the clauses of lessons 3.04 and 3.07, in Python:

```python
# file: src/journal_orm/query_demo.py
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .db import make_engine
from .models import Country, Expense, Trip

stmt = (
    select(Trip.title, Trip.nights)
    .where(Trip.nights >= 9, Trip.cost.is_not(None))
    .order_by(Trip.start_date.desc())
    .limit(2)
)
print(stmt)

with Session(make_engine()) as session:
    for title, nights in session.execute(stmt):
        print(title, nights)

    long_trips = session.scalars(
        select(Trip).where(Trip.nights >= 9).order_by(Trip.id)
    ).all()
    print(long_trips)

    cape_town = session.scalars(
        select(Trip).where(Trip.title == "Cape Town")
    ).one()
    print(cape_town.title, session.get(Trip, cape_town.id) is cape_town)
    print(session.get(Trip, 99))

    rows = session.execute(
        select(Trip.title, Country.name)
        .join(Trip.country)
        .where(Country.code == "JP")
        .order_by(Trip.id)
    )
    print(rows.all())

    total = session.scalar(
        select(func.sum(Expense.amount)).where(Expense.trip_id == 1)
    )
    print(total)
```

```bash
uv run python -m journal_orm.query_demo
```

Output:

```text
SELECT trips.title, trips.nights
FROM trips
WHERE trips.nights >= :nights_1 AND trips.cost IS NOT NULL ORDER BY trips.start_date DESC
 LIMIT :param_1
Cape Town 9
Tokyo and Osaka 12
[Trip('São Paulo and Rio'), Trip('Tokyo and Osaka'), Trip('Cape Town')]
Cape Town True
None
[('Tokyo and Osaka', 'Japan'), ('Kyoto in June', 'Japan')]
640.00
```

Read it piece by piece:

- `print(stmt)` shows the SQL that the statement will send, without running it. The values are placeholders (`:nights_1`). A condition is a Python expression: `Trip.nights >= 9` is not evaluated, it builds a piece of SQL. Several arguments of `where()` are joined with `AND`. `Trip.cost.is_not(None)` is `IS NOT NULL`.
- `session.execute(stmt)` returns rows, and you can unpack them (`title, nights`).
- `session.scalars(...)` returns the **first column** of each row, which is the object when you select a whole model. `.all()` makes a list, `.one()` returns exactly one object (it raises an error for zero or many rows), and `.first()` returns the first object or `None`.
- `session.get(Trip, cape_town.id) is cape_town` is `True`: the session keeps one object for each row, so a second query for the same row gives you the same Python object.
- `.join(Trip.country)` joins along a relationship, so you do not write the `ON` condition.
- `func.sum(...)` calls an SQL function (lesson 3.05), and `session.scalar()` returns one value.

**Changing data** is natural: change an attribute, and commit. SQLAlchemy sees which attributes changed and sends one `UPDATE` for them. To add a row, create an object and attach it. To delete, call `session.delete()`:

```python
# file: src/journal_orm/write_demo.py
from datetime import date
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from .db import make_engine
from .models import Expense, Trip

engine = make_engine()

with Session(engine) as session:
    trip = session.get(Trip, 9)
    assert trip is not None
    expense = Expense(
        category="food",
        description="Ramen",
        amount=Decimal("12.50"),
        spent_on=date(2025, 6, 6),
    )
    trip.expenses.append(expense)
    print(expense.id)
    session.commit()
    print(expense.id, expense.trip_id)

    trip.cost = expense.amount
    trip.nights += 1
    session.commit()

with Session(engine) as session:
    trip = session.get(Trip, 9)
    assert trip is not None
    print(trip.cost, trip.nights, len(trip.expenses))

    session.delete(trip.expenses[0])
    session.commit()
    print(len(trip.expenses))

with Session(engine) as session:
    session.add(
        Trip(title="Draft trip", country_id=1, start_date=date(2026, 1, 1))
    )
    session.flush()
    count = len(session.scalars(select(Trip)).all())
    print("inside:", count)
    session.rollback()
    print("after rollback:", len(session.scalars(select(Trip)).all()))
```

```bash
uv run python -m journal_orm.write_demo
```

Output:

```text
None
32 9
12.50 8 1
0
inside: 11
after rollback: 10
```

- The new `Expense` is added to `trip.expenses`, and the relationship does the rest: `trip_id` is set when the row is saved. Before the commit the object has no `id` yet (`None`), because the `INSERT` was not sent. After the commit it has the `id` that MySQL created, and `trip_id` is `9`.
- `trip.nights += 1` and `trip.cost = ...` are two changes of one object, and one `UPDATE` carries both of them.
- After `commit()`, SQLAlchemy **expires** the objects: the next time you read an attribute, it loads the row again. This is why the last `len(trip.expenses)` shows the real state after the delete.
- The last block adds a trip, and `flush()` sends the `INSERT`, so the query inside the transaction counts 11 trips. The `rollback()` undoes it, and the count is 10 again.

### Lazy loading and the N+1 problem

When you load a trip, the ORM does **not** load its expenses at the same time. The first time that you read `trip.expenses`, it sends another `SELECT`. This is called **lazy loading**. It is convenient, and it hides a trap. Look at the SQL for a loop over three trips, with `echo=True`:

```python
# file: src/journal_orm/nplus1_demo.py
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .db import make_engine
from .models import Trip

engine = make_engine(echo=True)

with Session(engine) as session:
    trips = session.scalars(select(Trip).order_by(Trip.id).limit(3)).all()
    for trip in trips:
        print(trip.title, len(trip.expenses))

print("-----")

with Session(engine) as session:
    stmt = (
        select(Trip)
        .options(selectinload(Trip.expenses))
        .order_by(Trip.id)
        .limit(3)
    )
    for trip in session.scalars(stmt):
        print(trip.title, len(trip.expenses))
```

```bash
uv run python -m journal_orm.nplus1_demo
```

Output (shortened: the column lists are replaced by `...`):

```text
BEGIN (implicit)
SELECT trips.id, trips.title, ..., trips.notes
FROM trips ORDER BY trips.id
 LIMIT %(param_1)s
[generated in 0.00009s] {'param_1': 3}
SELECT expenses.id, expenses.trip_id, ..., expenses.spent_on
FROM expenses
WHERE %(param_1)s = expenses.trip_id
[generated in 0.00004s] {'param_1': 1}
Lisbon in March 4
SELECT expenses.id, expenses.trip_id, ..., expenses.spent_on
FROM expenses
WHERE %(param_1)s = expenses.trip_id
[cached since 0.00113s ago] {'param_1': 2}
Kraków city break 3
SELECT expenses.id, expenses.trip_id, ..., expenses.spent_on
FROM expenses
WHERE %(param_1)s = expenses.trip_id
[cached since 0.00186s ago] {'param_1': 3}
São Paulo and Rio 4
ROLLBACK
-----
BEGIN (implicit)
SELECT trips.id, trips.title, ..., trips.notes
FROM trips ORDER BY trips.id
 LIMIT %(param_1)s
[generated in 0.00003s] {'param_1': 3}
SELECT expenses.trip_id, expenses.id, ..., expenses.spent_on
FROM expenses
WHERE expenses.trip_id IN (%(primary_keys_1)s, %(primary_keys_2)s, %(primary_keys_3)s)
[generated in 0.00005s] {'primary_keys_1': 1, 'primary_keys_2': 2, 'primary_keys_3': 3}
Lisbon in March 4
Kraków city break 3
São Paulo and Rio 4
ROLLBACK
```

The lines in square brackets show the values of the parameters. `[cached since ...]` means that SQLAlchemy reused the statement that it had already built.

In the first part, one `SELECT` loads the trips, and then the loop sends **one more `SELECT` for each trip** (`WHERE ... = expenses.trip_id`, with a different `trip_id`). With 3 trips that is 4 statements, and with the 10 trips of the table it is 11. This is the **N+1 problem**: one query for the list, and `N` queries for the details. It is slow, because every statement is a round trip to the server, and the code looks innocent: nothing in `len(trip.expenses)` tells you about a query.

The fix is to tell the ORM in advance what you need. `selectinload(Trip.expenses)` makes the ORM load the expenses of **all** the trips that it loaded in **one** more query, with `WHERE expenses.trip_id IN (1, 2, 3)`. That is 2 statements for 3 trips, and 2 statements for 10 or 1000 trips. The Python code that follows is the same.

:::tip
Make it a habit to read the `echo=True` output of a new query once. A loop that touches a relationship is the place to look for N+1. For one-to-many relationships use `selectinload()`. For a many-to-one relationship, such as `trip.country`, `joinedload()` is common: it adds a `JOIN` to the first query.
:::

### Creating tables

You have used tables that the Set-up created. SQLAlchemy can also create the tables of your models, with `create_all()` on the metadata of the base class. It sends a `CREATE TABLE` for each table that does **not exist yet**, and leaves the others as they are. Try it with a new model, `Tag`, whose table is not in the database:

```python
# file: src/journal_orm/create_demo.py
from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from .db import make_engine
from .models import Base


class Tag(Base):
    __tablename__ = "tags"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(30), unique=True)


engine = make_engine(echo=True)
Base.metadata.create_all(engine)
```

```bash
uv run python -m journal_orm.create_demo
```

Output (shortened: `...` stands for the `DESCRIBE` checks of the first four tables):

```text
BEGIN (implicit)
...
DESCRIBE `travel_journal`.`tags`
[raw sql] {}
CREATE TABLE tags (
    id INTEGER NOT NULL AUTO_INCREMENT,
    name VARCHAR(30) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (name)
)
[no key 0.00003s] {}
COMMIT
```

For each table in the metadata, SQLAlchemy first asks MySQL with `DESCRIBE` whether it exists. Only `tags` is missing, so only `tags` is created. You can see how the model became SQL: `Mapped[int]` with `primary_key=True` became `INTEGER NOT NULL AUTO_INCREMENT`, and `unique=True` became `UNIQUE (name)`. The app user needed the `CREATE` privilege for this.

`create_all()` is fine for a quick start, a test database or a small tool. It has a serious limit: it **never changes an existing table**. If you add a column to `Trip` later, `create_all()` does nothing, and queries on `Trip` fail, because the table does not have the column. A real application changes its tables many times during its life, and it needs a controlled way to do it, with a history of every change. That is **migrations**, the topic of lesson 3.13.

### Plain SQL with text()

An ORM does not replace SQL. Some queries are easier, clearer or faster to write by hand: reports with several `GROUP BY` levels, window functions, queries tuned with a hint. SQLAlchemy lets you send your own SQL with `text()`. Use **named parameters** with a colon (`:min_nights`) and pass the values in a dictionary, and the values stay parameters, so SQL injection is as impossible as in lesson 3.11:

```python
# file: src/journal_orm/raw_demo.py
from sqlalchemy import text
from sqlalchemy.orm import Session

from .db import make_engine

sql = text(
    "SELECT c.name AS country, COUNT(*) AS trips "
    "FROM trips AS t JOIN countries AS c ON c.id = t.country_id "
    "WHERE t.nights >= :min_nights "
    "GROUP BY c.name ORDER BY c.name"
)

with Session(make_engine()) as session:
    for row in session.execute(sql, {"min_nights": 7}).mappings():
        print(row["country"], row["trips"])
```

```bash
uv run python -m journal_orm.raw_demo
```

Output:

```text
Brazil 1
Japan 2
South Africa 1
```

`.mappings()` makes each row behave like a dictionary, so you read it by column name. The result is not a list of models: it is rows, as in lesson 3.11.

So when do you use which?

- Use the **ORM** for the everyday work: create, read, update and delete single objects and their relations. The code is short, typed, and the same for every table.
- Use **plain SQL** (or the `select()` builder with columns, as above) for reports, aggregates and anything that does not map to objects. Reading a million rows as objects is much slower than reading them as rows.
- Always **look at the SQL** that the ORM sends, with `echo=True`, when a screen is slow or a query is new.

:::warning
`text("... WHERE title = '" + title + "'")` is as unsafe as an f-string. `text()` is safe only when the values go through `:name` parameters. The table and column names still cannot be parameters (lesson 3.11).
:::

### Type checking

Everything in this lesson passes `mypy --strict`. SQLAlchemy 2.x has type hints of its own, so no extra package or plugin is needed. Run it on the whole project:

```bash
uv run mypy --strict src
```

Output (the number of files depends on which demo files you have):

```text
Success: no issues found in 11 source files
```

Because of `Mapped[...]`, mypy knows that `trip.cost` is `Decimal | None` and `trip.title` is a `str`, and that `session.get(Trip, 5)` can return `None`. That is why you wrote `assert trip is not None` in the examples.

## 🛠 Try it

Start each exercise from the Set-up of this lesson (run `setup-3-12.sql` again) and the project of this lesson. Put each solution in `src/journal_orm/` as the module `ex1.py`, `ex2.py` and so on, and run it with `uv run python -m journal_orm.ex1`.

1. Print the title and cost of the trips that cost more than `1000`, the most expensive first, with a `select(Trip)` statement.
   Expected output: `Tokyo and Osaka 3150.00`, `São Paulo and Rio 2480.00`, `Cape Town 2210.00`, `Reykjavik getaway 1290.40`.
2. Load trip `5` and print its stops, sorted by city name, as `city: nights`.
   Expected output: `Osaka: 4`, `Tokyo: 8`.
3. Trip `9` has no expenses yet. Add an expense to it with `trip.expenses.append()` (`transport`, `Train to Kyoto`, `45.00`, any date), set the trip's `cost` to the same amount, commit, and print the number of expenses of the trip and its cost.
   Expected output: `1`, then `45.00`.
4. In one session, add `1` to the `nights` of trip `6`, delete trip `8` with `session.delete()`, and commit. Then print the number of trips and the `nights` of trip `6`.
   Expected output: `9`, then `3`.
5. Print each country name with the number of its trips, sorted by name, loading the trips with `selectinload`. Countries without trips show `0`.
   Expected output: `Brazil: 1`, `Germany: 1`, `Iceland: 1`, `Japan: 2`, `Norway: 0`, `Poland: 2`, `Portugal: 2`, `South Africa: 1`, one per line.

:::solution
```python
# file: src/journal_orm/ex1.py
from sqlalchemy import select
from sqlalchemy.orm import Session

from .db import make_engine
from .models import Trip

with Session(make_engine()) as session:
    stmt = select(Trip).where(Trip.cost > 1000).order_by(Trip.cost.desc())
    for trip in session.scalars(stmt):
        print(trip.title, trip.cost)
```

```python
# file: src/journal_orm/ex2.py
from sqlalchemy.orm import Session

from .db import make_engine
from .models import Trip

with Session(make_engine()) as session:
    trip = session.get(Trip, 5)
    assert trip is not None
    for stop in sorted(trip.stops, key=lambda stop: stop.city.name):
        print(f"{stop.city.name}: {stop.nights}")
```

```python
# file: src/journal_orm/ex3.py
from datetime import date
from decimal import Decimal

from sqlalchemy.orm import Session

from .db import make_engine
from .models import Expense, Trip

with Session(make_engine()) as session:
    trip = session.get(Trip, 9)
    assert trip is not None
    trip.expenses.append(
        Expense(
            category="transport",
            description="Train to Kyoto",
            amount=Decimal("45.00"),
            spent_on=date(2025, 6, 5),
        )
    )
    trip.cost = Decimal("45.00")
    session.commit()
    print(len(trip.expenses))
    print(trip.cost)
```

```python
# file: src/journal_orm/ex4.py
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .db import make_engine
from .models import Trip

with Session(make_engine()) as session:
    trip6 = session.get(Trip, 6)
    trip8 = session.get(Trip, 8)
    assert trip6 is not None and trip8 is not None
    trip6.nights += 1
    session.delete(trip8)
    session.commit()
    print(session.scalar(select(func.count()).select_from(Trip)))
    print(trip6.nights)
```

```python
# file: src/journal_orm/ex5.py
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .db import make_engine
from .models import Country

with Session(make_engine()) as session:
    stmt = (
        select(Country)
        .options(selectinload(Country.trips))
        .order_by(Country.name)
    )
    for country in session.scalars(stmt):
        print(f"{country.name}: {len(country.trips)}")
```
:::

## 🧾 Recap

- An ORM maps tables to classes and rows to objects. It saves repeated code and passes values as parameters, but it hides the SQL, so you read it with `echo=True`.
- `create_engine("mysql+pymysql://...")` makes the engine from a URL (dialect, driver, user, password, host, port, database).
- Models inherit from `DeclarativeBase`. `Mapped[int]` and `mapped_column(...)` describe the columns, and `Mapped[str | None]` means nullable. `relationship(back_populates=...)` connects models, and an association class maps a many-to-many link that has its own columns.
- A `Session` is the unit of work: `get`, `add`, `delete`, `flush`, `commit`, `rollback`. Query with `select()`, `where()`, `order_by()`, `limit()` and `join()`, and read results with `session.scalars()`. Change an attribute and commit to update.
- Lazy loading sends a query when you first read a relationship, so a loop can cause the N+1 problem: 1 + N queries. `selectinload()` loads the related rows of all objects in one more query.
- `create_all()` creates only missing tables and never changes existing ones, so real applications need migrations. Use `text()` with `:name` parameters for plain SQL, and keep the ORM for everyday object work.

## ⚠️ Common mistakes

**Reading a relationship after the session is closed.** The lazy load needs the session:

```python
with Session(engine) as session:
    trip = session.get(Trip, 1)
print(trip.expenses)
```

You'll see an error like this (the address is an example, and the message continues with a link to the SQLAlchemy documentation):

```text
sqlalchemy.orm.exc.DetachedInstanceError: Parent instance <Trip at 0x109ec9d30> is not bound to a Session; lazy load operation of attribute 'expenses' cannot proceed
```

Read what you need inside the `with` block, or load it in advance with `selectinload()`.

**Adding a column to the model and expecting the table to change.** The model describes the table, it does not change it:

```text
sqlalchemy.exc.OperationalError: (pymysql.err.OperationalError) (1054, "Unknown column 'trips.rating' in 'field list'")
```

`create_all()` does not alter existing tables. Add the column to the table with `ALTER TABLE` (lesson 3.02), and later with a migration (lesson 3.13).

**A text column without a length.** MySQL needs a length for `VARCHAR`, and `Mapped[str]` alone has none, so `create_all()` fails:

```text
sqlalchemy.exc.CompileError: (in table 'bad', column 'name'): VARCHAR requires a length on dialect mysql
```

Write `mapped_column(String(100))`.

**Passing a plain string to `execute()`.** SQLAlchemy does not run bare strings:

```python
session.execute("SELECT 1")
```

You'll see an error like this:

```text
sqlalchemy.exc.ArgumentError: Textual SQL expression 'SELECT 1' should be explicitly declared as text('SELECT 1')
```

Wrap the SQL in `text("SELECT 1")`.

**Forgetting `commit()`.** Changing an attribute does not save it. When the session closes without a commit, the transaction is rolled back, with no error:

```python
with Session(engine) as session:
    trip = session.get(Trip, 1)
    trip.nights = 9
```

The row still has its old value. Call `session.commit()` after the change.

## ❓ Quiz

```quiz
- question: "In a model, what is the difference between `Mapped[str]` and `Mapped[str | None]`?"
  options: ["The first column is `NOT NULL`, the second allows `NULL`", "The first column is `VARCHAR`, the second is `TEXT`", "The first is unique, the second is not", "There is no difference: both allow `NULL`"]
  answer: 0
  explanation: "SQLAlchemy takes the nullability from the type: a value that can be `None` in Python is a column that can be `NULL`."
- question: "A loop reads `trip.expenses` for each of 20 trips that were loaded with one `select(Trip)`. How many `SELECT` statements are sent?"
  options: ["1", "2", "20", "21"]
  answer: 3
  explanation: "One query loads the trips, and lazy loading sends one more query for each trip. This is the N+1 problem: 1 + 20."
- question: "The same loop uses `selectinload(Trip.expenses)` in the statement. How many `SELECT` statements are sent now?"
  options: ["2", "1", "21", "20"]
  answer: 0
  explanation: "The ORM loads the expenses of all 20 trips in one extra query with `IN (...)`: one for the trips and one for the expenses."
- question: "Why does the lesson map `trip_cities` as an association class, not with `secondary`?"
  options: ["`secondary` does not work with MySQL", "An association class is always faster", "The table has its own column, `nights`, that you want to read and write", "`secondary` cannot have a composite primary key"]
  answer: 2
  explanation: "With `secondary`, the junction table has no class, so its extra column is hard to reach. An association class holds `nights` as an attribute."
- question: "You add a column `rating` to the `Trip` model and call `Base.metadata.create_all(engine)`. What happens?"
  options: ["The `trips` table gets the new column", "The `trips` table is dropped and created again", "SQLAlchemy raises an error because the table exists", "Nothing changes in the table, and queries on `Trip` fail later"]
  answer: 3
  explanation: "`create_all()` creates only missing tables. It never changes an existing one, so you need `ALTER TABLE` or a migration."
```
