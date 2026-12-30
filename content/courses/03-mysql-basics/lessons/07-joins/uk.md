---
title: З'єднання (JOIN)
summary: Читай пов'язані таблиці одним запитом через INNER JOIN і LEFT JOIN, з'єднуй кілька таблиць, групуй, уникай розмноження рядків і використовуй підзапити.
---

## 🎯 Мета

В уроці 3.06 щоденник подорожей розділено на таблиці, і щоб прочитати пов'язані дані, потрібно було два кроки: знайти id, а потім використати його в другому запиті. **З'єднання (join)** робить це одним запитом, і саме заради нього існують реляційні бази даних.

У цьому уроці ти навчишся:

- поєднувати рядки двох чи більше таблиць за допомогою `INNER JOIN ... ON`, використовуючи псевдоніми таблиць
- зберігати рядки без відповідності за допомогою `LEFT JOIN` і знаходити їх через `IS NULL`
- вирішувати, де має бути умова: в `ON` чи в `WHERE`
- підбивати підсумки для з'єднаних рядків за допомогою `GROUP BY` і уникати пастки розмноження рядків
- використовувати `IN`, `EXISTS` і `NOT EXISTS` з підзапитом та обирати між з'єднанням і підзапитом

## 📖 Пояснення

### Підготовка

Запусти контейнер, якщо він не працює (`docker start journey-mysql`). Збережи цей файл як `setup-3-07.sql`. Це та сама підготовка, що й в уроці 3.06: вона заново створює п'ять таблиць щоденника подорожей і заповнює їх тими самими рядками.

```sql
-- file: setup-3-07.sql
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

Запусти файл і відкрий клієнт, як в уроці 3.06:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-07.sql
docker exec -it journey-mysql mysql -u root -p travel_journal
```

### Навіщо потрібні з'єднання

Подивись на перші три рядки таблиці `expenses`:

```sql
SELECT id, trip_id, category, amount
FROM expenses
WHERE id <= 3
ORDER BY id;
```

Результат:

```text
+----+---------+-----------+--------+
| id | trip_id | category  | amount |
+----+---------+-----------+--------+
|  1 |       1 | transport | 180.00 |
|  2 |       1 | lodging   | 300.00 |
|  3 |       1 | food      | 120.00 |
+----+---------+-----------+--------+
```

Стовпець `trip_id` каже, що ці витрати належать поїздці `1`, але читати число не зручно. Тобі потрібна **назва** поїздки, а вона зберігається в таблиці `trips`. В уроці 3.06 id спочатку шукали, а потім запитували другу таблицю. **З'єднання** питає обидві таблиці одразу: MySQL складає разом рядки, які належать одне одному, а ти обираєш стовпці з будь-якої таблиці.

### INNER JOIN: рядки, що збігаються

Ось запит, який показує витрати перших двох поїздок разом із назвою поїздки:

```sql
SELECT trips.title, expenses.category, expenses.amount
FROM trips
INNER JOIN expenses ON expenses.trip_id = trips.id
WHERE trips.id IN (1, 2)
ORDER BY expenses.id;
```

Результат:

```text
+--------------------+------------+--------+
| title              | category   | amount |
+--------------------+------------+--------+
| Lisbon in March    | transport  | 180.00 |
| Lisbon in March    | lodging    | 300.00 |
| Lisbon in March    | food       | 120.00 |
| Lisbon in March    | activities |  40.00 |
| Kraków city break  | transport  |  90.50 |
| Kraków city break  | lodging    | 150.00 |
| Kraków city break  | food       |  70.00 |
+--------------------+------------+--------+
```

Прочитай його як речення: візьми рядки `trips` і з'єднай з ними рядки `expenses` **за умови (on)**, що `expenses.trip_id` дорівнює `trips.id`. Частина після `ON` називається **умовою з'єднання**. Майже завжди це «зовнішній ключ дорівнює первинному ключу, на який він вказує».

Що робить MySQL? Уяви, що він будує один широкий рядок для кожної пари рядків (по одному з кожної таблиці), для яких умова істинна. Для поїздок `1` і `2` широкі рядки виглядають так (насправді робота виконується розумніше, але результат той самий):

```text
trips.id  trips.title        expenses.id  expenses.trip_id  expenses.category
1         Lisbon in March    1            1                 transport
1         Lisbon in March    2            1                 lodging
1         Lisbon in March    3            1                 food
1         Lisbon in March    4            1                 activities
2         Kraków city break  5            2                 transport
2         Kraków city break  6            2                 lodging
2         Kraków city break  7            2                 food
```

