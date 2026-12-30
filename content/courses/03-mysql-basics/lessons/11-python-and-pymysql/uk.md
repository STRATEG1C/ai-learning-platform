---
title: Python + PyMySQL і SQL-ін'єкції
summary: Підключи Python до MySQL через PyMySQL, виконуй запити з безпечними параметрами, уникай SQL-ін'єкцій, підтверджуй транзакції, перетворюй помилки на власні винятки та створи типізований репозиторій.
---

## 🎯 Мета

Досі SQL писався вручну в клієнті `mysql`. Справжня програма має сама надсилати SQL, і часто будує його з того, що ввів користувач. Якщо робити це недбало, користувач може змінити сенс твого запиту. Це **SQL-ін'єкція (SQL injection)**, один із найпоширеніших способів атаки на вебзастосунки.

У цьому уроці ти навчишся:

- створювати користувача бази даних для своєї програми та підключатися до MySQL через PyMySQL
- виконувати запити за допомогою курсорів (cursors) і читати рядки як кортежі або словники
- передавати значення через параметри `%s` і бачити, як це зупиняє SQL-ін'єкції
- записувати дані та використовувати `commit()` і `rollback()` для транзакцій
- перетворювати помилки бази даних на власні винятки та тримати SQL у типізованому модулі `repository`

## 📖 Пояснення

### Підготовка

Запусти контейнер, якщо він не працює (`docker start journey-mysql`). Збережи цей файл як `setup-3-11.sql`. Це та сама Підготовка, що й в уроках 3.06 та 3.09, із ще двома інструкціями в кінці, які створюють користувача бази даних для твоєї програми. Їх пояснює наступний підрозділ.

```sql
-- file: setup-3-11.sql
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

-- The user of the Python program: it can change rows, nothing more.
CREATE USER IF NOT EXISTS 'journal_app'@'%' IDENTIFIED BY 'journal-app-pw';
GRANT SELECT, INSERT, UPDATE, DELETE ON travel_journal.* TO 'journal_app'@'%';
```

Запусти його так, як в уроці 3.03:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-11.sql
```

Python-код цього уроку запускали з Python 3.13 і 3.14, PyMySQL 1.2.4 та MySQL 8.4.13. Номери версій у результатах наведено як приклад: у тебе вони можуть бути новішими.

### Користувач бази даних для застосунку

Досі підключення йшло від імені `root`, адміністратора, який може все, зокрема видалити будь-яку базу даних. Програма не повинна мати такої влади. Якщо в програмі є помилка або її атакують, шкода обмежується тим, що дозволено її користувачу. Це **принцип найменших привілеїв (principle of least privilege)**: дай програмі лише те, що їй потрібно.

Дві останні інструкції Підготовки створюють такого користувача:

```sql
CREATE USER IF NOT EXISTS 'journal_app'@'%' IDENTIFIED BY 'journal-app-pw';
GRANT SELECT, INSERT, UPDATE, DELETE ON travel_journal.* TO 'journal_app'@'%';
```

- `CREATE USER` створює користувача. Користувач MySQL це **ім'я плюс хост**: `'journal_app'@'%'`. Хост вказує, звідки користувач може підключатися, а `%` означає «з будь-якого хоста». Це потрібно, бо з'єднання (connection) з твого комп'ютера до контейнера Docker приходить не як `localhost`. (На виробничому сервері ти б указав точний хост.)
- `GRANT` надає **привілеї (privileges)**. `SELECT, INSERT, UPDATE, DELETE` це чотири інструкції CRUD, а `travel_journal.*` означає «усі таблиці бази даних `travel_journal`». Користувач не може створювати чи видаляти таблиці й не може чіпати інші бази даних.

Пароль `journal-app-pw` призначений лише для практики. Справжній пароль довгий і випадковий. Перевір, що має користувач:

```sql
SHOW GRANTS FOR 'journal_app'@'%';
```

Результат:

```text
+---------------------------------------------------------------------------------+
| Grants for journal_app@%                                                        |
+---------------------------------------------------------------------------------+
| GRANT USAGE ON *.* TO `journal_app`@`%`                                         |
| GRANT SELECT, INSERT, UPDATE, DELETE ON `travel_journal`.* TO `journal_app`@`%` |
+---------------------------------------------------------------------------------+
```

`USAGE` означає «жодних привілеїв на рівні всього сервера». Тепер подивись, як працює обмеження. Відкрий клієнт **від імені користувача застосунку** (пароль `journal-app-pw`) і спробуй видалити таблицю:

```bash
docker exec -it journey-mysql mysql -u journal_app -p travel_journal
```

```sql
DROP TABLE expenses;
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1142 (42000): DROP command denied to user 'journal_app'@'localhost' for table 'expenses'
```

MySQL відмовляє. Введи `exit`, щоб вийти з клієнта.

### Проєкт і драйвер

**Драйвер (driver)** це бібліотека, яка «розмовляє» протоколом бази даних, щоб твоя програма могла надсилати SQL і читати результати. **PyMySQL** це драйвер для MySQL, написаний суто на Python. Він відповідає **DB-API**, стандартному інтерфейсу Python для баз даних, тож код, який ти пишеш тут, багато в чому схожий на код для інших баз даних.

Створи проєкт uv, як в уроці 2.14, і додай пакети:

```bash
uv init --package --vcs none journal-db
cd journal-db
```

Відкрий `pyproject.toml` і зміни `requires-python` на `">=3.13"`. Потім додай пакети:

```bash
uv add pymysql cryptography
uv add --dev mypy types-PyMySQL pytest
```

Що додано?

- `pymysql` це драйвер.
- `cryptography` потрібен для **типового способу входу в MySQL 8.4**, `caching_sha2_password`. Коли користувач підключається вперше, пароль потрібно надіслати захищеним способом. PyMySQL 1.2 робить це через TLS (зашифроване з'єднання), якщо сервер його пропонує, а образ Docker пропонує, тож усе працює й без `cryptography`. Але на з'єднанні без TLS PyMySQL має сам зашифрувати пароль, і для цього йому потрібен цей пакет. Його додавання нічого не коштує й рятує від заплутаної помилки (див. «Типові помилки»).
- `--dev` кладе пакет у **групу розробки (development group)**: інструменти, потрібні під час роботи, а не під час виконання програми. `mypy` перевіряє типи (урок 2.11), `types-PyMySQL` дає mypy інформацію про типи PyMySQL, який не має власних підказок типів (такі файли називають **заглушками (stubs)**), а `pytest` запускає тести (урок 2.15).

Наприкінці проєкт виглядатиме так. Кожен файл показано тоді, коли він потрібен:

```text
journal-db/
├── pyproject.toml
├── src/
│   └── journal_db/
│       ├── __init__.py
│       ├── config.py
│       ├── db.py
│       ├── errors.py
│       ├── models.py
│       ├── repository.py
│       └── ... small demo modules, such as first_query.py
└── tests/
    └── test_repository.py
