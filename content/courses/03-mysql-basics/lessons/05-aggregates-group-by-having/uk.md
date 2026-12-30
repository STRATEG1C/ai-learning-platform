---
title: Агрегати, GROUP BY і HAVING
summary: Рахуй, додавай і усереднюй рядки, групуй їх за стовпцем, фільтруй групи за допомогою HAVING, познач рядки за допомогою CASE і спробуй перший підзапит.
---

## 🎯 Мета

Досі кожен запит повертав рядки таблиці. Часто натомість потрібне **зведення**: скільки поїздок, скільки грошей, яку країну відвідано найчастіше. SQL обчислює ці числа за тебе, тож твоєму Python-коду не треба завантажувати кожен рядок і додавати їх.

У цьому уроці ти навчишся:

- підсумовувати рядки за допомогою `COUNT`, `SUM`, `AVG`, `MIN` і `MAX` та знати, що вони роблять із `NULL`
- робити одне зведення на групу за допомогою `GROUP BY` і фільтрувати групи за допомогою `HAVING`
- розуміти порядок, у якому MySQL виконує запит
- позначати рядки й рахувати за умовою за допомогою `CASE`
- порівнювати кожен рядок з обчисленим значенням за допомогою першого підзапиту

## 📖 Пояснення

### Підготовка

Запусти контейнер, якщо він не працює (`docker start journey-mysql`). Збережи цей файл як `setup-3-05.sql`. Це та сама Підготовка, що й в уроці 3.04: вона заново створює таблицю `trips` і заповнює її десятьма поїздками з початкових даних.

```sql
-- file: setup-3-05.sql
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

Запусти його й відкрий клієнт тими самими командами, що й в уроці 3.04:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-05.sql
docker exec -it journey-mysql mysql -u root -p travel_journal
```

### Агрегатні функції (aggregate functions)

**Агрегатна функція** читає багато рядків і повертає **одне значення**. Запит нижче запитує кількість поїздок, кількість поїздок із вартістю та кількість різних країн:

```sql
SELECT COUNT(*) AS trips,
       COUNT(cost) AS with_cost,
       COUNT(DISTINCT country) AS countries
FROM trips;
```

Результат:

```text
+-------+-----------+-----------+
| trips | with_cost | countries |
+-------+-----------+-----------+
|    10 |         9 |         7 |
+-------+-----------+-----------+
```

Тут рахуються три різні речі:

- `COUNT(*)` рахує **рядки**, якими б не були значення.
- `COUNT(column)` рахує рядки, де цей стовпець **не `NULL`**. У Кіото немає вартості, тому ми отримуємо 9, а не 10.
- `COUNT(DISTINCT column)` рахує різні значення стовпця. Польща, Португалія та Японія трапляються двічі, але кожна рахується один раз.

Інші агрегати працюють із числами (а `MIN` і `MAX` ще й з текстом і датами):

```sql
SELECT SUM(cost) AS total,
       AVG(cost) AS average,
       MIN(cost) AS cheapest,
       MAX(cost) AS most_expensive,
       MIN(start_date) AS first_trip,
       MAX(start_date) AS last_trip
FROM trips;
```

Результат:

```text
+----------+-------------+----------+----------------+------------+------------+
| total    | average     | cheapest | most_expensive | first_trip | last_trip  |
+----------+-------------+----------+----------------+------------+------------+
| 11176.65 | 1241.850000 |   180.00 |        3150.00 | 2024-03-14 | 2025-09-12 |
+----------+-------------+----------+----------------+------------+------------+
```

Кожен агрегат **ігнорує `NULL`**, крім `COUNT(*)`. Це важливо для `AVG`: середнє дорівнює сумі 9 відомих вартостей, поділеній на 9, а не на 10. Поїздка до Кіото, вартість якої ще невідома, не тягне середнє до нуля. Зазвичай це саме те, що потрібно, але про це треба знати.

`AVG` дає багато десяткових знаків, тому округляй результат для людини:

```sql
SELECT ROUND(AVG(cost), 2) AS average FROM trips;
```

Результат:

```text
+---------+
| average |
+---------+
| 1241.85 |
+---------+
```

А що, якщо жоден рядок не підходить? `COUNT` дає `0`, а решті нема з чого рахувати, тому вони дають `NULL`:

```sql
SELECT COUNT(*) AS trips, SUM(cost) AS total
FROM trips
WHERE country = 'Atlantis';
```