Поїздка `1` з'являється чотири рази, по одному разу для кожної з її чотирьох витрат. Це найважливіше, що треба зрозуміти про з'єднання: **з'єднання повторює рядок сторони «один» для кожного рядка сторони «багато», що йому відповідає**. Далі `SELECT` вибирає потрібні стовпці, а `WHERE` і `ORDER BY` працюють із цими широкими рядками, як завжди.

Слово `INNER` необов'язкове: сам по собі `JOIN` означає `INNER JOIN`, і більшість людей пишуть саме `JOIN`. Внутрішнє з'єднання (inner join) залишає лише пари, що збігаються. Поїздка без витрат не має пари, тому її **немає** в результаті. (У поїздки до Кіото ще немає витрат, тому її й немає у виводі вище. Наступні розділи повертаються до цього.)

### Псевдоніми таблиць

Писати `expenses.trip_id = trips.id` довго. Як і стовпець, таблиця може мати **псевдонім (alias)**, коротку назву, яку ти даєш після назви таблиці, з `AS` або без нього. Коли псевдонім задано, використовуй його в усьому запиті:

```sql
SELECT t.title, e.description, e.amount
FROM expenses AS e
JOIN trips AS t ON t.id = e.trip_id
WHERE e.amount >= 500
ORDER BY e.amount DESC, e.id;
```

Результат:

```text
+--------------------+----------------------+---------+
| title              | description          | amount  |
+--------------------+----------------------+---------+
| Tokyo and Osaka    | Return flight        | 1400.00 |
| São Paulo and Rio  | Return flight        | 1200.00 |
| Tokyo and Osaka    | Hotels               | 1100.00 |
| Cape Town          | Return flight        |  980.00 |
| São Paulo and Rio  | Hotel and hostel     |  900.00 |
| Cape Town          | Guesthouse, 9 nights |  760.00 |
| Reykjavik getaway  | Flight               |  520.40 |
+--------------------+----------------------+---------+
```

Псевдоніми `e` і `t` це перші літери таблиць. Роби їх короткими, але зрозумілими. Не має значення, яку таблицю написати першою: результат має ті самі рядки, а запис `FROM expenses ... JOIN trips` тут читається природно, бо ми починаємо з витрат і шукаємо їхню поїздку.

### Повні імена стовпців

Коли в обох таблиць є стовпець з однаковою назвою, MySQL не може знати, який саме ти маєш на увазі. У `trips` і `trip_cities` є стовпець `nights`:

```sql
SELECT title, nights
FROM trips AS t
JOIN trip_cities AS tc ON tc.trip_id = t.id;
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1052 (23000): Column 'nights' in field list is ambiguous
```

Помилка `1052` означає, що назва стовпця **неоднозначна (ambiguous)**. Виправлення: **уточнити (qualify)** назву, тобто написати перед стовпцем таблицю (або її псевдонім) і крапку. `t.nights` це тривалість усієї поїздки, а `tc.nights` це час в одному місті. Уточнюй кожен стовпець у запиті із з'єднанням, навіть якщо назва унікальна. Так запит легше читати, і він продовжить працювати, якщо хтось пізніше додасть стовпець з такою самою назвою в іншу таблицю.

### З'єднання трьох чи чотирьох таблиць

Можна додавати більше рядків `JOIN`. Кожен з них приєднує нову таблицю до таблиці, яка вже є в запиті. Щоб знайти **міста** поїздки та **країну** кожного міста, іди за ключами від поїздки до проміжної таблиці, до міста, до країни:

```sql
SELECT t.title, c.name AS city, co.name AS country, tc.nights
FROM trips AS t
JOIN trip_cities AS tc ON tc.trip_id = t.id
JOIN cities AS c ON c.id = tc.city_id
JOIN countries AS co ON co.id = c.country_id
WHERE t.id IN (3, 4, 5)
ORDER BY t.id, tc.nights DESC, c.name;
```

Результат:

```text
+--------------------+----------------+----------+--------+
| title              | city           | country  | nights |
+--------------------+----------------+----------+--------+
| São Paulo and Rio  | São Paulo      | Brazil   |      6 |
| São Paulo and Rio  | Rio de Janeiro | Brazil   |      4 |
| Lisbon and Porto   | Lisbon         | Portugal |      2 |
| Lisbon and Porto   | Porto          | Portugal |      2 |
| Tokyo and Osaka    | Tokyo          | Japan    |      8 |
| Tokyo and Osaka    | Osaka          | Japan    |      4 |
+--------------------+----------------+----------+--------+
```

