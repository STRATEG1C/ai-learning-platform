---
title: WHERE, ORDER BY і LIMIT
summary: Вибирай потрібні рядки за умовами, використовуй функції в запитах, сортуй результат і бери кілька рядків за раз за допомогою LIMIT і OFFSET.
---

## 🎯 Мета

Справжні таблиці (tables) великі, і програмі рідко потрібні всі рядки (rows). Їй потрібні поїздки цього року, п'ять найдорожчих або «сторінка 2» зі списку. В SQL це описують трьома виразами (clauses): `WHERE` вибирає рядки, `ORDER BY` сортує їх, а `LIMIT` обрізає результат запиту (result set).

У цьому уроці ти навчишся:

- фільтрувати рядки за допомогою порівнянь, `AND`, `OR`, `NOT`, `BETWEEN`, `IN` і `LIKE`
- передбачати, що робить умова з `NULL` і з текстом у верхньому та нижньому регістрі
- обчислювати за допомогою текстових, числових і дата-функцій
- сортувати за допомогою `ORDER BY` і брати частину результату за допомогою `LIMIT` і `OFFSET`

## 📖 Пояснення

### Підготовка

Запусти контейнер (container), якщо він не працює (`docker start journey-mysql`). Збережи цей файл як `setup-3-04.sql`. Він заново створює таблицю `trips` з уроку 3.02 і заповнює її десятьма поїздками з початкових даних уроку 3.03, щоб усі починали з однакових даних:

```sql
-- file: setup-3-04.sql
-- Start from an empty database.
DROP DATABASE IF EXISTS travel_journal;
CREATE DATABASE travel_journal;
USE travel_journal;

CREATE TABLE trips (
  id INT NOT NULL AUTO_INCREMENT,
  city VARCHAR(100) NOT NULL,
  country VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  nights INT NOT NULL DEFAULT 1,
  cost DECIMAL(8, 2),
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  PRIMARY KEY (id),
  CONSTRAINT uq_trips_city_start UNIQUE (city, start_date),
  CONSTRAINT chk_trips_nights CHECK (nights >= 1)
);

INSERT INTO trips
  (city, country, start_date, nights, cost, is_favorite, notes)
VALUES
  ('Lisbon', 'Portugal', '2024-03-14', 5, 640.00, TRUE, NULL),
  ('Kraków', 'Poland', '2024-05-02', 3, 310.50, FALSE, NULL),
  ('São Paulo', 'Brazil', '2024-07-20', 10, 2480.00, FALSE, NULL),
  ('Lisbon', 'Portugal', '2024-09-05', 4, 520.75, FALSE, NULL),
  ('Tokyo', 'Japan', '2024-10-11', 12, 3150.00, TRUE, NULL),
  ('Kraków', 'Poland', '2025-01-09', 2, 180.00, FALSE, NULL),
  ('Reykjavik', 'Iceland', '2025-02-21', 4, 1290.40, FALSE, NULL),
  ('Berlin', 'Germany', '2025-04-18', 3, 395.00, FALSE, NULL),
  ('Kyoto', 'Japan', '2025-06-05', 7, NULL, FALSE, 'Planned'),
  ('Cape Town', 'South Africa', '2025-09-12', 9, 2210.00, TRUE, NULL);
```

