---
title: SQLAlchemy ORM
summary: Відобрази таблиці щоденника на класи Python у SQLAlchemy 2.x, працюй з рядками через сесію, уникай проблеми N+1 і знай, коли краще писати звичайний SQL.
---

## 🎯 Мета

В уроці 3.11 SQL писався вручну, а рядки перетворювалися на dataclass-и власним кодом. Для великого застосунку це багато повторюваної роботи. **ORM** робить її за тебе: ти описуєш таблиці як класи Python і працюєш з об'єктами замість рядків.

У цьому уроці ти навчишся:

- пояснювати, що ORM робить за тебе і що він ховає
- підключатися через engine і описувати типізовані моделі для таблиць щоденника подорожей
- з'єднувати моделі через `relationship()`: один-до-багатьох і багато-до-багатьох
- читати, додавати, змінювати і видаляти об'єкти через сесію
- уникати проблеми N+1 за допомогою `selectinload` і використовувати звичайний SQL через `text()`, коли це краще

## 📖 Пояснення

### Підготовка

Запусти контейнер, якщо він не працює (`docker start journey-mysql`). Збережи цей файл як `setup-3-12.sql`. Це Підготовка з уроків 3.06 і 3.11 з однією відмінністю в кінці: користувач застосунку отримує ще й привілей `CREATE`, бо в цьому уроці Python створює таблицю.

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

Запусти його так само, як в уроці 3.03:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-12.sql
```

Результати в цьому уроці отримано з Python 3.13 і 3.14, SQLAlchemy 2.1.10, PyMySQL 1.2.4 і MySQL 8.4.13. Новіші версії можуть виводити трохи інший SQL.

### Що таке ORM

**ORM** (object-relational mapper, об'єктно-реляційне відображення) поєднує два світи: **таблиця (table)** стає **класом**, **рядок (row)** стає **об'єктом**, а **стовпець (column)** стає **атрибутом**. Замість того щоб писати `SELECT title FROM trips WHERE id = 5` і розпаковувати кортеж, ти пишеш `session.get(Trip, 5)` і читаєш `trip.title`.

Що це дає?

- **Менше повторюваного коду.** Більше не треба `_trip_from_row()` для кожної таблиці й інструкцій `INSERT` з п'ятьма `%s`.
- **Безпечні параметри.** ORM завжди передає значення як параметри, тому звичайні запити не вразливі до SQL-ін'єкцій (SQL injection, урок 3.11).
- **Зв'язки як атрибути.** `trip.expenses` — це список об'єктів `Expense`, а `JOIN` або другий `SELECT` пише ORM.
- **Єдине відстеження змін.** Ти змінюєш атрибут, і ORM знає, який `UPDATE` надіслати.

А що він ховає? SQL. Рядок на кшталт `trip.expenses` може виконати запит, а цикл по подорожах може виконати їх сотні, і в коді цього не видно. ORM — інструмент для тих, хто знає SQL: потрібно розуміти, що саме він надсилає, і цей урок показує, як на це подивитися.

**SQLAlchemy** — найпопулярніший ORM для Python. Він має два рівні. **Core** — нижній: він будує SQL-інструкції з об'єктів Python і спілкується з базою даних. **ORM** побудований на Core і додає класи, об'єкти та сесію. Цей урок здебільшого про ORM, а до Core ми звертаємось там, де це потрібно.

### Проєкт

Створи проєкт uv, як в уроці 2.14, і додай пакети. `cryptography` — це пакет з уроку 3.11, який потрібен для стандартного входу в MySQL без TLS:

```bash
uv init --package --vcs none journal-orm
cd journal-orm
```

Відкрий `pyproject.toml` і зміни `requires-python` на `">=3.13"`. Потім:

```bash
uv add sqlalchemy pymysql cryptography
uv add --dev mypy
```

Наприкінці уроку проєкт виглядає так:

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

Задай змінну з паролем, як в уроці 3.11, у терміналі, де запускаєш код. На macOS і Linux:

```bash
export JOURNAL_DB_PASSWORD=journal-app-pw
```

На Windows (PowerShell):

```bash
$env:JOURNAL_DB_PASSWORD = "journal-app-pw"
```

Якщо твій контейнер використовує інший порт хоста, задай також `JOURNAL_DB_PORT`.

### Engine

**Engine** — це об'єкт, який знає, як дістатися до бази даних. Він тримає пул з'єднань (connection pool; пули згадувались в уроці 3.11) і видає їх, коли потрібно. Ти створюєш його з **URL**:

```text
mysql+pymysql://journal_app:journal-app-pw@localhost:3306/travel_journal?charset=utf8mb4
```

Частини такі: **діалект (dialect)** (`mysql`, тип бази даних) плюс **драйвер (driver)** (`pymysql`), потім користувач, пароль, хост, порт і база даних, а після `?` — параметри. Пароль зі спеціальними символами, як-от `@` чи `/`, зламав би цей текст, тому проєкт будує URL з частин, а налаштування бере зі змінних середовища, як в уроці 3.11:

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

Символ `*` у сигнатурі робить `echo` параметром, який можна передати лише за іменем (keyword-only). З **`echo=True`** SQLAlchemy друкує кожну інструкцію SQL, яку надсилає. Так видно, що робить ORM, і ти часто це використовуватимеш. Спробуй із звичайним SQL, написаним через `text()` (докладніше про нього в кінці уроку):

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

Результат (дати, час і версія — приклади):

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

Кожен рядок журналу починається з дати, часу і `INFO sqlalchemy.engine.Engine`. Перші три інструкції виконуються, коли відкривається перше з'єднання (connection): SQLAlchemy питає сервер про поточну базу даних і кілька налаштувань. Далі видно `BEGIN (implicit)`: SQLAlchemy сама починає транзакцію (урок 3.09), потім іде твоя інструкція, а `[generated in ...]` — це час, який пішов на побудову інструкції. Наприкінці блоку `with` з'єднання повертається до пулу, і SQLAlchemy надсилає `ROLLBACK`, бо нічого не було підтверджено.

Далі в результатах немає префікса рядків журналу і трьох інструкцій першого з'єднання, щоб рядки були коротшими.

### Моделі

**Модель** — це клас, який описує одну таблицю. Усі моделі успадковують один базовий клас, який їх збирає. Ось перша з них, `Country`, для таблиці `countries` (уривок з файлу, який ти напишеш нижче):

```python
class Base(DeclarativeBase):
    pass