Шлях такий: `trips` → `trip_cities` → `cities` → `countries`. Кожен `ON` це «зовнішній ключ = первинний ключ»: `tc.trip_id = t.id`, `tc.city_id = c.id`, `c.country_id = co.id`. Поїздка з двома містами дає два рядки, а `trip_cities` зв'язує дві сторони зв'язку багато-до-багатьох (many-to-many) з уроку 3.06. Зверни увагу на псевдоніми для двох стовпців `name` (`AS city`, `AS country`): без них у результаті було б два стовпці з назвою `name`.

:::tip
Будуй довге з'єднання по одній таблиці. Напиши перші дві таблиці й запусти запит, додай наступний `JOIN` і запусти знову. Коли результат виглядає неправильно, ти знаєш, який `ON` є причиною.
:::

### LEFT JOIN: зберегти рядки без відповідності

Внутрішнє з'єднання відкидає рядки без відповідності. Іноді саме цю інформацію й треба зберегти: поїздка без витрат усе одно поїздка. **`LEFT JOIN`** зберігає **кожен рядок лівої таблиці** (тієї, що стоїть перед словом `JOIN`). Коли справа немає відповідного рядка, MySQL усе одно повертає один рядок і заповнює стовпці правої таблиці значеннями `NULL`:

```sql
SELECT t.id, t.title, e.category, e.amount
FROM trips AS t
LEFT JOIN expenses AS e ON e.trip_id = t.id
WHERE t.id IN (8, 9)
ORDER BY t.id, e.id;
```

Результат:

```text
+----+---------------------+-----------+--------+
| id | title               | category  | amount |
+----+---------------------+-----------+--------+
|  8 | Berlin long weekend | transport |  95.00 |
|  8 | Berlin long weekend | lodging   | 210.00 |
|  8 | Berlin long weekend | food      |  90.00 |
|  9 | Kyoto in June       | NULL      |   NULL |
+----+---------------------+-----------+--------+
```

Поїздка до Берліна має три витрати, тож з'являється тричі. Поїздка до Кіото не має жодної, тому з'являється один раз, з `NULL` у `category` і `amount`. З `INNER JOIN` рядка Кіото не було б.

Це дає шаблон для запитання, яке ставлять часто: **які рядки не мають відповідності?** Які поїздки не мають витрат? Зроби `LEFT JOIN` і залиш рядки, де права сторона дорівнює `NULL`:

```sql
SELECT t.id, t.title
FROM trips AS t
LEFT JOIN expenses AS e ON e.trip_id = t.id
WHERE e.id IS NULL;
```

Результат:

```text
+----+---------------+
| id | title         |
+----+---------------+
|  9 | Kyoto in June |
+----+---------------+
```

Перевіряй стовпець, який у справжньому рядку **ніколи** не буває `NULL`, наприклад первинний ключ `e.id`. Тоді `NULL` може означати лише «відповідного рядка немає». (Згадай з уроку 3.04, що `NULL` перевіряють через `IS NULL`, а ніколи не через `= NULL`.) Той самий шаблон знаходить країни, які ще не відвідані:

```sql
SELECT co.name
FROM countries AS co
LEFT JOIN trips AS t ON t.country_id = co.id
WHERE t.id IS NULL;
```

Результат:

```text
+--------+
| name   |
+--------+
| Norway |
+--------+
```

### ON чи WHERE?

Для `INNER JOIN` умова дає однаковий результат в `ON` і в `WHERE`. Із `LEFT JOIN` це **не так**. Причина в порядку роботи: `ON` вирішує, **які рядки збігаються**, а рядки лівої таблиці без відповідності додаються після цього. `WHERE` фільтрує підсумкові рядки, зокрема й ті, що містять `NULL`.

Припустімо, тобі потрібна кожна поїздка з її витратою на **їжу**, якщо вона є. Постав умову в `ON`:

```sql
SELECT t.id, t.title, e.amount
FROM trips AS t
LEFT JOIN expenses AS e
  ON e.trip_id = t.id AND e.category = 'food'
WHERE t.id IN (6, 7, 9)
ORDER BY t.id;
```

Результат:

```text
+----+-------------------+--------+
| id | title             | amount |
+----+-------------------+--------+
|  6 | Kraków in winter  |  40.00 |
|  7 | Reykjavik getaway |   NULL |
|  9 | Kyoto in June     |   NULL |
+----+-------------------+--------+
```

Усі три поїздки на місці. Поїздки `7` і `9` не мають витрати на їжу, тому їхній `amount` дорівнює `NULL`. Тепер перенеси ту саму умову в `WHERE`:

```sql
SELECT t.id, t.title, e.amount
FROM trips AS t
LEFT JOIN expenses AS e ON e.trip_id = t.id
WHERE t.id IN (6, 7, 9) AND e.category = 'food'
ORDER BY t.id;
```