```

### Налаштування зі змінних середовища

Програмі потрібні хост, порт, користувач і пароль. Не пиши пароль у коді: код копіюють, поширюють і комітять, і пароль у ньому витікає. Замість цього читай його зі **змінної середовища (environment variable)** (урок 1.24). Цей файл збирає налаштування в одному місці, у dataclass (урок 2.05):

```python
# file: src/journal_db/config.py
import os
from dataclasses import dataclass


@dataclass(frozen=True)
class DbSettings:
    host: str
    port: int
    user: str
    password: str
    database: str


def load_settings() -> DbSettings:
    return DbSettings(
        host=os.environ.get("JOURNAL_DB_HOST", "localhost"),
        port=int(os.environ.get("JOURNAL_DB_PORT", "3306")),
        user=os.environ.get("JOURNAL_DB_USER", "journal_app"),
        password=os.environ["JOURNAL_DB_PASSWORD"],
        database=os.environ.get("JOURNAL_DB_NAME", "travel_journal"),
    )
```

Хост, порт, користувач і база даних мають значення за замовчуванням, які відповідають твоєму контейнеру. Пароль **не має**, і це навмисно: `os.environ["JOURNAL_DB_PASSWORD"]` викликає `KeyError`, якщо змінної немає, тож програма падає одразу й гучно та ніколи не підключається з вигаданим паролем. Задай змінну в терміналі, де запускаєш код. На macOS і Linux:

```bash
export JOURNAL_DB_PASSWORD=journal-app-pw
```

У Windows (PowerShell):

```bash
$env:JOURNAL_DB_PASSWORD = "journal-app-pw"
```

Якщо в уроці 3.01 опубліковано інший порт хоста (наприклад, `3307`), задай його в `JOURNAL_DB_PORT` так само. Урок 4.12 покаже надійніший спосіб керувати налаштуваннями.

### Підключення

Помісти код підключення в один модуль, щоб усі інші файли ним користувалися:

```python
# file: src/journal_db/db.py
import pymysql
from pymysql.connections import Connection
from pymysql.cursors import Cursor

from .config import load_settings

type DbConnection = Connection[Cursor]


def connect() -> DbConnection:
    settings = load_settings()
    return pymysql.connect(
        host=settings.host,
        port=settings.port,
        user=settings.user,
        password=settings.password,
        database=settings.database,
        charset="utf8mb4",
    )
```

`pymysql.connect()` відкриває з'єднання із сервером. Перші чотири аргументи кажуть, куди і хто. `database` вибирає базу даних, як це робить `USE`. `charset="utf8mb4"` встановлює кодування тексту на повний UTF-8, щоб `Kraków` та емодзі зберігалися правильно. Рядок із `type` (урок 2.11) дає коротке ім'я довгому типу `Connection[Cursor]`, потрібному засобу перевірки типів.

Тепер скористайся ним:

```python
# file: src/journal_db/first_query.py
from .db import connect

with connect() as connection:
    with connection.cursor() as cursor:
        cursor.execute("SELECT VERSION()")
        print(cursor.fetchone())
    print(connection.open)
print(connection.open)
```

Запусти його як модуль, із теки проєкту (урок 2.14):

```bash
uv run python -m journal_db.first_query
```

Результат (версія наведена як приклад):

```text
('8.4.13',)
True
False
```

З'єднання це менеджер контексту (урок 2.09). Коли блок `with` завершується, з'єднання **закривається**, як показують два останні рядки. Це важливо, бо кожне відкрите з'єднання використовує пам'ять на сервері, а сервер приймає лише обмежену їх кількість. Програма, яка відкриває з'єднання й ніколи їх не закриває, через певний час вичерпає ліміт.

:::note
Відкриття з'єднання займає час, тому завантажені програми тримають **пул (pool)** відкритих з'єднань і видають їх у користування. Цей урок відкриває нове з'єднання, коли воно потрібне, і це нормально для скриптів і невеликих програм. Існують також драйвери, що працюють з `async`-кодом (урок 2.17). Розділ 4 повернеться до обох ідей, коли вони знадобляться.
:::

### Курсори та результати

SQL надсилають не напряму через з'єднання, а через **курсор (cursor)**, об'єкт, який надсилає одну інструкцію, а потім дає прочитати результат. Створи його через `connection.cursor()`, теж у блоці `with`, щоб він закрився.

```python
# file: src/journal_db/cursors_demo.py
from pymysql.cursors import DictCursor

from .db import connect

with connect() as connection:
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT id, title, start_date, cost FROM trips "
            "ORDER BY id LIMIT 3"
        )
        print(cursor.rowcount)
        print(cursor.fetchone())
        print(cursor.fetchall())
        print(cursor.fetchone())

    with connection.cursor(DictCursor) as cursor:
        cursor.execute(
            "SELECT id, title, cost, is_favorite FROM trips "
            "WHERE id <= 2 ORDER BY id"
        )
        for row in cursor.fetchall():
            print(row["title"], row["cost"], row["is_favorite"])
```

```bash
uv run python -m journal_db.cursors_demo
```

Результат:

```text
3
(1, 'Lisbon in March', datetime.date(2024, 3, 14), Decimal('640.00'))
((2, 'Kraków city break', datetime.date(2024, 5, 2), Decimal('310.50')), (3, 'São Paulo and Rio', datetime.date(2024, 7, 20), Decimal('2480.00')))
None
Lisbon in March 640.00 1
Kraków city break 310.50 0
```

Прочитай по рядках:

- `execute()` надсилає інструкцію. Для `SELECT` значення `rowcount` це кількість рядків у результаті запиту: `3`.
- `fetchone()` повертає наступний рядок як **кортеж (tuple)**: одне значення на стовпець. Python перетворює типи: `INT` стає `int`, `VARCHAR` стає `str`, `DATE` стає `datetime.date`, а `DECIMAL` стає `decimal.Decimal` (урок 1.21), що зберігає гроші точно. `NULL` стає `None`.
- `fetchall()` повертає **всі рядки, що залишилися**, як кортеж кортежів. Перший рядок уже забрав `fetchone()`, тож ти отримуєш рядки 2 і 3.
- Коли рядків не лишилося, `fetchone()` повертає `None`, а `fetchall()` повертає порожній кортеж.

Кортежі змушують пам'ятати порядок стовпців: `row[2]` це дата. **`DictCursor`** повертає кожен рядок як словник, де ключі це назви стовпців, тож `row["title"]` говорить сам за себе. Тип курсора обирають під час створення: `connection.cursor(DictCursor)`. Зверни увагу, що `is_favorite` повертається як `1` і `0`, а не `True` і `False`: `BOOLEAN` у MySQL це мале ціле число (урок 3.03).

Є ще два способи читати: `fetchmany(n)` повертає до `n` рядків, а цикл `for row in cursor:` проходить рядки по одному. Пам'ятай, що `fetchall()` завантажує весь результат у пам'ять. Для великої таблиці використовуй `LIMIT` (урок 3.04) або читай частинами через `fetchmany()`.

### Параметри

Більшість запитів залежать від значення: країни, дати, слова, яке ввів користувач. Місце кожного значення в тексті SQL позначають через `%s`, а самі значення передають у **кортежі** другим аргументом:

```python
# file: src/journal_db/params_demo.py
from .db import connect

