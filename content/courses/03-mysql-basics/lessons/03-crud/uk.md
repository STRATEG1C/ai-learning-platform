---
title: "CRUD: INSERT, SELECT, UPDATE, DELETE"
summary: Додавай, читай, змінюй і видаляй рядки чотирма базовими інструкціями SQL, зрозумій NULL і захисти дані від пропущеного WHERE.
---

## 🎯 Мета

Таблиця корисна, лише коли в ній є дані. Майже кожен застосунок робить з даними чотири речі: додає нові записи, показує їх, змінює та видаляє. У SQL для кожної з них є своя інструкція.

У цьому уроці ти навчишся:

- додавати один або багато рядків за допомогою `INSERT`
- читати стовпці та обчислювані значення за допомогою `SELECT`
- працювати з `NULL` і перевіряти його через `IS NULL`
- змінювати та видаляти рядки за допомогою `UPDATE` і `DELETE`
- захищатися від забутого `WHERE` і читати поширені помилки

## 📖 Пояснення

### Чотири операції

Чотири базові операції з даними називають **CRUD**:

| Літера | Операція | Інструкція SQL |
|---|---|---|
| **C** | Створити (create) нові рядки | `INSERT` |
| **R** | Прочитати (read) рядки | `SELECT` |
| **U** | Змінити (update) рядки | `UPDATE` |
| **D** | Видалити (delete) рядки | `DELETE` |

Вебзастосунки здебільшого складаються з CRUD: користувач реєструється (create), відкриває профіль (read), редагує його (update) і видаляє акаунт (delete).

### Підготовка

Відтепер кожен урок починається з кроку **Підготовка**, щоб ти міг почати будь-який урок із відомого стану. Збережи це як `setup-3-03.sql`. Файл видаляє базу даних (database) `travel_journal` разом з усім умістом, створює її знову порожньою та створює таблицю (table) `trips` у вигляді з уроку 3.02. У базі лише навчальні дані, тож почати знову безпечно:

```sql
-- file: setup-3-03.sql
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
```

Запусти його командою з уроку 3.02 (у теці з файлом):

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-03.sql
```

У Windows: `cmd /c "docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < setup-3-03.sql"`. Потім відкрий клієнт одразу з обраною базою даних:

```bash
docker exec -it journey-mysql mysql -u root -p travel_journal
```

### INSERT: додавання рядків

`INSERT INTO` додає рядок (row). Ти вказуєш таблицю, стовпці (columns) і значення (values) в тому самому порядку:

```sql
INSERT INTO trips (city, country, start_date, nights, cost)
VALUES ('Lisbon', 'Portugal', '2024-03-14', 5, 640.00);
```

Результат:

```text
Query OK, 1 row affected
```

Кілька правил для значень:

- **Текст і дати** беруть в одинарні лапки: `'Lisbon'`, `'2024-03-14'`. Дату записують як `YYYY-MM-DD`. (Одинарні лапки: це стандарт SQL. У MySQL подвійні лапки теж працюють, але інші бази даних читають їх як імена.)
- **Числа** пишуть без лапок: `5`, `640.00`.
- **Відсутнє значення** записують як `NULL`, без лапок.

Ми не вказали `id`, `is_favorite` і `notes`. MySQL сам заповнив `id` завдяки `AUTO_INCREMENT` і використав `DEFAULT` для `is_favorite` (`FALSE`). Для `notes` немає значення за замовчуванням, тому там `NULL`. Можна запитати, який id створився:

```sql
SELECT LAST_INSERT_ID();
```

Результат:

```text
+------------------+
| LAST_INSERT_ID() |
+------------------+
|                1 |
+------------------+
```

Це число потрібне, коли твій код на Python додає рядок, а потім хоче на нього послатися. Після `INSERT` з кількома рядками `LAST_INSERT_ID()` повертає id **першого** нового рядка, а не останнього.

**Навіщо вказувати стовпці?** SQL дозволяє писати `INSERT INTO trips VALUES (...)`, з кожним значенням у порядку таблиці, але так робити не варто. Якщо хтось потім додасть стовпець або змінить їхній порядок, твоя інструкція (statement) зламається або, що гірше, запише значення не в ті стовпці. З названими стовпцями інструкція означає те саме завжди.

Щоб додати кілька рядків, напиши кілька списків значень через коми в одній інструкції. Це коротше й швидше, ніж багато інструкцій:

```sql
INSERT INTO trips (city, country, start_date, nights, cost)
VALUES
  ('Kraków', 'Poland', '2024-05-02', 3, 310.50),
  ('São Paulo', 'Brazil', '2024-07-20', 10, 2480.00),
  ('Lisbon', 'Portugal', '2024-09-05', 4, 520.75);