Результат:

```text
+----+-------------------+--------+
| id | title             | amount |
+----+-------------------+--------+
|  6 | Kraków in winter  |  40.00 |
+----+-------------------+--------+
```

Залишилася лише одна поїздка. Рядки без відповідності мають `NULL` в `e.category`, а `NULL = 'food'` не є істинним, тому `WHERE` їх прибирає. `LEFT JOIN` випадково перетворився на `INNER JOIN`.

Правило: умова щодо **правої** таблиці `LEFT JOIN` іде в `ON`, якщо ти хочеш зберегти рядки лівої таблиці без відповідності. Умова щодо лівої таблиці (`t.id IN (6, 7, 9)`) іде в `WHERE`.

### Інші з'єднання

- **`RIGHT JOIN`** це `LEFT JOIN`, побачений з іншого боку: він зберігає кожен рядок правої таблиці. Можна завжди поміняти таблиці місцями й використати `LEFT JOIN`, тому більшість людей користуються лише `LEFT JOIN`, і цей курс теж.
- **`CROSS JOIN`** не має `ON`: він поєднує **кожен** рядок із **кожним** рядком. `trips CROSS JOIN countries` дає 10 × 8 = 80 рядків. Це рідко те, що тобі потрібно. З'єднання із забутою або неправильною умовою `ON` поводиться як cross join і повертає надто багато рядків.
- У MySQL **немає `FULL OUTER JOIN`** (усі рядки обох сторін). Якщо він потрібен, поєднай `LEFT JOIN` і `RIGHT JOIN` через `UNION`, який склеює результати двох запитів.
- Таблицю можна з'єднати **саму із собою**, з двома різними псевдонімами: `FROM cities AS a JOIN cities AS b ON a.country_id = b.country_id AND a.id < b.id` показує пари міст в одній країні. Це називається **самоз'єднання (self join)**.

### З'єднання з GROUP BY

З'єднання будує рядки, а `GROUP BY` з уроку 3.05 підсумовує їх, тож разом вони відповідають на більшість запитань «скільки». Скільки витрат має кожна поїздка і скільки вони коштували?

```sql
SELECT t.id, t.title,
       COUNT(e.id) AS expenses,
       SUM(e.amount) AS total
FROM trips AS t
LEFT JOIN expenses AS e ON e.trip_id = t.id
GROUP BY t.id, t.title
ORDER BY t.id;
```

Результат:

```text
+----+---------------------+----------+---------+
| id | title               | expenses | total   |
+----+---------------------+----------+---------+
|  1 | Lisbon in March     |        4 |  640.00 |
|  2 | Kraków city break   |        3 |  310.50 |
|  3 | São Paulo and Rio   |        4 | 2480.00 |
|  4 | Lisbon and Porto    |        3 |  520.75 |
|  5 | Tokyo and Osaka     |        4 | 3150.00 |
|  6 | Kraków in winter    |        3 |  180.00 |
|  7 | Reykjavik getaway   |        3 | 1290.40 |
|  8 | Berlin long weekend |        3 |  395.00 |
|  9 | Kyoto in June       |        0 |    NULL |
| 10 | Cape Town           |        4 | 2210.00 |
+----+---------------------+----------+---------+
```

Дві деталі. `LEFT JOIN` зберігає поїздку до Кіото з `0` витрат і підсумком `NULL`. І ми використовуємо `COUNT(e.id)`, а не `COUNT(*)`: `COUNT(*)` рахує рядки, а в поїздки до Кіото є один рядок (з `NULL`), тож він показав би `1`. `COUNT(column)` не рахує `NULL`, тому показує `0`.

Підсумок за **країнами** потребує довшого шляху: країна, поїздки, витрати.

```sql
SELECT co.name AS country,
       COUNT(*) AS expenses,
       SUM(e.amount) AS spent
FROM countries AS co
JOIN trips AS t ON t.country_id = co.id
JOIN expenses AS e ON e.trip_id = t.id
GROUP BY co.id, co.name
ORDER BY spent DESC;
```

Результат:

```text
+--------------+----------+---------+
| country      | expenses | spent   |
+--------------+----------+---------+
| Japan        |        4 | 3150.00 |
| Brazil       |        4 | 2480.00 |
| South Africa |        4 | 2210.00 |
| Iceland      |        3 | 1290.40 |
| Portugal     |        7 | 1160.75 |
| Poland       |        6 |  490.50 |
| Germany      |        3 |  395.00 |
+--------------+----------+---------+
```

