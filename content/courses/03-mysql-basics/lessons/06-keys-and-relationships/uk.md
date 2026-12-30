---
title: Ключі та зв'язки
summary: Розділи журнал подорожей на пов'язані таблиці, з'єднай їх первинними та зовнішніми ключами, обери правила ON DELETE і змоделюй зв'язки «один-до-багатьох» і «багато-до-багатьох».
---

## 🎯 Мета

Однієї таблиці досить для списку поїздок. Але в справжньому журналі є ще країни, міста й витрати, і ці речі пов'язані між собою: місто лежить у країні, а в поїздки багато витрат. Реляційні бази даних зберігають їх в окремих таблицях і з'єднують за допомогою **ключів (keys)**.

У цьому уроці ти навчишся:

- бачити, чому одна велика таблиця створює проблеми, і розділяти дані на кілька таблиць
- з'єднувати таблиці первинними (primary key) і зовнішніми (foreign key) ключами та читати дві помилки, які захищають дані
- вибирати, що станеться з дочірніми рядками, коли видаляють батьківський рядок
- моделювати зв'язки (relationships) «один-до-багатьох» і «багато-до-багатьох» за допомогою проміжної таблиці
- читати дані пов'язаної таблиці у два кроки, до того як урок 3.07 з'єднає таблиці

## 📖 Пояснення

### Підготовка

Запусти контейнер, якщо він не працює (`docker start journey-mysql`). Цей урок будує справжню схему (schema) журналу подорожей: п'ять таблиць, заповнених даними знайомих тобі поїздок. Збережи файл нижче як `setup-3-06.sql`. Він **замінює** єдину таблицю `trips` з уроків 3.02–3.05 новою таблицею `trips`, і наступні уроки використовують ці таблиці. Не читай зараз кожен рядок: кожну частину пояснено в цьому уроці.

```sql
-- file: setup-3-06.sql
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

Виконай його і відкрий клієнт, як в уроці 3.05:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-06.sql
docker exec -it journey-mysql mysql -u root -p travel_journal
```

Перевір, що п'ять таблиць існують:

```sql
SHOW TABLES;
```

Результат:

```text
+--------------------------+
| Tables_in_travel_journal |
+--------------------------+
| cities                   |
| countries                |
| expenses                 |
| trip_cities              |
| trips                    |
+--------------------------+
```

Файл починає з порожньої бази даних, потім створює таблиці, потім заповнює їх. Порядок таблиць не випадковий, і чому саме такий, ти побачиш наприкінці уроку. Ти можеш запустити файл ще раз у будь-який момент.

### Чому однієї таблиці не досить

В уроках 3.02–3.05 таблиця `trips` мала стовпці `city` і `country`. Для десяти рядків це працює, але має проблеми. Ось маленька копія, щоб їх спробувати:

```sql
DROP TABLE IF EXISTS trips_flat;

CREATE TABLE trips_flat (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  city VARCHAR(100) NOT NULL,
  country VARCHAR(100) NOT NULL
);

INSERT INTO trips_flat (city, country)
VALUES ('Lisbon', 'Portugal'), ('Porto', 'Portugal'), ('Faro', 'Portugl');

SELECT country, COUNT(*) AS trips
FROM trips_flat
GROUP BY country
ORDER BY country;

DROP TABLE trips_flat;
```

Результат:

```text
+----------+-------+
| country  | trips |
+----------+-------+
| Portugal |     2 |
| Portugl  |     1 |
+----------+-------+
```

Є три проблеми:

- **Повторювані дані.** Текст `Portugal` зберігається знову в кожній поїздці. Якщо назва країни змінилася, її треба змінити в кожному рядку.
- **Помилки в написанні створюють «нові» країни.** Ніщо не зупиняє `Portugl`, і тепер дані кажуть, що поїздки були у двох різних країнах. Кожен звіт неправильний.
- **Одне значення на стовпець.** Поїздка на кшталт «Tokyo and Osaka» відвідує два міста, але стовпець `city` містить одне значення. Можна записати `'Tokyo, Osaka'`, але тоді не вийде шукати `Osaka`. Також у поїздки є **список** витрат, а стовпець не може містити список. Додавати стовпці `expense1`, `expense2`, … не є рішенням.