class Country(Base):
    __tablename__ = "countries"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True)
    code: Mapped[str] = mapped_column(CHAR(2), unique=True)
```

Це **типізований стиль (typed style)** SQLAlchemy 2.x. Розглянемо його по частинах:

- `class Base(DeclarativeBase)` — база для всіх моделей. Вона тримає об'єкт `metadata` з описом усіх таблиць.
- `__tablename__` — назва таблиці.
- `Mapped[int]` — тип атрибута. Його використовує засіб перевірки типів (type checker): `country.id` — це `int`, а SQLAlchemy за ним обирає тип стовпця: `int` стає `INTEGER`, `str` стає `VARCHAR`, `date` стає `DATE`, `bool` стає `BOOLEAN`.
- `mapped_column(...)` додає те, чого тип сказати не може: `primary_key=True` (цілочисельний ключ за замовчуванням стає `AUTO_INCREMENT`), `unique=True`, значення за замовчуванням, зовнішній ключ або точний тип, як-от `String(100)` (MySQL потрібна довжина для `VARCHAR`) чи `Numeric(8, 2)` для `DECIMAL(8, 2)`.
- **`NULL` береться з типу.** `Mapped[str]` — це `NOT NULL`. `Mapped[str | None]` — стовпець, який допускає `NULL`. Це відповідає тому, як Python ставиться до `None`, а засіб перевірки типів не дасть використати значення, якого може не бути, як текст.
- `default=1` — це **значення за замовчуванням на стороні Python**: SQLAlchemy підставляє значення, коли вставляє рядок. Воно не створює `DEFAULT` у таблиці. Для цього використовуй `server_default`.

Функція `relationship()` з'єднує дві моделі. Вона не додає стовпця. Стовпець зовнішнього ключа зберігає зв'язок у таблиці, а `relationship` дає тобі об'єкти з обох боків:

```python
class City(Base):
    __tablename__ = "cities"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    country_id: Mapped[int] = mapped_column(ForeignKey("countries.id"))

    country: Mapped[Country] = relationship(back_populates="cities")