Норвегії та поїздки до Кіото тут немає, бо внутрішні з'єднання відкидають країни без поїздок і поїздки без витрат. Підсумок за **категоріями** лише для поїздок, що почалися у 2025 році, фільтрує за однією таблицею, а групує за стовпцем іншої:

```sql
SELECT e.category, SUM(e.amount) AS total
FROM expenses AS e
JOIN trips AS t ON t.id = e.trip_id
WHERE t.start_date >= '2025-01-01'
GROUP BY e.category
ORDER BY total DESC;
```

Результат:

```text
+------------+---------+
| category   | total   |
+------------+---------+
| transport  | 1655.40 |
| lodging    | 1530.00 |
| activities |  490.00 |
| food       |  400.00 |
+------------+---------+
```

### Пастка розмноження рядків

Пам'ятай: з'єднання повторює рядки. Це нешкідливо, доки ти не з'єднуєш **дві сторони «багато»** з одним рядком. Припустімо, тобі потрібні для кожної поїздки сума її витрат і кількість її міст. Таблиці `expenses` і `trip_cities` обидві належать поїздці, тож ти з'єднуєш обидві:

```sql
SELECT t.title,
       SUM(e.amount) AS total,
       COUNT(tc.city_id) AS cities
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
JOIN trip_cities AS tc ON tc.trip_id = t.id
WHERE t.id IN (1, 3)
GROUP BY t.id, t.title
ORDER BY t.id;
```

Результат:

```text
+--------------------+---------+--------+
| title              | total   | cities |
+--------------------+---------+--------+
| Lisbon in March    |  640.00 |      4 |
| São Paulo and Rio  | 4960.00 |      8 |
+--------------------+---------+--------+
```

Обидва рядки неправильні. У Lisbon in March чотири витрати й одне місто, але `cities` показує `4`. Сума правильна лише випадково: єдине місто повторює кожну витрату один раз. У São Paulo and Rio два міста, і справжня сума витрат дорівнює `2480.00`, а не `4960.00`. Міст там 2, а не 8. Немає ні помилки, ні попередження, лише хибні числа.

Причина в картинці широких рядків. Для поїздки `3` з'єднання будує один рядок для кожної **пари** з витрати та міста: 4 витрати × 2 міста = 8 рядків. Тепер кожна витрата повторюється двічі, а кожне місто чотири рази, і `SUM` та `COUNT` враховують кожен повтор.

Виправлення: **спочатку агрегувати**, а потім з'єднувати результати. Кожен агрегатний запит має один рядок на поїздку, тож розмножувати нічого:

```sql
SELECT t.title, x.total, y.cities
FROM trips AS t
JOIN (SELECT trip_id, SUM(amount) AS total
      FROM expenses
      GROUP BY trip_id) AS x ON x.trip_id = t.id
JOIN (SELECT trip_id, COUNT(*) AS cities
      FROM trip_cities
      GROUP BY trip_id) AS y ON y.trip_id = t.id
WHERE t.id IN (1, 3)
ORDER BY t.id;
```

Результат:

```text
+--------------------+---------+--------+
| title              | total   | cities |
+--------------------+---------+--------+
| Lisbon in March    |  640.00 |      1 |
| São Paulo and Rio  | 2480.00 |      2 |
+--------------------+---------+--------+
```

Підзапит у виразі `FROM` називається **похідною таблицею (derived table)**: MySQL виконує його першим і трактує його результат як таблицю. Вона мусить мати псевдонім (тут `x` і `y`). Найпростіше виправлення з усіх: виконати два окремі запити й дати програмі скласти числа разом.

:::warning
Коли сума завелика і ти маєш більше ніж один `JOIN` до таблиць «багато», спершу перевір пастку розмноження рядків. Швидка перевірка: порівняти із сумою запиту з одним з'єднанням. `COUNT(DISTINCT ...)` виправляє кількість, але ніколи не виправляє `SUM`.
:::

### Підзапити між таблицями

Підзапит може читати й іншу таблицю. Перша форма це `IN (SELECT ...)`: підзапит повертає список значень, а умова істинна, коли значення є в списку. В яких поїздках була витрата `activities`?

```sql
SELECT id, title
FROM trips
WHERE id IN (SELECT trip_id
             FROM expenses
             WHERE category = 'activities')
ORDER BY id;
```

Результат:

```text
+----+--------------------+
| id | title              |
+----+--------------------+
|  1 | Lisbon in March    |
|  3 | São Paulo and Rio  |
|  5 | Tokyo and Osaka    |
|  7 | Reykjavik getaway  |
| 10 | Cape Town          |
+----+--------------------+
```

