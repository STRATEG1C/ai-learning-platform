---
title: Індекси
summary: Зрозумій повне сканування таблиці та індекси, читай EXPLAIN, створюй, переглядай і видаляй індекси, будуй складені індекси та знай, коли індекс допомагає і чого він коштує.
---

## 🎯 Мета

Запит, який миттєво працює на десяти рядках, на десяти мільйонах може тривати секунди. Тоді застосунок працює повільно, і це відчуває кожен користувач. **Індекс (index)** — інструмент, який знову робить багато запитів швидкими, а `EXPLAIN` показує, чи використовує його MySQL.

У цьому уроці ти навчишся:

- пояснювати, чому запит до великої таблиці повільний і що таке повне сканування таблиці (full table scan)
- створювати, переглядати та видаляти індекс і вимірювати різницю
- читати важливі стовпці `EXPLAIN`: `type`, `key`, `rows` та `Extra`
- будувати складений індекс і застосовувати правило крайнього лівого префікса (leftmost-prefix rule)
- розпізнавати запити, яким індекс не допоможе, і знати ціну наявності індексів

## 📖 Пояснення

### Підготовка

Запусти контейнер, якщо він не працює (`docker start journey-mysql`). Збережи цей файл як `setup-3-08.sql`. Це та сама Підготовка, що й в уроці 3.06: вона створює заново п'ять таблиць туристичного щоденника та заповнює їх тими самими рядками. Велику таблицю цього уроку додасть наступний розділ.

```sql
-- file: setup-3-08.sql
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
```

Виконай файл і відкрий клієнт, як в уроці 3.06:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-08.sql
docker exec -it journey-mysql mysql -u root -p travel_journal
```

### Чому запити стають повільними

Уяви книжку на 1000 сторінок. Щоб знайти слово «кортеж», можна прочитати всі сторінки від першої до останньої. Або відкрити **предметний покажчик (index)** в кінці книжки, знайти «кортеж» за алфавітом і перейти на сторінки, які там указані.

База даних має такий самий вибір. Без індексу MySQL відповідає на `WHERE spent_on = '2023-06-15'`, читаючи **кожен рядок** таблиці й перевіряючи умову на кожному. Це **повне сканування таблиці (full table scan)**. На десяти поїздках це не забирає часу. На мільйоні витрат виконується мільйон перевірок для кожного запиту й для кожного користувача.

### Таблиця, достатньо велика, щоб відчути проблему

Щоб побачити проблему, потрібно багато рядків. Мільйон витрат ти не вводитимеш вручну: коротка програма на Python запише їх за тебе у файл `.sql`. Збережи її як `gen_expenses.py` в тій самій папці, що й `setup-3-08.sql`:

```python
# file: gen_expenses.py
import random
from datetime import date, timedelta

ROWS = 1_000_000
BATCH = 1_000
CATEGORIES = ["transport", "lodging", "food", "activities", "other"]
FIRST_DAY = date(2015, 1, 1)
DAYS = 4_000


def make_row(number: int, rng: random.Random) -> str:
    trip_id = rng.randint(1, 10)
    category = rng.choice(CATEGORIES)
    description = f"Receipt {number:07d}"
    amount = rng.randint(500, 50_000) / 100
    spent_on = FIRST_DAY + timedelta(days=rng.randrange(DAYS))
    return (
        f"({trip_id}, '{category}', '{description}', "
        f"{amount:.2f}, '{spent_on}')"
    )


def main() -> None:
    rng = random.Random(42)
    with open("expenses-big.sql", "w", encoding="utf-8") as file:
        for start in range(0, ROWS, BATCH):
            rows = ",\n".join(
                make_row(number, rng)
                for number in range(start + 1, start + BATCH + 1)
            )
            file.write(
                "INSERT INTO expenses\n"
                "  (trip_id, category, description, amount, spent_on)\n"
                f"VALUES\n{rows};\n"
            )
    print(f"Wrote {ROWS} rows to expenses-big.sql")


