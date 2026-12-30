---
title: Міграції з Alembic
summary: Змінюй схему бази даних крок за кроком за допомогою версійних міграцій Alembic, генеруй їх із моделей SQLAlchemy і знай, у чому помиляється autogenerate.
---

## 🎯 Мета

Застосунок ніколи не припиняє змінюватися: сьогодні подорожі потрібен рейтинг, завтра нова таблиця. Кожна копія бази даних має змінитися однаково, а вручну робити це щоразу не вийде. **Міграції (migrations)** — це маленькі скрипти, які роблять це за тебе і зберігають історію.

У цьому уроці ти навчишся:

- пояснювати, чому `create_all()` недостатньо і що таке міграція
- налаштовувати Alembic у проєкті з уроку 3.12
- генерувати, читати й запускати міграції та повертатися назад за допомогою `downgrade`
- додавати стовпець `NOT NULL` до таблиці, у якій уже є рядки, і змінювати дані через `op.execute()`
- помічати, чого autogenerate не бачить (наприклад, перейменованого стовпця), і виправляти це вручну

## 📖 Пояснення

### Навіщо потрібні міграції

З уроку 3.12 відомо, що `create_all()` створює лише відсутні таблиці й ніколи не змінює наявну. Але схема (schema) справжнього застосунку весь час змінюється. Три копії бази даних мають змінитися однаково: твоя, твого колеги і та, що на сервері. Дані в них мають вціліти.

**Міграція** — це маленький версійний скрипт, який змінює схему на один крок. Він складається з двох частин: `upgrade()` іде вперед, а `downgrade()` скасовує цей крок. Міграції утворюють ланцюжок від першої до найновішої, яка називається **head**. База даних, у якій виконано весь ланцюжок, має схему head, де б вона не була.

**Alembic** — це інструмент міграцій для SQLAlchemy. Він зберігає ланцюжок як файли у твоєму проєкті, тому міграції потрапляють у git разом із кодом, а в самій базі даних запам'ятовує, на якому кроці вона зараз.

Результати в цьому уроці отримано з Alembic 1.20.1, SQLAlchemy 2.1.10, mypy 2.4.1 і MySQL 8.4.13. Новіші версії можуть виводити трохи інший текст.

### Підготовка

Запусти контейнер, якщо він не працює (`docker start journey-mysql`). Цей урок починається з **порожньої** бази даних `travel_journal`, а таблиці створюються міграціями. Збережи цей файл як `setup-3-13.sql`:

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

Запусти його, як в уроці 3.03:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-13.sql
```

Навіщо два користувачі? Міграції потрібно більше прав, ніж програмі. `CREATE`, `ALTER` і `DROP` змінюють таблиці, `INDEX` створює індекси, а `REFERENCES` створює зовнішні ключі (foreign keys). Alembic потрібні й чотири привілеї CRUD, бо він зберігає в базі даних власну таблицю. Можна було б дати все це користувачу `journal_app` з уроку 3.11, але тоді помилка або атака на працюючу програму могли б видалити твої таблиці. Безпечніша звичка: тримати `journal_app` з мінімальними правами, а `journal_migrator` використовувати лише для запуску міграцій.

Ти працюєш у проєкті `journal-orm` з уроку 3.12, з файлами `config.py`, `db.py` і `models.py` у тому вигляді, який вони мали наприкінці того уроку. Якщо проєкту немає, створи його, як в уроці 3.12 (`uv init --package --vcs none journal-orm`, встанови `requires-python` у `">=3.13"`, `uv add sqlalchemy pymysql cryptography`, `uv add --dev mypy`) і скопіюй ці три файли з уроку.

Міграції запускаються від імені `journal_migrator`. `config.py` уже читає користувача й пароль зі змінних середовища (урок 3.12), тому їх достатньо задати в терміналі, де ти запускаєш Alembic. На macOS і Linux:

```bash
export JOURNAL_DB_USER=journal_migrator
export JOURNAL_DB_PASSWORD=journal-migrator-pw
```

На Windows (PowerShell):

```bash
$env:JOURNAL_DB_USER = "journal_migrator"
$env:JOURNAL_DB_PASSWORD = "journal-migrator-pw"
```

Якщо твій контейнер використовує інший порт хоста, задай також `JOURNAL_DB_PORT`. Щоб почати урок спочатку, запусти `setup-3-13.sql` і видали файли в `migrations/versions/` (вони з'являться нижче).

### Налаштування Alembic

Додай Alembic до проєкту й створи його файли:

```bash
uv add alembic
uv run alembic init migrations
```

`alembic init` створює папку `migrations` і файл `alembic.ini`:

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

Редагувати потрібно лише два з них:

- `alembic.ini` — файл налаштувань. У ньому є рядок `sqlalchemy.url = driver://user:pass@localhost/dbname`. Довелося б вписати туди пароль, а файл потрапляє в git, тому цей рядок **не** використовують. Заміни його коментарем, а решту залиш як згенеровано:

