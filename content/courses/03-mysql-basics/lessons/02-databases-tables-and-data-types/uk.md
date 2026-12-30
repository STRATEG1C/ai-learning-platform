---
title: Бази даних, таблиці та типи даних
summary: Створюй і видаляй бази даних, проєктуй таблицю trips з правильними типами даних і обмеженнями, змінюй її через ALTER TABLE і зберігай схему у файлі .sql.
---

## 🎯 Мета

Щоб база даних могла зберігати дані, потрібно описати її форму: які є таблиці, які стовпці в кожній і який вид даних приймає кожен стовпець. Цей опис називається **схемою (schema)**, а ретельно продумана схема запобігає багатьом помилкам ще до того, як вони з'являться.

На цьому уроці ти навчишся:

- створювати базу даних, переключатися на неї та видаляти її
- створювати таблицю та вибирати тип даних для кожного стовпця
- додавати до стовпців правила за допомогою обмежень, таких як `NOT NULL` і `PRIMARY KEY`
- переглядати та змінювати таблицю через `DESCRIBE` і `ALTER TABLE`
- зберігати схему у файлі `.sql` і запускати її через Docker

## 📖 Пояснення

Запусти контейнер, якщо він не працює (`docker start journey-mysql`), і відкрий клієнт, як на уроці 3.01: `docker exec -it journey-mysql mysql -u root -p`.

### Бази даних

Один сервер MySQL містить багато **баз даних (databases)**. База даних — це іменована група таблиць, зазвичай по одній на застосунок. Команду, яка їх показує, ти вже знаєш:

```sql
SHOW DATABASES;
```

Результат:

```text
+--------------------+
| Database           |
+--------------------+
| information_schema |
| mysql              |
| performance_schema |
| sys                |
| travel_journal     |
+--------------------+
```

`CREATE DATABASE` створює нову базу. Ми створюємо навчальну базу, яку потім можна видалити:

```sql
CREATE DATABASE playground CHARACTER SET utf8mb4;
```

Результат:

```text
Query OK, 1 row affected (0.01 sec)
```

`Query OK` означає, що інструкція (statement) спрацювала, а `1 row affected` показує кількість змін. Час у дужках — лише приклад. Тепер ми кажемо клієнту, у якій базі даних працювати:

```sql
USE playground;
SELECT DATABASE();
```

Результат:

```text
+------------+
| DATABASE() |
+------------+
| playground |
+------------+
```

`USE` встановлює **поточну базу даних (current database)**. Кожна таблиця, яку ти тепер створюєш або запитуєш, належить їй, доки ти знову не виконаєш `USE`. `DATABASE()` показує поточну базу. Щоб видалити базу даних з усім вмістом, використовуй `DROP DATABASE`:

```sql
DROP DATABASE playground;
```

:::warning
`DROP DATABASE` не можна скасувати, і вона не питає «ти впевнений?». Усі таблиці та рядки всередині зникають одразу. Прочитай назву двічі.
:::

А що, якщо бази даних не існує або вона вже існує? MySQL зупиняється з помилкою:

```sql
DROP DATABASE playground;
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1008 (HY000): Can't drop database 'playground'; database doesn't exist
```

Для скриптів, які ти запускаєш багато разів, додавай `IF EXISTS` до `DROP` та `IF NOT EXISTS` до `CREATE`. Тоді інструкція нічого не робить і не видає помилку, коли робити нічого:

```sql
DROP DATABASE IF EXISTS playground;
CREATE DATABASE IF NOT EXISTS travel_journal;
SHOW WARNINGS;
```

Результат:

```text
+-------+------+---------------------------------------------------------+
| Level | Code | Message                                                 |
+-------+------+---------------------------------------------------------+
| Note  | 1007 | Can't create database 'travel_journal'; database exists |
+-------+------+---------------------------------------------------------+
```

Друга інструкція пропустила створення, бо `travel_journal` існує з уроку 3.01. MySQL повідомляє про це **попередженням (warning)**, а `SHOW WARNINGS` його показує. Попередження — це не помилка.

### Набори символів