with connect() as connection, connection.cursor() as cursor:
    cursor.execute(
        "SELECT title, nights FROM trips "
        "WHERE country_id = %s AND nights >= %s ORDER BY id",
        (1, 4),
    )
    for title, nights in cursor.fetchall():
        print(title, nights)

    cursor.execute(
        "SELECT title FROM trips WHERE title LIKE %s ORDER BY id",
        ("%Lisbon%",),
    )
    print(cursor.fetchall())
```

```bash
uv run python -m journal_db.params_demo
```

Результат:

```text
Lisbon in March 5
Lisbon and Porto 4
(('Lisbon in March',), ('Lisbon and Porto',))
```

(У рядку `with` можуть бути два менеджери контексту через кому, як показано в уроці 2.09.)

Правила:

- `%s` це заповнювач (placeholder) для **будь-якого** типу: чисел, тексту, дат, `Decimal`. Тут ніколи не використовуй `%d` чи `%f`. Драйвер перетворює значення Python на правильний літерал SQL: текст отримує лапки, `None` стає `NULL`, `date` стає `'2024-03-14'`.
- Значення йдуть у кортежі в порядку заповнювачів. Кортежу з одним значенням потрібна кома: `(title,)`.
- Шаблон `LIKE` це значення, тож знаки `%` належать **усередині значення**: `"%Lisbon%"`. Якщо тобі колись потрібен буквальний `%` у тексті SQL запиту, який також має параметри, пиши його двічі: `%%`.
- Замість кортежу можна використати словник і писати заповнювачі `%(name)s`.

Чому б не вставити значення просто в текст через f-рядок? Відповідь дає наступний підрозділ, і це найважливіше питання цього уроку.

### SQL-ін'єкція

Ось функція, яка шукає подорож за назвою. Перша версія будує SQL через f-рядок. Друга використовує параметр:

```python
# file: src/journal_db/injection_demo.py
from pymysql.cursors import Cursor

from .db import connect


def find_unsafe(cursor: Cursor, title: str) -> int:
    cursor.execute(f"SELECT id, title FROM trips WHERE title = '{title}'")
    return len(cursor.fetchall())


def find_safe(cursor: Cursor, title: str) -> int:
    cursor.execute("SELECT id, title FROM trips WHERE title = %s", (title,))
    return len(cursor.fetchall())


with connect() as connection, connection.cursor() as cursor:
    for text in ["Lisbon in March", "' OR '1'='1"]:
        print(f"input: {text}")
        print("  f-string:", find_unsafe(cursor, text))
        print("  parameter:", find_safe(cursor, text))
    print(cursor.mogrify("SELECT 1 WHERE title = %s", ("' OR '1'='1",)))
```

```bash
uv run python -m journal_db.injection_demo
```

Результат:

```text
input: Lisbon in March
  f-string: 1
  parameter: 1
input: ' OR '1'='1
  f-string: 10
  parameter: 0
SELECT 1 WHERE title = '\' OR \'1\'=\'1'
```

Зі звичайною назвою обидві функції знаходять одну подорож. Тепер подивись на другий ввід, який користувач міг би набрати в полі пошуку. Версія з f-рядком будує такий SQL:

```sql
SELECT id, title FROM trips WHERE title = '' OR '1'='1'
```

Лапка у вводі **закрила рядок**, який відкрила програма, а решта вводу стала частиною SQL. `'1'='1'` завжди істинне, тож `WHERE` збігається з кожним рядком: 10 замість 0. Це і є SQL-ін'єкція: ввід користувача змінив **структуру** запиту.

Тут шкода в тому, що користувач бачить усі подорожі. Подумай, що ще дозволяє та сама діра:

- Перевірку входу на кшталт `WHERE name = '...' AND password = '...'` можна пройти без пароля.
- `UNION SELECT` може прочитати **інші таблиці**, які користувач ніколи не мав бачити, наприклад таблицю користувачів із хешами їхніх паролів.
- Ввід, що додає `; DROP TABLE trips; --`, може спробувати видалити дані. PyMySQL за замовчуванням не виконує дві інструкції в одному `execute()`, тож саме ця атака закінчується синтаксичною помилкою. Не покладайся на це: інші драйвери й налаштування це дозволяють. Реально шкоду обмежує користувач застосунку без привілею `DROP`, створений на початку.

Друга функція безпечна. `cursor.mogrify()` показує SQL, який драйвер будує із запиту та його параметрів, не надсилаючи його. Драйвер **екранував (escaped)** значення: перед кожною лапкою в ньому з'явилася зворотна скісна риска, тож лапки лишаються всередині тексту й не можуть закрити рядок. Увесь ввід це лише назва, якої немає в жодної подорожі, і результат це `0` рядків. Якщо точніше, PyMySQL сам екранує значення перед надсиланням тексту. Деякі драйвери йдуть далі й надсилають SQL та значення серверу окремо (тоді сервер ніколи їх не змішує). У будь-якому разі правило те саме: **значення це дані, і воно ніколи не стає SQL.**

:::warning
Ніколи не будуй SQL із вводу через f-рядок, `+`, `.format()` чи форматування `%`. Не має значення, наскільки безневинним виглядає ввід і звідки він узявся: з форми, URL, файлу чи навіть іншої таблиці. Завжди використовуй параметри `%s` і передавай значення другим аргументом `execute()`.
:::

### Що параметри замінити не можуть

Параметр це завжди **значення**. Він не може замінити назву таблиці, назву стовпця чи ключове слово, як-от `DESC`. Драйвер взяв би його в лапки як текстове значення:

```python
# file: src/journal_db/order_demo.py
from pymysql.cursors import Cursor