```ini
# file: alembic.ini
# sqlalchemy.url is not used: env.py builds the URL from the environment.
```

- `migrations/env.py` — скрипт Python, який Alembic запускає для кожної команди. Він підключається до бази даних і передає моделі. Ти робиш три зміни: імпортуєш налаштування й моделі, використовуєш метадані моделей як `target_metadata` і створюєш engine за допомогою `database_url()` з уроку 3.12. Частини, що змінюються:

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

`target_metadata` робить можливим **autogenerate**: Alembic порівнює таблиці, описані твоїми моделями (`Base.metadata`, урок 3.12), з таблицями в базі даних і записує різницю як міграцію. Виклик `render_as_string(hide_password=False)` потрібен для офлайн-режиму (див. пораду далі): `str(url)` сховав би пароль як `***`. Інші файли, `README` і `script.py.mako` (шаблон нових файлів міграцій), залишаються як є. У `versions/` потраплятимуть твої міграції.

### Перша міграція

База даних порожня, а моделі описують п'ять таблиць. Попроси Alembic записати міграцію:

```bash
uv run alembic revision --autogenerate -m "create travel journal tables"
```

Результат (шлях і id ревізії тут для прикладу: у тебе вони будуть інші; Alembic виводить ще кілька рядків `INFO`, наприклад про свої плагіни autogenerate, які урок пропускає):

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

Alembic знайшов п'ять нових таблиць і записав файл у `migrations/versions/`. **Відкрий його й прочитай.** Autogenerate — це помічник, а не авторитет. Ось файл у скороченому вигляді (`...` позначає пропущені рядки, а довгі рядки тут перенесено, щоб вони вміщалися на сторінці):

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

(У справжньому файлі `upgrade()` і `downgrade()` містять ще й рядки-коментарі `# ### commands auto generated by Alembic - please adjust! ###`; тут їх пропущено.) Що варто прочитати:

- `revision` — це **id ревізії (revision id)**: випадкова назва цієї міграції. `down_revision` — id міграції перед нею, тут `None`, бо це перша. Ці id утворюють ланцюжок: кожна міграція вказує на свою батьківську.
- `upgrade()` створює таблиці. `op.create_table` і виклики `sa.Column(...)` — це форма `CREATE TABLE` у Python. Таблиці йдуть у правильному порядку: спочатку батьківські.
- `downgrade()` робить протилежне, у **зворотному** порядку: спочатку дочірні, бо таблицю, на яку посилаються інші, видалити не можна.
- Код оформлено не так, як у нас: одинарні лапки й подекуди довгі рядки. Залиш його як згенеровано.

Твої моделі описують не все, що було в SQL-файлах Підготовки з попередніх уроків. Наприклад, правил `CHECK` з уроку 3.06 у моделях немає, тому таблиці з цієї міграції їх не мають. Це не проблема Alembic: autogenerate будує таблиці з того, що кажуть моделі.

Тепер запусти міграцію:

```bash
uv run alembic upgrade head
```

Результат:

```text
INFO  [alembic.runtime.migration] Context impl MySQLImpl.
INFO  [alembic.runtime.migration] Will assume non-transactional DDL.
INFO  [alembic.runtime.migration] Running upgrade  -> 0f2898950593, create travel journal tables
```

