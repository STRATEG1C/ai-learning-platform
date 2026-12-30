---
title: Нормалізація та проєктування схеми
summary: Знайди аномалії оновлення, вставлення й видалення в безладній таблиці, прибери їх нормальними формами, дізнайся, коли дані копіюють навмисно, і спроєктуй функцію до CREATE TABLE.
---

## 🎯 Мета

База даних, яка працює в перший день, усе одно може стати пасткою: дані, що зберігаються двічі, розходяться, а таблицю, яка змішує дві речі, не можна безпечно змінювати. **Проєктування схеми (schema design)** — це вибір таблиць, стовпців і ключів ще до першого рядка даних, а **нормалізація (normalization)** — це набір правил, які тримають цей дизайн чистим.

У цьому уроці ти навчишся:

- розпізнавати аномалії оновлення, вставлення й видалення в безладній таблиці
- приводити таблицю до першої, другої та третьої нормальної форми (normal form)
- вирішувати, коли навмисне копіювання даних (денормалізація) припустиме і чого воно коштує
- проєктувати нову функцію крок за кроком, від сутностей до `CREATE TABLE`
- вибирати ключі, типи, обмеження та назви за контрольним списком

## 📖 Пояснення

### Підготовка

Запусти контейнер, якщо він не працює (`docker start journey-mysql`). Збережи цей файл як `setup-3-10.sql`. Це та сама підготовка, що й в уроках 3.06 та 3.09: вона заново створює п'ять таблиць журналу подорожей і наповнює їх тими самими рядками.

```sql
-- file: setup-3-10.sql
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

Виконай його так само, як в уроці 3.03, а потім відкрий клієнт:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-10.sql
docker exec -it journey-mysql mysql -u root -p travel_journal
```

### Безладна таблиця

Уяви, що урок 3.06 тобі невідомий, і ти зберігаєш поїздки так, як їх зберігають у таблиці-електронці: одна широка таблиця, один рядок на поїздку.

```sql
CREATE TABLE travel_log (
  id INT NOT NULL AUTO_INCREMENT,
  title VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  country_name VARCHAR(100) NOT NULL,
  country_code CHAR(2) NOT NULL,
  cities VARCHAR(200) NOT NULL,
  expense1 DECIMAL(8, 2),
  expense2 DECIMAL(8, 2),
  PRIMARY KEY (id)
);

INSERT INTO travel_log
  (title, start_date, country_name, country_code, cities, expense1, expense2)
VALUES
  ('Lisbon in March', '2024-03-14', 'Portugal', 'PT',
   'Lisbon', 180.00, 300.00),
  ('Lisbon and Porto', '2024-09-05', 'Portugal', 'PT',
   'Lisbon, Porto', 140.75, 260.00),
  ('Kraków city break', '2024-05-02', 'Poland', 'PL',
   'Kraków', 90.50, 150.00),
  ('Kraków in winter', '2025-01-09', 'Poland', 'PL',
   'Kraków', 60.00, NULL),
  ('Reykjavik getaway', '2025-02-21', 'Iceland', 'IS',
   'Reykjavik', 520.40, 480.00);

SELECT id, title, country_code, cities, expense1, expense2
FROM travel_log
ORDER BY id;
```

Результат:

```text
+----+--------------------+--------------+---------------+----------+----------+
| id | title              | country_code | cities        | expense1 | expense2 |
+----+--------------------+--------------+---------------+----------+----------+
|  1 | Lisbon in March    | PT           | Lisbon        |   180.00 |   300.00 |
|  2 | Lisbon and Porto   | PT           | Lisbon, Porto |   140.75 |   260.00 |
|  3 | Kraków city break  | PL           | Kraków        |    90.50 |   150.00 |
|  4 | Kraków in winter   | PL           | Kraków        |    60.00 |     NULL |
|  5 | Reykjavik getaway  | IS           | Reykjavik     |   520.40 |   480.00 |
+----+--------------------+--------------+---------------+----------+----------+
```

Це виглядає нешкідливо і навіть якийсь час працює. Але три речі тут неправильні:

- `cities` містить **список** в одній клітинці: `Lisbon, Porto`.
- Країна **повторюється** в кожній поїздці: `Portugal` і `PT` трапляються двічі, `Poland` і `PL` теж двічі.
- Витрати — це **стовпці** `expense1` і `expense2`. Для поїздки з трьома витратами потрібен новий стовпець.

Подивимося, чого коштують ці рішення.

### Три аномалії

**Аномалія даних (data anomaly)** — це проблема, яку спричиняє сам дизайн таблиці, коли ти змінюєш дані. Їх три види, названі за інструкцією, що їх викликає.