```

`ForeignKey("countries.id")` — це зовнішній ключ (foreign key) з уроку 3.06. Для `Country` потрібна друга половина: `cities: Mapped[list["City"]] = relationship(back_populates="country")`. Два імені `back_populates` вказують одне на одне, тому обидва боки узгоджені: коли ти додаєш місто до `country.cities`, `city.country` одразу вказує на цю країну. Лапки в `list["City"]` створюють **пряме посилання (forward reference)**, бо клас `City` ще не існує, коли визначається `Country`.

Це **один-до-багатьох (one-to-many)**: одна країна має багато міст, а зовнішній ключ стоїть на боці «багатьох».

Тепер зв'язок багато-до-багатьох між подорожами і містами. В уроці 3.06 проміжна таблиця `trip_cities` має стовпець `nights`, це дані про **зв'язок**: ночі цієї подорожі в цьому місті. SQLAlchemy має два способи це відобразити:

- `relationship(secondary=...)` відображає проміжну таблицю напряму, **без класу** для неї. Обидва боки отримують списки одне одного (`trip.cities`). Використовуй його, коли проміжна таблиця містить лише два зовнішні ключі.
- **Клас зв'язку (association class)** — це звичайна модель для проміжної таблиці. Ти отримуєш один об'єкт на кожен зв'язок, і він може мати стовпці, як-от `nights`.

Оскільки `trip_cities` має `nights`, у цьому уроці використано **клас зв'язку**: `TripCity` з двома зв'язками (`trip` і `city`) та список `stops` в кожній з інших моделей. З `secondary` до стовпця `nights` було б важко дістатися.

Увесь файл з п'ятьма моделями з уроку 3.06:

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

Деякі деталі:

- `TripCity` має **два** стовпці в первинному ключі, як і таблиця (складений ключ, урок 3.06).
- `ForeignKey("trips.id", ondelete="CASCADE")` повторює правило `ON DELETE` таблиці. Коли таблиця вже існує, це нічого не робить. SQLAlchemy використовує його, коли **створює** таблицю.
- `cascade="all, delete-orphan"` — це правило ORM, окреме від правила бази даних: коли ти видаляєш `Trip` через сесію, ORM видаляє також його зупинки й витрати, а витрата, прибрана з `trip.expenses`, видаляється. `Trip` володіє своїми зупинками й витратами, а `Country` не володіє своїми подорожами, тому `country.trips` не має каскаду.
- `__repr__` робить об'єкти читабельними під час друку. Моделі — не dataclass-и, тому його треба написати самому.
- Моделі — лише **опис**. Таблиці — це ті, що створила Підготовка. SQLAlchemy не перевіряє, чи вони збігаються, тому стовпець, який пропущено або з помилкою в назві, дасть збій лише під час виконання запиту.

### Зв'язки в дії

З моделями подорож знає свою країну, свої зупинки й свої витрати:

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

`session.get(Trip, 5)` завантажує подорож з первинним ключем `5` або повертає `None`, тому `assert` заспокоює засіб перевірки типів. Далі ти рухаєшся по даних звичайним доступом до атрибутів: від подорожі до її країни, до міст її зупинок і назад від країни до всіх її подорожей. Це ідея ORM у найкращому вигляді. Наступні розділи пояснюють сесію і те, чого коштує читання цих атрибутів.

### Сесія

**Сесія (session)** — це об'єкт, з яким ти спілкуєшся. Вона тримає об'єкти, завантажені або додані, пам'ятає, що змінено, і спілкується з базою даних через engine. Використовуй її як менеджер контексту, як у прикладах: коли блок закінчується, сесія закривається, а непідтверджена транзакція відкочується.

Основні методи:

- `session.get(Trip, 5)` завантажує один об'єкт за первинним ключем. Якщо запитати його ще раз у тій самій сесії, повертається **той самий об'єкт**.
- `session.add(obj)` позначає новий об'єкт для вставки (`add_all` приймає список).
- `session.commit()` надсилає відкладені зміни і підтверджує (commit) транзакцію.
- `session.rollback()` відкидає зміни.
- `session.delete(obj)` позначає об'єкт для видалення.
- `session.flush()` надсилає відкладені зміни без підтвердження. Усередині транзакції запити їх бачать.

Щоб зробити запит, збудуй інструкцію через `select()` і виконай її через сесію. `select(Trip)` вибирає цілі об'єкти, а `select(Trip.title, Trip.nights)` — стовпці. Методи `where()`, `order_by()`, `limit()` і `join()` — це вирази з уроків 3.04 і 3.07, але в Python:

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

Розглянемо по частинах:

- `print(stmt)` показує SQL, який надішле інструкція, не виконуючи її. Значення тут — заповнювачі (placeholder), як-от `:nights_1`. Умова — це вираз Python: `Trip.nights >= 9` не обчислюється, він будує шматок SQL. Кілька аргументів `where()` з'єднуються через `AND`. `Trip.cost.is_not(None)` — це `IS NOT NULL`.
- `session.execute(stmt)` повертає рядки, які можна розпакувати (`title, nights`).
- `session.scalars(...)` повертає **перший стовпець** кожного рядка, а це об'єкт, коли вибрано цілу модель. `.all()` робить список, `.one()` повертає рівно один об'єкт (для нуля чи багатьох рядків виникає помилка), а `.first()` повертає перший об'єкт або `None`.
- `session.get(Trip, cape_town.id) is cape_town` — це `True`: сесія тримає один об'єкт на кожен рядок, тому другий запит того самого рядка повертає той самий об'єкт Python.
- `.join(Trip.country)` з'єднує за зв'язком (relationship), тому умову `ON` писати не треба.
- `func.sum(...)` викликає функцію SQL (урок 3.05), а `session.scalar()` повертає одне значення.

**Змінювати дані** природно: зміни атрибут і підтверди. SQLAlchemy бачить, які атрибути змінено, і надсилає один `UPDATE` для них. Щоб додати рядок, створи об'єкт і приєднай його. Щоб видалити, виклич `session.delete()`:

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

- Нову `Expense` додано до `trip.expenses`, а решту робить зв'язок: `trip_id` задається, коли рядок зберігається. До підтвердження об'єкт ще не має `id` (`None`), бо `INSERT` не надіслано. Після підтвердження він має `id`, який створив MySQL, а `trip_id` дорівнює `9`.
- `trip.nights += 1` і `trip.cost = ...` — це дві зміни одного об'єкта, і один `UPDATE` несе обидві.
- Після `commit()` SQLAlchemy **робить об'єкти застарілими (expire)**: наступного разу, коли читається атрибут, рядок завантажується знову. Тому останній `len(trip.expenses)` показує справжній стан після видалення.
- Останній блок додає подорож, а `flush()` надсилає `INSERT`, тому запит усередині транзакції рахує 11 подорожей. `rollback()` скасовує це, і кількість знову дорівнює 10.

### Ліниве завантаження і проблема N+1

Коли ти завантажуєш подорож, ORM **не** завантажує її витрати одночасно. Коли ти читаєш `trip.expenses` уперше, він надсилає ще один `SELECT`. Це називається **лінивим завантаженням (lazy loading)**. Воно зручне, але ховає пастку. Подивимось на SQL для циклу по трьох подорожах з `echo=True`:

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

Результат (скорочено: списки стовпців замінено на `...`):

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

Рядки в квадратних дужках показують значення параметрів. `[cached since ...]` означає, що SQLAlchemy повторно використала інструкцію, яку вже збудувала.

У першій частині один `SELECT` завантажує подорожі, а потім цикл надсилає **ще один `SELECT` для кожної подорожі** (`WHERE ... = expenses.trip_id` з іншим `trip_id`). Для 3 подорожей це 4 інструкції, а для 10 подорожей таблиці — 11. Це **проблема N+1**: один запит за списком і `N` запитів за деталями. Це повільно, бо кожна інструкція — це звернення до сервера, а код виглядає невинно: ніщо в `len(trip.expenses)` не говорить про запит.

Виправлення — заздалегідь сказати ORM, що потрібно. `selectinload(Trip.expenses)` змушує ORM завантажити витрати **всіх** завантажених подорожей **одним** додатковим запитом з `WHERE expenses.trip_id IN (1, 2, 3)`. Це 2 інструкції для 3 подорожей і 2 інструкції для 10 чи 1000 подорожей. Код Python далі той самий.

:::tip
Зроби звичкою один раз прочитати вивід `echo=True` для нового запиту. Цикл, який торкається зв'язку, — місце, де варто шукати N+1. Для зв'язків один-до-багатьох використовуй `selectinload()`. Для зв'язку багато-до-одного, як-от `trip.country`, поширений `joinedload()`: він додає `JOIN` до першого запиту.
:::

### Створення таблиць

Досі використовувалися таблиці, створені Підготовкою. SQLAlchemy може також створити таблиці твоїх моделей через `create_all()` на `metadata` базового класу. Вона надсилає `CREATE TABLE` для кожної таблиці, якої **ще немає**, а інші залишає як є. Спробуй з новою моделлю `Tag`, таблиці якої немає в базі даних:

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

Результат (скорочено: `...` замінює перевірки `DESCRIBE` для перших чотирьох таблиць):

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

Для кожної таблиці в `metadata` SQLAlchemy спершу питає MySQL через `DESCRIBE`, чи вона існує. Бракує лише `tags`, тому створюється лише `tags`. Видно, як модель стала SQL: `Mapped[int]` з `primary_key=True` став `INTEGER NOT NULL AUTO_INCREMENT`, а `unique=True` став `UNIQUE (name)`. Для цього користувачу застосунку був потрібен привілей `CREATE`.

`create_all()` підходить для швидкого старту, тестової бази даних чи невеликого інструмента. Але має серйозне обмеження: він **ніколи не змінює наявну таблицю**. Якщо пізніше додати стовпець до `Trip`, `create_all()` нічого не зробить, а запити до `Trip` завершаться помилкою, бо в таблиці немає цього стовпця. Справжній застосунок багато разів змінює свої таблиці протягом життя, і йому потрібен контрольований спосіб це робити з історією кожної зміни. Це **міграції (migrations)**, тема уроку 3.13.

### Звичайний SQL через text()

ORM не замінює SQL. Деякі запити простіше, зрозуміліше або швидше написати вручну: звіти з кількома рівнями `GROUP BY`, віконні функції, запити, налаштовані підказкою. SQLAlchemy дає змогу надсилати власний SQL через `text()`. Використовуй **іменовані параметри** з двокрапкою (`:min_nights`) і передавай значення у словнику, тоді значення залишаються параметрами, і SQL-ін'єкція так само неможлива, як в уроці 3.11:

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

`.mappings()` робить так, що кожен рядок поводиться як словник, тому ти читаєш його за назвою стовпця. Результат — не список моделей, а рядки, як в уроці 3.11.

То коли що використовувати?

- Використовуй **ORM** для щоденної роботи: створення, читання, оновлення і видалення окремих об'єктів та їхніх зв'язків. Код короткий, типізований і однаковий для кожної таблиці.
- Використовуй **звичайний SQL** (або конструктор `select()` зі стовпцями, як вище) для звітів, агрегатів і всього, що не відображається на об'єкти. Читати мільйон рядків як об'єкти набагато повільніше, ніж як рядки.
- Завжди **дивись на SQL**, який надсилає ORM, через `echo=True`, коли екран повільний або запит новий.

:::warning
`text("... WHERE title = '" + title + "'")` так само небезпечний, як f-рядок. `text()` безпечний, лише коли значення передаються через параметри `:name`. Назви таблиць і стовпців, як і раніше, не можуть бути параметрами (урок 3.11).
:::

### Перевірка типів

Усе в цьому уроці проходить `mypy --strict`. SQLAlchemy 2.x має власні підказки типів, тому додатковий пакет чи плагін не потрібні. Запусти його на всьому проєкті:

```bash
uv run mypy --strict src
```

Результат (кількість файлів залежить від того, які демонстраційні файли в тебе є):

```text
Success: no issues found in 11 source files
```

Завдяки `Mapped[...]` mypy знає, що `trip.cost` — це `Decimal | None`, `trip.title` — це `str`, а `session.get(Trip, 5)` може повернути `None`. Тому в прикладах є `assert trip is not None`.

## 🛠 Спробуй сам

Починай кожну вправу з Підготовки цього уроку (знову запусти `setup-3-12.sql`) і з проєкту цього уроку. Розмісти кожен розв'язок у `src/journal_orm/` як модуль `ex1.py`, `ex2.py` і так далі та запусти його через `uv run python -m journal_orm.ex1`.

1. Виведи назву й вартість подорожей, що коштують понад `1000`, спершу найдорожчі, через інструкцію `select(Trip)`.
   Очікуваний результат: `Tokyo and Osaka 3150.00`, `São Paulo and Rio 2480.00`, `Cape Town 2210.00`, `Reykjavik getaway 1290.40`.
2. Завантаж подорож `5` і виведи її зупинки, відсортовані за назвою міста, як `city: nights`.
   Очікуваний результат: `Osaka: 4`, `Tokyo: 8`.
3. Подорож `9` ще не має витрат. Додай до неї витрату через `trip.expenses.append()` (`transport`, `Train to Kyoto`, `45.00`, будь-яка дата), задай `cost` подорожі на ту саму суму, підтверди і виведи кількість витрат подорожі та її вартість.
   Очікуваний результат: `1`, потім `45.00`.
4. В одній сесії додай `1` до `nights` подорожі `6`, видали подорож `8` через `session.delete()` і підтверди. Потім виведи кількість подорожей і `nights` подорожі `6`.
   Очікуваний результат: `9`, потім `3`.
5. Виведи назву кожної країни з кількістю її подорожей, відсортовані за назвою, завантажуючи подорожі через `selectinload`. Країни без подорожей показують `0`.
   Очікуваний результат: `Brazil: 1`, `Germany: 1`, `Iceland: 1`, `Japan: 2`, `Norway: 0`, `Poland: 2`, `Portugal: 2`, `South Africa: 1`, по одному в рядку.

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

## 🧾 Підсумок

- ORM відображає таблиці на класи, а рядки на об'єкти. Він зменшує повторюваний код і передає значення як параметри, але ховає SQL, тому його читають через `echo=True`.
- `create_engine("mysql+pymysql://...")` створює engine з URL (діалект, драйвер, користувач, пароль, хост, порт, база даних).
- Моделі успадковують `DeclarativeBase`. `Mapped[int]` і `mapped_column(...)` описують стовпці, а `Mapped[str | None]` означає, що стовпець допускає `NULL`. `relationship(back_populates=...)` з'єднує моделі, а клас зв'язку відображає зв'язок багато-до-багатьох, який має власні стовпці.
- `Session` — це одиниця роботи (unit of work): `get`, `add`, `delete`, `flush`, `commit`, `rollback`. Роби запити через `select()`, `where()`, `order_by()`, `limit()` і `join()`, а результати читай через `session.scalars()`. Зміни атрибут і підтверди, щоб оновити.
- Ліниве завантаження надсилає запит, коли зв'язок читається вперше, тому цикл може спричинити проблему N+1: 1 + N запитів. `selectinload()` завантажує пов'язані рядки всіх об'єктів одним додатковим запитом.
- `create_all()` створює лише відсутні таблиці й ніколи не змінює наявні, тому справжнім застосункам потрібні міграції. Використовуй `text()` з параметрами `:name` для звичайного SQL, а ORM залишай для щоденної роботи з об'єктами.

## ⚠️ Типові помилки

**Читання зв'язку після закриття сесії.** Для ледачого завантаження потрібна сесія:

```python
with Session(engine) as session:
    trip = session.get(Trip, 1)