main()
```

Програма створює по одній витраті: випадкова поїздка з десяти, випадкова категорія, опис на кшталт `Receipt 0000042`, випадкова сума й випадкова дата приблизно в межах 11 років. `random.Random(42)` запускає генератор випадкових чисел із фіксованого числа, тож щоразу ти отримуєш той самий файл. Рядки записуються групами по 1000, для кожної групи один `INSERT` з багатьма рядками, як в уроці 3.03. Запусти програму, а потім завантаж файл у MySQL:

```bash
python gen_expenses.py
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < expenses-big.sql
```

Результат:

```text
Wrote 1000000 rows to expenses-big.sql
```

Файл займає близько 57 МБ, а завантаження триває кілька секунд. Потім файл можна видалити: якщо дані знову знадобляться, Підготовка та ці дві команди відновлять їх. Перевір кількість:

```sql
SELECT COUNT(*) AS expenses FROM expenses;
```

Результат:

```text
+----------+
| expenses |
+----------+
|  1000031 |
+----------+
```

Це 31 витрата з Підготовки та мільйон нових.

### Повільний запит

Скільки грошей витрачено 15 червня 2023 року на всіх поїздках разом?

```sql
SELECT COUNT(*) AS expenses, SUM(amount) AS total
FROM expenses
WHERE spent_on = '2023-06-15';
```

Результат (числа можуть відрізнятися, час наведено для прикладу):

```text
+----------+----------+
| expenses | total    |
+----------+----------+
|      239 | 64346.24 |
+----------+----------+
1 row in set (0.08 sec)
```

Останній рядок — **рядок стану (status line)**, який клієнт друкує після запиту. Досі ми не показували його в результатах, але тут він важливий: MySQL виміряв час. На комп'ютері, де писався цей урок, запит тривав близько десятої частки секунди. Запусти його двічі, бо перший запуск може бути повільнішим. Твій час буде іншим.

Десята частка секунди здається дрібницею. Але це один запит на спокійному ноутбуці. Справжній застосунок виконує багато таких запитів одночасно, на більших таблицях, із з'єднаннями (joins). А коли таблиця зростає в десять разів, сканування триває в десять разів довше.

### EXPLAIN: як MySQL виконує запит

`EXPLAIN` перед запитом показує **план (plan)**: як MySQL збирається його виконати. Сам запит не виконується. `\G` наприкінці, як в уроці 3.06, друкує по одному рядку для кожного стовпця, що зручніше для такого широкого результату:

```sql
EXPLAIN
SELECT COUNT(*) AS expenses, SUM(amount) AS total
FROM expenses
WHERE spent_on = '2023-06-15'\G
```

Результат (числа в `rows` і `filtered` наведено для прикладу):

```text
*************************** 1. row ***************************
           id: 1
  select_type: SIMPLE
        table: expenses
   partitions: NULL
         type: ALL
possible_keys: NULL
          key: NULL
      key_len: NULL
          ref: NULL
         rows: 1000031
     filtered: 10.00
        Extra: Using where
```

Тобі потрібно знати лише кілька рядків:

- **`table`**: таблиця, якої стосується цей рядок плану. Запит із з'єднанням (join) має по одному рядку для кожної таблиці.
- **`type`**: **як** MySQL знаходить рядки. Це найважливіший рядок. `ALL` означає повне сканування таблиці: читається кожен рядок. Нижче ти зустрінеш кращі значення.
- **`possible_keys`**: індекси, які MySQL міг би використати. `NULL` означає, що їх немає.
- **`key`**: індекс, який MySQL справді вибрав. `NULL` означає, що індекс не використовується.
- **`key_len`** і **`ref`**: яка частина індексу використовується і з чим вона порівнюється. Прочитай їх пізніше, разом зі складеними індексами.
- **`rows`**: скільки рядків MySQL **очікує** прочитати. Це оцінка, а не підрахунок, тому вона може трохи відрізнятися від запуску до запуску.
- **`filtered`**: відсоток цих рядків, які MySQL очікує залишити. Це теж оцінка.
- **`Extra`**: додаткові примітки. `Using where` означає, що MySQL перевіряє умову `WHERE` на рядках уже після того, як їх прочитав.

Цей план говорить усе: `type: ALL`, `key: NULL` і близько мільйона рядків для читання.

:::tip
Коли запит повільний, перед будь-якими змінами поклади перед ним `EXPLAIN`. План покаже, у чому проблема: у відсутньому індексі чи в запиті, який не може використати наявний.
:::

### CREATE INDEX

Індекс — це окрема **впорядкована** копія одного чи кількох стовпців таблиці, де кожен запис ще й указує на свій рядок. MySQL підтримує її актуальною та зберігає як **B-дерево (B-tree)**, дерево впорядкованих сторінок. Щоб знайти значення, MySQL починає з верхівки дерева й спускається вниз, на кожному кроці вибираючи потрібну гілку. Навіть для мільйонів записів це лише кілька кроків, як із алфавітним покажчиком книжки. Більше тобі знати не потрібно.

Створи індекс для `spent_on`:

```sql
CREATE INDEX idx_expenses_spent_on ON expenses (spent_on);
```

Результат (час наведено для прикладу):

```text
Query OK, 0 rows affected (0.42 sec)
Records: 0  Duplicates: 0  Warnings: 0
```

Синтаксис такий: `CREATE INDEX name ON table (columns)`. Поширена назва починається з `idx_`, далі таблиця та стовпці. Інструкція виконується якусь мить, бо MySQL читає всю таблицю, щоб побудувати впорядковану копію. Тепер знову подивись на план:

```sql
EXPLAIN
SELECT COUNT(*) AS expenses, SUM(amount) AS total
FROM expenses
WHERE spent_on = '2023-06-15'\G
```

Результат (числа в `rows` і `filtered` наведено для прикладу):

```text
*************************** 1. row ***************************
           id: 1
  select_type: SIMPLE
        table: expenses
   partitions: NULL
         type: ref