Виконай його так, як в уроці 3.03, а потім відкрий клієнт із вибраною базою даних:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-04.sql
docker exec -it journey-mysql mysql -u root -p travel_journal
```

(У Windows для першої команди використай форму `cmd /c "..."` з уроку 3.03.) Ти можеш запустити цей файл ще раз у будь-який момент, щоб повернути десять поїздок.

### WHERE: порівняння значень

З `WHERE` ти познайомився в уроці 3.03, там був лише один `=`. Вираз `WHERE` містить **умову (condition)**: MySQL перевіряє її для кожного рядка, і в результат потрапляють лише ті рядки, де вона істинна. Оператори порівняння такі:

| Оператор | Значення |
|---|---|
| `=` | дорівнює |
| `<>` або `!=` | не дорівнює (працюють обидва; `<>` є стандартом SQL) |
| `<`, `<=` | менше, менше або дорівнює |
| `>`, `>=` | більше, більше або дорівнює |

Вони працюють із числами, текстом і датами. Які поїздки тривали тиждень або довше?

```sql
SELECT city, nights FROM trips WHERE nights >= 7 ORDER BY id;
```

Вивід:

```text
+------------+--------+
| city       | nights |
+------------+--------+
| São Paulo  |     10 |
| Tokyo      |     12 |
| Kyoto      |      7 |
| Cape Town  |      9 |
+------------+--------+
```

Дата порівнюється як дата, а записують її як текст у форматі `YYYY-MM-DD`. Які поїздки почалися у 2025 році?

```sql
SELECT city, start_date
FROM trips
WHERE start_date >= '2025-01-01'
ORDER BY start_date;
```

Вивід:

```text
+-----------+------------+
| city      | start_date |
+-----------+------------+
| Kraków    | 2025-01-09 |
| Reykjavik | 2025-02-21 |
| Berlin    | 2025-04-18 |
| Kyoto     | 2025-06-05 |
| Cape Town | 2025-09-12 |
+-----------+------------+
```

Порівняння тексту має сюрприз. Спробуй без таблиці:

```sql
SELECT 'lisbon' = 'Lisbon', 'Sao Paulo' = 'São Paulo', 'Lisbon' = 'Lisboa';
```

Вивід:

```text
+---------------------+----------------------------+---------------------+
| 'lisbon' = 'Lisbon' | 'Sao Paulo' = 'São Paulo'  | 'Lisbon' = 'Lisboa' |
+---------------------+----------------------------+---------------------+
|                   1 |                          1 |                   0 |
+---------------------+----------------------------+---------------------+
```

`1` означає істину, а `0` означає хибність. За замовчуванням MySQL під час порівняння тексту ігнорує **регістр** (`lisbon` дорівнює `Lisbon`) і **діакритичні знаки** (`Sao` дорівнює `São`), але літери все одно мають збігатися (`Lisboa` — це інше слово). Це зручно для пошуку: користувач, який введе `sao paulo`, знайде поїздку.

```sql
SELECT id, city FROM trips WHERE city = 'sao paulo';
```

Вивід:

```text
+----+------------+
| id | city       |
+----+------------+
|  3 | São Paulo  |
+----+------------+
```

Це визначає правило, яке називається **collation** стовпця (column): набір правил порівняння, який визначає, як MySQL порівнює й сортує текст. Наша таблиця використовує значення за замовчуванням у MySQL 8.4, `utf8mb4_0900_ai_ci`, де `ai` означає «не враховує діакритичні знаки» (accent-insensitive), а `ci` означає «не враховує регістр» (case-insensitive). Ти бачив це у виводі `SHOW CREATE TABLE` в уроці 3.02. Воно також визначає порядок сортування, який ти побачиш нижче.

### AND, OR і NOT

Щоб поєднати умови, використовуй `AND` (обидві мають бути істинними), `OR` (принаймні одна має бути істинною) і `NOT` (перетворює істину на хибність). Які поїздки були довгими й дорогими?

```sql
SELECT city, nights, cost
FROM trips
WHERE nights >= 7 AND cost > 2500
ORDER BY id;
```

Вивід:

```text
+-------+--------+---------+
| city  | nights | cost    |
+-------+--------+---------+
| Tokyo |     12 | 3150.00 |
+-------+--------+---------+
```

Будь обережний, коли змішуєш `AND` і `OR`: **`AND` виконується першим**, як множення перед додаванням. Нам потрібні поїздки до Японії або Португалії, які коштували більше за 600. Цей запит (query) виглядає правильно, але це не так:

```sql
SELECT id, city, country, cost
FROM trips
WHERE country = 'Japan' OR country = 'Portugal' AND cost > 600
ORDER BY id;
```

Вивід:

```text
+----+--------+----------+---------+
| id | city   | country  | cost    |
+----+--------+----------+---------+
|  1 | Lisbon | Portugal |  640.00 |
|  5 | Tokyo  | Japan    | 3150.00 |
|  9 | Kyoto  | Japan    |    NULL |
+----+--------+----------+---------+
```

MySQL прочитав його як `country = 'Japan'` **або** (`country = 'Portugal'` і `cost > 600`). Тому кожна поїздка до Японії потрапляє в результат, незалежно від вартості, зокрема й Кіото, у якого вартості взагалі немає. Дужки показують, що ти маєш на увазі:

```sql
SELECT id, city, country, cost
FROM trips
WHERE (country = 'Japan' OR country = 'Portugal') AND cost > 600
ORDER BY id;
```

Вивід:

```text
+----+--------+----------+---------+
| id | city   | country  | cost    |
+----+--------+----------+---------+
|  1 | Lisbon | Portugal |  640.00 |
|  5 | Tokyo  | Japan    | 3150.00 |
+----+--------+----------+---------+
```

:::tip
Коли в `WHERE` є і `AND`, і `OR`, завжди використовуй дужки, навіть там, де вони не потрібні. Наступному читачеві, яким через місяць можеш бути ти, не доведеться пам'ятати це правило.
:::

`NOT` обертає умову. `WHERE NOT country = 'Japan'` — це те саме, що `WHERE country <> 'Japan'`, а `NOT` корисніший перед словами, які ти побачиш далі.

### BETWEEN, IN і LIKE

Три скорочення роблять поширені умови коротшими й легшими для читання.

`BETWEEN a AND b` означає «від `a` до `b`», і **обидва кінці включено**. Це те саме, що `>= a AND <= b`:

```sql
SELECT city, nights FROM trips WHERE nights BETWEEN 3 AND 5 ORDER BY id;
```

Вивід:

```text
+-----------+--------+
| city      | nights |
+-----------+--------+
| Lisbon    |      5 |
| Kraków    |      3 |
| Lisbon    |      4 |
| Reykjavik |      4 |
| Berlin    |      3 |
+-----------+--------+
```

`IN (...)` перевіряє список значень (values). Він замінює ланцюжок `OR`. `NOT IN` робить навпаки:

```sql
SELECT city, country
FROM trips
WHERE country IN ('Japan', 'Poland', 'Iceland')
ORDER BY id;
```

Вивід:

```text
+-----------+---------+
| city      | country |
+-----------+---------+
| Kraków    | Poland  |
| Tokyo     | Japan   |
| Kraków    | Poland  |
| Reykjavik | Iceland |
| Kyoto     | Japan   |
+-----------+---------+
```

`LIKE` шукає текст за **шаблоном (pattern)**. Два символи в шаблоні особливі: `%` означає будь-яку кількість символів (також жодного), а `_` означає рівно один символ. Усе інше має збігатися. Пам'ятай, що порівняння ігнорує регістр і діакритичні знаки:

```sql
SELECT DISTINCT city FROM trips WHERE city LIKE 'K%' ORDER BY city;
SELECT DISTINCT city FROM trips WHERE city LIKE '%o' ORDER BY city;
SELECT DISTINCT city FROM trips WHERE city LIKE '_erlin';
```

Вивід:

```text
+---------+
| city    |
+---------+
| Kraków  |
| Kyoto   |
+---------+
+------------+
| city       |
+------------+
| Kyoto      |
| São Paulo  |
| Tokyo      |
+------------+
+--------+
| city   |
+--------+
| Berlin |
+--------+
```

Три шаблони такі: «починається з K», «закінчується на o» і «будь-яка одна літера, потім `erlin`». Клієнт виводить одну таблицю на кожен запит; тут їх показано разом.

У MySQL також є `REGEXP` для регулярних виразів, які можуть описувати складніші шаблони. У цьому курсі він не потрібен.

### NULL в умові

Урок 3.03 показав, що `cost = NULL` ніколи не збігається. Та сама ідея діє для кожної умови: якщо результат **невідомий**, рядок не повертається. У Кіото немає вартості, тому його `cost > 1000` невідоме, а не хибне. Ось що дивує: його протилежність теж невідома.

```sql
SELECT COUNT(*) AS expensive FROM trips WHERE cost > 1000;
SELECT COUNT(*) AS cheap FROM trips WHERE cost <= 1000;
SELECT COUNT(*) AS not_expensive FROM trips WHERE NOT (cost > 1000);
```

Вивід:

```text
+-----------+
| expensive |
+-----------+
|         4 |
+-----------+
+-------+
| cheap |
+-------+
|     5 |
+-------+
+---------------+
| not_expensive |
+---------------+
|             5 |
+---------------+
```

Усього десять поїздок. `cost > 1000` підходить для 4 з них, а `cost <= 1000` підходить для 5: разом дев'ять. Кіото немає ні в одній групі, і `NOT (cost > 1000)` також знаходить лише 5, а не 6. (`COUNT(*)` рахує рядки. Урок 3.05 це пояснює.) Якщо тобі потрібні поїздки, які дешеві **або** з невідомою вартістю, скажи це прямо:

```sql
SELECT id, city, cost
FROM trips
WHERE cost <= 1000 OR cost IS NULL
ORDER BY id;
```

Вивід:

```text
+----+---------+--------+
| id | city    | cost   |
+----+---------+--------+
|  1 | Lisbon  | 640.00 |
|  2 | Kraków  | 310.50 |
|  4 | Lisbon  | 520.75 |
|  6 | Kraków  | 180.00 |
|  8 | Berlin  | 395.00 |
|  9 | Kyoto   |   NULL |
+----+---------+--------+
```

:::warning
Умова для стовпця, який може бути `NULL`, мовчки пропускає рядки з `NULL`. Коли відсутні значення важливі, додай `OR column IS NULL` або `AND column IS NOT NULL` свідомо.
:::

### Функції у виразах

**Функція (function)** приймає значення в дужках і повертає нове значення. Функції можна використовувати в списку `SELECT`, у `WHERE` і в `ORDER BY`. `ROUND` уже з'являвся в уроці 3.03. Ось найкорисніші з них.

**Текст.** `CONCAT` з'єднує тексти, `UPPER` і `LOWER` змінюють регістр:

```sql
SELECT CONCAT(city, ', ', country) AS place, UPPER(country) AS code_like
FROM trips
WHERE id IN (1, 3)
ORDER BY id;
```

Вивід:

```text
+--------------------+-----------+
| place              | code_like |
+--------------------+-----------+
| Lisbon, Portugal   | PORTUGAL  |
| São Paulo, Brazil  | BRAZIL    |
+--------------------+-----------+
```

`LENGTH` рахує **байти**, а `CHAR_LENGTH` рахує **символи**. Для звичайних англійських літер вони однакові, але `ó` у `utf8mb4` потребує двох байтів, тому для «Kraków» вони різні. Щоб порахувати літери, використовуй `CHAR_LENGTH`:

```sql
SELECT city, LENGTH(city) AS bytes, CHAR_LENGTH(city) AS letters
FROM trips
WHERE id = 2;
```

Вивід:

```text
+---------+-------+---------+
| city    | bytes | letters |
+---------+-------+---------+
| Kraków  |     7 |       6 |
+---------+-------+---------+
```

**Числа.** `ROUND(x, n)` округлює до `n` знаків після коми. Обчислення можна використовувати в `WHERE`:

```sql
SELECT city, ROUND(cost / nights) AS per_night
FROM trips
WHERE cost / nights > 250
ORDER BY id;
```

Вивід:

```text
+-----------+-----------+
| city      | per_night |
+-----------+-----------+
| Tokyo     |       263 |
| Reykjavik |       323 |
+-----------+-----------+
```

**Дати.** `YEAR(date)` і `MONTH(date)` повертають частини дати. `DATE_ADD(date, INTERVAL n DAY)` додає дні (`MONTH` і `YEAR` також працюють як одиниці), а `DATEDIFF(a, b)` дає кількість днів від `b` до `a`. Тож можна обчислити день, коли закінчилася поїздка, і запитати поїздки одного року:

```sql
SELECT city,
       start_date,
       DATE_ADD(start_date, INTERVAL nights DAY) AS end_date,
       DATEDIFF('2026-01-01', start_date) AS days_before_2026