Друга форма це `EXISTS`. Його підзапит зазвичай посилається на стовпець **зовнішнього** запиту (тут `t.id`), тому виконується для кожного рядка зовнішнього запиту, а `EXISTS` істинний, коли підзапит повертає хоча б один рядок. Що саме він вибирає, не має значення, тому звично писати `SELECT 1`. `NOT EXISTS` істинний, коли не повертається жодного. Це знову знаходить поїздки без витрат, але без з'єднання:

```sql
SELECT t.id, t.title
FROM trips AS t
WHERE NOT EXISTS (SELECT 1
                  FROM expenses AS e
                  WHERE e.trip_id = t.id);
```

Результат:

```text
+----+---------------+
| id | title         |
+----+---------------+
|  9 | Kyoto in June |
+----+---------------+
```

:::warning
Остерігайся `NOT IN`. Якщо підзапит повертає хоча б один `NULL`, то `x NOT IN (...)` ніколи не буває істинним, і запит не повертає жодного рядка, без помилки. Тут `expenses.trip_id` не може бути `NULL`, але загалом віддавай перевагу `NOT EXISTS`, у якого немає такого сюрпризу.
:::

**З'єднання чи підзапит?** Використовуй з'єднання, коли тобі потрібні стовпці іншої таблиці в результаті. Використовуй `IN` або `EXISTS`, коли інша таблиця лише вирішує, **чи** потрапляє рядок у результат, бо підзапит ніколи не повторює рядки. В яких поїздках була витрата від 500 і більше? Із з'єднанням поїздка з'являється один раз для кожної великої витрати:

```sql
SELECT t.title
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
WHERE e.amount >= 500
ORDER BY t.id, e.id;
```

Результат:

```text
+--------------------+
| title              |
+--------------------+
| São Paulo and Rio  |
| São Paulo and Rio  |
| Tokyo and Osaka    |
| Tokyo and Osaka    |
| Reykjavik getaway  |
| Cape Town          |
| Cape Town          |
+--------------------+
```

Можна додати `DISTINCT`, але `EXISTS` говорить те, що ти маєш на увазі, «поїздки, для яких існує така витрата», і кожна поїздка з'являється один раз:

```sql
SELECT t.title
FROM trips AS t
WHERE EXISTS (SELECT 1
              FROM expenses AS e
              WHERE e.trip_id = t.id AND e.amount >= 500)
ORDER BY t.id;
```

Результат:

```text
+--------------------+
| title              |
+--------------------+
| São Paulo and Rio  |
| Tokyo and Osaka    |
| Reykjavik getaway  |
| Cape Town          |
+--------------------+
```

### Збираємо все разом

Звіт для щоденника: для кожної поїздки країна, сума її витрат і вартість, збережена в `trips.cost`. Спочатку витрати агрегуються в похідній таблиці, а `LEFT JOIN` зберігає поїздку без витрат:

```sql
SELECT t.title,
       co.name AS country,
       t.cost,
       x.spent
FROM trips AS t
JOIN countries AS co ON co.id = t.country_id
LEFT JOIN (SELECT trip_id, SUM(amount) AS spent
           FROM expenses
           GROUP BY trip_id) AS x ON x.trip_id = t.id
ORDER BY t.start_date;
```

Результат:

```text
+---------------------+--------------+---------+---------+
| title               | country      | cost    | spent   |
+---------------------+--------------+---------+---------+
| Lisbon in March     | Portugal     |  640.00 |  640.00 |
| Kraków city break   | Poland       |  310.50 |  310.50 |
| São Paulo and Rio   | Brazil       | 2480.00 | 2480.00 |
| Lisbon and Porto    | Portugal     |  520.75 |  520.75 |
| Tokyo and Osaka     | Japan        | 3150.00 | 3150.00 |
| Kraków in winter    | Poland       |  180.00 |  180.00 |
| Reykjavik getaway   | Iceland      | 1290.40 | 1290.40 |
| Berlin long weekend | Germany      |  395.00 |  395.00 |
| Kyoto in June       | Japan        |    NULL |    NULL |
| Cape Town           | South Africa | 2210.00 | 2210.00 |
+---------------------+--------------+---------+---------+
```

Для кожної поїздки з витратами `cost` і `spent` збігаються, а для Кіото обидва дорівнюють `NULL`. Зверни увагу на поєднання: внутрішнє з'єднання для країни (кожна поїздка її має) і ліве з'єднання для витрат (у поїздки може не бути жодної). Обирай тип з'єднання для кожного зв'язку (relationship) окремо.

## 🛠 Спробуй сам

Почни з підготовки цього уроку (`setup-3-07.sql`). Кожна вправа незалежна.