Результат:

```text
+-------+-------+
| trips | total |
+-------+-------+
|     0 |  NULL |
+-------+-------+
```

### GROUP BY: одне зведення на групу

Запити вище давали одне зведення на всю таблицю. `GROUP BY` дає одне зведення для **кожної групи** рядків з однаковим значенням. Скільки поїздок і скільки ночей для кожної країни?

```sql
SELECT country, COUNT(*) AS trips, SUM(nights) AS nights
FROM trips
GROUP BY country
ORDER BY country;
```

Результат:

```text
+--------------+-------+--------+
| country      | trips | nights |
+--------------+-------+--------+
| Brazil       |     1 |     10 |
| Germany      |     1 |      3 |
| Iceland      |     1 |      4 |
| Japan        |     2 |     19 |
| Poland       |     2 |      5 |
| Portugal     |     2 |      9 |
| South Africa |     1 |      9 |
+--------------+-------+--------+
```

Ось що робить MySQL крок за кроком. Він читає рядки й кладе кожен рядок у **групу**: усі рядки з однаковою `country` потрапляють в одну групу. Потім він обчислює агрегати **один раз на групу**. Для Польщі та Японії це виглядає так:

```text
rows of trips        groups by country     one row per group
------------------   -------------------   -----------------------
Kraków  Poland   3   Poland: Kraków   3    Poland  2 trips   5 nights
Tokyo   Japan   12            Kraków  2
Kraków  Poland   2   Japan:  Tokyo   12    Japan   2 trips  19 nights
Kyoto   Japan    7           Kyoto    7
```

Результат має **один рядок на групу**, тож група — це рядок результату. Можна групувати за двома стовпцями. Тоді група — це комбінація обох значень:

```sql
SELECT country, YEAR(start_date) AS year, COUNT(*) AS trips
FROM trips
GROUP BY country, YEAR(start_date)
ORDER BY country, year;
```

Результат:

```text
+--------------+------+-------+
| country      | year | trips |
+--------------+------+-------+
| Brazil       | 2024 |     1 |
| Germany      | 2025 |     1 |
| Iceland      | 2025 |     1 |
| Japan        | 2024 |     1 |
| Japan        | 2025 |     1 |
| Poland       | 2024 |     1 |
| Poland       | 2025 |     1 |
| Portugal     | 2024 |     2 |
| South Africa | 2025 |     1 |
+--------------+------+-------+
```

Польща та Японія тепер мають по два рядки, по одному на рік. Португалія має один рядок із `2`, бо обидві її поїздки були у 2024 році: ця група містить два рядки таблиці.

### Класична помилка: стовпець, якого немає в групі

У запиті з `GROUP BY` кожен стовпець у списку `SELECT` має бути **або** в `GROUP BY`, **або** всередині агрегату. Подивись, що буде, якщо попросити ще й місто:

```sql
SELECT country, city, COUNT(*) AS trips
FROM trips
GROUP BY country;
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1055 (42000): Expression #2 of SELECT list is not in GROUP BY clause and contains nonaggregated column 'travel_journal.trips.city' which is not functionally dependent on columns in GROUP BY clause; this is incompatible with sql_mode=only_full_group_by
```

Причина проста. Група «Poland» має два рядки, тут з однаковим містом «Kraków», але група «Japan» має «Tokyo» і «Kyoto». Результат має лише один рядок для Японії, то яке місто в ньому показати? MySQL не вгадує. Налаштування сервера `ONLY_FULL_GROUP_BY` (за замовчуванням увімкнене) змушує його відхилити запит. Старіші версії MySQL і деякі навчальні матеріали дозволяють запиту виконатися й беруть випадкове місто. Неправильна відповідь без попередження гірша за помилку.

Є два способи виправити: додати стовпець до `GROUP BY` (`GROUP BY country, city`), якщо тобі потрібен один рядок на країну і місто, або скористатися агрегатом, як-от `MIN(city)`, якщо потрібне одне значення.

### HAVING: фільтрування груп

`WHERE` фільтрує **рядки** до групування. `HAVING` фільтрує **групи** після обчислення агрегатів. Які країни трапляються в поїздках більше ніж один раз?

```sql
SELECT country, COUNT(*) AS trips
FROM trips
GROUP BY country
HAVING COUNT(*) > 1
ORDER BY country;
```

Результат:

```text
+----------+-------+
| country  | trips |
+----------+-------+
| Japan    |     2 |
| Poland   |     2 |
| Portugal |     2 |
+----------+-------+
```

В одному запиті можна використати обидва. Вони виконують різну роботу. Тут `WHERE` спочатку залишає лише поїздки, що коштують більше за `300`, а потім `HAVING` залишає країни, у яких таких поїздок щонайменше дві:

```sql
SELECT country, COUNT(*) AS trips, ROUND(AVG(cost), 2) AS average
FROM trips
WHERE cost > 300
GROUP BY country
HAVING COUNT(*) >= 2
ORDER BY country;
```

Результат:

```text
+----------+-------+---------+
| country  | trips | average |
+----------+-------+---------+
| Portugal |     2 |  580.38 |
+----------+-------+---------+
```

Польща випала: одна з її поїздок коштує `180.00`, тому `WHERE` прибрав цей рядок до створення груп, і лишилася тільки одна польська поїздка. Японія теж випала: у Кіото немає вартості, тож у її групі лишився лише Токіо. Просте правило: умова на **стовпець рядка** йде в `WHERE`, а умова на **агрегат** йде в `HAVING`.

### У якому порядку працює MySQL?

Ти пишеш `SELECT` першим, але MySQL читає запит не з початку. Він проходить вирази в такому порядку:

1. `FROM`: взяти рядки таблиці.
2. `WHERE`: залишити рядки, що підходять.
3. `GROUP BY`: створити групи.
4. `HAVING`: залишити групи, що підходять.
5. `SELECT`: обчислити стовпці та псевдоніми результату.
6. `ORDER BY`: відсортувати.
7. `LIMIT`: обрізати.

Цей порядок пояснює багато правил. `WHERE` виконується ще до появи груп, тому не може використовувати агрегат, як-от `AVG(cost)`. Він також виконується до `SELECT`, тому не може використовувати псевдонім, як показав урок 3.04. `ORDER BY` виконується після `SELECT`, тому може використовувати і псевдоніми, і агрегати.

:::note
MySQL поблажливіший за стандарт: він дозволяє `GROUP BY` і `HAVING` також використовувати псевдонім зі списку `SELECT`, хоча вони виконуються до нього. Це зручно, але інші бази даних цього не приймають. Правило про агрегати для `WHERE` однакове скрізь.
:::

### CASE: вибір значення для кожного рядка

`CASE` — це `if / elif / else` в SQL. Він перевіряє умови по черзі й повертає значення першої, що істинна. Познач кожну поїздку як коротку або довгу:

```sql
SELECT city,
       nights,
       CASE
         WHEN nights >= 7 THEN 'long'
         WHEN nights >= 4 THEN 'medium'
         ELSE 'short'
       END AS length
FROM trips
ORDER BY id;
```

Результат:

```text
+------------+--------+--------+
| city       | nights | length |
+------------+--------+--------+
| Lisbon     |      5 | medium |
| Kraków     |      3 | short  |
| São Paulo  |     10 | long   |
| Lisbon     |      4 | medium |
| Tokyo      |     12 | long   |
| Kraków     |      2 | short  |
| Reykjavik  |      4 | medium |
| Berlin     |      3 | short  |
| Kyoto      |      7 | long   |
| Cape Town  |      9 | long   |
+------------+--------+--------+
```

Умови перевіряються згори вниз. Поїздка на 9 ночей підходить під перший рядок, тому вона `long`, а другий рядок навіть не перевіряється. Якщо жодна умова не підходить і немає `ELSE`, результат — `NULL`. `END` закриває `CASE`.

`CASE` можна також поставити **всередину агрегату**, щоб рахувати або додавати лише деякі рядки. Це дає кілька чисел в одному запиті, чого `WHERE` зробити не може:

```sql
SELECT country,
       COUNT(*) AS trips,
       SUM(CASE WHEN nights >= 7 THEN 1 ELSE 0 END) AS long_trips,
       COUNT(CASE WHEN is_favorite THEN 1 END) AS favorites
FROM trips
GROUP BY country
HAVING SUM(CASE WHEN nights >= 7 THEN 1 ELSE 0 END) > 0
    OR COUNT(CASE WHEN is_favorite THEN 1 END) > 0
ORDER BY country;
```

Результат:

```text
+--------------+-------+------------+-----------+
| country      | trips | long_trips | favorites |
+--------------+-------+------------+-----------+
| Brazil       |     1 |          1 |         0 |
| Japan        |     2 |          2 |         1 |
| Portugal     |     2 |          0 |         1 |
| South Africa |     1 |          1 |         1 |
+--------------+-------+------------+-----------+
```

Тут два шаблони. `SUM(CASE WHEN condition THEN 1 ELSE 0 END)` додає 1 за кожен рядок, що підходить. `COUNT(CASE WHEN condition THEN 1 END)` робить те саме, бо без `ELSE` решта рядків дає `NULL`, а `COUNT(column)` не рахує `NULL`. Запит довгий, бо `HAVING` повторює обидва вирази. Псевдоніми `long_trips` і `favorites` там теж працюють у MySQL (див. примітку вище), і це коротше.

Можна також групувати за `CASE`: напиши вираз-мітку в списку `SELECT` і використай його псевдонім у `GROUP BY`.

```sql
SELECT CASE WHEN nights >= 7 THEN 'long' ELSE 'short' END AS length,
       COUNT(*) AS trips,
       ROUND(AVG(cost), 2) AS average
FROM trips
GROUP BY length
ORDER BY length;
```

Результат:

```text
+--------+-------+---------+
| length | trips | average |
+--------+-------+---------+
| long   |     4 | 2613.33 |
| short  |     6 |  556.11 |
+--------+-------+---------+
```

### Перший підзапит

Які поїздки коштують дорожче за середню вартість? Потрібні два кроки: спочатку середнє, потім порівняння. Очевидна спроба не працює:

```sql
SELECT city, cost FROM trips WHERE cost > AVG(cost);
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1111 (HY000): Invalid use of group function
```

Це знову порядок виконання: `WHERE` виконується до обчислення будь-якого агрегату. Рішення — **підзапит (subquery)**: `SELECT`, записаний у дужках усередині іншого запиту. MySQL спочатку виконує внутрішній запит і використовує його результат:

```sql
SELECT city, cost
FROM trips
WHERE cost > (SELECT AVG(cost) FROM trips)
ORDER BY cost DESC;
```

Результат:

```text
+------------+---------+
| city       | cost    |
+------------+---------+
| Tokyo      | 3150.00 |
| São Paulo  | 2480.00 |
| Cape Town  | 2210.00 |
| Reykjavik  | 1290.40 |
+------------+---------+
```

Підзапит `(SELECT AVG(cost) FROM trips)` повертає один рядок з одним стовпцем, тобто одне значення, приблизно `1241.85`. Його називають **скалярним підзапитом (scalar subquery)**. Після його виконання зовнішній запит стає `WHERE cost > 1241.85`. Скалярний підзапит можна використати всюди, де підходить одне значення, зокрема й у списку `SELECT`:

```sql
SELECT city,
       cost,
       ROUND(cost - (SELECT AVG(cost) FROM trips), 2) AS above_average
FROM trips
WHERE country = 'Japan'
ORDER BY id;
```

Результат:

```text
+-------+---------+---------------+
| city  | cost    | above_average |
+-------+---------+---------------+
| Tokyo | 3150.00 |       1908.15 |
| Kyoto |    NULL |          NULL |
+-------+---------+---------------+
```

У Кіото в обох стовпцях `NULL`, бо `NULL` мінус число дорівнює `NULL`. Підзапити вміють набагато більше, і більше про них покаже урок 3.07. MySQL також має віконні функції та `WITH ROLLUP` для інших видів зведень, але в цьому курсі вони тобі не потрібні.

### Збираємо все разом

Звіт для твого журналу: для поїздок з відомою вартістю один рядок на кожну країну, з кількістю поїздок, загальною вартістю та середньою вартістю за ніч. Показуй лише країни, де загальні витрати перевищують `1000`, і показуй три найдорожчі.

```sql
SELECT country,
       COUNT(*) AS trips,
       SUM(cost) AS total,
       ROUND(SUM(cost) / SUM(nights), 2) AS per_night
FROM trips
WHERE cost IS NOT NULL
GROUP BY country
HAVING SUM(cost) > 1000
ORDER BY total DESC
LIMIT 3;
```

Результат:

```text
+--------------+-------+---------+-----------+
| country      | trips | total   | per_night |
+--------------+-------+---------+-----------+
| Japan        |     1 | 3150.00 |    262.50 |
| Brazil       |     1 | 2480.00 |    248.00 |
| South Africa |     1 | 2210.00 |    245.56 |
+--------------+-------+---------+-----------+
```