FROM trips
WHERE YEAR(start_date) = 2025 AND MONTH(start_date) <= 4
ORDER BY start_date;
```

Вивід:

```text
+-----------+------------+------------+------------------+
| city      | start_date | end_date   | days_before_2026 |
+-----------+------------+------------+------------------+
| Kraków    | 2025-01-09 | 2025-01-11 |              357 |
| Reykjavik | 2025-02-21 | 2025-02-25 |              314 |
| Berlin    | 2025-04-18 | 2025-04-21 |              258 |
+-----------+------------+------------+------------------+
```

`CURDATE()` повертає сьогоднішню дату, тож `DATEDIFF(CURDATE(), start_date)` — це «скільки днів тому». Його результат змінюється щодня. Наприклад, у якийсь день 2026 року:

```sql
SELECT CURDATE(), DATEDIFF(CURDATE(), '2025-01-09') AS days_ago;
```

Вивід, наприклад:

```text
+------------+----------+
| CURDATE()  | days_ago |
+------------+----------+
| 2026-12-09 |      699 |
+------------+----------+
```

### ORDER BY: сортування результату

Без `ORDER BY` порядок рядків не визначений: MySQL може повернути їх у будь-якому порядку, і цей порядок може змінитися, коли таблиця зміниться. Додавай `ORDER BY` щоразу, коли порядок має значення. За замовчуванням сортування за зростанням (`ASC`, від меншого до більшого, від A до Z). `DESC` обертає його:

```sql
SELECT city, cost FROM trips ORDER BY cost DESC;
```

Вивід:

```text
+------------+---------+
| city       | cost    |
+------------+---------+
| Tokyo      | 3150.00 |
| São Paulo  | 2480.00 |
| Cape Town  | 2210.00 |
| Reykjavik  | 1290.40 |
| Lisbon     |  640.00 |
| Lisbon     |  520.75 |
| Berlin     |  395.00 |
| Kraków     |  310.50 |
| Kraków     |  180.00 |
| Kyoto      |    NULL |
+------------+---------+
```

Зверни увагу, куди потрапив `NULL` Кіото. У MySQL `NULL` вважається найменшим значенням: він іде **першим** в `ASC` і **останнім** в `DESC`.

Можна сортувати за кількома стовпцями, розділеними комами. Другий стовпець розв'язує нічиї першого, і кожен стовпець має свій напрямок:

```sql
SELECT country, city, start_date
FROM trips
ORDER BY country ASC, start_date DESC;
```

Вивід:

```text
+--------------+------------+------------+
| country      | city       | start_date |
+--------------+------------+------------+
| Brazil       | São Paulo  | 2024-07-20 |
| Germany      | Berlin     | 2025-04-18 |
| Iceland      | Reykjavik  | 2025-02-21 |
| Japan        | Kyoto      | 2025-06-05 |
| Japan        | Tokyo      | 2024-10-11 |
| Poland       | Kraków     | 2025-01-09 |
| Poland       | Kraków     | 2024-05-02 |
| Portugal     | Lisbon     | 2024-09-05 |
| Portugal     | Lisbon     | 2024-03-14 |
| South Africa | Cape Town  | 2025-09-12 |
+--------------+------------+------------+
```

У Польщі, Японії та Португалії по дві поїздки: усередині однієї країни спочатку йде найновіша поїздка. Collation тут теж має значення: регістр і діакритичні знаки не змінюють порядок, тому «Kraków» сортується поруч із «Krakow», а не після «Z».

Також можна сортувати за виразом або за псевдонімом (alias), який ти йому дав у списку `SELECT`:

```sql
SELECT city, ROUND(cost / nights, 2) AS per_night
FROM trips
ORDER BY per_night DESC;
```

Вивід:

```text
+------------+-----------+
| city       | per_night |
+------------+-----------+
| Reykjavik  |    322.60 |
| Tokyo      |    262.50 |
| São Paulo  |    248.00 |
| Cape Town  |    245.56 |
| Berlin     |    131.67 |
| Lisbon     |    130.19 |
| Lisbon     |    128.00 |
| Kraków     |    103.50 |
| Kraków     |     90.00 |
| Kyoto      |      NULL |
+------------+-----------+
```

:::tip
Щоб поставити `NULL` **останніми** у сортуванні за зростанням, спочатку відсортуй за `cost IS NULL` (це `0` для рядків із вартістю й `1` для інших), а потім за `cost`: `ORDER BY cost IS NULL, cost`.
:::

Псевдонім працює в `ORDER BY`, але не в `WHERE`: чому так, пояснює урок 3.05.

### LIMIT і OFFSET

`LIMIT n` повертає щонайбільше `n` рядків. Разом з `ORDER BY` він відповідає на запитання «топ N». Які три поїздки найдорожчі?

```sql
SELECT city, cost FROM trips ORDER BY cost DESC LIMIT 3;
```

Вивід:

```text
+------------+---------+
| city       | cost    |
+------------+---------+
| Tokyo      | 3150.00 |
| São Paulo  | 2480.00 |
| Cape Town  | 2210.00 |
+------------+---------+
```

`OFFSET m` пропускає перші `m` рядків, тож можна читати результат **сторінка за сторінкою**. Якщо на сторінці чотири поїздки, сторінка 1 — це `OFFSET 0`, сторінка 2 — `OFFSET 4`, а сторінка 3 — `OFFSET 8`:

```sql
SELECT id, city, start_date
FROM trips
ORDER BY start_date, id
LIMIT 4 OFFSET 4;
```

Вивід:

```text
+----+-----------+------------+
| id | city      | start_date |
+----+-----------+------------+
|  5 | Tokyo     | 2024-10-11 |
|  6 | Kraków    | 2025-01-09 |
|  7 | Reykjavik | 2025-02-21 |
|  8 | Berlin    | 2025-04-18 |
+----+-----------+------------+
```

Це сторінка 2. Веб-API робить саме це, коли повертає довгий список частинами: урок 5.05 будує такий. Ти також побачиш коротку форму `LIMIT 4, 4`. У ній **спочатку йде зміщення (offset)**, що легко переплутати, тому надавай перевагу `LIMIT ... OFFSET ...`.

:::warning
`LIMIT` без `ORDER BY` повертає якісь рядки, але які саме, не гарантовано. «Сторінка» без сортування може показати одну й ту саму поїздку на двох сторінках і пропустити іншу. Завжди спочатку сортуй і додавай унікальний стовпець, наприклад `id`, у кінець `ORDER BY`, щоб поїздки з однаковою датою завжди йшли в одному порядку.
:::

### Порядок виразів

Вирази `SELECT` мають фіксований порядок: `SELECT`, `FROM`, `WHERE`, `ORDER BY`, `LIMIT`. Запис в іншому порядку — це синтаксична помилка (див. останню типову помилку нижче).

Ось запит, який використовує все: три європейські поїздки з найнижчою ціною за ніч, показані з місцем, тривалістю й ціною.

```sql
SELECT CONCAT(city, ' (', country, ')') AS trip,
       nights,
       ROUND(cost / nights, 2) AS per_night