print(trip.expenses)
```

Ти побачиш помилку на кшталт цієї (адреса — приклад, а повідомлення далі містить посилання на документацію SQLAlchemy):

```text
sqlalchemy.orm.exc.DetachedInstanceError: Parent instance <Trip at 0x109ec9d30> is not bound to a Session; lazy load operation of attribute 'expenses' cannot proceed
```

Читай потрібне всередині блоку `with` або заздалегідь завантаж це через `selectinload()`.

**Додавання стовпця до моделі в очікуванні, що таблиця зміниться.** Модель описує таблицю, але не змінює її:

```text
sqlalchemy.exc.OperationalError: (pymysql.err.OperationalError) (1054, "Unknown column 'trips.rating' in 'field list'")
```

`create_all()` не змінює наявні таблиці. Додай стовпець до таблиці через `ALTER TABLE` (урок 3.02), а пізніше через міграцію (урок 3.13).

**Текстовий стовпець без довжини.** MySQL потрібна довжина для `VARCHAR`, а `Mapped[str]` сама її не має, тому `create_all()` завершується помилкою:

```text
sqlalchemy.exc.CompileError: (in table 'bad', column 'name'): VARCHAR requires a length on dialect mysql
```

Напиши `mapped_column(String(100))`.

**Передавання звичайного рядка в `execute()`.** SQLAlchemy не виконує голі рядки:

```python
session.execute("SELECT 1")
```

Ти побачиш помилку на кшталт цієї:

```text
sqlalchemy.exc.ArgumentError: Textual SQL expression 'SELECT 1' should be explicitly declared as text('SELECT 1')
```

Обгорни SQL у `text("SELECT 1")`.

**Забутий `commit()`.** Сама зміна атрибута нічого не зберігає. Коли сесія закривається без підтвердження, транзакція відкочується без жодної помилки:

```python
with Session(engine) as session:
    trip = session.get(Trip, 1)
    trip.nights = 9