Простеж порядок виконання: `FROM` і `WHERE` беруть поїздки з вартістю, `GROUP BY` створює одну групу на країну, `HAVING` відкидає малі, `SELECT` обчислює чотири стовпці, `ORDER BY` і `LIMIT` вибирають першу трійку. Зверни увагу на `SUM(cost) / SUM(nights)`: він ділить загальну вартість країни на загальну кількість її ночей.

## 🛠 Спробуй сам

Почни з Підготовки цього уроку (`setup-3-05.sql`). Кожна вправа незалежна.

1. Порахуй поїздки, що коштують більше за `500`, і додай їхню вартість. Назви стовпці `trips` і `total`.
   Очікуваний результат: один рядок: `6` і `10291.15`.
2. Покажи три країни з найбільшою кількістю ночей: країну та суму `nights` як `nights`. Якщо дві країни мають однакову суму, першою йде та, що раніше за алфавітом.
   Очікуваний результат: три рядки: `Japan 19`, `Brazil 10`, `Portugal 9`.
3. Для кожного року покажи рік, кількість поїздок як `trips`, кількість поїздок з відомою вартістю як `with_cost` і загальну вартість як `total`, відсортовані за роком.
   Очікуваний результат: два рядки: `2024 5 5 7101.25` і `2025 5 4 4075.40`.
4. Віднеси кожну поїздку до цінового класу, як `class`: `cheap` нижче `500`, `normal` від `500` до менше ніж `2000`, `expensive` від `2000`, і `unknown`, коли вартість `NULL`. Покажи класи з кількістю поїздок у кожному, відсортовані за класом.
   Очікуваний результат: чотири рядки: `cheap 3`, `expensive 3`, `normal 3`, `unknown 1`.
5. Покажи місто й кількість ночей для поїздок, які довші за середню кількість ночей, відсортовані за `id`. Використай підзапит.
   Очікуваний результат: чотири рядки: `São Paulo 10`, `Tokyo 12`, `Kyoto 7`, `Cape Town 9`.

:::solution
```sql
-- 1.
SELECT COUNT(*) AS trips, SUM(cost) AS total
FROM trips
WHERE cost > 500;

-- 2.
SELECT country, SUM(nights) AS nights
FROM trips
GROUP BY country
ORDER BY nights DESC, country
LIMIT 3;

-- 3.
SELECT YEAR(start_date) AS year,
       COUNT(*) AS trips,
       COUNT(cost) AS with_cost,
       SUM(cost) AS total
FROM trips
GROUP BY YEAR(start_date)
ORDER BY year;

-- 4.
SELECT CASE
         WHEN cost IS NULL THEN 'unknown'
         WHEN cost < 500 THEN 'cheap'
         WHEN cost < 2000 THEN 'normal'
         ELSE 'expensive'
       END AS class,
       COUNT(*) AS trips
FROM trips
GROUP BY class
ORDER BY class;

-- 5.
SELECT city, nights
FROM trips
WHERE nights > (SELECT AVG(nights) FROM trips)
ORDER BY id;
```
:::

## 🧾 Підсумок