FROM trips
WHERE country IN ('Portugal', 'Poland', 'Iceland', 'Germany')
  AND cost IS NOT NULL
ORDER BY per_night, id
LIMIT 3;
```

Вивід:

```text
+-------------------+--------+-----------+
| trip              | nights | per_night |
+-------------------+--------+-----------+
| Kraków (Poland)   |      2 |     90.00 |
| Kraków (Poland)   |      3 |    103.50 |
| Lisbon (Portugal) |      5 |    128.00 |
+-------------------+--------+-----------+
```

Читай згори: `FROM` називає таблицю, `WHERE` залишає чотири країни, `ORDER BY` сортує за ціною за ніч, `LIMIT` залишає три рядки.

## 🛠 Спробуй сам

Почни з підготовки цього уроку (`setup-3-04.sql`). Кожна вправа незалежна, тож кожну можна виконувати на свіжих десяти поїздках.

1. Виведи місто й вартість поїздок, які коштують від `500` до `1500` (обидва кінці включено), спочатку найдешевші.
   Очікуваний вивід: три рядки: `Lisbon 520.75`, `Lisbon 640.00`, `Reykjavik 1290.40`.
2. Виведи id, місто й дату початку поїздок до міста, яке починається на `K` і які почалися у 2025 році, відсортовані за id.
   Очікуваний вивід: два рядки: `6 Kraków 2025-01-09` і `9 Kyoto 2025-06-05`.
3. Виведи id, місто й вартість поїздок, які коштують менше за `400` **або** ще не мають вартості, відсортовані за id.
   Очікуваний вивід: чотири рядки: `2 Kraków 310.50`, `6 Kraków 180.00`, `8 Berlin 395.00` і `9 Kyoto NULL`.
4. Для поїздок, які почалися у 2024 році, покажи місто, дату початку й дату завершення (дата початку плюс ночі) як `end_date`, відсортовані за датою початку.
   Очікуваний вивід: п'ять рядків, від `Lisbon 2024-03-14 2024-03-19` до `Tokyo 2024-10-11 2024-10-23`.
5. Покажи id, місто й дату початку **сторінки 2** поїздок, спочатку найновіша поїздка, якщо на сторінці три поїздки. Нічиї розв'язуй за `id`, також від найновішого.
   Очікуваний вивід: три рядки: `7 Reykjavik 2025-02-21`, `6 Kraków 2025-01-09` і `5 Tokyo 2024-10-11`.

:::solution
```sql
-- 1.
SELECT city, cost
FROM trips
WHERE cost BETWEEN 500 AND 1500
ORDER BY cost;