**Набір символів (character set)** визначає, які символи може зберігати текстовий стовпець. Вище ми використали `CHARACTER SET utf8mb4`. Це версія UTF-8 у MySQL, кодування, яке ти вже знаєш з уроку 1.25 про роботу з файлами. Воно зберігає всі мови, «São Paulo», «Kraków» та емодзі. У MySQL 8.4 воно вже є типовим, і це можна перевірити:

```sql
USE travel_journal;
SELECT @@character_set_database;
```

Результат:

```text
+--------------------------+
| @@character_set_database |
+--------------------------+
| utf8mb4                  |
+--------------------------+
```

:::note
У MySQL старіша назва `utf8` означає обмежену версію, яка не може зберігати емодзі. Використовуй `utf8mb4`, і цієї проблеми у тебе не буде.
:::

### Твоя перша таблиця

**Таблицю (table)** створює `CREATE TABLE`: назва, а потім стовпці в дужках. Кожен стовпець має назву та **тип даних (data type)**. Починаємо з маленької таблиці `trips`:

```sql
CREATE TABLE trips (
  id INT,
  city VARCHAR(100),
  country VARCHAR(100)
);
SHOW TABLES;
DESCRIBE trips;
```

Результат:

```text
+--------------------------+
| Tables_in_travel_journal |
+--------------------------+
| trips                    |
+--------------------------+
+---------+--------------+------+-----+---------+-------+
| Field   | Type         | Null | Key | Default | Extra |
+---------+--------------+------+-----+---------+-------+
| id      | int          | YES  |     | NULL    |       |
| city    | varchar(100) | YES  |     | NULL    |       |
| country | varchar(100) | YES  |     | NULL    |       |
+---------+--------------+------+-----+---------+-------+
```

`SHOW TABLES` показує таблиці поточної бази даних. `DESCRIBE trips` показує кожен стовпець: його тип, чи приймає він `NULL` (відсутність значення), та інше. Ти користуватимешся `DESCRIBE` постійно.

Ця таблиця працює, але приймає нісенітниці: подорож без міста або два рядки з однаковим id. Щоб це виправити, нам потрібні кращі типи та правила.

### Типи даних

Тип стовпця обмежує, що в ньому можна зберігати, і визначає, скільки місця він займає. Ось типи, які потрібні насамперед:

| Тип | Що зберігає | Приклад у `trips` |
|---|---|---|
| `INT` | цілі числа, приблизно ±2,1 мільярда | `nights` |
| `DECIMAL(p, s)` | точні десяткові числа | `cost` |
| `VARCHAR(n)` | текст до `n` символів | `city`, `country` |
| `TEXT` | довгий текст, без обмеження, яке ти вибираєш | `notes` |
| `DATE` | календарна дата, записується `'2024-03-14'` | `start_date` |
| `BOOLEAN` | істина або хиба | `is_favorite` |

Деякі подробиці про кожен:

- **Цілі числа.** `INT` займає 4 байти. Для менших і більших чисел є `TINYINT` (1 байт, до 127), `SMALLINT` (2 байти) і `BIGINT` (8 байтів). Якщо не впевнений(-а), використовуй `INT`.
- **`DECIMAL(p, s)`** зберігає рівно `p` цифр загалом, з яких `s` стоять після коми. `DECIMAL(8, 2)` вміщує числа до `999999.99`. Використовуй його для грошей.
- **`VARCHAR(n)` і `TEXT`.** Використовуй `VARCHAR` для короткого тексту з чітким обмеженням (імена, коди). Використовуй `TEXT` для довгого вільного тексту, наприклад нотаток.
- **`DATETIME` і `TIMESTAMP`** зберігають дату й час, наприклад `'2024-03-14 18:30:00'`. `DATETIME` зберігає значення точно в тому вигляді, у якому його записано. `TIMESTAMP` зберігається в UTC, перетворюється на часовий пояс сесії та працює лише до 2038 року.
- **`BOOLEAN`** — це інша назва для `TINYINT(1)`. MySQL зберігає `TRUE` як `1`, а `FALSE` як `0`.