Спершу про те, що буденні запити незручні. Які поїздки відвідали Porto? Доведеться шукати всередині тексту, і пошук знайде також `Porto Alegre`, якщо ти колись туди поїдеш. Яка загальна сума кожної поїздки? Доведеться додавати стовпці, а `NULL` псує суму:

```sql
SELECT id, title, expense1 + expense2 AS total
FROM travel_log
ORDER BY id;
```

Результат:

```text
+----+--------------------+---------+
| id | title              | total   |
+----+--------------------+---------+
|  1 | Lisbon in March    |  480.00 |
|  2 | Lisbon and Porto   |  400.75 |
|  3 | Kraków city break  |  240.50 |
|  4 | Kraków in winter   |    NULL |
|  5 | Reykjavik getaway  | 1000.40 |
+----+--------------------+---------+
```

У поїздки 4 немає другої витрати, тому `60.00 + NULL` дорівнює `NULL` (урок 3.03), і підсумок втрачено.

**Аномалія оновлення (update anomaly).** Ти змінюєш факт, що зберігається в кількох рядках, але змінюєш лише деякі з них. Припустімо, ти вирішуєш писати країну як `Republic of Poland` і виправляєш лише поїздку 3:

```sql
UPDATE travel_log SET country_name = 'Republic of Poland' WHERE id = 3;

SELECT DISTINCT country_name, country_code
FROM travel_log
ORDER BY country_code;
```

Результат:

```text
+--------------------+--------------+
| country_name       | country_code |
+--------------------+--------------+
| Iceland            | IS           |
| Poland             | PL           |
| Republic of Poland | PL           |
| Portugal           | PT           |
+--------------------+--------------+
```

Тепер таблиця стверджує, що код `PL` належить двом різним країнам. Нічого в MySQL не підкаже, який рядок правильний.

**Аномалія вставлення (insert anomaly).** Не можна зберегти один факт без іншого. Ти хочеш записати, що плануєш поїздку до Японії, але кожен рядок цієї таблиці — це поїздка, а поїздці потрібні назва й дата:

```sql
INSERT INTO travel_log (country_name, country_code) VALUES ('Japan', 'JP');
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1364 (HY000): Field 'title' doesn't have a default value
```

Щоб зберегти країну, довелося б вигадати поїздку з фальшивою назвою й фальшивою датою.

**Аномалія видалення (delete anomaly).** Ти втрачаєш один факт, видаляючи інший. Iceland є лише в одному рядку. Якщо видалити цю поїздку, країна зникне разом з нею:

```sql
DELETE FROM travel_log WHERE id = 5;

SELECT COUNT(*) AS iceland_rows
FROM travel_log
WHERE country_code = 'IS';
```

Результат:

```text
+--------------+
| iceland_rows |
+--------------+
|            0 |
+--------------+
```

Усі три аномалії мають одне коріння: **одна таблиця зберігає факти про різні речі** (поїздки, країни, міста, витрати), а деякі факти зберігаються багато разів. Ліки — нормалізація.

### Нормалізація простими словами

**Нормалізація** — це процес розділення таблиці на менші таблиці, крок за кроком, щоб кожен факт зберігався **один раз**. Кожен крок має назву, **нормальна форма (normal form)**, а форми спираються одна на одну: таблиця у 2-й нормальній формі також є в 1-й.

Спершу два слова. **Ключ (key)** — це стовпець або група стовпців, що ідентифікує рядок (урок 3.06). Стовпець **залежить від (depends on)** ключа, коли значення ключа визначає значення стовпця: знаючи `id` поїздки, ти знаєш її назву.

Пройдімо перші три форми на даних `travel_log`. Щоб результат був коротким, наступні таблиці містять лише дві поїздки до Portugal.

### 1NF: одне значення в клітинці, без груп, що повторюються

Таблиця у **першій нормальній формі (1NF)**, коли кожна клітинка містить одне-єдине значення і немає груп стовпців, що повторюються. `cities` порушує перше правило, а `expense1`, `expense2` — друге.

Виправлення: кожна річ, що повторюється, отримує власний **рядок** у власній таблиці. Поїздка має багато зупинок і багато витрат, тож зупинка і витрата стають рядками, які вказують на свою поїздку:

```sql
CREATE TABLE log_trips (
  id INT NOT NULL AUTO_INCREMENT,
  title VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  country_name VARCHAR(100) NOT NULL,
  country_code CHAR(2) NOT NULL,
  PRIMARY KEY (id)
);

CREATE TABLE log_stops (
  trip_id INT NOT NULL,
  city VARCHAR(100) NOT NULL,
  nights INT NOT NULL,
  country_code CHAR(2) NOT NULL,
  PRIMARY KEY (trip_id, city),
  CONSTRAINT fk_log_stops_trip
    FOREIGN KEY (trip_id) REFERENCES log_trips (id)
);

CREATE TABLE log_expenses (
  id INT NOT NULL AUTO_INCREMENT,
  trip_id INT NOT NULL,
  amount DECIMAL(8, 2) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_log_expenses_trip
    FOREIGN KEY (trip_id) REFERENCES log_trips (id)
);

INSERT INTO log_trips
  (id, title, start_date, country_name, country_code)
VALUES
  (1, 'Lisbon in March', '2024-03-14', 'Portugal', 'PT'),
  (2, 'Lisbon and Porto', '2024-09-05', 'Portugal', 'PT');

INSERT INTO log_stops (trip_id, city, nights, country_code) VALUES
  (1, 'Lisbon', 5, 'PT'),
  (2, 'Lisbon', 2, 'PT'),
  (2, 'Porto', 2, 'PT');

INSERT INTO log_expenses (trip_id, amount) VALUES
  (1, 180.00), (1, 300.00), (2, 140.75), (2, 260.00);
```

Тепер `WHERE city = 'Porto'` — це точний пошук, а третя витрата — це ще один рядок, а не новий стовпець. `SUM(amount)` додає всі витрати поїздки й ігнорує `NULL` (урок 3.05). Подивися на зупинки:

```sql
SELECT * FROM log_stops ORDER BY trip_id, city;
```

Результат:

```text
+---------+--------+--------+--------------+
| trip_id | city   | nights | country_code |
+---------+--------+--------+--------------+
|       1 | Lisbon |      5 | PT           |
|       2 | Lisbon |      2 | PT           |
|       2 | Porto  |      2 | PT           |
+---------+--------+--------+--------------+
```

Ключ `log_stops` складається з двох стовпців разом, `(trip_id, city)`: одна поїздка відвідує одне місто щонайбільше один раз. Це **складений ключ (composite key)**, і він веде до наступної форми.

### 2NF: кожен стовпець залежить від усього ключа

Таблиця у **другій нормальній формі (2NF)**, коли вона в 1NF і кожен неключовий стовпець залежить від **усього** ключа, а не лише від його частини. Це правило важливе лише для таблиць зі складеним ключем.

Перевір `log_stops`. `nights` залежить від усього ключа: ночі поїздки 2 у Porto потребують обох значень. Але `country_code` залежить лише від `city`: Lisbon лежить у Portugal, яка б не була поїздка. Це **часткова залежність (partial dependency)**, і її наслідок видно у виводі вище: `Lisbon` і `PT` зберігаються для кожної поїздки, що відвідує Lisbon.

Виправлення: стовпець, що залежить від частини ключа, переходить у таблицю, ключем якої є ця частина.

```sql
CREATE TABLE log_cities (
  name VARCHAR(100) NOT NULL,
  country_code CHAR(2) NOT NULL,
  PRIMARY KEY (name)
);

INSERT INTO log_cities (name, country_code)
SELECT DISTINCT city, country_code FROM log_stops;

ALTER TABLE log_stops DROP COLUMN country_code;
```

`INSERT ... SELECT` копіює наявні факти в нову таблицю, по одному разу для кожного міста (`DISTINCT`, урок 3.04), а `ALTER TABLE` прибирає стовпець, що повторювався (урок 3.02). Нова таблиця має ключ з одного стовпця, тому часткової залежності в ній бути не може.

### 3NF: жоден стовпець не залежить від іншого неключового стовпця

Таблиця у **третій нормальній формі (3NF)**, коли вона в 2NF і жоден неключовий стовпець не залежить від іншого неключового стовпця. Це правило часто формулюють так: «кожен стовпець залежить від ключа, від усього ключа і лише від ключа».

Перевір `log_trips`. Її ключ — `id`, і від нього залежать `title` та `start_date`. Але `country_name` залежить від `country_code`: якщо знаєш код `PT`, знаєш і назву. Ланцюжок такий: `id` → `country_code` → `country_name`, і це **транзитивна залежність (transitive dependency)**. Саме вона спричинила аномалію оновлення, показану вище: назва зберігається для кожної поїздки окремо.

Виправлення те саме: пара стовпців, що залежать один від одного, стає власною таблицею.

```sql
CREATE TABLE log_countries (
  code CHAR(2) NOT NULL,
  name VARCHAR(100) NOT NULL,
  PRIMARY KEY (code)
);

INSERT INTO log_countries (code, name)
SELECT DISTINCT country_code, country_name FROM log_trips;

ALTER TABLE log_trips DROP COLUMN country_name;
```

Тепер країна зберігається один раз. Перейменуй її в одному місці, і кожна поїздка побачить зміну:

```sql
UPDATE log_countries SET name = 'Portugal (PT)' WHERE code = 'PT';

SELECT t.title, c.name AS country
FROM log_trips AS t
JOIN log_countries AS c ON c.code = t.country_code
ORDER BY t.id;
```