from .db import connect

SORT_COLUMNS = {"title", "start_date", "nights", "cost"}
SORT_DIRECTIONS = {"ASC", "DESC"}


def list_titles(cursor: Cursor, order_by: str, direction: str) -> list[str]:
    direction = direction.upper()
    if order_by not in SORT_COLUMNS or direction not in SORT_DIRECTIONS:
        raise ValueError(f"cannot sort by {order_by} {direction}")
    cursor.execute(
        f"SELECT title FROM trips ORDER BY {order_by} {direction} LIMIT 3"
    )
    return [row[0] for row in cursor.fetchall()]


with connect() as connection, connection.cursor() as cursor:
    print(cursor.mogrify("SELECT title FROM trips ORDER BY %s", ("nights",)))
    print(list_titles(cursor, "nights", "desc"))
    try:
        list_titles(cursor, "title; DROP TABLE trips", "asc")
    except ValueError as error:
        print(error)
```

```bash
uv run python -m journal_db.order_demo
```

Результат:

```text
SELECT title FROM trips ORDER BY 'nights'
['Tokyo and Osaka', 'São Paulo and Rio', 'Cape Town']
cannot sort by title; DROP TABLE trips ASC
```

`ORDER BY 'nights'` сортує за постійним текстом, тож не видає помилки: він мовчки нічого не сортує. Неправильний результат без помилки це найгірший вид помилок.

Коли користувач обирає стовпець чи напрямок, наприклад клацанням на заголовок таблиці, цю частину SQL потрібно будувати самостійно. Безпечний спосіб це **список дозволених значень (allow-list)**: фіксований набір назв, який написав ти, і перевірка вводу за ним. До тексту SQL потрапляє лише назва з набору, а будь-що інше викликає помилку. Самі значення, як і раніше, йдуть через параметри.

### Запис даних і підтвердження

`INSERT`, `UPDATE` і `DELETE` використовують той самий `execute()`. Але є одна важлива відмінність від клієнта `mysql`: PyMySQL **не** виконує автоматичне підтвердження (autocommit). Кожне з'єднання працює всередині транзакції (урок 3.09), і нічого не зберігається, доки не викликано `connection.commit()`. Якщо з'єднання закрито без підтвердження, MySQL відкочує зміни. Запусти цей скрипт, щоб побачити це:

```python
# file: src/journal_db/writing_demo.py
from datetime import date
from decimal import Decimal

from .db import connect


def count_expenses() -> int:
    with connect() as connection, connection.cursor() as cursor:
        cursor.execute("SELECT COUNT(*) FROM expenses")
        row = cursor.fetchone()
        return int(row[0]) if row else 0


INSERT = (
    "INSERT INTO expenses (trip_id, category, description, amount, spent_on) "
    "VALUES (%s, %s, %s, %s, %s)"
)
ice_cream = (1, "food", "Ice cream", Decimal("4.50"), date(2024, 3, 15))

print("before:", count_expenses())

with connect() as connection, connection.cursor() as cursor:
    cursor.execute(INSERT, ice_cream)
    print("rowcount:", cursor.rowcount, "lastrowid:", cursor.lastrowid)
print("no commit:", count_expenses())

with connect() as connection, connection.cursor() as cursor:
    cursor.execute(INSERT, ice_cream)
    connection.commit()
    print("lastrowid:", cursor.lastrowid)
print("committed:", count_expenses())
```

```bash
uv run python -m journal_db.writing_demo
```

Результат:

```text
before: 31
rowcount: 1 lastrowid: 32
no commit: 31
lastrowid: 33
committed: 32
```

- Після запису `cursor.rowcount` це кількість рядків, які інструкція **змінила**: тут `1`.
- `cursor.lastrowid` це id типу `AUTO_INCREMENT`, який створив `INSERT` (урок 3.03). Він потрібен, щоб посилатися на новий рядок. Перший `INSERT` так і не підтверджено, тож його рядка немає, але його id використано: MySQL не видає id повторно, і другий рядок отримав наступний.
- Без `commit()` функція `count_expenses()`, яка використовує інше з'єднання, не бачить нового рядка. Це ізоляція з уроку 3.09.

`UPDATE` і `DELETE` працюють так само. Цей скрипт також показує, що для них означає `rowcount`:

```python
# file: src/journal_db/update_demo.py
from .db import connect

with connect() as connection, connection.cursor() as cursor:
    cursor.execute("UPDATE trips SET nights = %s WHERE id = %s", (5, 1))
    print("same value:", cursor.rowcount)
    cursor.execute("UPDATE trips SET nights = %s WHERE id = %s", (6, 1))
    print("new value:", cursor.rowcount)
    cursor.execute("UPDATE trips SET nights = %s WHERE id = %s", (5, 1))
    cursor.execute("DELETE FROM expenses WHERE id = %s", (33,))
    print("deleted:", cursor.rowcount)
    cursor.execute("DELETE FROM expenses WHERE id = %s", (33,))
    print("deleted again:", cursor.rowcount)
    connection.commit()
```

```bash
uv run python -m journal_db.update_demo
```

Результат:

```text
same value: 0
new value: 1
deleted: 1
deleted again: 0
```

Для `UPDATE` `rowcount` рахує рядки, які **справді змінилися**. Встановлення `nights` у значення, яке вже є, нічого не змінює, тож лічильник дорівнює `0`, хоча рядок збігся з `WHERE`. Це число `Changed` з уроку 3.03, а не `Rows matched`. `rowcount` рівний `0` після `DELETE` чи `UPDATE` за `id` це звичайний спосіб дізнатися, що такого `id` ні в кого не було. Скрипт видалив рядок із морозивом, який додав попередній скрипт.

### Кілька інструкцій: транзакція

Деякі зміни потребують кількох інструкцій, і вони мають або всі виконатися, або всі ні (урок 3.09). Згадай денормалізований `cost` з уроку 3.10: коли додаєш витрату, потрібно змінити і вартість подорожі. У PyMySQL схема така: виконай усі інструкції, потім `commit()`. Якщо щось не вдалося, `rollback()`.

```python
# file: src/journal_db/transaction_demo.py
from datetime import date
from decimal import Decimal

import pymysql

from .db import connect


def read_cost() -> Decimal:
    with connect() as connection, connection.cursor() as cursor:
        cursor.execute("SELECT cost FROM trips WHERE id = 1")
        row = cursor.fetchone()
        assert row is not None
        return Decimal(row[0])


amount = Decimal("-5.00")
print("cost before:", read_cost())