```

Рядок досі має старе значення. Виклич `session.commit()` після зміни.

## ❓ Вікторина

```quiz
- question: "Яка різниця в моделі між `Mapped[str]` і `Mapped[str | None]`?"
  options: ["Перший стовпець — `NOT NULL`, другий допускає `NULL`", "Перший стовпець — `VARCHAR`, другий — `TEXT`", "Перший унікальний, другий ні", "Різниці немає: обидва допускають `NULL`"]
  answer: 0
  explanation: "SQLAlchemy бере допустимість `NULL` з типу: значення, яке в Python може бути `None`, відповідає стовпцю, який може бути `NULL`."
- question: "Цикл читає `trip.expenses` для кожної з 20 подорожей, завантажених одним `select(Trip)`. Скільки інструкцій `SELECT` надсилається?"
  options: ["1", "2", "20", "21"]
  answer: 3
  explanation: "Один запит завантажує подорожі, а ліниве завантаження надсилає ще один запит для кожної подорожі. Це проблема N+1: 1 + 20."
- question: "Той самий цикл використовує `selectinload(Trip.expenses)` в інструкції. Скільки інструкцій `SELECT` надсилається тепер?"
  options: ["2", "1", "21", "20"]
  answer: 0
  explanation: "ORM завантажує витрати всіх 20 подорожей одним додатковим запитом з `IN (...)`: один для подорожей і один для витрат."
- question: "Чому в уроці `trip_cities` відображено як клас зв'язку, а не через `secondary`?"
  options: ["`secondary` не працює з MySQL", "Клас зв'язку завжди швидший", "Таблиця має власний стовпець `nights`, який потрібно читати й записувати", "`secondary` не може мати складений первинний ключ"]
  answer: 2
  explanation: "З `secondary` проміжна таблиця не має класу, тому до її додаткового стовпця важко дістатися. Клас зв'язку тримає `nights` як атрибут."
- question: "Ти додаєш стовпець `rating` до моделі `Trip` і викликаєш `Base.metadata.create_all(engine)`. Що станеться?"
  options: ["Таблиця `trips` отримає новий стовпець", "Таблицю `trips` буде видалено і створено знову", "SQLAlchemy видасть помилку, бо таблиця існує", "У таблиці нічого не зміниться, а запити до `Trip` пізніше завершаться помилкою"]
  answer: 3
  explanation: "`create_all()` створює лише відсутні таблиці. Він ніколи не змінює наявну, тому потрібен `ALTER TABLE` або міграція."
```