Результат:

```text
+------------------+---------------+
| title            | country       |
+------------------+---------------+
| Lisbon in March  | Portugal (PT) |
| Lisbon and Porto | Portugal (PT) |
+------------------+---------------+
```

Те саме виправлення усуває й інші аномалії. Країна може існувати без поїздки (вставлення), видалення поїздки залишає країну (видалення), а оновити треба лише одну назву (оновлення).

Тепер практичні таблиці можна прибрати:

```sql
DROP TABLE log_expenses, log_stops, log_cities, log_trips, log_countries;
DROP TABLE travel_log;
```

:::note
Є й вищі форми, наприклад **BCNF**, а також 4-та і 5-та нормальні форми. Вони виправляють рідкісні проблеми, які виникають із кількома ключами, що перетинаються, або з незалежними фактами «багато-до-багатьох». Для більшості застосунків мета — 3NF, а дизайн у 3NF зазвичай уже відповідає вищим формам. (Інший підхід, документні бази даних NoSQL, навмисно зберігає вкладені дані в одному документі. Він виходить за межі цього розділу.)
:::

### Схема з уроку 3.06 у 3NF

Ще раз подивися на схему з уроку 3.06. Кожна таблиця зберігає один вид речей, і кожен неключовий стовпець залежить лише від свого ключа:

| Таблиця | Ключ | Інші стовпці, усі про ключ |
|---|---|---|
| `countries` | `id` | `name`, `code` |
| `cities` | `id` | `name`, `country_id` (країна міста: посилання, а не копія) |
| `trips` | `id` | `title`, `country_id`, `start_date`, `nights`, `cost`, `is_favorite`, `notes` |
| `trip_cities` | `(trip_id, city_id)` | `nights` (ночі в цьому місті під час цієї поїздки: потрібні обидві частини ключа) |
| `expenses` | `id` | `trip_id`, `category`, `description`, `amount`, `spent_on` |

Назва країни є в одному рядку `countries`. Міста поїздки — це рядки в `trip_cities`, а витрати поїздки — рядки в `expenses`. Це результат трьох кроків: групи, що повторювалися, стали рядками (1NF), факти про місто перейшли в `cities` (2NF), а факти про країну — в `countries` (3NF). Урок 3.06 дійшов до цього здоровим глуздом, а тепер ти знаєш правила, які за цим стоять.

Дві деталі потребують чесного погляду. `trips.country_id` і країна міст поїздки — це два окремі факти: поїздка має країну ще до того, як ти додаєш місто, а схема не дозволяє одній поїздці відвідати дві країни. Це вибір дизайну, і в 3.06 його зроблено для простоти. А ще два стовпці `trips` виглядають підозріло: `cost` і `nights`. Вони — тема наступного розділу.

### Денормалізація: копіювання даних навмисно

**Денормалізація (denormalization)** означає зберігання факту більше ніж в одному місці **навмисно**, після нормалізації. Це не помилка, якщо ти знаєш, навіщо це робиш і чого це коштує.

Подивися на `trips.cost`. Він повторює суму витрат поїздки, а `trips.nights` повторює суму `trip_cities.nights`. Дані з підготовки тримають їх узгодженими, і це можна перевірити запитом, який знаходить поїздки, де збережена вартість відрізняється від справжньої суми:

```sql
SELECT t.id, t.cost, SUM(e.amount) AS expenses_total
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
GROUP BY t.id, t.cost
HAVING t.cost <> SUM(e.amount)
ORDER BY t.id;
```

Результат:

```text
Empty set
```

Порожній результат (клієнт друкує `Empty set`) означає, що кожна збережена вартість правильна. Тепер додай витрату так, як це зробив би застосунок, що забув про `cost`:

```sql
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (1, 'food', 'Pastel de nata tour', 25.00, '2024-03-18');

SELECT t.id, t.cost, SUM(e.amount) AS expenses_total
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
GROUP BY t.id, t.cost
HAVING t.cost <> SUM(e.amount)
ORDER BY t.id;
```

Результат:

```text
+----+--------+----------------+
| id | cost   | expenses_total |
+----+--------+----------------+
|  1 | 640.00 |         665.00 |
+----+--------+----------------+
```

Це знову аномалія оновлення: поїздка каже 640.00, а її витрати кажуть 665.00. Що правильно? Ніхто не знає. Це і є **ціна денормалізації**: кожна зміна вихідних даних має змінювати й копію, інакше вони розійдуться, а база даних про це не попередить.

Що натомість дає збережена сума? Швидкість і простоту: ти читаєш один стовпець замість додавання багатьох рядків. Для поїздки з п'ятьма витратами це не має значення. Для звіту, що додає мільйони рядків, може мати.

Як тримати копію узгодженою?