```

Результат:

```text
Query OK, 3 rows affected
Records: 3  Duplicates: 0  Warnings: 0
```

`3 rows affected` це кількість нових рядків. Другий рядок містить додаткову інформацію, яка нам не знадобиться.

:::note
Кожна інструкція зберігається **одразу**. Після `Query OK` зміна остаточна, і кнопки «скасувати» немає. В уроці 3.09 показано, як згрупувати інструкції, щоб їх можна було скасувати.
:::

### Початкові дані: десять поїздок для роботи

Наступним урокам потрібно більше даних. Збережи це як `seed-trips.sql`. Файл починається з `TRUNCATE TABLE trips`, що очищає таблицю та починає id знову з 1 (з `TRUNCATE` ти ще зустрінешся нижче), а потім додає десять поїздок. Два міста трапляються двічі, а в однієї запланованої поїздки ще немає вартості:

```sql
-- file: seed-trips.sql
TRUNCATE TABLE trips;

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

Запусти його так само, як файл підготовки. Десять рядків містять і рядки, які ми додали вручну, а файл замінює їх, тож дані в усіх однакові:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < seed-trips.sql
```

Тексти «São Paulo» і «Kraków» працюють, бо таблиця використовує `utf8mb4`. Коли захочеш повернутися до цих даних, запусти `seed-trips.sql` ще раз. Наступні уроки починаються з цих початкових даних.

### SELECT: читання рядків

`SELECT` читає дані. Зірочка `*` означає «усі стовпці»:

```sql
SELECT * FROM trips ORDER BY id;
```

Результат:

```text
+----+------------+--------------+------------+--------+---------+-------------+---------+
| id | city       | country      | start_date | nights | cost    | is_favorite | notes   |
+----+------------+--------------+------------+--------+---------+-------------+---------+
|  1 | Lisbon     | Portugal     | 2024-03-14 |      5 |  640.00 |           1 | NULL    |
|  2 | Kraków     | Poland       | 2024-05-02 |      3 |  310.50 |           0 | NULL    |
|  3 | São Paulo  | Brazil       | 2024-07-20 |     10 | 2480.00 |           0 | NULL    |
|  4 | Lisbon     | Portugal     | 2024-09-05 |      4 |  520.75 |           0 | NULL    |
|  5 | Tokyo      | Japan        | 2024-10-11 |     12 | 3150.00 |           1 | NULL    |
|  6 | Kraków     | Poland       | 2025-01-09 |      2 |  180.00 |           0 | NULL    |
|  7 | Reykjavik  | Iceland      | 2025-02-21 |      4 | 1290.40 |           0 | NULL    |
|  8 | Berlin     | Germany      | 2025-04-18 |      3 |  395.00 |           0 | NULL    |
|  9 | Kyoto      | Japan        | 2025-06-05 |      7 |    NULL |           0 | Planned |
| 10 | Cape Town  | South Africa | 2025-09-12 |      9 | 2210.00 |           1 | NULL    |
+----+------------+--------------+------------+--------+---------+-------------+---------+
```

`ORDER BY id` сортує результат запиту (result set) за `id`. Без нього MySQL може повернути рядки в будь-якому порядку, тому ми використовуємо його в кожному прикладі, а урок 3.04 пояснює це докладно. Зверни увагу, що `BOOLEAN` показується як `1` і `0`, а відсутні значення показуються як `NULL`.

`SELECT *` годиться для швидкого погляду, але програма має **називати потрібні їй стовпці**. Так передається менше даних, і запит продовжує працювати, коли хтось додає стовпець. Ти також можеш перейменувати стовпець у результаті через `AS` і рахувати за стовпцями:

```sql
SELECT city, nights, ROUND(cost / nights, 2) AS cost_per_night
FROM trips
ORDER BY id;
```

Результат:

```text
+------------+--------+----------------+
| city       | nights | cost_per_night |
+------------+--------+----------------+
| Lisbon     |      5 |         128.00 |
| Kraków     |      3 |         103.50 |
| São Paulo  |     10 |         248.00 |
| Lisbon     |      4 |         130.19 |
| Tokyo      |     12 |         262.50 |
| Kraków     |      2 |          90.00 |
| Reykjavik  |      4 |         322.60 |
| Berlin     |      3 |         131.67 |
| Kyoto      |      7 |           NULL |
| Cape Town  |      9 |         245.56 |
+------------+--------+----------------+
```

Вираз `cost / nights` у кожному рядку ділить вартість на кількість ночей. `ROUND(x, 2)` округлює до 2 знаків після коми. `AS cost_per_night` це **псевдонім стовпця** (column alias): нова назва для стовпця результату. Псевдонім існує лише в цьому результаті, а таблиця не змінюється. Зверни увагу на `NULL` для запланованої поїздки: обчислення з невідомим значенням дає невідомий результат.

`DISTINCT` прибирає з результату рядки, що повторюються. У яких країнах ти побував?

```sql
SELECT DISTINCT country FROM trips ORDER BY country;
```

Результат:

```text
+--------------+
| country      |
+--------------+
| Brazil       |
| Germany      |
| Iceland      |
| Japan        |
| Poland       |
| Portugal     |
| South Africa |
+--------------+
```

Щоб прочитати лише деякі рядки, додай `WHERE`. Поки що ми використовуємо його в найпростішому вигляді: стовпець дорівнює значенню. Решту покаже урок 3.04:

```sql
SELECT id, city, country, nights FROM trips WHERE id = 3;
```

Результат:

```text
+----+------------+---------+--------+
| id | city       | country | nights |
+----+------------+---------+--------+
|  3 | São Paulo  | Brazil  |     10 |
+----+------------+---------+--------+
```

Зверни увагу на один знак `=`. У SQL один знак дорівнює порівнює. Порядок виразів (clauses) фіксований: `SELECT`, `FROM`, `WHERE`, `ORDER BY`.

### NULL: відсутнє значення

`NULL` означає «немає значення» або «невідомо». Це не нуль і не порожній текст. Запланована поїздка до Кіото має `NULL` замість вартості, бо ми ще її не знаємо.

Щоб знайти рядки з `NULL`, потрібно використовувати `IS NULL`:

```sql
SELECT id, city, cost FROM trips WHERE cost IS NULL;
```

Результат:

```text
+----+-------+------+
| id | city  | cost |
+----+-------+------+
|  9 | Kyoto | NULL |
+----+-------+------+
```

Протилежне до нього це `IS NOT NULL`. Чому не `= NULL`? Бо `NULL` означає «невідомо», а порівняння з невідомим значенням невідоме, а не істинне:

```sql
SELECT id, city FROM trips WHERE cost = NULL;
```

Результат:

```text
Empty set
```

Жоден рядок не підходить, хоча в Кіото немає вартості. Навіть `NULL = NULL` не є істинним:

```sql
SELECT NULL = NULL, 1 + NULL;
```

Результат:

```text
+-------------+----------+
| NULL = NULL | 1 + NULL |
+-------------+----------+
|        NULL |     NULL |
+-------------+----------+
```

:::warning
`WHERE cost = NULL` ніколи не повертає рядків і не видає помилки. Завжди пиши `IS NULL` або `IS NOT NULL`.
:::

### UPDATE: зміна рядків

`UPDATE` змінює наявні рядки. `SET` вказує, які стовпці отримують які значення, а `WHERE` вказує, які рядки. Заповнимо вартість поїздки до Кіото:

```sql
UPDATE trips SET cost = 1450.00 WHERE id = 9;
```

Результат:

```text
Query OK, 1 row affected
Rows matched: 1  Changed: 1  Warnings: 0
```

`Rows matched` це скільки рядків знайшов `WHERE`, а `Changed` це скільки з них справді отримали нове значення. Якщо виконати ту саму інструкцію ще раз, значення вже буде там:

```sql
UPDATE trips SET cost = 1450.00 WHERE id = 9;
```

Результат:

```text
Query OK, 0 rows affected
Rows matched: 1  Changed: 0  Warnings: 0
```

Можна задати кілька стовпців через коми, а нове значення може використовувати старе:

```sql
UPDATE trips
SET nights = nights + 1, is_favorite = TRUE
WHERE id = 8;
```

Результат:

```text
Query OK, 1 row affected
Rows matched: 1  Changed: 1  Warnings: 0
```

`WHERE` може підійти до багатьох рядків, і тоді зміняться всі вони. Обидві поїздки до Польщі отримують примітку:

```sql
UPDATE trips SET notes = 'Cold in winter' WHERE country = 'Poland';
```

Результат:

```text
Query OK, 2 rows affected
Rows matched: 2  Changed: 2  Warnings: 0
```

### DELETE: видалення рядків

`DELETE FROM` видаляє рядки, що підходять під `WHERE`. Спочатку ми додаємо поїздку помилково, а потім видаляємо її:

```sql
INSERT INTO trips (city, country, start_date)
VALUES ('Atlantis', 'Nowhere', '2025-12-24');
SELECT id, city, country, nights FROM trips WHERE id = 11;
```

Результат:

```text
+----+----------+---------+--------+
| id | city     | country | nights |
+----+----------+---------+--------+
| 11 | Atlantis | Nowhere |      1 |
+----+----------+---------+--------+
```

Гарна звичка: **спочатку виконати `SELECT` з тим самим `WHERE`** і перевірити, що він показує саме ті рядки, які ти хочеш видалити. Потім заміни `SELECT ... ` на `DELETE`:

```sql
DELETE FROM trips WHERE id = 11;
```

Результат:

```text
Query OK, 1 row affected
```

`TRUNCATE TABLE trips` видаляє **всі** рядки одразу та скидає лічильник `AUTO_INCREMENT`. Для цілої таблиці він швидший за `DELETE`, але підходить лише для таблиць, які потрібно очистити повністю.

### Пропущений WHERE

`UPDATE` і `DELETE` без `WHERE` діють на **кожен рядок**. `DELETE FROM trips;` очищає таблицю, а `UPDATE trips SET cost = 0;` змінює всі вартості. MySQL не питає «ти впевнений?», і скасувати не можна. Тебе захищають дві звички:

1. Спочатку пиши `WHERE`. Виконай `SELECT` з тим самим `WHERE`, перевір рядки й лише потім використовуй `UPDATE` або `DELETE`.
2. Запускай клієнт з `--safe-updates` (або `-U`). У цьому режимі MySQL відмовляється виконувати `UPDATE` або `DELETE`, у `WHERE` яких немає ключового стовпця, наприклад `id`:

```bash
docker exec -it journey-mysql mysql -U -u root -p travel_journal
```

```sql
DELETE FROM trips;
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1175 (HY000): You are using safe update mode and you tried to update a table without a WHERE that uses a KEY column. 
```

Інструкція нічого не робить. Цей режим є доброю звичкою для бази даних, яка має значення. Оскільки йому потрібен ключ, він відмовляє і для `WHERE country = 'Poland'`. На цих уроках можна працювати без нього, але завжди перевіряй свій `WHERE`.

### Помилки, які тобі трапляться

Коли інструкція порушує правило з уроку 3.02, MySQL відмовляє та каже чому. Рядок не додається, а таблиця не змінюється. Ось чотири типові помилки. Додавання тієї самої поїздки двічі порушує правило `UNIQUE`:

```sql
INSERT INTO trips (city, country, start_date)
VALUES ('Lisbon', 'Portugal', '2024-03-14');
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1062 (23000): Duplicate entry 'Lisbon-2024-03-14' for key 'trips.uq_trips_city_start'
```

Та сама помилка з `for key 'trips.PRIMARY'` з'являється, коли ти задаєш `id`, який уже існує. Пропущено обов'язковий стовпець (у `city` немає `DEFAULT`):

```sql
INSERT INTO trips (country, start_date)
VALUES ('Norway', '2025-08-01');
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1364 (HY000): Field 'city' doesn't have a default value
```

Текст довший, ніж дозволяє стовпець (`REPEAT('a', 101)` робить текст зі 101 літери):

```sql
INSERT INTO trips (city, country, start_date)
VALUES (REPEAT('a', 101), 'Norway', '2025-08-01');
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1406 (22001): Data too long for column 'city' at row 1
```

Значення, що порушує правило `CHECK`:

```sql
INSERT INTO trips (city, country, start_date, nights)
VALUES ('Oslo', 'Norway', '2025-08-01', 0);
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 3819 (HY000): Check constraint 'chk_trips_nights' is violated.
```

Ці помилки твої друзі: вони не дають поганим даним потрапити в таблицю. Прочитай повідомлення, знайди стовпець або правило та виправ інструкцію.

:::tip
В уроці 3.11 твій код на Python перехоплюватиме ці помилки та показуватиме користувачеві дружнє повідомлення. Поки що навчися їх читати.
:::

## 🛠 Спробуй сам

Почни з початкових даних: запусти `seed-trips.sql`. Вправи спираються одна на одну за порядком: вправа 1 додає поїздку до Рима, а вправа 5 знову її видаляє.

1. Додай поїздку до Рима, Італія, з початком `2025-10-03`, на 4 ночі, з вартістю `520.00`. Потім прочитай її назад через `SELECT id, city, nights FROM trips WHERE id = 11;`.
   Очікуваний результат: один рядок: `11`, `Rome`, `4`.
2. Покажи місто та вартість за ніч, округлену до 2 знаків, як `per_night`, для поїздок до Португалії, відсортовано за `id`.
   Очікуваний результат: два рядки: `Lisbon 128.00` і `Lisbon 130.19`.
3. Виведи кожну країну з поїздок по одному разу, відсортовано за алфавітом.
   Очікуваний результат: вісім рядків, від `Brazil` до `South Africa`. `Italy` є в списку через вправу 1. (На свіжих початкових даних буде сім рядків, без `Italy`.)
4. Знайди поїздки без вартості, встанови вартість поїздки з `id` 9 рівною `1450.00` і прочитай рядок назад.
   Очікуваний результат: один рядок `9 Kyoto` для першого запиту, потім `Rows matched: 1  Changed: 1` і рядок з `1450.00`.
5. Видали поїздку до Рима (після перевірки через `SELECT`) і переконайся, що `id = 11` зник.
   Очікуваний результат: перший `SELECT` показує рядок з Римом, `DELETE` виводить `Query OK, 1 row affected`, а останній `SELECT` не повертає рядків (`Empty set`).

:::solution
```sql
-- 1.
INSERT INTO trips (city, country, start_date, nights, cost)
VALUES ('Rome', 'Italy', '2025-10-03', 4, 520.00);
SELECT id, city, nights FROM trips WHERE id = 11;