`head` означає «найновіша міграція». Alembic виконав `upgrade()` і створив таблиці. Він також створив ще одну таблицю, `alembic_version`. Подивися на результат у MySQL (як відкрити клієнт, показано в уроці 3.01):

```sql
SHOW TABLES;
SELECT * FROM alembic_version;
```

Результат:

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

У `alembic_version` завжди **один рядок**: id міграції, на якій зараз ця база даних. Так Alembic знає, що запускати далі, і тому ті самі міграції приводять кожну копію бази даних до тієї самої схеми. Дві команди показують стан без відкриття MySQL:

```bash
uv run alembic current
uv run alembic history
```

Результат (рядки `INFO` відтепер пропускаємо):

```text
0f2898950593 (head)
<base> -> 0f2898950593 (head), create travel journal tables
```

`current` — це ревізія бази даних. `history` — це ланцюжок, найновіша зверху, від `<base>` (нічого) до head.

### Друга міграція

Таблиці порожні. Додай трохи рядків за допомогою цього файлу (запусти його як і раніше, через `docker exec`), щоб наступні кроки працювали зі справжніми даними:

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

Тепер схема змінюється. Ти хочеш додати рейтинг для кожної подорожі, який може лишатися порожнім, доки ти не оціниш подорож. Зміни модель, а не базу даних: додай один рядок до `Trip` у `models.py`:

```python
# file: src/journal_orm/models.py (inside the class Trip)
    notes: Mapped[str | None] = mapped_column(Text)
    rating: Mapped[int | None]
```

`Mapped[int | None]` — це стовпець, що допускає `NULL` (урок 3.12). Згенеруй, прочитай і запусти міграцію:

```bash
uv run alembic revision --autogenerate -m "add rating to trips"
uv run alembic upgrade head
```

Alembic виводить `Detected added column 'trips.rating'` і записує файл з таким тілом (заголовок такий самий, як раніше, а `down_revision` дорівнює `'0f2898950593'`):

```python
# file: migrations/versions/b8fc179dde8b_add_rating_to_trips.py
def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('trips', sa.Column('rating', sa.Integer(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('trips', 'rating')
```

Перевір справжню схему й рядки:

```sql
DESCRIBE trips;
SELECT id, title, rating FROM trips;
```

Результат (`DESCRIBE` скорочено до кінця таблиці):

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

Усі три рядки на місці. Міграція змінює **структуру** і зберігає дані.

### Стовпець NOT NULL у таблиці з рядками

Тепер ти хочеш додати для кожної подорожі `status`, `done` або `planned`, і він ніколи не має бути порожнім. Стовпець `NOT NULL` ставить питання: яке значення отримають наявні рядки? Спробуй очевидний спосіб і подивися, що зробить MySQL. Додай `status: Mapped[str] = mapped_column(String(20))` до `Trip` і запусти autogenerate: ти отримаєш `op.add_column('trips', sa.Column('status', sa.String(length=20), nullable=False))`. MySQL приймає це для таблиці з рядками й не скаржиться: він заповнює кожен старий рядок своїм **неявним значенням за замовчуванням (implicit default)**, яке для тексту є **порожнім рядком**. Усі три подорожі матимуть `status = ''`, значення, яке ти ніколи не обирав. Деякі інші бази даних у такому випадку відмовляють, а MySQL ховає проблему.

Є два правильні способи:

- **`server_default`:** база даних заповнює старі рядки значенням, яке ти обираєш. Це найкоротший спосіб, коли одне значення підходить для всіх старих рядків.
- **Три кроки:** додати стовпець, що допускає `NULL`, заповнити його через `UPDATE`, потім змінити на `NOT NULL`. Використовуй це, коли значення потрібно обчислити для кожного рядка окремо.

Ось перший спосіб. Додай до `Trip` рядок із `server_default`:

```python
# file: src/journal_orm/models.py (inside the class Trip)
    rating: Mapped[int | None]
    status: Mapped[str] = mapped_column(String(20), server_default="done")
```

Згенеруй і запусти міграцію (`alembic revision --autogenerate -m "add status to trips"`, потім `alembic upgrade head`). Згенерований рядок, з переносами:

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