- **Одна транзакція.** Код, який додає витрату, також оновлює `cost` в одній транзакції (урок 3.09), щоб обидві зміни або вдалися, або не вдалися. Кожне місце, що змінює витрати, має так робити, і це слабке місце.
- **Обчислюй, а не зберігай.** Якщо рядків небагато, прибери стовпець і використовуй запит: `SUM(e.amount)` з `GROUP BY`. Узгоджувати нічого не треба. Почни з цього, а денормалізуй лише тоді, коли виміряв проблему.
- **Хай це робить база даних.** У MySQL є тригери та згенеровані стовпці, але вони виходять за межі цього розділу. Згенерований стовпець може використовувати лише стовпці власного рядка, тому не може підсумовувати іншу таблицю.

Виправ тепер поїздку транзакцією, яка відновлює копію з джерела:

```sql
START TRANSACTION;

UPDATE trips
SET cost = (SELECT SUM(amount) FROM expenses WHERE trip_id = trips.id)
WHERE id = 1;

COMMIT;

SELECT id, cost FROM trips WHERE id = 1;
```

Результат:

```text
+----+--------+
| id | cost   |
+----+--------+
|  1 | 665.00 |
+----+--------+
```

Є й другий, інший вид копії, який цілком нормальний: **знімок (snapshot)**, значення, що має зберігати стан на певний момент. `amount` витрати — це ціна, яку **заплачено**. Якщо готель пізніше підвищить ціну або зміниться курс валют, стара витрата не повинна змінюватися. Магазин робить так само: рядок замовлення зберігає ціну за одиницю на момент покупки, хоча в товару є поточна ціна. Така копія — не дублікат, який треба узгоджувати, бо це інший факт: «скільки це коштувало тоді».

:::tip
Постав про кожне скопійоване значення одне запитання: «коли оригінал змінюється, чи має змінитися й копія?» Якщо так, це дублікат, який треба узгоджувати або прибрати. Якщо ні, це знімок, і зберігати його правильно.
:::

### Процес проєктування нової функції

Тепер у зворотному напрямку: ти починаєш без жодної таблиці, і з'являється нова функція. Ось процес із шести кроків. Функція: **супутники подорожі (travel companions)**, люди, які приєднуються до твоїх поїздок.

**1. Знайди сутності та їхні атрибути.** **Сутність (entity)** — це річ, яку функція має пам'ятати. Тут це *супутник (companion)* з іменем і, можливо, електронною поштою. Поїздка вже існує.

**2. Знайди зв'язки та їхній вид.** У поїздки багато супутників, а супутник бере участь у багатьох поїздках: **N:M** (урок 3.06), тож потрібна проміжна таблиця. І ще один зв'язок: супутник платить за багато витрат, а витрату оплачує щонайбільше одна людина: **1:N**.

**3. Вибери ключі.** Для `companions` використай сурогатний `id` (`INT AUTO_INCREMENT`). Проміжна таблиця використовує пару `(trip_id, companion_id)` як первинний ключ, що заодно забороняє дубль зв'язку.

**4. Вибери типи, правила щодо `NULL` і значення за замовчуванням.** Запитай про кожен стовпець: чи може він бути невідомим (`NULL`), чи мусить мати значення (`NOT NULL`)? Ім'я обов'язкове. Електронна пошта необов'язкова. Прапорець на кшталт `is_organizer` отримує значення за замовчуванням `FALSE`, щоб у вставленні його можна було пропустити.

**5. Додай обмеження.** `UNIQUE` для того, що не має повторюватися (електронна пошта), `CHECK` для правил щодо значень (урок 3.06) і зовнішні ключі з правильним `ON DELETE`.

**6. Давай назви послідовно.** Правила іменування цього курсу — у розділі нижче.

Тепер інструкції. Спершу сутність з `UNIQUE` для пошти:

```sql
CREATE TABLE companions (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT uq_companions_email UNIQUE (email)
);
```

`email` може бути `NULL`, бо не в кожного вона є, а стовпець із `UNIQUE` приймає багато `NULL`: `NULL` означає «невідомо», і два невідомих не рівні. `created_at` записує, коли рядок додано, а `DEFAULT CURRENT_TIMESTAMP` заповнює його за тебе.

Далі проміжна таблиця. Правила `ON DELETE` — це рішення, а не значення за замовчуванням:

```sql
CREATE TABLE trip_companions (
  trip_id INT NOT NULL,
  companion_id INT NOT NULL,
  is_organizer BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (trip_id, companion_id),
  CONSTRAINT fk_trip_companions_trip
    FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE CASCADE,
  CONSTRAINT fk_trip_companions_companion
    FOREIGN KEY (companion_id) REFERENCES companions (id) ON DELETE RESTRICT
);
```