Чому `DECIMAL` для грошей, а не `FLOAT` чи `DOUBLE`? Причину пояснює урок 1.05: числа з плаваючою комою — це двійкові наближення, і `0.1 + 0.2` не дорівнює точно `0.3`. Те саме відбувається в SQL, коли числа мають тип float. У MySQL число на кшталт `0.1` — це точне десяткове число, а число, записане з експонентою, як `0.1E0`, — це float:

```sql
SELECT 0.1 + 0.2;
SELECT 0.1E0 + 0.2E0;
```

Результат:

```text
+-----------+
| 0.1 + 0.2 |
+-----------+
|       0.3 |
+-----------+
+---------------------+
| 0.1E0 + 0.2E0       |
+---------------------+
| 0.30000000000000004 |
+---------------------+
```

Рахунок, неправильний на один цент, — це помилка. `DECIMAL` зберігає саме те, що ти записуєш.

Існують ще два типи, які ми поки не використовуємо. `ENUM` обмежує стовпець списком слів, а `JSON` зберігає документ JSON. Обидва мають своє місце, але звичайні стовпці — кращий початок.

### Обмеження

**Обмеження (constraint)** — це правило, яке MySQL перевіряє за тебе. Кожен `INSERT` і `UPDATE` мусить його дотримуватися, інакше завершується помилкою. Це захищає твої дані від помилок у програмах, які в них пишуть.

- **`NOT NULL`**: стовпець повинен мати значення. Без нього стовпець приймає `NULL`.
- **`DEFAULT value`**: значення, яке використовується, коли `INSERT` його не задає. `nights INT NOT NULL DEFAULT 1` означає «одна ніч, якщо не сказано інакше».
- **`PRIMARY KEY`**: кожному рядку потрібен унікальний id, щоб можна було вказати рівно на один рядок. Первинний ключ (primary key) має бути унікальним і `NOT NULL`. Урок 3.06 докладно пояснює ключі.
- **`AUTO_INCREMENT`**: MySQL заповнює стовпець `INT` числами 1, 2, 3 і так далі для кожного нового рядка. Id ти не вибираєш сам(-а).
- **`UNIQUE`**: жодні два рядки не можуть мати однакове значення (або однакову комбінацію значень). Ми використаємо його, щоб те саме місто й дату початку не можна було зберегти двічі.
- **`CHECK`**: умова, яку має задовольняти кожен рядок. Ми використаємо `nights >= 1`, щоб подорож не могла мати нуль або від'ємну кількість ночей.

### Готова таблиця trips

Тепер збираємо все разом. Замість того щоб вводити довгу інструкцію в клієнті, ми зберігаємо її у файлі. Створи на комп'ютері файл `schema.sql`:

```sql
-- file: schema.sql
-- The schema of the travel journal.

DROP TABLE IF EXISTS trips;

CREATE TABLE trips (
  id INT NOT NULL AUTO_INCREMENT,
  city VARCHAR(100) NOT NULL,
  country VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  nights INT NOT NULL DEFAULT 1,
  cost DECIMAL(8, 2),                  -- NULL until the cost is known
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  PRIMARY KEY (id),
  CONSTRAINT uq_trips_city_start UNIQUE (city, start_date),
  CONSTRAINT chk_trips_nights CHECK (nights >= 1)
);
```

Читай згори. `--` починає **коментар (comment)**: MySQL ігнорує решту рядка. `cost` не має `NOT NULL`, бо запланована подорож ще не має вартості. `PRIMARY KEY (id)` робить `id` первинним ключем. Правила `UNIQUE` і `CHECK` отримують назву через `CONSTRAINT name`, щоб повідомлення про помилки казали, яке саме правило порушено.