connection = connect()
try:
    with connection.cursor() as cursor:
        cursor.execute(
            "UPDATE trips SET cost = cost + %s WHERE id = %s", (amount, 1)
        )
        cursor.execute(
            "INSERT INTO expenses "
            "(trip_id, category, description, amount, spent_on) "
            "VALUES (%s, %s, %s, %s, %s)",
            (1, "food", "Refund", amount, date(2024, 3, 18)),
        )
    connection.commit()
except pymysql.MySQLError as error:
    connection.rollback()
    print("rolled back, error", error.args[0])
finally:
    connection.close()

print("cost after:", read_cost())
```

```bash
uv run python -m journal_db.transaction_demo
```

Результат:

```text
cost before: 640.00
rolled back, error 3819
cost after: 640.00
```

`UPDATE` спрацював, але `INSERT` порушив правило `CHECK (amount > 0)` таблиці. Гілка `except` відкотила зміни, тож першу інструкцію теж скасовано, і вартість лишилася, як була. Без `rollback()` закриття з'єднання дало б тут той самий ефект, але на **довго живучому** з'єднанні напівзавершену зміну міг би підтвердити наступний `commit()`. Завжди відкочуй явно, коли помилка зупиняє транзакцію.

Ти писатимеш цю форму `try`, `commit`, `except`, `rollback` багато разів, тож краще написати її один раз як менеджер контексту (урок 2.09). Заміни `db.py` цією версією, яка зберігає `connect()` і додає `transaction()`:

```python
# file: src/journal_db/db.py
from collections.abc import Iterator
from contextlib import contextmanager

import pymysql
from pymysql.connections import Connection
from pymysql.cursors import Cursor

from .config import load_settings

type DbConnection = Connection[Cursor]


def connect() -> DbConnection:
    settings = load_settings()
    return pymysql.connect(
        host=settings.host,
        port=settings.port,
        user=settings.user,
        password=settings.password,
        database=settings.database,
        charset="utf8mb4",
    )


@contextmanager
def transaction(connection: DbConnection) -> Iterator[DbConnection]:
    try:
        yield connection
    except Exception:
        connection.rollback()
        raise
    else:
        connection.commit()
```

Усе всередині `with transaction(connection):` це одна транзакція: вона підтверджується, коли блок завершується нормально, а коли щось не вдається, відкочується й повторно викликає виняток.

Щоб вставити багато рядків, цикл з `execute()` не потрібен. `executemany()` приймає SQL і список кортежів та, де можливо, надсилає рядки однією інструкцією:

```python
# file: src/journal_db/many_demo.py
from datetime import date
from decimal import Decimal

from .db import connect, transaction

rows = [
    (2, "food", "Coffee", Decimal("3.20"), date(2024, 5, 3)),
    (2, "food", "Cake", Decimal("4.80"), date(2024, 5, 3)),
    (2, "transport", "Tram ticket", Decimal("2.10"), date(2024, 5, 4)),
]

with connect() as connection:
    with transaction(connection):
        with connection.cursor() as cursor:
            cursor.executemany(
                "INSERT INTO expenses "
                "(trip_id, category, description, amount, spent_on) "
                "VALUES (%s, %s, %s, %s, %s)",
                rows,
            )
            print(cursor.rowcount)
```

```bash
uv run python -m journal_db.many_demo
```

Результат:

```text
3
```

`rowcount` це загальна кількість вставлених рядків. Усі три рядки в одній транзакції, тож поганий рядок відкотив би всі.

### Помилки

Коли MySQL відхиляє інструкцію, PyMySQL викликає виняток. Усі вони успадковують `pymysql.MySQLError`, а корисні з них лежать у модулі `pymysql.err`. Виняток зберігає номер помилки MySQL і повідомлення в `error.args`. Спробуй п'ять неправильних інструкцій і кілька перевірок `rowcount`:

```python
# file: src/journal_db/errors_demo.py
import pymysql

from .db import connect

attempts = [
    "INSERT INTO expenses (trip_id, category, description, amount, "
    "spent_on) VALUES (999, 'food', 'Pizza', 10, '2024-03-15')",
    "INSERT INTO countries (name, code) VALUES ('Spain', 'PT')",
    "INSERT INTO expenses (trip_id, category, description, amount, "
    "spent_on) VALUES (1, 'food', 'Refund', -5, '2024-03-15')",
    "SELECT * FROM no_such_table",
    "SELEC 1",
    "INSERT INTO countries (name, code) VALUES ('Spain', 'ESP')",
]

with connect() as connection, connection.cursor() as cursor:
    for sql in attempts:
        try:
            cursor.execute(sql)
        except pymysql.MySQLError as error:
            print(type(error).__name__, error.args[0])
```

```bash
uv run python -m journal_db.errors_demo
```

Результат:

```text
IntegrityError 1452
IntegrityError 1062
OperationalError 3819
ProgrammingError 1146
ProgrammingError 1064
DataError 1406
```

Класи означають таке:

| Клас | Типова причина | Приклади номерів |
|---|---|---|
| `IntegrityError` | порушено обмеження: дублікат, зовнішній ключ, `NOT NULL` | 1062, 1452, 1451 |
| `DataError` | значення не вміщується в стовпець | 1406 (задовгий текст) |
| `ProgrammingError` | помилка в SQL: синтаксис, невідома таблиця чи стовпець | 1064, 1146 |
| `OperationalError` | проблеми з'єднання й сервера, відмова в доступі, взаємне блокування (deadlock) | 1045, 2003, 1213 |

У результаті є пастка. Збій `CHECK`, номер `3819`, прийшов як `OperationalError`, а не як `IntegrityError`. PyMySQL обирає клас зі списку номерів помилок, і кожен номер, якого немає в списку, стає `OperationalError`. Тому для помилок, які ти хочеш обробляти, не покладайся лише на клас. **Надійна частина це номер помилки**: `error.args[0]`. Назви багатьох номерів є в `pymysql.constants.ER`, наприклад `ER.NO_REFERENCED_ROW_2` для `1452`.

### Власні винятки

Решта програми не повинна знати про номери помилок MySQL. Вона має знати про застосунок: «ця подорож не існує», «ця витрата недозволена». Це ідея уроку 2.06: найнижчий шар перехоплює помилку бази даних і викликає виняток застосунку, використовуючи `raise ... from`, щоб зберегти причину.

```python
# file: src/journal_db/errors.py
class JournalError(Exception):
    """Base class for the errors of the journal."""


class TripNotFoundError(JournalError):
    def __init__(self, trip_id: int) -> None:
        super().__init__(f"trip {trip_id} does not exist")
        self.trip_id = trip_id


class InvalidExpenseError(JournalError):
    """The database refused an expense (for example, a negative amount)."""