- Коли видаляють **поїздку**, її зв'язки втрачають сенс, тому `CASCADE` їх прибирає (як у `trip_cities`).
- Коли видаляють **супутника**, у якого ще є поїздки, історія цих поїздок тихо змінилася б. `RESTRICT` змушує MySQL відмовити, тож код має вирішити, що робити (як у `trip_cities` для міст).

Зв'язок 1:N потребує лише стовпця із зовнішнім ключем на стороні «багато», у `expenses`. Стовпець дорівнює `NULL` для витрат, які ніхто не записав, а `ON DELETE SET NULL` зберігає витрату, коли людину видаляють, що є єдиним розумним вибором: гроші витрачено.

```sql
ALTER TABLE expenses
  ADD COLUMN paid_by INT NULL,
  ADD CONSTRAINT fk_expenses_paid_by
    FOREIGN KEY (paid_by) REFERENCES companions (id) ON DELETE SET NULL;
```

Додай кількох людей і заповни зв'язки, щоб перевірити дизайн:

```sql
INSERT INTO companions (name, email) VALUES
  ('Anna Kovalenko', 'anna@example.com'),
  ('Marek Nowak', 'marek@example.com'),
  ('Sofia Costa', NULL),
  ('Tomás Ferreira', NULL);

INSERT INTO trip_companions (trip_id, companion_id, is_organizer) VALUES
  (1, 1, TRUE), (1, 3, FALSE),
  (2, 2, TRUE),
  (4, 1, TRUE), (4, 3, FALSE), (4, 4, FALSE);

UPDATE expenses SET paid_by = 1 WHERE id IN (1, 2);

SELECT t.title, c.name, tc.is_organizer
FROM trip_companions AS tc
JOIN trips AS t ON t.id = tc.trip_id
JOIN companions AS c ON c.id = tc.companion_id
ORDER BY t.id, c.id;
```

Результат:

```text
+--------------------+-----------------+--------------+
| title              | name            | is_organizer |
+--------------------+-----------------+--------------+
| Lisbon in March    | Anna Kovalenko  |            1 |
| Lisbon in March    | Sofia Costa     |            0 |
| Kraków city break  | Marek Nowak     |            1 |
| Lisbon and Porto   | Anna Kovalenko  |            1 |
| Lisbon and Porto   | Sofia Costa     |            0 |
| Lisbon and Porto   | Tomás Ferreira  |            0 |
+--------------------+-----------------+--------------+
```

У двох людей немає пошти, і MySQL прийняв обох. Тепер обмеження захищають дані. Другу людину з тією самою поштою буде відхилено:

```sql
INSERT INTO companions (name, email) VALUES ('Anna K.', 'anna@example.com');
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1062 (23000): Duplicate entry 'anna@example.com' for key 'companions.uq_companions_email'
```

І видалення супутника, у якого ще є поїздки, відхиляється. Так працює правило `RESTRICT`:

```sql
DELETE FROM companions WHERE id = 1;
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1451 (23000): Cannot delete or update a parent row: a foreign key constraint fails (`travel_journal`.`trip_companions`, CONSTRAINT `fk_trip_companions_companion` FOREIGN KEY (`companion_id`) REFERENCES `companions` (`id`) ON DELETE RESTRICT)
```

Ось результат у вигляді текстової діаграми. Кожна стрілка починається в таблиці із зовнішнім ключем і вказує на таблицю, на яку він посилається:

```text
cities ----------> countries
trips -----------> countries
trip_cities -----> trips
trip_cities -----> cities
expenses --------> trips
expenses --------> companions   (paid_by, can be NULL)
trip_companions -> trips
trip_companions -> companions
```

Таблиці, від яких ніщо не вказує далі, — це «батьки», які ти створюєш першими: `countries` і `companions`. `trip_cities` і `trip_companions` — це дві проміжні таблиці: одна для зв'язку N:M між поїздками й містами, а друга — між поїздками й супутниками.

:::note
MySQL сам створив індекс на `trip_companions.companion_id` для зовнішнього ключа (урок 3.08), тому «усі поїздки супутника» працює швидко. Первинний ключ `(trip_id, companion_id)` уже обслуговує «усіх супутників поїздки».
:::

### Правила іменування

Дизайн легше читати, коли назви підпорядковуються правилам. Ось ті, що використовує цей курс:

- Таблиці — іменники у **множині** в `snake_case`: `trips`, `expenses`. Проміжна таблиця названа за двома речами: `trip_companions`.
- Кожна таблиця має первинний ключ `id`, окрім проміжних таблиць, де ключ — це пара зовнішніх ключів.
- Зовнішній ключ — це `<таблиця в однині>_id`: `trip_id`, `country_id`. Коли роль неочевидна, назва її вказує: `paid_by`.
- Булеві значення починаються з `is_` або `has_`: `is_favorite`. Дати закінчуються на `_on` або `_date`, а моменти часу — на `_at`: `spent_on`, `created_at`.
- Обмеження мають префікс: `pk_`, `uq_` для унікальних, `fk_` для зовнішніх ключів, `chk_` для перевірок, потім таблиця і стовпець: `fk_expenses_paid_by`. Тоді повідомлення про помилку одразу каже, яке правило порушено.