- Агрегат (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`) перетворює багато рядків на одне значення. `COUNT(*)` рахує рядки, `COUNT(column)` пропускає `NULL`, `COUNT(DISTINCT column)` рахує різні значення.
- Агрегати ігнорують `NULL`, тому `AVG` ділить на кількість відомих значень. Якщо жоден рядок не підходить, `COUNT` дає `0`, а решта — `NULL`.
- `GROUP BY` створює один рядок на групу. Кожен стовпець у `SELECT` має бути в `GROUP BY` або всередині агрегату, інакше буде `ERROR 1055`.
- `WHERE` фільтрує рядки до групування, а `HAVING` фільтрує групи після нього.
- MySQL працює в порядку `FROM`, `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `ORDER BY`, `LIMIT`. Це пояснює, чому `WHERE` не може використовувати агрегати чи псевдоніми.
- `CASE WHEN ... THEN ... ELSE ... END` вибирає значення для кожного рядка і працює всередині `SUM` і `COUNT`, щоб рахувати за умовою.
- Скалярний підзапит `(SELECT AVG(cost) FROM trips)` виконується першим і дає одне значення, яке використовує зовнішній запит.

## ⚠️ Типові помилки

**Використання `HAVING` для умови на рядок.** `HAVING` бачить лише згрупований результат, у якому немає стовпця `nights`:

```sql
SELECT country, COUNT(*) AS trips
FROM trips
GROUP BY country
HAVING nights > 5;
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1054 (42S22): Unknown column 'nights' in 'having clause'
```

Відфільтруй рядки за допомогою `WHERE nights > 5` до групування або використай у `HAVING` агрегат, як-от `HAVING SUM(nights) > 5`.

**Обчислення середнього вручну за допомогою `COUNT(*)`.** Результат неправильний, і помилки немає:

```sql
SELECT SUM(cost) / COUNT(*) AS wrong, AVG(cost) AS right_one
FROM trips;
```

Результат:

```text
+-------------+-------------+
| wrong       | right_one   |
+-------------+-------------+
| 1117.665000 | 1241.850000 |
+-------------+-------------+
```

`COUNT(*)` рахує Кіото, але `SUM(cost)` не містить його вартості. Використовуй `AVG(cost)` або `SUM(cost) / COUNT(cost)`.

**Забутий `ELSE` у `CASE`, який підсумовується.** Без `ELSE` рядки, що не підходять, дають `NULL`, а сума самих лише `NULL` — це `NULL`, а не `0`:

```sql
SELECT SUM(CASE WHEN nights > 100 THEN 1 END) AS without_else,
       SUM(CASE WHEN nights > 100 THEN 1 ELSE 0 END) AS with_else
FROM trips;
```

Результат:

```text
+--------------+-----------+
| without_else | with_else |
+--------------+-----------+
|         NULL |         0 |
+--------------+-----------+
```

Додай `ELSE 0` або обгорни результат у `COALESCE(..., 0)`, що замінює `NULL` на `0`.

**Скалярний підзапит, який повертає кілька рядків.** Порівняння за допомогою `>` потребує одного значення:

```sql
SELECT city, cost
FROM trips
WHERE cost > (SELECT cost FROM trips WHERE country = 'Japan');
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1242 (21000): Subquery returns more than 1 row
```

Японія має дві поїздки, тож підзапит дає два значення. Зроби так, щоб він повертав одне: використай агрегат, `(SELECT MIN(cost) FROM trips WHERE country = 'Japan')`, або умову, якій відповідає один рядок.

## ❓ Вікторина

```quiz
- question: "У таблиці десять поїздок, і в однієї вартість `NULL`. Що повертає `COUNT(cost)`?"
  options: ["10", "9", "1", "`NULL`"]
  answer: 1
  explanation: "`COUNT(column)` рахує лише рядки, де стовпець не `NULL`. `COUNT(*)` повернув би 10."
- question: "Тобі потрібні лише країни з більш ніж однією поїздкою. У якому виразі стоїть `COUNT(*) > 1`?"
  options: ["`WHERE`", "`GROUP BY`", "`HAVING`", "`LIMIT`"]
  answer: 2
  explanation: "`HAVING` фільтрує групи після обчислення агрегатів. `WHERE` виконується до появи груп."
- question: "Чому `WHERE cost > AVG(cost)` дає помилку?"
  options: ["`WHERE` виконується до обчислення агрегатів", "`AVG` працює лише з `GROUP BY`", "`cost` не можна порівнювати з числом", "`AVG` ігнорує `NULL`"]
  answer: 0
  explanation: "MySQL спочатку фільтрує рядки за допомогою `WHERE`, тож середнього ще не існує. Підзапит обчислює його першим."
- question: "Запит вибирає `country`, `city` і `COUNT(*)` та групує лише за `country`. Чому MySQL його відхиляє?"
  options: ["`COUNT(*)` має стояти першим", "`GROUP BY` дозволяє лише один стовпець", "`city` має бути в `WHERE`", "У країни може бути кілька міст, тому не зрозуміло, яке одне `city` брати для групи"]
  answer: 3
  explanation: "Результат має один рядок на країну, і MySQL не може вибрати між містами групи. Згрупуй ще й за `city` або використай агрегат."
- question: "Що повертає `CASE WHEN nights >= 7 THEN 'long' END` для поїздки на 3 ночі?"
  options: ["`'short'`", "`NULL`", "Помилку", "Порожній текст"]
  answer: 1
  explanation: "Жодна умова не підходить, а `ELSE` немає, тому результат — `NULL`."
```