-- 2.
SELECT city, ROUND(cost / nights, 2) AS per_night
FROM trips
WHERE country = 'Portugal'
ORDER BY id;

-- 3.
SELECT DISTINCT country FROM trips ORDER BY country;

-- 4.
SELECT id, city FROM trips WHERE cost IS NULL;
UPDATE trips SET cost = 1450.00 WHERE id = 9;
SELECT id, city, cost FROM trips WHERE id = 9;

-- 5.
SELECT id, city FROM trips WHERE id = 11;
DELETE FROM trips WHERE id = 11;
SELECT id, city FROM trips WHERE id = 11;
```
:::

## 🧾 Підсумок

- CRUD розшифровується як create, read, update, delete (створити, прочитати, змінити, видалити): `INSERT`, `SELECT`, `UPDATE`, `DELETE`.
- `INSERT INTO trips (columns) VALUES (...), (...)` додає рядки. Завжди вказуй стовпці. `AUTO_INCREMENT` і `DEFAULT` заповнюють решту.
- `SELECT` читає стовпці, псевдоніми через `AS` і обчислення. `DISTINCT` прибирає повтори, `WHERE id = 3` вибирає рядки, а `ORDER BY` сортує.
- `NULL` означає «невідомо». Використовуй `IS NULL` та `IS NOT NULL`, ніколи `= NULL`.
- `UPDATE ... SET ... WHERE ...` і `DELETE FROM ... WHERE ...` змінюють і видаляють рядки. `Rows matched` та `Changed` показують, що сталося.
- Без `WHERE` інструкції `UPDATE` і `DELETE` діють на кожен рядок. Спочатку виконуй `SELECT` з тим самим `WHERE` і розглянь `--safe-updates`.

## ⚠️ Типові помилки

**Текст без лапок.** MySQL читає слово без лапок як назву стовпця:

```sql
INSERT INTO trips (city, country, start_date)
VALUES (Oslo, 'Norway', '2025-08-01');
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1054 (42S22): Unknown column 'Oslo' in 'field list'
```

Бери текст і дати в одинарні лапки: `'Oslo'`.

**Дата в неправильному форматі.** SQL очікує `YYYY-MM-DD`:

```sql
INSERT INTO trips (city, country, start_date)
VALUES ('Oslo', 'Norway', '01.08.2025');
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1292 (22007): Incorrect date value: '01.08.2025' for column 'start_date' at row 1
```

Пиши `'2025-08-01'`.

**Використання `==`, як у Python.**

```sql
SELECT city FROM trips WHERE id == 3;
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1064 (42000): You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '== 3' at line 1
```

У SQL порівнює один `=`: `WHERE id = 3`.

**Забутий `WHERE` в `UPDATE`.** Ти хочеш змінити одну вартість, а змінюєш усі:

```sql
UPDATE trips SET cost = 0;
```

Результат:

```text
Query OK, 10 rows affected
Rows matched: 10  Changed: 10  Warnings: 0
```

Усі десять вартостей тепер дорівнюють `0.00`, і скасувати не можна. Запусти `seed-trips.sql`, щоб повернути дані. У справжній базі даних тобі знадобилася б резервна копія. Тому спочатку виконуй `SELECT`.

## ❓ Вікторина

```quiz
- question: "У поїздки вартість `NULL`. Що поверне `WHERE cost = NULL`?"
  options: ["Цю поїздку", "Усі поїздки, у яких є вартість", "Жодного рядка і жодної помилки", "Помилку про `NULL`"]
  answer: 2
  explanation: "Порівняння з `NULL` ніколи не буває істинним, тож жоден рядок не підходить. Щоб знайти поїздку, використай `IS NULL`."