```

### Рядки в dataclass

Кортеж або словник не годяться як значення, яке передають між частинами програми. Dataclass (урок 2.05) має іменовані типізовані поля, які знає засіб перевірки типів:

```python
# file: src/journal_db/models.py
from dataclasses import dataclass
from datetime import date
from decimal import Decimal


@dataclass(frozen=True)
class Trip:
    id: int
    title: str
    country: str
    start_date: date
    nights: int
    cost: Decimal | None
    is_favorite: bool


@dataclass(frozen=True)
class Expense:
    id: int
    trip_id: int
    category: str
    description: str
    amount: Decimal
    spent_on: date
```

`cost` у базі даних може бути `NULL`, тож його тип `Decimal | None`.

### Модуль-репозиторій

**Репозиторій (repository)** це модуль, функції якого є єдиним місцем, де живе SQL. Решта програми викликає `get_trip(...)` і отримує `Trip`, а курсора ніколи не бачить. Якщо таблиця змінюється, ти змінюєш один файл. Кожна функція приймає з'єднання першим аргументом, тож код, що викликає функції, вирішує, коли підтверджувати (через `transaction()`), а тест може керувати з'єднанням.

```python
# file: src/journal_db/repository.py
from datetime import date
from decimal import Decimal
from typing import Any

import pymysql
from pymysql.constants import ER
from pymysql.cursors import DictCursor

from .db import DbConnection
from .errors import InvalidExpenseError, TripNotFoundError
from .models import Expense, Trip

CHECK_CONSTRAINT_VIOLATED = 3819

TRIP_SELECT = (
    "SELECT t.id, t.title, c.name AS country, t.start_date, t.nights, "
    "t.cost, t.is_favorite "
    "FROM trips AS t JOIN countries AS c ON c.id = t.country_id "
)


def _trip_from_row(row: dict[str, Any]) -> Trip:
    return Trip(
        id=row["id"],
        title=row["title"],
        country=row["country"],
        start_date=row["start_date"],
        nights=row["nights"],
        cost=row["cost"],
        is_favorite=bool(row["is_favorite"]),
    )


def get_trip(connection: DbConnection, trip_id: int) -> Trip:
    with connection.cursor(DictCursor) as cursor:
        cursor.execute(TRIP_SELECT + "WHERE t.id = %s", (trip_id,))
        row = cursor.fetchone()
    if row is None:
        raise TripNotFoundError(trip_id)
    return _trip_from_row(row)


def list_trips_in_country(
    connection: DbConnection, country: str
) -> list[Trip]:
    with connection.cursor(DictCursor) as cursor:
        cursor.execute(
            TRIP_SELECT + "WHERE c.name = %s ORDER BY t.start_date",
            (country,),
        )
        return [_trip_from_row(row) for row in cursor.fetchall()]


def add_expense(
    connection: DbConnection,
    trip_id: int,
    category: str,
    description: str,
    amount: Decimal,
    spent_on: date,
) -> Expense:
    try:
        with connection.cursor() as cursor:
            cursor.execute(
                "INSERT INTO expenses "
                "(trip_id, category, description, amount, spent_on) "
                "VALUES (%s, %s, %s, %s, %s)",
                (trip_id, category, description, amount, spent_on),
            )
            expense_id = cursor.lastrowid
            cursor.execute(
                "UPDATE trips SET cost = COALESCE(cost, 0) + %s "
                "WHERE id = %s",
                (amount, trip_id),
            )
    except pymysql.MySQLError as error:
        code = error.args[0]
        if code == ER.NO_REFERENCED_ROW_2:
            raise TripNotFoundError(trip_id) from error
        if code == CHECK_CONSTRAINT_VIOLATED:
            raise InvalidExpenseError(
                f"the database refused {category!r} with amount {amount}"
            ) from error
        raise
    return Expense(
        expense_id, trip_id, category, description, amount, spent_on
    )
```

Примітки до коду:

- `TRIP_SELECT` це частина запиту, спільна для двох функцій. Частина, що залежить від вводу, завжди є параметром `%s`.
- `_trip_from_row()` це єдине місце, яке знає, як рядок стає `Trip`. Воно також перетворює `is_favorite` з `1` / `0` на справжній `bool`.
- `get_trip()` викликає `TripNotFoundError`, коли запит нічого не знаходить, тож коду, що викликає функцію, ніколи не потрібно перевіряти `None`.
- `add_expense()` виконує дві інструкції й тримає `cost` у відповідності, як описував урок 3.10. Гілка `except` обробляє дві помилки, які знає, за номером помилки (збій зовнішнього ключа означає, що подорожі не існує, збій `CHECK` означає, що витрата недопустима), а все інше повторно викликає простим `raise`. Функція не підтверджує зміни: це робить код, що викликає функцію, через `transaction()`.
- `CHECK_CONSTRAINT_VIOLATED` це назва для `3819`, якої немає в `pymysql.constants.ER`.

Подивись, як це працює:

```python
# file: src/journal_db/app_demo.py
from datetime import date
from decimal import Decimal

from .db import connect, transaction
from .errors import InvalidExpenseError, TripNotFoundError
from .repository import add_expense, get_trip, list_trips_in_country

with connect() as connection:
    with transaction(connection):
        expense = add_expense(
            connection, 1, "food", "Gelato", Decimal("6.00"), date(2024, 3, 16)
        )
    print(expense)
    print(get_trip(connection, 1))

    for trip in list_trips_in_country(connection, "Poland"):
        print(trip.title, trip.cost)

    attempts = [
        (999, "food", Decimal("5.00")),
        (1, "food", Decimal("-5.00")),
        (1, "souvenirs", Decimal("5.00")),
    ]
    for trip_id, category, amount in attempts:
        try:
            with transaction(connection):
                add_expense(
                    connection, trip_id, category, "Test", amount,
                    date(2024, 3, 15),
                )
        except (TripNotFoundError, InvalidExpenseError) as error:
            print(type(error).__name__, error)
    print(get_trip(connection, 1).cost)