Використовуй стовпець лише для **одного** значення. Стовпець, що в одних рядках містить ціну, а в інших знижку, заплутає всіх, і база даних цього не перевірить.

## 🛠 Спробуй сам

Почни з підготовки цього уроку (`setup-3-10.sql`). Вправи 2 і 4 продовжують попередні вправи.

1. Встав витрату для поїздки `3`: категорія `food`, опис `Taxi`, сума `35.00`, дата `2024-07-27`. Потім виконай перевірочний запит з уроку, який виводить поїздки, де `cost` відрізняється від суми їхніх витрат.
   Очікуваний результат: один рядок: `3`, `2480.00`, `2515.00`.
2. Виправ поїздку `3`, щоб `cost` знову дорівнював сумі її витрат, і виконай перевірочний запит ще раз.
   Очікуваний результат: порожній результат (`Empty set`).
3. Спроєктуй теги для поїздок. Створи таблицю `tags` (`id` та `name` до 30 символів, обов'язкове й унікальне) і проміжну таблицю `trip_tags` (`trip_id` і `tag_id` з первинним ключем на парі). Видалена поїздка або видалений тег мають прибирати свої зв'язки. Встав теги `beach` і `food`, зв'яжи обидва з поїздкою `1` і виведи назви тегів поїздки `1`, відсортовані за назвою.
   Очікуваний результат: два рядки: `beach` і `food`.
4. Спробуй зв'язати поїздку `1` з тегом, у якого `id` дорівнює 99, а потім зв'яжи поїздку `1` з тегом `1` удруге.
   Очікуваний результат: перша інструкція завершується помилкою, що починається з `ERROR 1452 (23000)`. Друга завершується помилкою `ERROR 1062 (23000): Duplicate entry '1-1' for key 'trip_tags.PRIMARY'`.

:::solution
```sql
-- 1.
INSERT INTO expenses (trip_id, category, description, amount, spent_on)
VALUES (3, 'food', 'Taxi', 35.00, '2024-07-27');

SELECT t.id, t.cost, SUM(e.amount) AS expenses_total
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
GROUP BY t.id, t.cost
HAVING t.cost <> SUM(e.amount)
ORDER BY t.id;

-- 2.
UPDATE trips
SET cost = (SELECT SUM(amount) FROM expenses WHERE trip_id = trips.id)
WHERE id = 3;

SELECT t.id, t.cost, SUM(e.amount) AS expenses_total
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
GROUP BY t.id, t.cost
HAVING t.cost <> SUM(e.amount)
ORDER BY t.id;

-- 3.
CREATE TABLE tags (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(30) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_tags_name UNIQUE (name)
);

CREATE TABLE trip_tags (
  trip_id INT NOT NULL,
  tag_id INT NOT NULL,
  PRIMARY KEY (trip_id, tag_id),
  CONSTRAINT fk_trip_tags_trip
    FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE CASCADE,
  CONSTRAINT fk_trip_tags_tag
    FOREIGN KEY (tag_id) REFERENCES tags (id) ON DELETE CASCADE
);

INSERT INTO tags (name) VALUES ('beach'), ('food');
INSERT INTO trip_tags (trip_id, tag_id) VALUES (1, 1), (1, 2);

SELECT g.name
FROM trip_tags AS tt
JOIN tags AS g ON g.id = tt.tag_id
WHERE tt.trip_id = 1
ORDER BY g.name;

-- 4.
INSERT INTO trip_tags (trip_id, tag_id) VALUES (1, 99);
INSERT INTO trip_tags (trip_id, tag_id) VALUES (1, 1);
```
:::

## 🧾 Підсумок

- Таблиця, що зберігає факти про кілька речей і повторює дані, спричиняє аномалії оновлення, вставлення й видалення.
- Нормалізація розділяє таблицю так, щоб кожен факт зберігався один раз: 1NF (одне значення в клітинці, без груп, що повторюються, тож повтори стають рядками), 2NF (кожен стовпець залежить від усього ключа), 3NF (жоден стовпець не залежить від іншого неключового стовпця).
- Схема з уроку 3.06 у 3NF: countries, cities, trips, expenses і проміжна таблиця зберігають по одному виду речей.
- Денормалізація копіює дані навмисно, як це робить `trips.cost`. Копія, що має йти за джерелом, коштує роботи з її узгодження (транзакція), інакше вона розходиться; знімок, такий як `expenses.amount`, — це інший факт, і він правильний.
- Проєктуй функцію кроками: сутності й атрибути, зв'язки (1:N, N:M), ключі, типи та правила `NULL`, обмеження й зовнішні ключі з обраним `ON DELETE`, назви.
- Дотримуйся правил іменування, щоб таблиці, ключі та обмеження читалися одразу.

## ⚠️ Типові помилки

**Зберігання списку в одному стовпці.**

```sql
CREATE TABLE trip_labels (
  trip_id INT NOT NULL,
  labels VARCHAR(200) NOT NULL
);

INSERT INTO trip_labels VALUES (1, 'beach,food');
```

Таблиця це приймає, але знайти поїздки з міткою `food` без `LIKE '%food%'` не вийде, а цей шаблон також збігається з `seafood`, і ти не можеш вимагати, щоб мітка існувала. Використовуй таблицю `labels` і проміжну таблицю з одним рядком для кожної пари, як `tags` у вправі 3.

**Пронумеровані стовпці: `expense1`, `expense2`, `expense3`.** Кожен новий елемент вимагає зміни схеми, більшість клітинок дорівнює `NULL`, а для сум потрібні всі стовпці. Використовуй дочірню таблицю з одним рядком на елемент.

**Копіювання значення й забуття про нього.** Збережена сума, скопійована назва або `country_name` поруч із `country_id` розійдуться. Перш ніж додавати копію, вирішуй, як її узгоджувати, або обчислюй значення запитом.

**Нормалізація до кінця за будь-яку ціну.** Таблиця для кожного окремого значення, наприклад таблиця `currencies` для значення, що ніколи не змінюється й ніколи не запитується окремо, додає з'єднання, а безпеки не додає. Розділяй, коли факт повторюється або змінюється сам по собі, а не лише тому, що можеш.

**`ON DELETE CASCADE` скрізь.** `CASCADE` доречний для даних, що є лише частиною свого батька, як-от витрати та зв'язки. Для даних із власним значенням, як-от людина чи місто, видалення рядка не повинно тихо видаляти інші. Обирай `RESTRICT` або `SET NULL`, коли дочірній рядок може жити без батьківського.

## ❓ Вікторина

```quiz
- question: "Таблиця зберігає назву країни в кожному рядку поїздки. Ти перейменовуєш країну лише в одному рядку. Що це за проблема?"
  options: ["Аномалія вставлення", "Аномалія оновлення", "Аномалія видалення", "Порушення первинного ключа"]
  answer: 1
  explanation: "Той самий факт зберігається в багатьох рядках, тому зміна в одному рядку залишає в інших старе значення. Це аномалія оновлення."
- question: "Таблиця має ключ `(order_id, product_id)` і стовпець `product_name`, який залежить лише від `product_id`. Яку нормальну форму вона порушує?"
  options: ["1NF", "2NF", "3NF", "Жодну: з таблицею все гаразд"]
  answer: 1
  explanation: "Стовпець залежить лише від частини складеного ключа. Це часткова залежність, яку друга нормальна форма забороняє."
- question: "У `trips` стовпець `country_name` залежить від `country_code`, а `country_code` залежить від `id`. Як це називається і як це виправити?"
  options: ["Часткова залежність: використати складений ключ", "Група, що повторюється: додати `country_name2`", "Транзитивна залежність: перенести країну в окрему таблицю", "Знімок: залишити як є"]
  answer: 2
  explanation: "Неключовий стовпець залежить від іншого неключового стовпця, що 3NF забороняє. Обидва стовпці переходять у таблицю з ключем-кодом."
- question: "`expenses.amount` зберігає ціну, яку заплачено, навіть якщо ціна готелю потім зміниться. Чому ця копія правильна?"
  options: ["Тому що стовпці `DECIMAL` ніколи не змінюються", "Тому що зовнішній ключ оновлює її автоматично", "Тому що 3NF дозволяє одну копію для кожної таблиці", "Тому що вона фіксує, скільки було заплачено в той момент"]
  answer: 3
  explanation: "Знімок — це інший факт, ніж поточна ціна. Він не повинен слідувати за оригіналом, тож це не дублікат, який треба узгоджувати."
- question: "Ти додаєш проміжну таблицю `trip_companions`. Що має робити `ON DELETE` для `companion_id` і чому?"
  options: ["`RESTRICT`, щоб людину з поїздками не видалили непомітно", "`CASCADE`, щоб поїздки зникали разом із людиною", "`SET NULL`, бо стовпець є первинним ключем", "Нічого: у проміжній таблиці немає `ON DELETE`"]
  answer: 0
  explanation: "Видалення людини, яка брала участь у поїздках, змінило б історію цих поїздок. `RESTRICT` змушує код спершу ухвалити рішення."
```