Перевір:

```sql
SELECT id, title, status FROM trips;
```

Результат:

```text
+----+-----------------+--------+
| id | title           | status |
+----+-----------------+--------+
|  1 | Lisbon in March | done   |
|  2 | Tokyo and Osaka | done   |
|  3 | Kyoto in June   | done   |
+----+-----------------+--------+
```

Спосіб із трьома кроками, написаний вручну, виглядає так (усе тіло `upgrade()`; це не частина проєкту уроку):

```python
def upgrade() -> None:
    op.add_column("trips", sa.Column("currency", sa.String(3), nullable=True))
    op.execute("UPDATE trips SET currency = 'EUR'")
    op.alter_column(
        "trips", "currency", existing_type=sa.String(3), nullable=False
    )
```

`op.alter_column` у MySQL потребує `existing_type`: MySQL має переписати все визначення стовпця, а без цього Alembic зупиняється з повідомленням `All MySQL CHANGE/MODIFY COLUMN operations require the existing type.`

:::warning
У MySQL кожна інструкція `CREATE`, `ALTER` і `DROP` підтверджується відразу й не відкочується. Тому Alembic виводить «Will assume non-transactional DDL». Якщо міграція завершується помилкою посередині, перші кроки **залишаються застосованими**, а `alembic_version` не оновлюється, тож перед повторним запуском базу даних доведеться полагодити вручну. Роби міграції маленькими: одна зміна в кожній.
:::

### Повернення назад за допомогою downgrade

`alembic downgrade -1` запускає `downgrade()` поточної ревізії: один крок назад. Спробуй:

```bash
uv run alembic downgrade -1
uv run alembic current
```

Результат:

```text
INFO  [alembic.runtime.migration] Running downgrade 3ce004d3522d -> b8fc179dde8b, add status to trips
b8fc179dde8b
```

Стовпця `status` більше немає (`DESCRIBE trips` його вже не показує), а база даних стоїть на попередній ревізії. У `current` немає `(head)`, бо head на крок попереду. Іди вперед знову:

```bash
uv run alembic upgrade head
```

`-1` означає «один крок назад», а `+1` — один крок вперед; можна також указати id ревізії або `base` для «до першої міграції». Downgrade — це інструмент для твоєї власної бази даних розробки. Він не може повернути дані, які видалив `upgrade()`: якщо міграція видаляє стовпець, повернення назад створює цей стовпець знову, але порожнім.

### Міграція даних

Іноді потрібно змінити дані, а не структуру. Створи **порожню** міграцію, без `--autogenerate`:

```bash
uv run alembic revision -m "mark trips without cost as planned"
```

Alembic записує файл, у якому `upgrade()` і `downgrade()` містять лише `pass`. Заповни їх. Подорож без вартості ще не відбулася:

```python
# file: migrations/versions/ed8937fd3c6f_mark_trips_without_cost_as_planned.py
def upgrade() -> None:
    """Upgrade schema."""
    op.execute("UPDATE trips SET status = 'planned' WHERE cost IS NULL")


def downgrade() -> None:
    """Downgrade schema."""
    op.execute("UPDATE trips SET status = 'done' WHERE status = 'planned'")
```

`op.execute()` надсилає будь-який SQL. Запусти `uv run alembic upgrade head`, потім `SELECT id, title, cost, status FROM trips;`:

```text
+----+-----------------+---------+---------+
| id | title           | cost    | status  |
+----+-----------------+---------+---------+
|  1 | Lisbon in March |  640.00 | done    |
|  2 | Tokyo and Osaka | 3150.00 | done    |
|  3 | Kyoto in June   |    NULL | planned |
+----+-----------------+---------+---------+
```

Щоб вставити кілька рядків, `op.bulk_insert()` коротший за багато інструкцій `INSERT` (ти використаєш його у вправах). Роби міграції даних простими й винось їх в окремі ревізії, окремо від змін структури.

### Чого autogenerate не бачить

Autogenerate порівнює два списки таблиць і стовпців. Він не знає, що ти **мав на увазі**. Класичний випадок — перейменування. У `Trip` перейменуй `notes` на `memo`:

```python
# file: src/journal_orm/models.py (inside the class Trip)
    memo: Mapped[str | None] = mapped_column(Text)
```

Потім запусти `uv run alembic revision --autogenerate -m "rename notes to memo"`:

```text
INFO  [alembic.autogenerate.compare.tables] Detected added column 'trips.memo'
INFO  [alembic.autogenerate.compare.tables] Detected removed column 'trips.notes'
```

Alembic бачить один новий і один відсутній стовпець. Ось тіло, яке він записав:

```python
def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('trips', sa.Column('memo', sa.Text(), nullable=True))
    op.drop_column('trips', 'notes')
```

Це **видалення і додавання**: новий стовпець порожній, а старий, із нотаткою `Planned`, видаляється. Після такого оновлення `memo` було б `NULL` в усіх трьох рядках. Завжди читай файл, перш ніж його запускати. Те саме стосується перейменованої таблиці та деяких змін типів і обмежень, які autogenerate не помічає або помічає погано.

Виправ файл уручну. Заміни обидві функції викликами `op.alter_column`, які перейменовують стовпець (і видали невикористаний імпорт `from sqlalchemy.dialects import mysql`, якщо він є):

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

Запусти `uv run alembic upgrade head`, потім `SELECT id, memo FROM trips;`:

```text
+----+---------+
| id | memo    |
+----+---------+
|  1 | NULL    |
|  2 | NULL    |
|  3 | Planned |
+----+---------+
```

Нотатку збережено. Тепер корисна перевірка: `uv run alembic check` порівнює моделі з базою даних і завершується помилкою, якщо бракує міграції. Коли все гаразд, виводить `No new upgrade operations detected.`

:::tip
`uv run alembic upgrade head --sql` не торкається бази даних. Він виводить SQL, який виконав би, щоб ти міг його прочитати або передати комусь, хто його запустить. У нього немає бази даних, у якої можна спитати поточну ревізію, тому вкажи діапазон, наприклад `uv run alembic upgrade ed8937fd3c6f:head --sql`.
:::

### Правила та перевірка типів

Alembic добре працює лише за кількох звичок:

- **Міграції потрапляють у git** разом із кодом, якому вони потрібні: папка `migrations/` і `alembic.ini`. Колега, який отримує твій код, запускає `alembic upgrade head`.
- **Ніколи не редагуй міграцію, яка вже десь виконувалась** (на комп'ютері колеги або на сервері). Alembic не запустить її знову, тож бази даних, що виконали стару версію, і ті, що виконають нову, відрізнятимуться, і ніхто цього не помітить. Напиши **нову** міграцію, яка виправляє проблему.
- **Одна міграція — одна зміна**, з повідомленням, яке каже, що вона робить. Маленьку міграцію легко читати й ремонтувати, а в MySQL вона обмежує шкоду від збою.
- **Читай кожен згенерований файл**, перш ніж його запускати.

Нерідко два розробники створюють по міграції від того самого батька. Це утворює **гілку** в ланцюжку, а `alembic merge` з'єднує гілки. Цей випадок тут не розглядається.

Файли міграцій — теж типізований Python. Актуальні шаблони пишуть `upgrade() -> None`, а згенерований `env.py` проходить перевірку після змін вище, тож можна перевірити все:

```bash
uv run mypy --strict src migrations
```

Результат (кількість файлів залежить від кількості твоїх міграцій):

```text
Success: no issues found in 10 source files
```

### База даних, яка вже існує

Що, якщо таблиці було створено через `create_all()` або SQL-файлом, як в уроці 3.12, а Alembic ти додаєш пізніше? `alembic upgrade head` спробував би створити таблиці, які вже існують, і завершився б помилкою. Є два шляхи. Перший — почати з **порожньої** бази даних, як у цьому уроці. Це чистий шлях для нового проєкту або бази розробки, яку не шкода викинути. Другий зберігає дані: напиши першу міграцію для таблиць у їхньому нинішньому вигляді (згенеруй її autogenerate на порожній базі даних, як тут), потім запусти `uv run alembic stamp 0f2898950593` на наявній базі даних. `stamp` записує id ревізії в `alembic_version` **нічого не запускаючи**: це говорить «ця база даних уже на цьому кроці». Після цього `alembic upgrade head` запускає лише міграції, що йдуть далі. На базі даних, створеній Підготовкою з уроку 3.12, це застосовує чотири пізніші міграції цього уроку й зберігає всі її рядки.

## 🛠 Спробуй сам

Продовжуй у проєкті, яким він є наприкінці уроку (база даних на head). Вправи спираються одна на одну.

1. У `models.py` додай модель `Tag` для таблиці `tags` з цілим первинним ключем `id` і текстовим стовпцем `name` (`String(30)`, не `NULL`). Згенеруй міграцію з повідомленням `create tags table`, прочитай її й запусти. Потім покажи таблицю через `DESCRIBE tags;`.
   Очікуваний результат:
   ```text
   +-------+-------------+------+-----+---------+----------------+
   | Field | Type        | Null | Key | Default | Extra          |
   +-------+-------------+------+-----+---------+----------------+
   | id    | int         | NO   | PRI | NULL    | auto_increment |
   | name  | varchar(30) | NO   |     | NULL    |                |
   +-------+-------------+------+-----+---------+----------------+
   ```
2. Зроби один крок назад за допомогою `alembic downgrade -1` і виконай `SHOW TABLES;`. Потім знову іди вперед до head.
   Очікуваний результат `SHOW TABLES;` після downgrade (без `tags`):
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
3. Створи порожню міграцію `add first tags`, яка вставляє теги `beach` і `city` через `op.bulk_insert()`. Запусти її й покажи таблицю через `SELECT id, name FROM tags ORDER BY name;`.
   Очікуваний результат:
   ```text
   +----+-------+
   | id | name  |
   +----+-------+
   |  1 | beach |
   |  2 | city  |
   +----+-------+
   ```
4. Перейменуй стовпець `tags.name` на `label`: зміни модель, запусти autogenerate і виправ міграцію так, щоб дані збереглися. Покажи `SELECT label FROM tags ORDER BY label;`.
   Очікуваний результат:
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

## 🧾 Підсумок

- `create_all()` ніколи не змінює наявні таблиці. Міграція — це версійний скрипт з `upgrade()` і `downgrade()`, а Alembic зберігає ланцюжок у файлах, а поточну ревізію в таблиці `alembic_version`.
- Налаштовуй за допомогою `alembic init`, потім редагуй `env.py` (`target_metadata = Base.metadata`, URL зі змінних середовища), а не `alembic.ini`. Окремий користувач для міграцій зберігає привілеї працюючого застосунку малими.
- `alembic revision --autogenerate -m "..."` записує міграцію з різниці між моделями й базою даних; `alembic upgrade head` запускає її; `current` і `history` показують стан.
- Стовпець `NOT NULL` у таблиці з рядками потребує `server_default` або трьох кроків (додати з `NULL`, заповнити, зробити `NOT NULL`). `alembic downgrade -1` робить крок назад, а `op.execute()` змінює дані.
- Autogenerate бачить перейменування як видалення плюс додавання і втрачає дані, тому читай кожен файл і виправляй його через `op.alter_column(..., new_column_name=...)`.
- Міграції потрапляють у git, міграцію, яка вже виконувалась, ніколи не редагують, а кожна міграція робить одну зміну. Наявну базу даних підключають через `alembic stamp`.

## ⚠️ Типові помилки

**Запуск міграцій від імені користувача застосунку.** Якщо в терміналі досі `JOURNAL_DB_USER=journal_app`, Alembic не може змінювати таблиці:

```text
sqlalchemy.exc.OperationalError: (pymysql.err.OperationalError) (1142, "ALTER command denied to user 'journal_app'@'192.168.65.1' for table 'trips'")
```

Задай `JOURNAL_DB_USER` і `JOURNAL_DB_PASSWORD` для користувача міграцій, як у Підготовці. Нічого не змінилося, бо MySQL відмовив уже на першій інструкції.

**Генерація міграції, коли база даних відстає.** Autogenerate порівнює з базою даних, тому база даних спершу має бути на head:

```text
ERROR [alembic.util.messaging] Target database is not up to date.
FAILED: Target database is not up to date.
```

Запусти `alembic upgrade head`, потім згенеруй нову міграцію.

**Забутий `target_metadata`.** Якщо в `env.py` досі `target_metadata = None`, autogenerate не знає моделей:

```text
ERROR [alembic.util.messaging] Can't proceed with --autogenerate option; environment script /home/you/journal-orm/migrations/env.py does not provide a MetaData object or sequence of objects to the context.
```

Задай `target_metadata = Base.metadata` та імпортуй `Base` зі своїх моделей.

**Редагування міграції, яка вже виконувалась.** Ти знаходиш помилку в міграції, яку запускав учора, виправляєш файл і запускаєш `alembic upgrade head`. Нічого не відбувається: `alembic_version` каже, що ревізія виконана. Твоя база даних лишається зі старою схемою, а бази, які виконають новий файл, отримають іншу. Напиши **нову** міграцію з виправленням.

**Запуск першої міграції на таблицях, які вже існують.** Якщо таблиці створено через `create_all()` або SQL-файл, перша міграція намагається створити їх знову:

```text
sqlalchemy.exc.OperationalError: (pymysql.err.OperationalError) (1050, "Table 'countries' already exists")
```

Не видаляй таблиці. Познач базу даних як таку, що стоїть на першій ревізії, за допомогою `alembic stamp 0f2898950593`, а потім запусти `alembic upgrade head`.

## ❓ Вікторина

```quiz
- question: "Ти додаєш стовпець до моделі, а таблиця вже існує. Як справжня таблиця отримає цей стовпець?"
  options: ["`create_all()` додасть його під час наступного запуску", "SQLAlchemy додасть його під час першого запиту", "Міграція змінить таблицю після запуску `alembic upgrade head`", "MySQL сам прочитає модель і додасть його"]
  answer: 2
  explanation: "`create_all()` ніколи не змінює наявну таблицю. Це робить міграція з `op.add_column`, а `upgrade head` її запускає."
- question: "Що містить таблиця `alembic_version`?"
  options: ["Один рядок з id останньої застосованої міграції", "Один рядок для кожного файлу міграції в проєкті", "Копію кожної таблиці, яку змінила міграція", "SQL-текст кожної міграції, що виконалася"]
  answer: 0
  explanation: "Вона містить єдиний id ревізії. Alembic порівнює його з ланцюжком файлів, щоб знати, які міграції ще треба запустити."
- question: "Ти перейменовуєш стовпець у моделі й запускаєш autogenerate. Що запише Alembic?"
  options: ["`op.alter_column` з `new_column_name`", "Помилку, бо перейменування заборонене", "Нічого, бо модель має ту саму таблицю", "`op.add_column` і `op.drop_column`, що втрачає дані"]
  answer: 3
  explanation: "Autogenerate порівнює назви, тому бачить новий стовпець і відсутній. Перепиши міграцію з `op.alter_column`, щоб зберегти дані."
- question: "База даних на head. Що робить `alembic downgrade -1`?"
  options: ["Видаляє файл найновішої міграції", "Запускає `downgrade()` найновішої міграції, тож база даних повертається на один крок назад", "Видаляє всі таблиці й починає спочатку", "Запускає `upgrade()` першої міграції"]
  answer: 1
  explanation: "`-1` означає один крок назад: Alembic запускає `downgrade()` поточної ревізії й записує в `alembic_version` попередній id."
- question: "Міграція вже виконалася на комп'ютері колеги, а ти знаходиш у ній помилку. Що робити?"
  options: ["Написати нову міграцію, яка виправляє проблему", "Відредагувати старий файл і знову запустити `upgrade head`", "Видалити `alembic_version` і запустити всі міграції знову", "Відредагувати старий файл і попросити колегу його перейменувати"]
  answer: 0
  explanation: "Alembic не запускає ревізію двічі, тож відредагований файл не дійде до баз даних, які її вже виконали. Нова міграція дійде до всіх."
```