Відповідь така: дати кожному виду речей власну таблицю і зберігати **посилання (reference)** там, де одна річ належить іншій. Цей урок показує інструменти. Урок 3.10 дає повну теорію (нормалізацію), яка допомагає вирішити, куди йде кожна частина даних.

### Первинні ключі ще раз

Ти знаєш **первинний ключ (primary key)** з уроку 3.02: стовпець, значення якого різне в кожному рядку й ніколи не `NULL`. Він ідентифікує один рядок. Інші таблиці використовуватимуть його як адресу рядка.

Ключі бувають двох видів:

- **Природний ключ (natural key)** це значення, яке вже існує в реальному світі й унікальне: код країни, адреса електронної пошти, номер паспорта.
- **Сурогатний ключ (surrogate key)** це число, яке вигадує база даних і яке не має сенсу поза таблицею. У MySQL це стовпець `AUTO_INCREMENT`, зазвичай з назвою `id`.

У курсі в кожній таблиці є сурогатний `id`. Природний ключ виглядає привабливо, але значення з реального світу змінюються: компанія змінює домен пошти, країна змінює назву, а «унікальне» значення виявляється повторюваним. Якщо ключ змінюється, мають змінитися й усі рядки в інших таблицях, які на нього посилаються. `id` ніколи не змінюється, він короткий (`INT` порівнюється швидше, ніж текст) і однаковий у кожній таблиці, тому код простий.

Природні значення все одно корисні. Ми не викидаємо їх: ми зберігаємо їх як звичайні стовпці з правилом `UNIQUE`. У `countries` стовпці `name` і дволітерний `code` мають `UNIQUE`, тому країну не можна додати двічі, але ключем є `id`.

### Зовнішні ключі

**Зовнішній ключ** це стовпець в одній таблиці, який містить первинний ключ рядка з іншої таблиці. Таблиця із зовнішнім ключем є **дочірньою (child)**. Таблиця, на яку він вказує, є **батьківською (parent)**. У `cities` стовпець `country_id` посилається на `countries.id`:

```sql
SHOW CREATE TABLE cities\G
```

Результат:

```text
*************************** 1. row ***************************
       Table: cities
Create Table: CREATE TABLE `cities` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `country_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cities_country_name` (`country_id`,`name`),
  CONSTRAINT `fk_cities_country` FOREIGN KEY (`country_id`) REFERENCES `countries` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
```

Остання частина оголошує правило: `FOREIGN KEY (country_id) REFERENCES countries (id)`. Словами: значення `country_id` має бути `id`, який існує в `countries`. Частина `CONSTRAINT fk_cities_country` лише дає правилу назву, яка з'являється в повідомленнях про помилки. Стовпець зовнішнього ключа має бути такого самого типу, як і ключ, на який він вказує (тут обидва `INT`).

Це правило називається **посилальною цілісністю (referential integrity)**: посилання завжди вказує на рядок, який існує. База даних перевіряє це за тебе, в кожній інструкції, з будь-якої програми. Перша перевірка: додай місто до країни, якої не існує.

```sql
INSERT INTO cities (name, country_id) VALUES ('Atlantis', 99);
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1452 (23000): Cannot add or update a child row: a foreign key constraint fails (`travel_journal`.`cities`, CONSTRAINT `fk_cities_country` FOREIGN KEY (`country_id`) REFERENCES `countries` (`id`))
```

Помилка `1452` означає, що **дочірній рядок не має батька**. Місто не додається. Прочитай повідомлення: у ньому названо таблицю, правило й стовпець. Друга перевірка працює в зворотний бік: видалення батька, який ще має дітей. У Portugal є міста, тому її не можна видалити:

```sql
DELETE FROM countries WHERE name = 'Portugal';
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1451 (23000): Cannot delete or update a parent row: a foreign key constraint fails (`travel_journal`.`cities`, CONSTRAINT `fk_cities_country` FOREIGN KEY (`country_id`) REFERENCES `countries` (`id`))
```

Помилка `1451` означає, що **батько ще має дітей**. Без цього правила міста Portugal вказували б на країну, якої не існує. Той самий захист працює, коли ти змінюєш `id` батька.

### ON DELETE: що станеться з дітьми?

Помилка `1451` це поведінка за замовчуванням, яка називається `RESTRICT`: «відмовити у видаленні». Можна вибрати інше правило за допомогою `ON DELETE` у зовнішньому ключі. Є три поширені варіанти:

| Правило | Коли батьківський рядок видаляють… | Використовуй, коли… |
|---|---|---|
| `RESTRICT` (за замовчуванням) | MySQL відмовляє | діти важливі самі по собі: країна з містами та поїздками |
| `CASCADE` | дочірні рядки також видаляються | діти не мають сенсу без батька: витрати поїздки |
| `SET NULL` | зовнішній ключ дитини стає `NULL` | зв'язок необов'язковий, і дитина має залишитися (стовпець має дозволяти `NULL`) |

(MySQL також приймає `NO ACTION`, який поводиться як `RESTRICT`.) Щоб побачити всі три, ось три крихітні тимчасові таблиці. Кожна дитина вказує на власний батьківський рядок:

```sql
DROP TABLE IF EXISTS demo_restrict, demo_cascade, demo_set_null, demo_parent;

CREATE TABLE demo_parent (id INT NOT NULL PRIMARY KEY);

CREATE TABLE demo_restrict (
  id INT NOT NULL PRIMARY KEY,
  parent_id INT NOT NULL,
  FOREIGN KEY (parent_id) REFERENCES demo_parent (id) ON DELETE RESTRICT
);

CREATE TABLE demo_cascade (
  id INT NOT NULL PRIMARY KEY,
  parent_id INT NOT NULL,
  FOREIGN KEY (parent_id) REFERENCES demo_parent (id) ON DELETE CASCADE
);

CREATE TABLE demo_set_null (
  id INT NOT NULL PRIMARY KEY,
  parent_id INT,
  FOREIGN KEY (parent_id) REFERENCES demo_parent (id) ON DELETE SET NULL
);

INSERT INTO demo_parent (id) VALUES (1), (2), (3);
INSERT INTO demo_restrict (id, parent_id) VALUES (1, 1);
INSERT INTO demo_cascade (id, parent_id) VALUES (1, 2);
INSERT INTO demo_set_null (id, parent_id) VALUES (1, 3);
```

Батько 1 має дитину з `RESTRICT`, тому його не можна видалити:

```sql
DELETE FROM demo_parent WHERE id = 1;
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1451 (23000): Cannot delete or update a parent row: a foreign key constraint fails (`travel_journal`.`demo_restrict`, CONSTRAINT `demo_restrict_ibfk_1` FOREIGN KEY (`parent_id`) REFERENCES `demo_parent` (`id`) ON DELETE RESTRICT)
```

Батько 2 має дитину з `CASCADE`. Видалення проходить, і дитина зникає разом із ним:

```sql
DELETE FROM demo_parent WHERE id = 2;
SELECT COUNT(*) AS cascade_children FROM demo_cascade;
```

Результат:

```text
+------------------+
| cascade_children |
+------------------+
|                0 |
+------------------+
```

Батько 3 має дитину з `SET NULL`. Видалення проходить, і дитина залишається, але вказує в нікуди:

```sql
DELETE FROM demo_parent WHERE id = 3;
SELECT id, parent_id FROM demo_set_null;
```

Результат:

```text
+----+-----------+
| id | parent_id |
+----+-----------+
|  1 |      NULL |
+----+-----------+
```

Прибери тимчасові таблиці:

```sql
DROP TABLE demo_restrict, demo_cascade, demo_set_null, demo_parent;
```