-- 2.
SELECT id, city, start_date
FROM trips
WHERE city LIKE 'K%' AND YEAR(start_date) = 2025
ORDER BY id;

-- 3.
SELECT id, city, cost
FROM trips
WHERE cost < 400 OR cost IS NULL
ORDER BY id;

-- 4.
SELECT city,
       start_date,
       DATE_ADD(start_date, INTERVAL nights DAY) AS end_date
FROM trips
WHERE YEAR(start_date) = 2024
ORDER BY start_date;

-- 5.
SELECT id, city, start_date
FROM trips
ORDER BY start_date DESC, id DESC
LIMIT 3 OFFSET 3;
```
:::

## 🧾 Підсумок

- `WHERE` залишає рядки, для яких умова істинна. Порівнюй за допомогою `=`, `<>`, `<`, `<=`, `>`, `>=`. Дати записують як `'YYYY-MM-DD'`.
- За замовчуванням порівняння тексту ігнорує регістр і діакритичні знаки через collation `utf8mb4_0900_ai_ci`.
- `AND` виконується перед `OR`. Використовуй дужки, коли змішуєш їх. `BETWEEN a AND b` включає обидва кінці, `IN (...)` перевіряє список, а `LIKE` використовує `%` (будь-які символи) і `_` (один символ).
- Умова, невідома для `NULL`, не повертає рядок, і її `NOT` теж. Додавай `IS NULL` або `IS NOT NULL`, коли це важливо.
- Функції працюють у `SELECT`, `WHERE` і `ORDER BY`: `CONCAT`, `UPPER`, `CHAR_LENGTH`, `ROUND`, `YEAR`, `DATE_ADD`, `DATEDIFF`, `CURDATE`.
- `ORDER BY` сортує за стовпцями, виразами або псевдонімами, з `ASC` або `DESC`. `NULL` іде першим в `ASC`. `LIMIT n OFFSET m` бере сторінку, і йому потрібен `ORDER BY`.

## ⚠️ Типові помилки

**Шаблон `LIKE` без `%`.** Без символу підстановки `LIKE` працює як `=`:

```sql
SELECT city FROM trips WHERE city LIKE 'Kyo';
```

Вивід:

```text
Empty set
```

`'Kyo'` — це не `'Kyoto'`. Напиши `LIKE 'Kyo%'`.

**`BETWEEN` із кінцями в неправильному порядку.** Менше значення йде першим:

```sql
SELECT city, nights FROM trips WHERE nights BETWEEN 7 AND 3;
```

Вивід:

```text
Empty set
```

Жодне число не є одночасно не меншим за 7 і не більшим за 3, а MySQL не попереджає тебе. Напиши `BETWEEN 3 AND 7`.

**Псевдонім у `WHERE`.** Псевдонім працює в `ORDER BY`, але не в `WHERE`:

```sql
SELECT city, ROUND(cost / nights, 2) AS per_night
FROM trips
WHERE per_night > 250;
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1054 (42S22): Unknown column 'per_night' in 'where clause'
```

Повтори вираз: `WHERE cost / nights > 250`. Причину пояснює урок 3.05.

**Вирази в неправильному порядку.** `LIMIT` завжди останній:

```sql
SELECT city, cost FROM trips LIMIT 3 ORDER BY cost DESC;
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1064 (42000): You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near 'ORDER BY cost DESC' at line 1
```

Напиши `ORDER BY cost DESC LIMIT 3`.

## ❓ Вікторина

```quiz
- question: "Вартість поїздки до Кіото дорівнює `NULL`. Яка умова повертає цю поїздку?"
  options: ["`cost = NULL`", "`NOT (cost > 1000)`", "`cost IS NULL`", "`cost <= 0`"]
  answer: 2
  explanation: "Лише `IS NULL` істинне для `NULL`. Порівняння з `NULL` і їхній `NOT` невідомі, а рядок із невідомим результатом не повертається."