```

```bash
uv run python -m journal_db.app_demo
```

Результат (`id` витрати наведено як приклад):

```text
Expense(id=38, trip_id=1, category='food', description='Gelato', amount=Decimal('6.00'), spent_on=datetime.date(2024, 3, 16))
Trip(id=1, title='Lisbon in March', country='Portugal', start_date=datetime.date(2024, 3, 14), nights=5, cost=Decimal('646.00'), is_favorite=True)
Kraków city break 310.50
Kraków in winter 180.00
TripNotFoundError trip 999 does not exist
InvalidExpenseError the database refused 'food' with amount -5.00
InvalidExpenseError the database refused 'souvenirs' with amount 5.00
646.00
```

Три збої стали двома видами винятків застосунку, а вартість подорожі зберегла значення після успішної витрати.

### Тест і перевірка типів

Тесту для репозиторію потрібна справжня база даних, бо саме SQL і є тим, що перевіряють. Використай користувача застосунку, з'єднання з фікстури та **відкат (rollback)** наприкінці, щоб тест не лишав даних. Код після `yield` у фікстурі виконується, коли тест завершено, як кінець блоку `with`:

```python
# file: tests/test_repository.py
from collections.abc import Iterator
from datetime import date
from decimal import Decimal

import pytest

from journal_db.db import DbConnection, connect
from journal_db.errors import TripNotFoundError
from journal_db.repository import add_expense, get_trip, list_trips_in_country


@pytest.fixture
def connection() -> Iterator[DbConnection]:
    connection = connect()
    yield connection
    connection.rollback()
    connection.close()


def test_add_expense_raises_the_cost(connection: DbConnection) -> None:
    before = get_trip(connection, 2).cost
    assert before is not None
    add_expense(
        connection, 2, "food", "Gelato", Decimal("6.00"), date(2024, 5, 3)
    )
    assert get_trip(connection, 2).cost == before + Decimal("6.00")


def test_unknown_trip_is_reported(connection: DbConnection) -> None:
    with pytest.raises(TripNotFoundError):
        add_expense(
            connection, 999, "food", "Pizza", Decimal("9"), date(2024, 5, 3)
        )


def test_list_trips_in_country(connection: DbConnection) -> None:
    titles = [t.title for t in list_trips_in_country(connection, "Poland")]
    assert titles == ["Kraków city break", "Kraków in winter"]
```

```bash
uv run pytest -q
```

Результат (час наведено як приклад):

```text
...                                                                      [100%]
3 passed in 0.07s
```

Ці тести очікують дані з Підготовки, тож запусти `setup-3-11.sql` перед їх запуском. До тестування з базою даних повертаються уроки 4.13 і 5.07.

Запусти mypy для всього проєкту з суворим прапорцем, знайомим з уроку 2.11:

```bash
uv run mypy --strict src tests
```

Результат (кількість файлів залежить від того, які демонстраційні файли в тебе є):

```text
Success: no issues found in 18 source files
```

Це працює завдяки `types-PyMySQL`: він повідомляє mypy, що `connection.cursor(DictCursor)` повертає `DictCursor` і що `fetchone()` може повернути `None`, тож mypy змушує це обробити. Без заглушок mypy зупиняється з `error: Library stubs not installed for "pymysql"`.

## 🛠 Спробуй сам

Починай кожну вправу з Підготовки цього уроку (знову запусти `setup-3-11.sql`) і проєкту цього уроку. Поклади кожен розв'язок у `src/journal_db/` як модуль `ex1.py`, `ex2.py` і так далі та запускай його через `uv run python -m journal_db.ex1`.

1. Виведи назви подорожей, які мають від 3 до 5 ночей (обидва включно), відсортовані за `id`, з **параметрами**, по одній назві на рядок.
   Очікуваний результат: `Lisbon in March`, `Kraków city break`, `Lisbon and Porto`, `Reykjavik getaway`, `Berlin long weekend`.
2. Ця функція відкрита для SQL-ін'єкції. Виправ її за допомогою параметра. Виклич її із вводом `' OR 'a'='a` і виведи кількість знайдених подорожей.
   Очікуваний результат: `0`. (З f-рядком той самий ввід знаходить `10`.)

   ```python
   def find_by_title(cursor: Cursor, title: str) -> list[tuple[int, str]]:
       cursor.execute(f"SELECT id, title FROM trips WHERE title = '{title}'")
       return [(row[0], row[1]) for row in cursor.fetchall()]
   ```
3. За допомогою `DictCursor` виведи кожну витрату подорожі `3` як `category: amount`, відсортовані за `id`.
   Очікуваний результат: `transport: 1200.00`, `lodging: 900.00`, `food: 280.00`, `activities: 100.00`.
4. Скористайся репозиторієм: в одній `transaction()` додай витрату `-1.00` до подорожі `1` через `add_expense()`. Перехопи `InvalidExpenseError`, виведи `refused`, а потім виведи вартість подорожі `1` через `get_trip()`.
   Очікуваний результат: `refused`, потім `640.00`.
5. За допомогою `executemany()` додай дві витрати до подорожі `2` в одній транзакції (будь-яка категорія з таблиці, будь-який опис, суми `5.00` і `7.50`, будь-які дати) і виведи `rowcount`. Потім порахуй витрати подорожі `2`.
   Очікуваний результат: `2`, потім `5`.

:::solution
```python
# file: src/journal_db/ex1.py
from .db import connect

with connect() as connection, connection.cursor() as cursor:
    cursor.execute(
        "SELECT title FROM trips WHERE nights BETWEEN %s AND %s ORDER BY id",
        (3, 5),
    )
    for (title,) in cursor.fetchall():
        print(title)
```

```python
# file: src/journal_db/ex2.py
from pymysql.cursors import Cursor

from .db import connect


def find_by_title(cursor: Cursor, title: str) -> list[tuple[int, str]]:
    cursor.execute("SELECT id, title FROM trips WHERE title = %s", (title,))
    return [(row[0], row[1]) for row in cursor.fetchall()]


with connect() as connection, connection.cursor() as cursor:
    print(len(find_by_title(cursor, "' OR 'a'='a")))
```

```python
# file: src/journal_db/ex3.py
from pymysql.cursors import DictCursor

from .db import connect

with connect() as connection, connection.cursor(DictCursor) as cursor:
    cursor.execute(
        "SELECT category, amount FROM expenses WHERE trip_id = %s ORDER BY id",
        (3,),
    )
    for row in cursor.fetchall():
        print(f"{row['category']}: {row['amount']}")
```

```python
# file: src/journal_db/ex4.py
from datetime import date
from decimal import Decimal

from .db import connect, transaction
from .errors import InvalidExpenseError
from .repository import add_expense, get_trip

with connect() as connection:
    try:
        with transaction(connection):
            add_expense(
                connection, 1, "food", "Refund", Decimal("-1.00"),
                date(2024, 3, 18),
            )
    except InvalidExpenseError:
        print("refused")
    print(get_trip(connection, 1).cost)
```

```python
# file: src/journal_db/ex5.py
from datetime import date
from decimal import Decimal

from .db import connect, transaction

rows = [
    (2, "food", "Coffee", Decimal("5.00"), date(2024, 5, 3)),
    (2, "food", "Cake", Decimal("7.50"), date(2024, 5, 3)),
]