- question: "`UPDATE` показує `Rows matched: 3  Changed: 2`. Що це означає?"
  options: ["Знайдено три рядки, і два з них отримали нове значення", "Знайдено два рядки, і три змінено", "Три рядки змінено, а два пропущено", "У трьох рядках змінилися два стовпці"]
  answer: 0
  explanation: "`Rows matched` рахує рядки, які знайшов `WHERE`. `Changed` рахує ті, де нове значення відрізнялося від старого."
- question: "Ти хочеш виконати `DELETE FROM trips WHERE country = 'Japan';`. Який перший крок найбезпечніший?"
  options: ["Виконати `TRUNCATE TABLE trips;`", "Виконати `SELECT * FROM trips WHERE country = 'Japan';`", "Виконати `DELETE` без `WHERE`, щоб перевірити", "Перезапустити контейнер"]
  answer: 1
  explanation: "`SELECT` з тим самим `WHERE` показує рядки, які видалив би `DELETE`, нічого не змінюючи."
- question: "Чому в `INSERT` треба вказувати стовпці?"
  options: ["Цього вимагає MySQL", "Інструкція виконується швидше", "Вона лишається правильною, коли в таблиці з'являється новий стовпець", "Можна не ставити лапки"]
  answer: 2
  explanation: "З названими стовпцями кожне значення потрапляє в той стовпець, для якого воно призначене, навіть після зміни стовпців таблиці."
- question: "Яка інструкція додає поїздку так, що `nights` стає `1`, з таблицею з цього уроку?"
  options: ["Не вказувати `nights`: використається `DEFAULT`", "Вказати `nights` як `NULL`", "Вказати `nights` як порожній текст", "Це неможливо"]
  answer: 0
  explanation: "`nights` має `NOT NULL DEFAULT 1`. Якщо `INSERT` його пропускає, MySQL використовує 1. `NULL` відхиляється."
```