1. Виведи категорію та суму кожної витрати поїздки з назвою `Kraków city break` разом із назвою. Відсортуй за `id` витрати.
   Очікуваний результат: 3 рядки: `transport` `90.50`, `lodging` `150.00`, `food` `70.00`, кожен із назвою `Kraków city break`.
2. Виведи назву, місто та кількість ночей у кожному місті для кожної зупинки в Японії (країна **міста**). З'єднай `trips`, `trip_cities`, `cities` і `countries`. Відсортуй за `id` поїздки, потім за `nights` за спаданням.
   Очікуваний результат: 3 рядки: `Tokyo and Osaka` / `Tokyo` / `8`, `Tokyo and Osaka` / `Osaka` / `4`, `Kyoto in June` / `Kyoto` / `7`.
3. Виведи кожну країну з кількістю її поїздок, зокрема країни без поїздок. Відсортуй за кількістю поїздок за спаданням, потім за назвою.
   Очікуваний результат: 8 рядків. Japan, Poland і Portugal мають `2` поїздки, Norway має `0`.
4. Виведи назву поїздок `3` і `4` з кількістю їхніх міст і сумою їхніх витрат, не потрапляючи в пастку розмноження рядків.
   Очікуваний результат: 2 рядки: `São Paulo and Rio` із `2` містами та `2480.00`, `Lisbon and Porto` із `2` містами та `520.75`.
5. Виведи поїздки, які не мають витрати в категорії `food`, за допомогою `NOT EXISTS`. Відсортуй за `id`.
   Очікуваний результат: 2 рядки: `7` `Reykjavik getaway` і `9` `Kyoto in June`.

:::solution
```sql
-- 1.
SELECT t.title, e.category, e.amount
FROM trips AS t
JOIN expenses AS e ON e.trip_id = t.id
WHERE t.title = 'Kraków city break'
ORDER BY e.id;

-- 2.
SELECT t.title, c.name AS city, tc.nights
FROM trips AS t
JOIN trip_cities AS tc ON tc.trip_id = t.id
JOIN cities AS c ON c.id = tc.city_id
JOIN countries AS co ON co.id = c.country_id
WHERE co.name = 'Japan'
ORDER BY t.id, tc.nights DESC;

-- 3.
SELECT co.name AS country, COUNT(t.id) AS trips
FROM countries AS co
LEFT JOIN trips AS t ON t.country_id = co.id
GROUP BY co.id, co.name
ORDER BY trips DESC, co.name;

-- 4.
SELECT t.title, y.cities, x.total
FROM trips AS t
JOIN (SELECT trip_id, SUM(amount) AS total
      FROM expenses
      GROUP BY trip_id) AS x ON x.trip_id = t.id
JOIN (SELECT trip_id, COUNT(*) AS cities
      FROM trip_cities
      GROUP BY trip_id) AS y ON y.trip_id = t.id
WHERE t.id IN (3, 4)
ORDER BY t.id;

-- 5.
SELECT t.id, t.title
FROM trips AS t
WHERE NOT EXISTS (SELECT 1
                  FROM expenses AS e
                  WHERE e.trip_id = t.id AND e.category = 'food')
ORDER BY t.id;
```
:::

## 🧾 Підсумок

- З'єднання поєднує рядки двох таблиць за умовою, `JOIN ... ON child.fk = parent.id`. Воно повторює рядок сторони «один» для кожного рядка сторони «багато», що йому відповідає.
- Давай таблицям короткі псевдоніми й уточнюй кожен стовпець. Неуточнена назва, яка є у двох таблицях, дає `ERROR 1052`.
- З'єднання можна ланцюжком, щоб іти за ключами: `trips` → `trip_cities` → `cities` → `countries`.
- `INNER JOIN` відкидає рядки без відповідності. `LEFT JOIN` зберігає кожен лівий рядок із `NULL` справа, а `WHERE right.id IS NULL` знаходить рядки без відповідності.
- У `LEFT JOIN` умова щодо правої таблиці йде в `ON`. У `WHERE` вона прибирає рядки з `NULL` і перетворює з'єднання на внутрішнє.
- З'єднання двох таблиць «багато» з одним рядком розмножує рядки й завищує `SUM` і `COUNT`. Спочатку агрегуй кожну сторону в похідній таблиці.
- `IN (SELECT ...)` і `EXISTS` перевіряють, чи існує рядок в іншій таблиці, не повторюючи рядки. Віддавай перевагу `NOT EXISTS` перед `NOT IN`.

## ⚠️ Типові помилки

**Забута умова з'єднання.** Без `ON` MySQL поєднує кожен рядок із кожним:

```sql
SELECT COUNT(*) AS rows_returned
FROM trips
CROSS JOIN expenses;
```

Результат:

```text
+---------------+
| rows_returned |
+---------------+
|           310 |
+---------------+
```

10 поїздок × 31 витрата дає 310 рядків, і дані безглузді. Звичайний `JOIN` без `ON` у MySQL робить те саме, так само як і `ON`, що не пов'язує таблиці. Якщо з'єднання повертає набагато більше рядків, ніж є в таблицях, перевір `ON`.

**Підрахунок через `COUNT(*)` після `LEFT JOIN`.** Поїздка без витрат отримує один рядок, тож її рахують як `1`. Використовуй `COUNT(e.id)`, стовпець правої таблиці, щоб рахувати лише справжні збіги.

**Умова щодо правої таблиці у `WHERE` після `LEFT JOIN`.** Рядки без відповідності мають `NULL`, і `WHERE` їх прибирає, тож запит повертає менше поїздок, ніж ти очікуєш. Постав умову в `ON`.

**Сума після з'єднання двох таблиць «багато».** Сума множиться, а MySQL не попереджає. Порівняй із простим запитом і агрегуй кожну таблицю у власній похідній таблиці.

**З'єднання за неправильними стовпцями.** Будь-які два стовпці відповідного типу можна порівняти, і MySQL це дозволяє. Тут `id` поїздки порівнюється з `id` витрати, і результат виглядає нормально, але поєднує непов'язані рядки:

```sql
SELECT t.title, e.description
FROM trips AS t
JOIN expenses AS e ON e.id = t.id
WHERE t.id <= 2
ORDER BY t.id;
```

Результат:

```text
+--------------------+-----------------+
| title              | description     |
+--------------------+-----------------+
| Lisbon in March    | Return flight   |
| Kraków city break  | Hotel, 5 nights |
+--------------------+-----------------+
```

Зовнішній ключ це `e.trip_id`. З'єднання майже завжди порівнює зовнішній ключ із первинним ключем, на який він вказує.

## ❓ Вікторина

```quiz
- question: "У поїздки немає витрат. Що робить із нею `INNER JOIN` з `expenses`?"
  options: ["Вона з'являється один раз, з `NULL` у стовпцях витрат", "Її немає в результаті", "MySQL повертає помилку 1052", "Вона з'являється із сумою `0`"]
  answer: 1
  explanation: "Внутрішнє з'єднання залишає лише пари, що збігаються. Поїздка без витрат не має пари, тож щоб її зберегти, використай `LEFT JOIN`."
- question: "Що повертає `LEFT JOIN expenses AS e ...` із `WHERE e.id IS NULL`?"
  options: ["Витрати, у яких сума дорівнює `NULL`", "Кожну поїздку, бо `IS NULL` завжди істинний", "Поїздки, усі витрати яких дорівнюють `NULL`", "Поїздки, які не мають відповідної витрати"]
  answer: 3
  explanation: "Первинний ключ `e.id` ніколи не дорівнює `NULL` у справжньому рядку. Він дорівнює `NULL` лише в рядку, який `LEFT JOIN` додає для поїздки без відповідності."
- question: "У `LEFT JOIN` є `WHERE e.category = 'food'`. Що буде з поїздкою без витрати на їжу?"
  options: ["Вона зникає з результату", "Вона залишається, з `NULL` в `category`", "MySQL повертає помилку", "Вона залишається із сумою `0`"]
  answer: 0
  explanation: "Рядок без відповідності має `NULL` в `e.category`, а `NULL = 'food'` не є істинним. `WHERE` прибирає рядок. Щоб його зберегти, постав умову в `ON`."
- question: "У поїздки 3 витрати й 2 міста. Ти з'єднуєш `expenses` і `trip_cities` з поїздкою. Скільки рядків будує з'єднання для цієї поїздки?"
  options: ["5", "3", "6", "2"]
  answer: 2
  explanation: "З'єднання будує один рядок для кожної пари з витрати та міста: 3 × 2 = 6. Тому `SUM` і `COUNT` виходять завеликими."
- question: "Тобі потрібні поїздки принаймні з однією витратою від 500 і більше, кожна поїздка один раз, без стовпців витрат. Що підходить найкраще?"
  options: ["`CROSS JOIN` з `expenses`", "`EXISTS` з підзапитом", "`INNER JOIN` і `SUM`", "`LEFT JOIN` без `WHERE`"]
  answer: 1
  explanation: "`EXISTS` лише питає, чи існує відповідна витрата, тому поїздка ніколи не повторюється. З'єднання повертає поїздку для кожної великої витрати."
```