- question: "Що повертає `WHERE country = 'Japan' OR country = 'Poland' AND nights > 5`?"
  options: ["Поїздки до Японії та поїздки до Польщі, довші за 5 ночей", "Поїздки до Японії або Польщі, довші за 5 ночей", "Лише поїздки, які і в Японії, і в Польщі", "Синтаксичну помилку"]
  answer: 0
  explanation: "`AND` виконується першим, тому умова означає `Japan OR (Poland AND nights > 5)`. Додай дужки, щоб отримати інше значення."
- question: "Що повертає `SELECT 'Sao Paulo' = 'São Paulo'` із collation за замовчуванням?"
  options: ["`0`, бо діакритичні знаки різні", "`0`, бо `ã` — це інша літера", "`NULL` через діакритичний знак", "`1`, бо діакритичні знаки й регістр ігноруються"]
  answer: 3
  explanation: "Collation за замовчуванням `utf8mb4_0900_ai_ci` не враховує ні діакритичні знаки, ні регістр, тому ці два тексти рівні."
- question: "На сторінці 5 поїздок. Який вираз повертає сторінку 3 впорядкованого результату?"
  options: ["`LIMIT 5 OFFSET 15`", "`LIMIT 5 OFFSET 10`", "`LIMIT 10 OFFSET 5`", "`LIMIT 3 OFFSET 5`"]
  answer: 1
  explanation: "Сторінки 1 і 2 містять 10 поїздок, тож ти пропускаєш 10 рядків за допомогою `OFFSET 10` і береш наступні 5 за допомогою `LIMIT 5`."
- question: "Що повертає `LENGTH('Kraków')` у `utf8mb4`?"
  options: ["6", "8", "7", "14"]
  answer: 2
  explanation: "`LENGTH` рахує байти. `ó` займає два байти, тож шість літер потребують семи байтів. `CHAR_LENGTH` повернув би 6."
```