Файл починається з `DROP TABLE IF EXISTS trips`, тож ти можеш запустити його знову будь-коли, щоб отримати чисту порожню таблицю. Запусти файл із терміналу, у папці, де лежить цей файл:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < schema.sql
```

У Windows використовуй `cmd`, який передає файл команді як є:

```bash
cmd /c "docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root travel_journal < schema.sql"
```

Ця команда відрізняється від інтерактивної трьома способами:

- `-i` (без `t`): команда лише читає файл, тому їй не потрібна клавіатурна сесія.
- `-e MYSQL_PWD=journey` передає пароль через змінну середовища. З `-p` клієнт попросив би пароль з клавіатури, а це не поєднується з файлом на вході. Якщо вказати пароль у `-p...` у командному рядку, це працює, але виводить попередження.
- `travel_journal` в кінці — це база даних, яку потрібно використати, як `USE`.

Коли все працює, ти не бачиш жодного виводу. Для скрипта відсутність виводу — це добра новина. Тепер подивимося на таблицю:

```sql
USE travel_journal;
DESCRIBE trips;
```

Результат:

```text
+-------------+--------------+------+-----+---------+----------------+
| Field       | Type         | Null | Key | Default | Extra          |
+-------------+--------------+------+-----+---------+----------------+
| id          | int          | NO   | PRI | NULL    | auto_increment |
| city        | varchar(100) | NO   | MUL | NULL    |                |
| country     | varchar(100) | NO   |     | NULL    |                |
| start_date  | date         | NO   |     | NULL    |                |
| nights      | int          | NO   |     | 1       |                |
| cost        | decimal(8,2) | YES  |     | NULL    |                |
| is_favorite | tinyint(1)   | NO   |     | 0       |                |
| notes       | text         | YES  |     | NULL    |                |
+-------------+--------------+------+-----+---------+----------------+
```

`PRI` позначає первинний ключ. `MUL` у `city` означає, що правило `UNIQUE` починається з цього стовпця, а саме місто може повторюватися. Унікальною має бути лише пара (`city`, `start_date`). `DESCRIBE` також показує `tinyint(1)` для `BOOLEAN`.

Щоб побачити точну інструкцію, яку MySQL зберігає для таблиці, використай `SHOW CREATE TABLE`. Закінчення `\G` показує результат вертикально, що легше читати для довгого значення:

```sql
SHOW CREATE TABLE trips\G
```

Результат:

```text
*************************** 1. row ***************************
       Table: trips