possible_keys: idx_expenses_spent_on
          key: idx_expenses_spent_on
      key_len: 3
          ref: const
         rows: 239
     filtered: 100.00
        Extra: NULL
```

План змінився. `type: ref` означає: «знайти рядки з цим значенням через індекс». `key` називає наш новий індекс, а `rows` зменшилося з мільйона до кількох сотень. MySQL не змінював запит, лише спосіб його виконання. Тепер запусти сам запит ще раз:

```sql
SELECT COUNT(*) AS expenses, SUM(amount) AS total
FROM expenses
WHERE spent_on = '2023-06-15';
```

Результат (числа можуть відрізнятися, час наведено для прикладу):

```text
+----------+----------+
| expenses | total    |
+----------+----------+
|      239 | 64346.24 |
+----------+----------+
1 row in set (0.00 sec)
```

Та сама відповідь, а час тепер надто малий, щоб його побачити. MySQL не читав мільйон рядків. Він спустився деревом, знайшов записи для цієї дати й прочитав лише ці рядки. У цьому вся ідея індексу: **трохи роботи під час запису даних, а під час читання значно менше**.

### Перегляд і видалення індексів

`SHOW INDEX FROM table` виводить список індексів таблиці. Вона друкує багато стовпців, тому тут результат відфільтровано до нашого індексу й надруковано по одному стовпцю на рядок:

```sql
SHOW INDEX FROM expenses WHERE Key_name = 'idx_expenses_spent_on'\G
```

Результат (кардинальність наведено для прикладу):

```text
*************************** 1. row ***************************
        Table: expenses
   Non_unique: 1
     Key_name: idx_expenses_spent_on
 Seq_in_index: 1
  Column_name: spent_on
    Collation: A
  Cardinality: 3888
     Sub_part: NULL
       Packed: NULL
         Null:
   Index_type: BTREE
      Comment:
Index_comment:
      Visible: YES
   Expression: NULL
```

`Key_name` і `Column_name` показують, який це індекс і який стовпець. `Non_unique: 1` означає, що значення можуть повторюватися (в унікального індексу тут `0`). `Cardinality` (кардинальність) — приблизна кількість різних значень: близько 4000 днів, як ми й генерували. `Index_type: BTREE` — це дерево, яке ми описали.

Щоб видалити індекс, використай `DROP INDEX name ON table`. Це не чіпає дані таблиці, лише індекс, і його можна створити знову будь-коли. Ти використаєш це в наступних розділах.

### Що розповідає type

Ось значення `type`, які трапляються найчастіше, від найкращого до найгіршого:

| `type` | Значення | Приклад |
|---|---|---|
| `const` | один рядок, знайдений за первинним ключем або унікальним індексом | `WHERE id = 500000` |
| `ref` | рядки з одним значенням, знайдені за індексом, який не є унікальним | `WHERE spent_on = '2023-06-15'` |
| `range` | рядки з інтервалу, знайдені за індексом | `WHERE spent_on BETWEEN ...` |
| `ALL` | повне сканування таблиці | немає придатного індексу |

Ще два значення варто знати. `eq_ref` з'являється у з'єднаннях (joins), коли кожен рядок однієї таблиці знаходить рівно один рядок в іншій через її первинний ключ. А `index` — це повне сканування індексу замість таблиці. Подивімося на `const` і `range`. У результаті показано лише важливі рядки:

```sql
EXPLAIN SELECT * FROM expenses WHERE id = 500000\G
```

Результат (лише важливі рядки):

```text
         type: const
possible_keys: PRIMARY
          key: PRIMARY
         rows: 1
```

```sql
EXPLAIN
SELECT * FROM expenses
WHERE spent_on BETWEEN '2023-06-01' AND '2023-06-07'\G
```

Результат (лише важливі рядки, `rows` наведено для прикладу):

```text
         type: range
possible_keys: idx_expenses_spent_on
          key: idx_expenses_spent_on
         rows: 1723