:::warning
`CASCADE` зручний і небезпечний: один `DELETE` може видалити тисячі рядків в інших таблицях, і скасувати це не можна. Використовуй його лише там, де діти справді є частиною батька. Якщо сумніваєшся, залиш `RESTRICT`: помилка краща за тиху втрату даних.
:::

У нашій схемі `expenses.trip_id` використовує `CASCADE`: витрата без поїздки не має сенсу. `trips.country_id` і `cities.country_id` використовують `RESTRICT` за замовчуванням, тому країну, на яку посилаються поїздки, видалити не можна.

### Зв'язки між таблицями

Таблиці пов'язані трьома способами.

**Один-до-багатьох (1:N).** Один рядок батька має багато дітей, а кожна дитина має одного батька. В одній країні багато міст, а в одній поїздці багато витрат. Ти будуєш це зовнішнім ключем у **дочірній** таблиці, як `cities.country_id` і `expenses.trip_id`. Це найпоширеніший зв'язок.

**Багато-до-багатьох (N:M).** Поїздка відвідує багато міст, а місто трапляється в багатьох поїздках: «Lisbon and Porto» і «Lisbon in March» обидві відвідують Lisbon. Зовнішній ключ не можна поставити в жодну з таблиць: стовпцю знадобився б список. Рішення це третя таблиця, **проміжна таблиця (junction table)**, з одним рядком для кожної пари. Тут це `trip_cities`:

```sql
SHOW CREATE TABLE trip_cities\G
```

Результат:

```text
*************************** 1. row ***************************
       Table: trip_cities
Create Table: CREATE TABLE `trip_cities` (
  `trip_id` int NOT NULL,
  `city_id` int NOT NULL,
  `nights` int NOT NULL DEFAULT '1',
  PRIMARY KEY (`trip_id`,`city_id`),
  KEY `fk_trip_cities_city` (`city_id`),
  CONSTRAINT `fk_trip_cities_city` FOREIGN KEY (`city_id`) REFERENCES `cities` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_trip_cities_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_trip_cities_nights` CHECK ((`nights` >= 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
```

Кожен рядок `trip_cities` каже: ця поїздка відвідала це місто. Таблиця має два зовнішні ключі, і один із них (`trip_id`) використовує `CASCADE`: коли поїздку видаляють, її зупинки зникають разом із нею. Другий, `city_id`, використовує `RESTRICT`: не можна видалити місто, яке використовували твої поїздки.

**Первинний ключ** це `PRIMARY KEY (trip_id, city_id)`, **складений первинний ключ (composite primary key)** із двох стовпців. Пара має бути унікальною, а кожен стовпець окремо може повторюватися. Це означає, що місто може з'явитися в поїздці лише один раз. Спробуй ще раз додати Lisbon до першої поїздки:

```sql
INSERT INTO trip_cities (trip_id, city_id, nights) VALUES (1, 1, 2);
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1062 (23000): Duplicate entry '1-1' for key 'trip_cities.PRIMARY'
```

Проміжна таблиця також може мати **власні дані**, які належать парі, а не жодній зі сторін. Тут це `nights`: кількість ночей цієї поїздки в цьому місті. Поїздка 5 має 8 ночей у Tokyo і 4 в Osaka.

(У результаті ти можеш побачити `KEY fk_trip_cities_city (city_id)`. MySQL сам створює індекс (index) для кожного зовнішнього ключа. Індекси пояснює урок 3.08.)

**Один-до-одного (1:1).** Один рядок таблиці відповідає щонайбільше одному рядку іншої таблиці, наприклад поїздка та її необов'язкові дані «списку речей». Це рідкість. Ти будуєш це як 1:N з `UNIQUE` зовнішнім ключем або використовуючи той самий `id` як первинний ключ в обох таблицях. Здебільшого одна таблиця простіша.

Ось уся схема як малюнок. Стрілка йде від дитини до її батька, а `trip_cities` є дитиною і `cities`, і `trips`:

```text
        countries
         ^     ^
         |     |
     cities   trips <---- expenses
         ^     ^
         |     |
       trip_cities
```

Читай це так: місто має одну країну, поїздка має одну країну, витрата має одну поїздку, а `trip_cities` з'єднує поїздки з містами.

### Читання пов'язаних даних без з'єднань

Таблиці тепер розділені, тож поїздка показує `country_id = 4` замість назви. Щоб прочитати пов'язані дані, ти робиш це у **два кроки**: знаходиш id, а потім використовуєш його в другому запиті. Які поїздки були до Japan?

```sql
SELECT id FROM countries WHERE name = 'Japan';
```

Результат:

```text
+----+
| id |
+----+
|  4 |
+----+
```

id дорівнює `4`. Тепер попроси в `trips` рядки з цим `country_id`:

```sql
SELECT id, title, start_date FROM trips WHERE country_id = 4 ORDER BY id;
```

Результат:

```text
+----+-----------------+------------+
| id | title           | start_date |
+----+-----------------+------------+
|  5 | Tokyo and Osaka | 2024-10-11 |
|  9 | Kyoto in June   | 2025-06-05 |
+----+-----------------+------------+
```

Те саме працює для дітей поїздки. Витрати поїздки 5, підсумовані за категоріями за допомогою `GROUP BY` з уроку 3.05:

```sql
SELECT category, SUM(amount) AS total
FROM expenses
WHERE trip_id = 5
GROUP BY category
ORDER BY category;
```

Результат:

```text
+------------+---------+
| category   | total   |
+------------+---------+
| activities |  200.00 |
| food       |  450.00 |
| lodging    | 1100.00 |
| transport  | 1400.00 |
+------------+---------+
```

Сума дорівнює `3150.00`, так само як `cost` поїздки 5 у `trips`. Це працює, але потребує одного запиту на кожен крок, і твоя програма має переносити id від одного до наступного. Урок 3.07 навчає `JOIN`, який з'єднує (join) таблиці в одному запиті, з іменами замість id.

### Порядок: батьки перед дітьми

Чому файл Підготовки створює `countries` першою, а `expenses` останньою? Зовнішній ключ має вказувати на таблицю, яка **вже існує**, тому батька створюють раніше за його дітей. Для даних те саме правило: поїздку можна додати лише після того, як існує її країна. Порядок створення в нашому файлі такий: `countries`, `cities`, `trips`, `trip_cities`, `expenses`.

Видаляють у зворотному порядку, спершу дітей. Батька не можна видалити, поки на нього посилається дитина:

```sql
DROP TABLE countries;
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 3730 (HY000): Cannot drop table 'countries' referenced by a foreign key constraint 'fk_cities_country' on table 'cities'.
```

:::note
Перевірки можна вимкнути за допомогою `SET FOREIGN_KEY_CHECKS = 0;`. Не роби цього як звичку. Це дозволяє порушити правила, які пояснює цей урок, і ніхто тебе не попередить.
:::

## 🛠 Спробуй сам

Почни з Підготовки цього уроку (`setup-3-06.sql`). Кожна вправа незалежна.

1. Додай країну Spain (код `ES`), а потім місто Madrid, яке їй належить. Використай `LAST_INSERT_ID()` для `country_id`. Прочитай нове місто назад за допомогою `SELECT id, name, country_id FROM cities WHERE name = 'Madrid';`.
   Очікуваний результат: один рядок: `12`, `Madrid`, `9`.
2. Спробуй додати поїздку `'Ghost trip'`, яка починається `2026-01-10` і належить країні з `id` 99.
   Очікуваний результат: помилка, що починається з `ERROR 1452 (23000)` і називає таблицю `trips`.
3. Спробуй видалити країну Japan, а потім видалити країну Norway.
   Очікуваний результат: перший `DELETE` дає `ERROR 1451 (23000)`, бо Japan має міста й поїздки. Другий виводить `Query OK, 1 row affected`, бо Norway не має дітей.
4. Порахуй витрати та рядки `trip_cities` поїздки з `id` 8. Видали поїздку й порахуй їх ще раз.
   Очікуваний результат: спочатку `3` витрати та `1` зупинка. Після `Query OK, 1 row affected` обидва підрахунки дорівнюють `0` через `ON DELETE CASCADE`.
5. У два кроки знайди `id` країни Germany, потім `id` і назву її поїздок, а потім суму витрат знайденої поїздки.
   Очікуваний результат: `6`; потім один рядок `8`, `Berlin long weekend`; потім `395.00`.

:::solution
```sql
-- 1.
INSERT INTO countries (name, code) VALUES ('Spain', 'ES');
INSERT INTO cities (name, country_id) VALUES ('Madrid', LAST_INSERT_ID());
SELECT id, name, country_id FROM cities WHERE name = 'Madrid';

-- 2.
INSERT INTO trips (title, country_id, start_date)
VALUES ('Ghost trip', 99, '2026-01-10');

-- 3.
DELETE FROM countries WHERE name = 'Japan';
DELETE FROM countries WHERE name = 'Norway';

-- 4.
SELECT COUNT(*) AS expenses FROM expenses WHERE trip_id = 8;
SELECT COUNT(*) AS stops FROM trip_cities WHERE trip_id = 8;
DELETE FROM trips WHERE id = 8;
SELECT COUNT(*) AS expenses FROM expenses WHERE trip_id = 8;
SELECT COUNT(*) AS stops FROM trip_cities WHERE trip_id = 8;

-- 5.
SELECT id FROM countries WHERE name = 'Germany';
SELECT id, title FROM trips WHERE country_id = 6;
SELECT SUM(amount) AS total FROM expenses WHERE trip_id = 8;
```
:::

## 🧾 Підсумок

- Окремі таблиці уникають повторюваних даних, помилок у написанні та списків в одному стовпці. Кожен вид речей має таблицю, а рядки посилаються один на одного за ключем.
- У курсі сурогатний `AUTO_INCREMENT` `id` є первинним ключем. Природні значення, як-от код країни, залишаються стовпцями `UNIQUE`.
- Зовнішній ключ `FOREIGN KEY (country_id) REFERENCES countries (id)` гарантує, що кожне посилання вказує на справжній рядок. Відсутній батько дає `ERROR 1452`, а видалення батька з дітьми дає `ERROR 1451`.
- `ON DELETE` вибирає правило: `RESTRICT` відмовляє (за замовчуванням), `CASCADE` видаляє дітей, `SET NULL` очищає зв'язок.
- 1:N використовує зовнішній ключ у дочірній таблиці. N:M використовує проміжну таблицю на кшталт `trip_cities` зі складеним первинним ключем і власними стовпцями, як-от `nights`.
- Без з'єднань пов'язані дані читають у два кроки: знайти id, а потім запитати іншу таблицю за ним. Таблиці створюють, починаючи з батьків, а видаляють, починаючи з дітей.

## ⚠️ Типові помилки

**Стовпець зовнішнього ключа іншого типу, ніж ключ.** Тут ключ має тип `INT`, а новий стовпець `BIGINT`:

```sql
CREATE TABLE bad_cities (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  country_id BIGINT NOT NULL,
  CONSTRAINT fk_bad_country FOREIGN KEY (country_id) REFERENCES countries (id)
);
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 3780 (HY000): Referencing column 'country_id' and referenced column 'id' in foreign key constraint 'fk_bad_country' are incompatible.
```

Використовуй точно такий самий тип: `country_id INT NOT NULL`. (Для ключа `UNSIGNED` стовпець теж має бути `UNSIGNED`.)

**Очищення батьківської таблиці за допомогою `TRUNCATE`.** `TRUNCATE` не виконує перевірок рядок за рядком, тому MySQL відмовляє, коли на таблицю вказує зовнішній ключ:

```sql
TRUNCATE TABLE countries;
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1701 (42000): Cannot truncate a table referenced in a foreign key constraint (`travel_journal`.`cities`, CONSTRAINT `fk_cities_country`)
```

Спершу видали дітей, а для батька використай `DELETE`, або почни знову з порожньої бази даних, як це робить файл Підготовки.

**Думка, що зовнішній ключ перевіряє зміст.** MySQL перевіряє лише те, що батько **існує**. Faro лежить у Portugal, але неправильний `country_id`, який існує, приймається без жодного слова:

```sql
INSERT INTO cities (name, country_id) VALUES ('Faro', 4);
SELECT name, country_id FROM cities WHERE name = 'Faro';
```

Результат:

```text
+------+------------+
| name | country_id |
+------+------------+
| Faro |          4 |
+------+------------+
```

id `4` це Japan. Завжди шукай id, перш ніж його використати, а неправильне значення виправляй за допомогою `UPDATE cities SET country_id = 1 WHERE name = 'Faro';`.

**Використання `CASCADE` усюди.** Спокуса велика, бо це прибирає помилки `1451`. Але з `ON DELETE CASCADE` на `trips.country_id` один `DELETE` країни мовчки видалив би кожну поїздку до неї, а разом із ними й усі витрати. Використовуй `CASCADE` лише для рядків, які є частиною батька, а решту хай захищає `RESTRICT`.

## ❓ Вікторина

```quiz
- question: "Жодна країна не має `id` 99. Що станеться, коли ти додаси місто з `country_id = 99`?"
  options: ["Місто додається з `country_id`, встановленим у `NULL`", "MySQL додає країну 99, а потім місто", "MySQL відхиляє рядок з помилкою 1452", "Місто додається, а помилка з'являється пізніше"]
  answer: 2
  explanation: "Зовнішній ключ перевіряє, що батьківський рядок існує. Дочірній рядок без батька відхиляється з помилкою 1452."
- question: "Витрати поїздки не мають сенсу без поїздки. Яке правило `ON DELETE` підходить для `expenses.trip_id`?"
  options: ["`CASCADE`", "`RESTRICT`", "`SET NULL`", "Жодного правила"]
  answer: 0
  explanation: "`CASCADE` видаляє витрати разом з їхньою поїздкою. `SET NULL` залишив би витрати, які не належать жодній поїздці."
- question: "Поїздка відвідує кілька міст, а місто відвідують у кількох поїздках. Як це зберегти?"
  options: ["Стовпець `city` у `trips` зі списком назв", "Стовпець `trip_id` у `cities`", "Стовпець `city_id` у `trips`, який містить кілька id", "Третя таблиця з одним рядком для кожної пари поїздка й місто"]
  answer: 3
  explanation: "Зв'язок «багато-до-багатьох» потребує проміжної таблиці. Кожен рядок з'єднує одну поїздку з одним містом і може мати власні дані, як-от `nights`."
- question: "Що гарантує `PRIMARY KEY (trip_id, city_id)` у `trip_cities`?"
  options: ["Жодне місто не є в двох різних поїздках", "Те саме місто не можна двічі додати до тієї самої поїздки", "Кожна поїздка має принаймні одне місто", "Кожне місто використовується в якійсь поїздці"]
  answer: 1
  explanation: "Складений ключ унікальний як пара. Та сама поїздка й місто разом можуть з'явитися лише один раз, але кожен стовпець окремо може повторюватися."
- question: "Чому курс використовує `AUTO_INCREMENT` `id` як первинний ключ замість назви країни?"
  options: ["Текст не може бути первинним ключем", "Назва унікальна лише для першого рядка", "MySQL вимагає, щоб стовпець називався `id`", "`id` ніколи не змінюється, тому посилання на нього залишаються правильними"]
  answer: 3
  explanation: "Значення з реального світу, як-от назви, можуть змінюватися або повторюватися. Сурогатний `id` короткий і стабільний, тому рядки в інших таблицях і далі вказують на правильний рядок."
```