Create Table: CREATE TABLE `trips` (
  `id` int NOT NULL AUTO_INCREMENT,
  `city` varchar(100) NOT NULL,
  `country` varchar(100) NOT NULL,
  `start_date` date NOT NULL,
  `nights` int NOT NULL DEFAULT '1',
  `cost` decimal(8,2) DEFAULT NULL,
  `is_favorite` tinyint(1) NOT NULL DEFAULT '0',
  `notes` text,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_trips_city_start` (`city`,`start_date`),
  CONSTRAINT `chk_trips_nights` CHECK ((`nights` >= 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
```

MySQL записує назви в зворотних лапках (backticks). Вони потрібні лише тоді, коли назва є зарезервованим словом, як `order`, або містить пропуск. Краще вибрати інші назви.

### Зміна та видалення таблиці

Вимоги змінюються, тому таблиці теж змінюються. `ALTER TABLE` змінює наявну таблицю. Додай стовпець:

```sql
ALTER TABLE trips ADD COLUMN rating TINYINT;
DESCRIBE trips;
```

Результат:

```text
+-------------+--------------+------+-----+---------+----------------+
| Field       | Type         | Null | Key | Default | Extra          |
+-------------+--------------+------+-----+---------+----------------+
| id          | int          | NO   | PRI | NULL    | auto_increment |
| city        | varchar(100) | NO   | MUL | NULL    |                |
| country     | varchar(100) | NO   |     | NULL    |                |
| start_date  | date         | NO   |     | NULL    |                |
| nights      | int          | NO   |     | 1       |                |
| cost        | decimal(8,2) | YES  |     | NULL    |                |
| is_favorite | tinyint(1)   | NO   |     | 0       |                |
| notes       | text         | YES  |     | NULL    |                |
| rating      | tinyint      | YES  |     | NULL    |                |
+-------------+--------------+------+-----+---------+----------------+
```

Щоб змінити визначення стовпця, використай `MODIFY COLUMN` і напиши **все** нове визначення. Щоб перейменувати його, використай `RENAME COLUMN`. Щоб видалити, використай `DROP COLUMN`:

```sql
ALTER TABLE trips MODIFY COLUMN rating TINYINT NOT NULL DEFAULT 3;
ALTER TABLE trips RENAME COLUMN rating TO stars;
ALTER TABLE trips DROP COLUMN stars;
```

:::warning
`DROP COLUMN` видаляє стовпець і всі його дані. Також `MODIFY COLUMN` замінює повне визначення: якщо забути `NOT NULL` або `DEFAULT`, їх буде прибрано.
:::

Таблиця знову має форму зі `schema.sql`. Щоб видалити таблицю повністю разом з рядками, використай `DROP TABLE`. Пробуємо на тимчасовій таблиці:

```sql
CREATE TABLE scratch (id INT);
DROP TABLE scratch;
DROP TABLE IF EXISTS scratch;
```

Останній рядок нічого не робить і не показує помилки завдяки `IF EXISTS`. Як і `DROP DATABASE`, `DROP TABLE` не можна скасувати.

### Стиль SQL

Ключові слова **не** залежать від регістру: `select`, `Select` і `SELECT` — те саме. Ми пишемо ключові слова ВЕЛИКИМИ літерами, а назви малими, щоб їх можна було розрізнити одним поглядом. Дотримуйся таких правил:

- назви в `snake_case`, як `start_date`, так само як у Python
- назви таблиць у **множині** (`trips`), бо таблиця містить багато рядків
- одне визначення стовпця на рядок у `CREATE TABLE`
- кожна інструкція закінчується `;`

Окрім `--` (з пропуском після нього), MySQL приймає для коментарів `#` і `/* ... */`. Коментарі пояснюють **чому**, а не що.

## 🛠 Спробуй сам

Кожна вправа виконується в клієнті. Починай із того, що бази даних `playground` не існує, як у кінці пояснення.

1. Створи базу даних `playground` з набором символів `utf8mb4`, зроби її поточною та покажи її назву через `SELECT DATABASE();`.
   Очікуваний результат: таблиця із заголовком `DATABASE()` і одним рядком `playground`.
2. У `playground` створи таблицю `places` з: цілим числом `id`, яке є первинним ключем і заповнюється автоматично, текстом `name` до 80 символів, який обов'язковий, і стовпцем `visited` так/ні, який обов'язковий і за замовчуванням `FALSE`. Виконай `DESCRIBE places;`.
   Очікуваний результат: таблиця з трьома рядками: `id int NO PRI NULL auto_increment`, `name varchar(80) NO NULL` і `visited tinyint(1) NO 0`.
3. Додай необов'язковий стовпець `country` до 60 символів і видали стовпець `visited`. Знову виконай `DESCRIBE places;`.
   Очікуваний результат: стовпці `id`, `name` і `country`. `country` має тип `varchar(60)`, `YES`, `NULL`.
4. Видали базу даних `playground` так, щоб не було помилки, якщо її немає, і виконай `SHOW DATABASES;`.
   Очікуваний результат: п'ять баз даних, де `travel_journal` остання і немає `playground`.

:::solution
```sql
-- 1.
CREATE DATABASE playground CHARACTER SET utf8mb4;
USE playground;
SELECT DATABASE();

-- 2.
CREATE TABLE places (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  visited BOOLEAN NOT NULL DEFAULT FALSE
);
DESCRIBE places;

-- 3.
ALTER TABLE places ADD COLUMN country VARCHAR(60);
ALTER TABLE places DROP COLUMN visited;
DESCRIBE places;

-- 4.
DROP DATABASE IF EXISTS playground;
SHOW DATABASES;
```
:::

## 🧾 Підсумок

- `CREATE DATABASE`, `USE` і `DROP DATABASE` керують базами даних, а `IF [NOT] EXISTS` робить скрипти безпечними для повторного запуску.
- `utf8mb4` — це набір символів, який зберігає всі мови та емодзі, і він типовий у MySQL 8.4.
- Вибирай тип для кожного стовпця: `INT`, `DECIMAL(p, s)` для грошей, `VARCHAR(n)`, `TEXT`, `DATE`, `DATETIME` / `TIMESTAMP` і `BOOLEAN`.
- Обмеження захищають дані: `NOT NULL`, `DEFAULT`, `PRIMARY KEY AUTO_INCREMENT`, `UNIQUE` і `CHECK`.
- `SHOW TABLES`, `DESCRIBE` і `SHOW CREATE TABLE` показують схему, а `ALTER TABLE` і `DROP TABLE` її змінюють.
- Зберігай схему у файлі `.sql` з коментарями `--` і запускай її через `docker exec -i -e MYSQL_PWD=... < file.sql`.

## ⚠️ Типові помилки

**Забути про поточну базу даних.** Одразу після підключення без бази даних інструкція для таблиці завершується помилкою:

```sql
CREATE TABLE cities (id INT);
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1046 (3D000): No database selected
```

Спочатку виконай `USE travel_journal;` або запусти клієнт з назвою бази даних: `docker exec -it journey-mysql mysql -u root -p travel_journal`.

**Створення таблиці, яка вже існує.**

```sql
CREATE TABLE trips (id INT);
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1050 (42S01): Table 'trips' already exists
```

Використай `CREATE TABLE IF NOT EXISTS` або спочатку `DROP TABLE IF EXISTS`, як у `schema.sql`. З `IF NOT EXISTS` наявна таблиця **не** оновлюється до твого нового визначення: для цього використовуй `ALTER TABLE`.

**Запис `VARCHAR` без довжини.**

```sql
CREATE TABLE tags (name VARCHAR);
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1064 (42000): You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near ')' at line 1
```

`VARCHAR` завжди потребує максимальної довжини: `VARCHAR(50)`.

**Число, яке не підходить до типу.** Стовпець `DECIMAL(8, 2)` має місце для шести цифр перед комою:

```sql
CREATE TABLE prices (amount DECIMAL(8, 2));
INSERT INTO prices VALUES (1234567.89);
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1264 (22003): Out of range value for column 'amount' at row 1
```

Вибери точність для найбільшого числа, якого ти очікуєш, наприклад `DECIMAL(10, 2)`. Інструкція `INSERT` — тема наступного уроку.

## ❓ Вікторина

```quiz
- question: "Який стовпець може містити значення `1234567.89`?"
  options: ["`DECIMAL(8, 2)`", "`DECIMAL(9, 2)`", "`DECIMAL(8, 3)`"]
  answer: 1
  explanation: "`DECIMAL(9, 2)` має 7 цифр перед комою і 2 після. `DECIMAL(8, 2)` має лише 6 цифр перед комою, а `DECIMAL(8, 3)` лише 5."
- question: "Чому `DECIMAL` кращий за `FLOAT` для цін?"
  options: ["Він займає менше місця на диску", "Він зберігає точно ті цифри, які ти записуєш", "Він приймає текст, як-от `12 EUR`", "Він швидший для всіх обчислень"]
  answer: 1
  explanation: "`FLOAT` — це двійкове наближення, тому значення на кшталт 0.1 не є точними. `DECIMAL` зберігає точне десяткове значення, яке потрібне для грошей."
- question: "Скрипт налаштування має запускатися багато разів без помилок, навіть коли `playground` не існує. Яка інструкція допоможе?"
  options: ["`DROP DATABASE playground;`", "`DROP DATABASE IF EXISTS playground;`", "`DELETE DATABASE playground;`", "`USE playground;`"]
  answer: 1
  explanation: "`IF EXISTS` перетворює відсутню базу даних на нешкідливе попередження, тож скрипт іде далі."
- question: "Що робить `id INT NOT NULL AUTO_INCREMENT`, коли ти додаєш рядок без id?"
  options: ["Інструкція завершується помилкою, бо `id` обов'язковий", "MySQL зберігає `NULL` в `id`", "MySQL заповнює `id` наступним вільним числом"]
  answer: 2
  explanation: "`AUTO_INCREMENT` змушує MySQL вибрати наступне число, тож `NOT NULL` не є проблемою."
- question: "Яка інструкція видаляє стовпець `notes` з `trips` разом з його даними?"
  options: ["`ALTER TABLE trips DROP COLUMN notes;`", "`DROP TABLE trips.notes;`", "`ALTER TABLE trips MODIFY COLUMN notes;`", "`DELETE COLUMN notes FROM trips;`"]
  answer: 0
  explanation: "`ALTER TABLE ... DROP COLUMN` видаляє стовпець. `DROP TABLE` видаляє всю таблицю."
```