```

Первинний ключ теж є індексом, тому пошук за `id` найшвидший з усіх: один рядок. Інтервал дат використовує індекс, щоб перейти до першої дати, а потім читає далі по порядку до останньої.

### Індекси, які MySQL створює за тебе

Ти ніколи не просив індекс для `id`, а користувався ним увесь час. MySQL сам створює деякі індекси:

- **первинний ключ** завжди має індекс (урок 3.02)
- кожне правило **`UNIQUE`** має індекс (уроки 3.02 і 3.06): так MySQL швидко перевіряє, що такого значення ще немає
- кожен **зовнішній ключ** має індекс (урок 3.06): стовпець, який посилається на іншу таблицю, наприклад `expenses.trip_id`

Список для `expenses` береться з `information_schema`, бази даних лише для читання, яка є на кожному сервері MySQL і описує всі інші. Запам'ятовувати її не потрібно:

```sql
SELECT index_name, column_name, non_unique
FROM information_schema.statistics
WHERE table_schema = 'travel_journal' AND table_name = 'expenses'
ORDER BY index_name;
```

Результат:

```text
+-----------------------+-------------+------------+
| INDEX_NAME            | COLUMN_NAME | NON_UNIQUE |
+-----------------------+-------------+------------+
| fk_expenses_trip      | trip_id     |          1 |
| idx_expenses_spent_on | spent_on    |          1 |
| PRIMARY               | id          |          0 |
+-----------------------+-------------+------------+
```

`PRIMARY` і `fk_expenses_trip` з'явилися разом із таблицею, а `idx_expenses_spent_on` наш. Індекс на зовнішньому ключі — причина, чому `WHERE trip_id = 3` і з'єднання за `trip_id` не скануюють таблицю.

### Коли індекс не допомагає

Індекс — це інструмент для певних запитів, а не ліки від усього. Ось чотири випадки, коли він нічого не дає.

**1. Функція навколо стовпця.** Індекс містить значення `spent_on`, упорядковані. Він не містить `YEAR(spent_on)`. Якщо обгорнути стовпець функцією, MySQL мусить обчислювати її для кожного рядка, тому не може використати індекс. Ось червень 2023, записаний через функції:

```sql
EXPLAIN
SELECT * FROM expenses
WHERE YEAR(spent_on) = 2023 AND MONTH(spent_on) = 6\G
```

Результат (лише важливі рядки, `rows` наведено для прикладу):

```text
         type: ALL
possible_keys: NULL
          key: NULL
         rows: 1000031
```

Індекс для `spent_on` у нас є, але `possible_keys` дорівнює `NULL`, а `type` дорівнює `ALL`. Скажи те саме як **діапазон (range)** дат, і стовпець стоятиме сам:

```sql
EXPLAIN
SELECT * FROM expenses
WHERE spent_on >= '2023-06-01' AND spent_on < '2023-07-01'\G
```

Результат (лише важливі рядки, `rows` наведено для прикладу):

```text
         type: range
possible_keys: idx_expenses_spent_on
          key: idx_expenses_spent_on
         rows: 7398
```

Обидва запити повертають однакові рядки. Запусти їх і порівняй час:

```sql
SELECT SUM(amount) AS total
FROM expenses
WHERE YEAR(spent_on) = 2023 AND MONTH(spent_on) = 6;

SELECT SUM(amount) AS total
FROM expenses
WHERE spent_on >= '2023-06-01' AND spent_on < '2023-07-01';
```

Результат (час наведено для прикладу):

```text
+------------+
| total      |
+------------+
| 1890075.53 |
+------------+
1 row in set (0.09 sec)
+------------+
| total      |
+------------+
| 1890075.53 |
+------------+
1 row in set (0.00 sec)
```

Однакова сума двічі, але перший запит прочитав усю таблицю, а другий лише записи за червень. Правило: тримай індексований стовпець **«голим»** з одного боку порівняння, а обчислення роби з іншого боку.

**2. `LIKE`, що починається із символу підстановки.** Індекс упорядкований від першого символу, як словник. Він допомагає знайти слова, які **починаються** з `Receipt 0123`, але не слова, які **закінчуються** на `0123`. Створи індекс для `description`, щоб це побачити:

```sql
CREATE INDEX idx_expenses_description ON expenses (description);
```

Результат (час наведено для прикладу):

```text
Query OK, 0 rows affected (0.86 sec)
Records: 0  Duplicates: 0  Warnings: 0
```

```sql
EXPLAIN SELECT * FROM expenses WHERE description LIKE 'Receipt 0123%'\G
```

Результат (лише важливі рядки, `rows` наведено для прикладу):

```text
         type: range
possible_keys: idx_expenses_description
          key: idx_expenses_description
         rows: 1000
```

```sql
EXPLAIN SELECT * FROM expenses WHERE description LIKE '%0123'\G
```

Результат (лише важливі рядки, `rows` наведено для прикладу):

```text
         type: ALL
possible_keys: NULL
          key: NULL
         rows: 1000031