with connect() as connection:
    with transaction(connection):
        with connection.cursor() as cursor:
            cursor.executemany(
                "INSERT INTO expenses "
                "(trip_id, category, description, amount, spent_on) "
                "VALUES (%s, %s, %s, %s, %s)",
                rows,
            )
            print(cursor.rowcount)
    with connection.cursor() as cursor:
        cursor.execute("SELECT COUNT(*) FROM expenses WHERE trip_id = 2")
        row = cursor.fetchone()
        print(row[0] if row else 0)
```
:::

## 🧾 Підсумок

- Програма має підключатися від імені власного користувача, що має лише потрібні привілеї (`CREATE USER`, `GRANT`), і читати пароль зі змінної середовища, ніколи з коду.
- `pymysql.connect(...)` відкриває з'єднання; `with` закриває його. Курсор, також у `with`, надсилає інструкції через `execute()` і читає рядки через `fetchone()`, `fetchall()` та `fetchmany()`. `DictCursor` повертає словники.
- Передавай значення як параметри `%s` у кортежі: `execute(sql, (value,))`. Ніколи не будуй SQL із вводу через f-рядки чи форматування `%`. Це SQL-ін'єкція, а параметри зупиняють її, екрануючи значення.
- Параметри не можуть замінити назви чи ключові слова. Перевіряй їх за списком дозволених значень, перш ніж вставити в SQL.
- PyMySQL не робить автоматичного підтвердження: викликай `commit()` або `rollback()`, коли щось не вдалося, а для кількох інструкцій використовуй менеджер контексту `transaction()`. `rowcount` це кількість змінених рядків, а `lastrowid` це новий id.
- Перехоплюй `pymysql.MySQLError`, читай номер помилки в `args[0]` і викликай власні винятки. Тримай SQL у модулі-репозиторії, що повертає dataclass, і перевіряй його через `mypy --strict`.

## ⚠️ Типові помилки

**Лапки навколо заповнювача.** Драйвер сам додає лапки:

```python
cursor.execute("SELECT * FROM trips WHERE title = '%s'", ("Cape Town",))
```

Ти побачиш помилку на кшталт цієї:

```text
pymysql.err.ProgrammingError: (1064, "You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near 'Cape Town''' at line 1")
```

Пиши `title = %s` без лапок. Текстове значення беруть у лапки за тебе.

**Передавання одного значення без кортежу.** `("Cape Town")` це лише рядок у дужках, а не кортеж:

```python
cursor.execute("SELECT * FROM trips WHERE title = %s", ("Cape Town"))
```

PyMySQL досі це виконує, але попереджає, що перестане:

```text
DeprecationWarning: single argument is deprecated and will be removed in the next version.
```

Пиши `("Cape Town",)` з комою.

**Заповнювачі `?`.** `?` це заповнювач модуля `sqlite3`, а `:name` належить іншим драйверам. PyMySQL використовує `%s`:

```python
cursor.execute("SELECT * FROM trips WHERE id = ?", (3,))
```

Ти побачиш помилку на кшталт цієї:

```text
pymysql.err.ProgrammingError: not all arguments converted during string formatting
```

Використовуй `%s` для кожного параметра.

**Відсутній пакет `cryptography`.** Коли сервер не пропонує TLS (або передано `ssl_disabled=True`), користувач із типовим способом входу без нього не може увійти:

```text
RuntimeError: 'cryptography' package is required for sha256_password or caching_sha2_password auth methods
```

Виконай `uv add cryptography`.

**Курсор після його блоку `with`.** Блок його закрив:

```python
with connection.cursor() as cursor:
    pass
cursor.execute("SELECT 1")
```

Ти побачиш помилку на кшталт цієї:

```text
pymysql.err.ProgrammingError: Cursor closed
```

Роби все потрібне з курсором усередині блоку, а потрібні дані зберігай (як список або dataclass), а не курсор.

## ❓ Вікторина

```quiz
- question: "Пошук надсилає текст користувача через `execute(sql, (text,))`. Користувач вводить `' OR '1'='1`. Що станеться?"
  options: ["`WHERE` завжди істинне, тож повертаються всі рядки", "Драйвер екранує лапки, тож ввід це лише текст для пошуку", "MySQL викличе синтаксичну помилку", "Драйвер видалить слово `OR`"]
  answer: 1
  explanation: "Драйвер екранує лапки в значенні, тож воно лишається всередині рядка й порівнюється як текст. Запит зберігає свою структуру."
- question: "Скрипт виконує `execute()` з `INSERT` і завершується без виклику `commit()`. Що буде в таблиці після цього?"
  options: ["Новий рядок, бо `execute()` його зберігає", "Новий рядок, але лише до перезапуску сервера", "Нового рядка немає, бо зміни відкочено", "Напівзаписаний рядок"]
  answer: 2
  explanation: "PyMySQL не виконує автоматичного підтвердження. Коли з'єднання закривається без `commit`, MySQL відкочує транзакцію."
- question: "Яку частину запиту НЕ можна передати як параметр `%s`?"
  options: ["Назву стовпця в `ORDER BY`", "Число в `WHERE`", "Дату для порівняння", "Текст для `LIKE`"]
  answer: 0
  explanation: "Параметри це значення. Назву було б взято в лапки як текст, і сортування йшло б за константою. Перевіряй назви за списком дозволених значень і записуй їх у SQL."
- question: "`INSERT` порушує правило `CHECK`, а в коді є `except pymysql.err.IntegrityError`. Що станеться?"
  options: ["Помилку буде перехоплено: кожне обмеження це `IntegrityError`", "Її буде проігноровано: драйвер відкотить зміни й піде далі", "Її не буде перехоплено: використовуй `ProgrammingError`", "Її не буде перехоплено: це `OperationalError`, номер `3819`"]
  answer: 3
  explanation: "PyMySQL відображає в `IntegrityError` лише деякі номери помилок. Номери, яких немає в списку, як-от 3819, стають `OperationalError`, тож перевіряй `error.args[0]`."
- question: "Чому `add_expense()` у репозиторії не викликає `commit()`?"
  options: ["`commit()` працює лише в клієнті `mysql`", "`INSERT` підтверджується сам", "Це вирішує код, що викликає функцію, через `transaction()`, щоб кілька викликів могли бути однією транзакцією", "Репозиторію не дозволено використовувати з'єднання"]
  answer: 2
  explanation: "Якби функція підтверджувала сама, код, що її викликає, не зміг би об'єднати кілька кроків в одну транзакцію. Транзакцією володіє код, що викликає функцію."
```