```

Перший пошук — це `range` через індекс. Другий, із `%` на початку, — повне сканування. Якщо потрібно шукати всередині тексту, вивчи повнотекстовий пошук (full-text search), який виходить за межі цього уроку. Знову видали індекс:

```sql
DROP INDEX idx_expenses_description ON expenses;
```

**3. Стовпець із малою кількістю різних значень.** Стовпець `category` має лише п'ять значень, тож кожне значення відповідає приблизно п'ятій частині таблиці. Заміряй час запиту до індексу й після нього:

```sql
SELECT AVG(amount) AS average FROM expenses WHERE category = 'food';
```

Результат (число може відрізнятися, час наведено для прикладу):

```text
+------------+
| average    |
+------------+
| 252.856866 |
+------------+
1 row in set (0.10 sec)
```

```sql
CREATE INDEX idx_expenses_category ON expenses (category);
```

Результат (час наведено для прикладу):

```text
Query OK, 0 rows affected (0.66 sec)
Records: 0  Duplicates: 0  Warnings: 0
```

```sql
SELECT AVG(amount) AS average FROM expenses WHERE category = 'food';
```

Результат (число може відрізнятися, час наведено для прикладу):

```text
+------------+
| average    |
+------------+
| 252.856866 |
+------------+
1 row in set (0.10 sec)
```

Час майже не змінюється. MySQL використовує індекс, але все одно мусить відвідати 200 000 рядків по одному. Індекс окупається, коли він **звужує пошук до малої частини таблиці**. Для цього є слово **селективність (selectivity)**: стовпець із багатьма різними значеннями (дата, номер квитанції) селективний, а стовпець із кількома (категорія, прапорець «так/ні») ні. Видали його:

```sql
DROP INDEX idx_expenses_category ON expenses;
```

**4. Мала таблиця.** Прочитати десять рядків так само швидко, як скористатися індексом. У `trips` немає індексу для `start_date`, і він їй не потрібен:

```sql
EXPLAIN SELECT * FROM trips WHERE start_date = '2025-06-05'\G
```

Результат (лише важливі рядки):

```text
         type: ALL
possible_keys: NULL
          key: NULL
         rows: 10
```

Повне сканування 10 рядків не забирає часу. Додавай індекси там, де таблиці великі або будуть великими.

### Складені індекси

Індекс може охоплювати **кілька стовпців**. Це **складений індекс (composite index)**. Уяви телефонну книгу: імена впорядковані за прізвищем, а **всередині** кожного прізвища за іменем. Ти швидко знайдеш «Шевченко» і швидко знайдеш «Шевченко, Анна». Але швидко знайти «Анна» не вийде, бо всі Анни розкидані по всій книзі.

Складений індекс працює так само. Заміни індекс для `spent_on` на індекс для `category` і `spent_on`, **саме в такому порядку**:

```sql
DROP INDEX idx_expenses_spent_on ON expenses;
CREATE INDEX idx_expenses_category_spent_on
  ON expenses (category, spent_on);
```

Результат (час наведено для прикладу):

```text
Query OK, 0 rows affected (0.00 sec)
Records: 0  Duplicates: 0  Warnings: 0
Query OK, 0 rows affected (0.86 sec)
Records: 0  Duplicates: 0  Warnings: 0
```

Тепер плани. Обидва стовпці, із `=`. Цього разу результат містить `key_len` і `ref`: `ref: const,const` означає, що обидва стовпці порівнюються з константами:

```sql
EXPLAIN
SELECT * FROM expenses
WHERE category = 'food' AND spent_on = '2023-06-15'\G
```

Результат (лише важливі рядки):

```text
   type: ref
    key: idx_expenses_category_spent_on
key_len: 85
    ref: const,const
```

Лише перший стовпець, `category`. `key_len` коротший (82 замість 85): MySQL використовує лише першу частину індексу:

```sql
EXPLAIN SELECT * FROM expenses WHERE category = 'food'\G
```

Результат (лише важливі рядки):

```text
   type: ref
    key: idx_expenses_category_spent_on
key_len: 82
    ref: const
```

Лише **другий** стовпець, `spent_on`:

```sql
EXPLAIN SELECT * FROM expenses WHERE spent_on = '2023-06-15'\G
```

Результат (лише важливі рядки, `rows` наведено для прикладу):

```text
         type: ALL
possible_keys: NULL
          key: NULL
         rows: 1000031
```

Повне сканування, хоча `spent_on` є в індексі. Це **правило крайнього лівого префікса (leftmost-prefix rule)**: MySQL може використати складений індекс `(a, b, c)` для умов за `a`, за `a` і `b`, а також за `a`, `b` і `c`, завжди починаючи **зліва**. Для `b` окремо або `c` окремо він його використати не може. Порядок умов у `WHERE` не має значення (`spent_on = ... AND category = ...` теж працює), а от порядок стовпців у `CREATE INDEX` має. Складений індекс також працює з діапазоном за останнім використаним стовпцем: `category = 'food' AND spent_on >= ... AND spent_on < ...` дає `type: range`.

Як вибрати порядок? Став першими стовпці, які ти порівнюєш через `=` у більшості запитів. Якщо ти часто шукаєш лише за `spent_on`, потрібен окремий індекс для нього або `spent_on` як перший стовпець. Один складений індекс замінює окремий індекс за його першим стовпцем (`category` окремо покривається цим індексом), тому обидва потрібні рідко.

### Чого коштує індекс

Індекс не безкоштовний, і саме тому не варто індексувати кожен стовпець:

- **Запис стає повільнішим.** Кожен `INSERT` записує рядок **і** запис у кожен індекс. `DELETE` видаляє їх усі, а `UPDATE` індексованого стовпця переміщує запис. П'ять індексів означають приблизно в п'ять разів більше місць для змін.
- **Місце на диску.** Індекс — це копія стовпців. Подивись на розмір таблиці разом з індексами. `ANALYZE TABLE` оновлює числа, які зберігає MySQL, а запит читає їх (у мегабайтах):

```sql
ANALYZE TABLE expenses;
```

Результат:

```text
+-------------------------+---------+----------+----------+
| Table                   | Op      | Msg_type | Msg_text |
+-------------------------+---------+----------+----------+
| travel_journal.expenses | analyze | status   | OK       |
+-------------------------+---------+----------+----------+
```

```sql
SELECT table_name, ROUND(data_length / 1048576) AS data_mb,
       ROUND(index_length / 1048576) AS index_mb
FROM information_schema.tables
WHERE table_schema = 'travel_journal' AND table_name = 'expenses';
```

Результат (розміри наведено для прикладу):

```text
+------------+---------+----------+
| TABLE_NAME | data_mb | index_mb |
+------------+---------+----------+
| expenses   |      60 |       39 |
+------------+---------+----------+
```

`data_mb` — це таблиця, а `index_mb` — усі індекси, крім первинного ключа. Два індекси `expenses` (зовнішній ключ і наш складений індекс) уже займають значну частину розміру таблиці.

:::warning
Не додавай індекс «про всяк випадок». Кожен доданий індекс змушує кожен `INSERT`, `UPDATE` і `DELETE` виконувати більше роботи протягом усього життя таблиці. Додавай індекс, коли він потрібен справжньому запиту, і перевіряй через `EXPLAIN`, що MySQL його використовує.
:::

Отже, які стовпці заслуговують на індекс? Подивись на запити, які твій застосунок виконує часто, і індексуй те, за чим вони **знаходять** рядки:

- стовпці в `WHERE`, які селективні: дати, id, електронні адреси, номери квитанцій
- стовпці в `JOIN ... ON`: зазвичай зовнішні ключі, а їх MySQL уже проіндексував
- стовпці в `ORDER BY`, коли береш лише перші рядки (`LIMIT`): індекс уже впорядкований, тож MySQL може пропустити сортування

Ось останній пункт. З нашим складеним індексом рядки однієї категорії вже впорядковані за датою:

```sql
EXPLAIN
SELECT * FROM expenses
WHERE category = 'food'
ORDER BY spent_on
LIMIT 5\G
```

Результат (лише важливі рядки):

```text
 type: ref
  key: idx_expenses_category_spent_on
Extra: NULL
```

`Extra` дорівнює `NULL`, тож кроку сортування немає: MySQL читає перші п'ять записів індексу й зупиняється. Сортування за стовпцем без індексу виглядає інакше:

```sql
EXPLAIN SELECT * FROM expenses ORDER BY amount LIMIT 5\G
```

Результат (лише важливі рядки, `rows` наведено для прикладу):

```text
 type: ALL
  key: NULL
 rows: 996516
Extra: Using filesort
```

`Using filesort` означає, що MySQL читає кожен рядок і сортує їх сам (назва застаріла: до файлів вона не має стосунку). Не додавай індекс лише тому, що побачив це, але стеж за цим на великих таблицях.

Ще два терміни, на потім. `EXPLAIN ANALYZE` виконує запит і показує справжній час поряд з оцінками. **Покривний індекс (covering index)** — індекс, який містить усі стовпці, потрібні запиту, тож MySQL узагалі не читає таблицю (`Extra: Using index`).

### Збираємо все разом

Звіт за один місяць: п'ять найбільших витрат на їжу в червні 2023. Запит фільтрує за категорією та діапазоном дат, і складений індекс його обслуговує. Спершу план:

```sql
EXPLAIN
SELECT id, spent_on, amount
FROM expenses
WHERE category = 'food'
  AND spent_on >= '2023-06-01' AND spent_on < '2023-07-01'
ORDER BY amount DESC, id
LIMIT 5\G
```

Результат (лише важливі рядки, `rows` наведено для прикладу):

```text
 type: range
  key: idx_expenses_category_spent_on
 rows: 1517
Extra: Using index condition; Using filesort
```

MySQL знаходить витрати на їжу за місяць через `range` за індексом (`Using index condition` означає, що він фільтрує записи всередині індексу, ще до читання рядків) і сортує ці кілька рядків. Тепер сам запит:

```sql
SELECT id, spent_on, amount
FROM expenses
WHERE category = 'food'
  AND spent_on >= '2023-06-01' AND spent_on < '2023-07-01'
ORDER BY amount DESC, id
LIMIT 5;
```

Результат (час наведено для прикладу):

```text
+--------+------------+--------+
| id     | spent_on   | amount |
+--------+------------+--------+
| 454612 | 2023-06-18 | 499.59 |
|  28551 | 2023-06-22 | 499.13 |
| 142107 | 2023-06-17 | 499.13 |
| 473046 | 2023-06-03 | 498.84 |
| 315879 | 2023-06-30 | 498.48 |
+--------+------------+--------+
5 rows in set (0.00 sec)
```

Нарешті повернися до стану Підготовки. Видалення індексу протилежне його створенню, а дані залишаються:

```sql
DROP INDEX idx_expenses_category_spent_on ON expenses;
```

У реальному проєкті індекс, який використовують твої запити, залишили б. Ми його видаляємо, щоб вправи починалися з того самого стану.

## 🛠 Спробуй сам

Почни з Підготовки цього уроку (`setup-3-08.sql`) і великої таблиці (`python gen_expenses.py`, а потім команда `docker exec`, що завантажує `expenses-big.sql`). Вправи спираються одна на одну, виконуй їх по порядку.

1. Виконай `EXPLAIN` для запиту `SELECT * FROM expenses WHERE description = 'Receipt 0123456'`. Створи індекс `idx_expenses_description` для `description` і знову виконай той самий `EXPLAIN`.
   Очікуваний результат: спочатку `type: ALL` і `key: NULL`, потім `type: ref` і `key: idx_expenses_description`.
2. Створи індекс `idx_expenses_spent_on` для `spent_on`. Виконай `EXPLAIN` для запиту з `YEAR(spent_on) = 2022`, а потім для запиту з тим самим змістом, що використовує дати `2022-01-01` і `2023-01-01`.
   Очікуваний результат: перший план має `type: ALL` і `key: NULL`. Другий має `type: range` і `key: idx_expenses_spent_on`.
3. Створи складений індекс `idx_expenses_category_amount` для `category` і `amount`. Виконай `EXPLAIN` для запиту з `category = 'food' AND amount > 490`, а потім для запиту лише з `amount > 490`.
   Очікуваний результат: перший план має `type: range` і `key: idx_expenses_category_amount`. Другий має `type: ALL` і `key: NULL`.
4. Виведи індекси `expenses` запитом з цього уроку. Потім видали три створені індекси і виведи список знову.
   Очікуваний результат: перший список має 6 рядків: `fk_expenses_trip`, `idx_expenses_category_amount` (два рядки, по одному для кожного стовпця), `idx_expenses_description`, `idx_expenses_spent_on` і `PRIMARY`. Другий список має 2 рядки: `fk_expenses_trip` і `PRIMARY`.

:::solution
```sql
-- 1.
EXPLAIN SELECT * FROM expenses
WHERE description = 'Receipt 0123456'\G
CREATE INDEX idx_expenses_description ON expenses (description);
EXPLAIN SELECT * FROM expenses
WHERE description = 'Receipt 0123456'\G

-- 2.
CREATE INDEX idx_expenses_spent_on ON expenses (spent_on);
EXPLAIN SELECT * FROM expenses WHERE YEAR(spent_on) = 2022\G
EXPLAIN SELECT * FROM expenses
WHERE spent_on >= '2022-01-01' AND spent_on < '2023-01-01'\G

-- 3.
CREATE INDEX idx_expenses_category_amount
  ON expenses (category, amount);
EXPLAIN SELECT * FROM expenses
WHERE category = 'food' AND amount > 490\G
EXPLAIN SELECT * FROM expenses WHERE amount > 490\G

-- 4.
SELECT index_name, column_name, non_unique
FROM information_schema.statistics
WHERE table_schema = 'travel_journal' AND table_name = 'expenses'
ORDER BY index_name;
DROP INDEX idx_expenses_description ON expenses;
DROP INDEX idx_expenses_spent_on ON expenses;
DROP INDEX idx_expenses_category_amount ON expenses;
SELECT index_name, column_name, non_unique
FROM information_schema.statistics
WHERE table_schema = 'travel_journal' AND table_name = 'expenses'
ORDER BY index_name;
```
:::

## 🧾 Підсумок

- Без індексу MySQL читає кожен рядок для запиту: це повне сканування таблиці, яке стає повільнішим, коли таблиця зростає. Індекс — це впорядкована структура (B-дерево), яка дає MySQL змогу перейти одразу до потрібних рядків.
- `CREATE INDEX idx_name ON table (column)` будує індекс, `SHOW INDEX FROM table` виводить їх список, а `DROP INDEX idx_name ON table` видаляє один.
- `EXPLAIN` показує план: `type` (`const`, `ref`, `range`, `ALL`), використаний `key`, оцінену кількість `rows` та `Extra`. Числа в `rows` — це оцінки.
- MySQL створює індекси для первинного ключа, для правил `UNIQUE` і для зовнішніх ключів.
- Складений індекс `(a, b)` працює для `a`, а також для `a` і `b`, але не для самого `b`. Порядок стовпців має значення.
- Індекс не допомагає, якщо навколо стовпця функція (`YEAR(col)`), при `LIKE '%text'`, для стовпця з малою кількістю різних значень і для малої таблиці.
- Індекси сповільнюють `INSERT`, `UPDATE` і `DELETE` та займають місце на диску. Індексуй стовпці, які використовуєш у `WHERE`, `JOIN ... ON` і `ORDER BY`, а не кожен стовпець.

## ⚠️ Типові помилки

**Індексування кожного стовпця.** Кожен індекс — це копія даних, яку мусить оновлювати кожен запис, тож таблиця стає більшою та повільнішою для змін. Індексуй стовпці справжніх частих запитів і перевіряй через `EXPLAIN`, що MySQL використовує індекс.

**Створення індексу з тією самою назвою двічі.** Назва індексу має бути унікальною в межах таблиці:

```sql
CREATE INDEX idx_expenses_spent_on ON expenses (spent_on);
CREATE INDEX idx_expenses_spent_on ON expenses (spent_on);
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1061 (42000): Duplicate key name 'idx_expenses_spent_on'
```

Спочатку перевір `SHOW INDEX`. Також зауваж, що MySQL не заважає створити другий індекс з іншою назвою для тих самих стовпців: це лише марнує місце.

**Видалення індексу, потрібного зовнішньому ключу.** Індекс, який MySQL створив для зовнішнього ключа, не можна видалити, поки існує зовнішній ключ:

```sql
DROP INDEX fk_expenses_trip ON expenses;
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1553 (HY000): Cannot drop index 'fk_expenses_trip': needed in a foreign key constraint
```

Саме індекс робить перевірку зовнішнього ключа швидкою. Залиш його на місці.

**Довіра до одного заміру часу або до числа `rows`.** Перший запуск запиту може бути повільнішим, бо MySQL мусить завантажити дані в пам'ять, а інша програма на твоєму комп'ютері може змінити час. Запускай запит кілька разів. А `rows` в `EXPLAIN` — це оцінка: використовуй її, щоб порівнювати плани, а не як підрахунок.

## ❓ Вікторина

```quiz
- question: "Що означає `type: ALL` у результаті `EXPLAIN`?"
  options: ["MySQL використовує всі індекси таблиці", "MySQL повертає всі стовпці рядків", "MySQL читає кожен рядок таблиці", "MySQL знаходить рядки за первинним ключем"]
  answer: 2
  explanation: "`ALL` — це повне сканування таблиці: індекс не використовується, а MySQL перевіряє кожен рядок. Саме такий план треба шукати на великих таблицях."
- question: "Для `spent_on` є індекс. Яка умова може його використати?"
  options: ["`spent_on > '2023-01-01'`", "`YEAR(spent_on) = 2023`", "`MONTH(spent_on) = 6`", "`DAY(spent_on) = 15`"]
  answer: 0
  explanation: "Індекс містить звичайні значення `spent_on`. Функція навколо стовпця ховає їх, тож MySQL мусить сканувати таблицю."
- question: "Складений індекс створено для `(category, spent_on)`. Який пошук не може його використати?"
  options: ["лише `category`", "`category` і `spent_on`", "`spent_on` і `category`", "лише `spent_on`"]
  answer: 3
  explanation: "Складений індекс працює зліва. `spent_on` — другий стовпець, тож пошук лише за ним не може використати індекс. Порядок умов у `WHERE` не має значення."
- question: "Чому не варто створювати індекс для кожного стовпця таблиці?"
  options: ["MySQL дозволяє лише кілька індексів", "Кожен індекс займає місце й сповільнює запис", "Індекси сповільнюють запити `SELECT`", "Індекс змінює порядок рядків"]
  answer: 1
  explanation: "Кожен `INSERT`, `UPDATE` і `DELETE` мусить змінювати ще й кожен індекс, а індекс — це копія даних на диску. Індексуй лише те, що потрібно твоїм запитам."
- question: "Стовпець має лише два значення, `TRUE` і `FALSE`. Чому індекс для нього рідко корисний?"
  options: ["Для булевого стовпця не можна створити індекс", "MySQL ігнорує стовпці, які можуть бути `NULL`", "Кожне значення відповідає великій частині таблиці, тож пошук не звужується", "Індекси працюють лише для текстових стовпців"]
  answer: 2
  explanation: "Індекс окупається, коли веде до малої частини таблиці. Із двома значеннями збігається половина рядків, і MySQL усе одно мусить їх відвідати."
```
