---
title: "Бос: база даних для застосунку курсу"
summary: Спроєктуй, збудуй і протестуй базу даних Engineer Journey, від схеми й запитів до моделей SQLAlchemy, міграції Alembic і репозиторію з тестами.
---

## 🎯 Мета

Це фінальне випробування Розділу 3, і воно про застосунок, яким ти користуєшся просто зараз. Engineer Journey має пам'ятати свої уроки кількома мовами й те, що зробив кожен користувач. Ти спроєктуєш для цього базу даних. У Розділі 5 ти збудуєш на ній справжній бекенд.

На цьому рівні ти:

- перетворюватимеш правила застосунку на таблиці, ключі й обмеження
- писатимеш схему, невеликі початкові дані та запити, що обчислюють XP, рівень, статус і «ти тут»
- опишеш схему моделями SQLAlchemy та міграцією Alembic і перевіриш, що вони збігаються
- напишеш типізований репозиторій із тестами для правил прогресу

## 📖 Пояснення

### Що має зберігати база даних

У застосунку є два види даних. **Контент** (content) це курс: розділи, уроки та їхні заголовки й тексти кожною мовою. Сьогодні він живе у файлах Markdown, і ці файли залишаються джерелом істини. База даних отримує копію, яку завантажує програма імпорту (перше додаткове завдання в кінці пише невелику таку програму). **Прогрес** (progress) це те, що зробив кожен користувач: спроби вікторин і рівні боса.

Застосунок показує числа: XP, рівень, статус кожного уроку, прогрес кожного розділу та урок, який варто робити далі. Перше правило дизайну на цьому рівні: **жодне з цих чисел не зберігається**. База даних зберігає факти (цей користувач відповів правильно на 2 з 5 запитань у такий-то час), а все інше обчислює запит. Збережена сума може не збігатися з фактами, які вона підсумовує. Обчислена сума не може.

### Правила

Кожен запит на цьому рівні має дотримуватися цих правил застосунку:

- Користувач може проходити вікторину уроку скільки завгодно разів. **Кожна завершена спроба зберігається** разом із кількістю правильних відповідей (`correct`) і кількістю запитань (`total`).
- **Враховується остання спроба**, навіть якщо вона гірша за попередню.
- Звичайний урок має статус `new`, поки спроб немає, і `completed`, коли в останній спробі всі відповіді правильні. В інших випадках він `in-progress`. Гірша повторна спроба може повернути завершений урок до `in-progress`.
- Якщо тепер у вікторині уроку інша кількість запитань, ніж у збереженій спробі (запитання додали або прибрали), урок має статус `in-progress` і ніколи не `completed`.
- У рівня боса немає вікторини. Він `completed`, щойно користувач натиснув «Complete», і скасувати це не можна. В іншому разі він `new`.
- **XP залежить від останнього результату.** Звичайний урок дає `ROUND(xp * correct / total)`, тож ідеальна вікторина дає повний `xp`. Завершений рівень боса дає свій `xp`. XP може зменшитися після гіршої повторної спроби.
- **Рівень** дорівнює `FLOOR(SQRT(xp / 100)) + 1` (`SQRT` це квадратний корінь, а `FLOOR` округлює вниз до цілого числа). Рівень 2 починається зі 100 XP, рівень 3 з 400 XP.
- **Поточний урок** це перший за порядком курсу урок, який не `completed`. **Прогрес розділу** це кількість його завершених уроків, поділена на кількість усіх його уроків.
- Кожен урок має англійський текст. Інші мови необов'язкові, і де перекладу немає, застосунок показує англійський текст.
- Коли користувача видаляють, разом із ним зникає його прогрес.

### Що ти збудуєш

Працюй в одній папці з назвою `course-db`. Спочатку в ній лежать файли SQL, а в кроці 5 вона стає проєктом uv. Ось готова структура:

```text
course-db/
├── init.sql
├── schema.sql
├── seed.sql
├── queries.sql
├── alembic.ini
├── pyproject.toml
├── migrations/
│   ├── env.py
│   └── versions/
│       └── 83181462902d_create_course_tables.py
├── src/course_db/
│   ├── __init__.py
│   ├── config.py
│   ├── models.py
│   └── repository.py
└── tests/
    ├── conftest.py
    └── test_repository.py
```

База даних називається `course_app` і працює в контейнері `journey-mysql` з уроку 3.01. Ось що показує готова робота. Спочатку запит із `queries.sql` для користувачки на ім'я Ada (його пояснено в кроці 4). Потім кінець запуску тестів:

```text
+------+--------+-------------+------+
| id   | type   | status      | xp   |
+------+--------+-------------+------+
| 1.01 | lesson | completed   |   30 |
| 1.02 | lesson | completed   |   40 |
| 1.03 | lesson | in-progress |   20 |
| 2.01 | lesson | in-progress |   50 |
| 2.02 | lesson | in-progress |   13 |
| 2.B  | boss   | completed   |  150 |
+------+--------+-------------+------+
```

```text
..................                                                       [100%]
18 passed in 0.19s
```

### Що дає MySQL 8.4

Запити використовують **віконні функції (window functions)** (`ROW_NUMBER() OVER (...)`) і **CTE** (`WITH name AS (...)`). Уроки 10.03 і 10.04 курсу PostgreSQL Basics їх пояснюють. MySQL 8.4 має і те, і те з тим самим синтаксисом, тож тут їх можна застосувати. Ти також використаєш те, чого навчив цей курс: ключі (3.06), з'єднання (joins) (3.07), індекси (3.08), транзакції (3.09), дизайн схеми (3.10), SQLAlchemy (3.12) і Alembic (3.13), а також pytest (2.15).

Результати на цьому рівні отримано з MySQL 8.4.13, Python 3.13, SQLAlchemy 2.1.10, Alembic 1.20.1, mypy 2.4.1 і pytest 9.2.0. У тебе версії можуть бути новішими. Увесь рівень займає близько трьох годин.

### Вимоги

**Дизайн**

- [ ] Дизайн записано до будь-якого SQL: факти, таблиці, зв'язки (із їхнім видом) і діаграма

**Схема** (`schema.sql`, база даних `course_app`)

- [ ] Таблиці `users`, `sections`, `section_translations`, `lessons`, `lesson_translations`, `quiz_attempts` і `boss_completions`
- [ ] Первинний ключ для кожної таблиці та причина кожного вибору
- [ ] `NOT NULL` скрізь, де значення обов'язкове, `UNIQUE` для email користувача, `number` розділу, а також `slug` і `position` уроку в межах його розділу
- [ ] Правила `CHECK`: `type` це `lesson` або `boss`, `xp` більше за 0, `total` більше за 0, а `correct` між 0 і `total`
- [ ] Зовнішні ключі з правильним `ON DELETE`: видалення користувача видаляє його прогрес
- [ ] Індекс для запитів, що читають спроби одного користувача

**Початкові дані та запити** (`seed.sql`, `queries.sql`)

- [ ] 2 розділи, 6 уроків (один із них бос), англійська для всього, українська для частини, 2 користувачі та спроби, які покривають кожне правило
- [ ] Курс в одній мові (locale), із запасним варіантом англійською та стовпцем, який показує, коли цей запасний варіант використано
- [ ] Остання спроба користувача для кожного уроку, потім статус і XP кожного уроку, XP і рівень користувача, прогрес кожного розділу та поточний урок
- [ ] Кожен результат перевірено за правилами, спочатку обчисливши його вручну

**Python**

- [ ] Моделі SQLAlchemy в типізованому стилі 2.x, що відповідають схемі, і міграція Alembic, створена з них
- [ ] Порівняння мігрованої бази даних із `schema.sql`
- [ ] Репозиторій із `save_quiz_attempt()`, `complete_boss()`, `get_user_xp()` і `get_lesson_statuses()`
- [ ] Тести pytest на тестовій базі даних, яку створює й видаляє фікстура, та `mypy --strict` без помилок

## 🛠 Спробуй сам

Збудуй це за шість кроків. Кожен крок закінчується тим, що можна запустити й перевірити. Спочатку спробуй кожен крок сам, а рішення відкривай, щоб перевірити роботу або коли щось не виходить. Рішення показують повні нові або змінені файли.

Створи папку `course-db` і працюй у ній протягом усього рівня. Запусти контейнер, якщо він не працює (`docker start journey-mysql`). Команди використовують форму `docker exec` з уроку 3.03 і виконуються в цій папці. Якщо в уроці 3.01 було опубліковано інший порт хоста, він потрібен лише коду Python (`COURSE_DB_PORT`, у кроці 5).

### Крок 1: Дизайн на папері

Напиши `design.txt` до будь-якого SQL. Він має чотири частини:

1. **Факти.** Перелічи, що має зберігати база даних, простими словами («користувач відповів на 2 з 5 запитань у такий-то час»). Не перелічуй підсумків.
2. **Таблиці.** Для кожної сутності (entity) окрема таблиця. Які з них зберігають контент, а які прогрес? Чому переклади лежать в окремих таблицях?
3. **Зв'язки.** Для кожної пари пов'язаних таблиць назви вид (1:N чи N:M, урок 3.06) і таблицю, що містить зовнішній ключ. Зв'язок між користувачами й уроками особливий: розглянь його двічі, раз для вікторин і раз для босів.
4. **Діаграма** текстом і для кожної таблиці первинний ключ із причиною.

Перевір свій дизайн правилами вище: для кожного правила вкажи стовпці, які дають відповідь.

:::tip
Підказка: спитай «що таке один рядок цієї таблиці?» Рядок `quiz_attempts` це одна спроба. Рядок `boss_completions` це одна пара (користувач, бос), і пару можна завершити лише раз. Процес дизайну є в уроці 3.10, а види зв'язків і ключі в уроці 3.06. Для первинних ключів порівняй два види: контент уже має власні ідентифікатори (`1.03`, `python-basics`), а деякі рядки взагалі не мають природного ідентифікатора.
:::

:::solution
**Факти**

- Користувач має email, хеш пароля, ім'я та мову.
- Розділ має номер і біом (його вигляд на карті).
- Урок належить одному розділу. Він має slug, позицію в розділі, тип (`lesson` або `boss`), свій XP, свою тривалість і, для звичайного уроку, кількість запитань його вікторини.
- Розділи й уроки мають заголовок, короткий опис і текст кожною мовою.
- Користувач завершив спробу вікторини для уроку: `correct` з `total`, у певний час.
- Користувач завершив рівень боса, у певний час.

**Таблиці та зв'язки**

```text
sections ──< lessons ──< lesson_translations
    │           │
    │           ├──< quiz_attempts >── users
    │           └──< boss_completions >── users
    └──< section_translations
```

`A ──< B` означає, що один `A` має багато `B`: зовнішній ключ у `B`.

| Зв'язок | Вид | Зовнішній ключ у |
|---|---|---|
| розділ – уроки | 1:N | `lessons.section_id` |
| розділ – переклади | 1:N | `section_translations.section_id` |
| урок – переклади | 1:N | `lesson_translations.lesson_id` |
| користувач – спроби вікторин | 1:N | `quiz_attempts.user_id` |
| урок – спроби вікторин | 1:N | `quiz_attempts.lesson_id` |
| користувачі – уроки (вікторини) | N:M, через `quiz_attempts` | в обох |
| користувачі – уроки-боси | N:M, через `boss_completions` | в обох |

`quiz_attempts` це проміжна таблиця (junction table, урок 3.06), яка несе власні дані (`correct`, `total`, час), і та сама пара може з'являтися багато разів. `boss_completions` це проста проміжна таблиця, і пара може з'явитися **один раз**.

**Первинні ключі та рішення**

| Таблиця | Первинний ключ | Чому |
|---|---|---|
| `users` | `id`, ціле число з `AUTO_INCREMENT` | email може змінитися, тож це поганий ключ. Натомість він отримує `UNIQUE` |
| `sections` | `id`, текст `python-basics` | власний ідентифікатор контенту. Імпорт можна запускати знову і знову, API та прогрес використовують той самий ідентифікатор, а рядок легко прочитати (`'1.03'`) |
| `lessons` | `id`, текст `1.03` або `2.B` | ті самі причини. Ціна: довший ключ, ніж ціле число, і ідентифікатор, який ніколи не можна змінювати |
| `section_translations`, `lesson_translations` | (`section_id`, `locale`) і (`lesson_id`, `locale`) | текст існує один раз для кожної мови, тож пара його ідентифікує, і додатковий `id` не потрібен |
| `quiz_attempts` | `id`, `BIGINT` з `AUTO_INCREMENT` | у спроби немає природного ключа, а їх можуть бути багато мільйонів |
| `boss_completions` | (`user_id`, `lesson_id`) | сам ключ каже «один раз»: друге завершення база даних відхилить |

Інші рішення:

- **Обмеження.** `NOT NULL` скрізь, окрім `lessons.quiz_size`, де `NULL` означає «це рівень боса, і вікторини в нього немає». `UNIQUE`: `users.email`, `sections.number`, а також (`section_id`, `slug`) і (`section_id`, `position`) у `lessons`. `CHECK` зв'язує `quiz_size` із типом: урок має вікторину щонайменше з одного запитання, бос її не має. Інші перевірки це ті, що є у вимогах.
- **Позиція уроку** зберігається в стовпці `position`, бо `ORDER` це зарезервоване слово. Порядок курсу це `sections.number`, потім `lessons.position`. Бос має позицію 99, як у папках контенту.
- **`ON DELETE`.** Видалення **користувача** видаляє його спроби й завершення (`CASCADE`). Видалення **розділу** чи **уроку**, що має уроки або прогрес, відхиляється (`RESTRICT`): прибрати урок із курсу ніколи не повинно стирати те, що зробили користувачі, тож це має бути свідома дія. Переклади належать своєму розділу чи уроку, тому видаляються разом із ним (`CASCADE`).
- **Індекс.** Кожен запит читає спроби одного користувача, потім групує їх за уроками й дивиться на останню: індекс на (`user_id`, `lesson_id`, `created_at`).
- **Паролі** зберігаються як хеш у `password_hash`. Його створює Розділ 4 (урок 4.11). Тут це лише стовпець.
- **Мова (locale)** це короткий код (`en`, `uk` або `pt-BR`), тож `VARCHAR(5)`. Які коди підтримуються, вирішує застосунок.
- **Час** це `DATETIME`, збережений у UTC. Спроби використовують `DATETIME(6)`, із мікросекундами, щоб дві швидкі спроби не збігалися.
- **Обмеження MySQL:** `CHECK` не може дивитися в іншу таблицю. Перевірити в `boss_completions`, що «цей урок є рівнем боса», неможливо, тож це перевіряє репозиторій із кроку 6.

Кожне правило має відповідь у цих стовпцях. Остання спроба: `quiz_attempts.created_at`. Статус: остання спроба, `lessons.quiz_size` і `lessons.type`, а також `boss_completions`. XP: `lessons.xp` та остання спроба. Поточний урок і прогрес розділу: статуси в порядку `sections.number` і `lessons.position`. Запасний варіант: дві таблиці перекладів. Видалений користувач: зовнішні ключі.
:::

### Крок 2: Схема

Створи користувача для своїх інструментів і базу даних з її таблицями. Напиши два файли:

- `init.sql` створює користувача бази даних `course_dev` (пароль `course-dev-pw`), який має всі привілеї (privileges) на базах даних, назви яких починаються з `course_app`. Цей шаблон потрібен, бо тести створюють `course_app_test`. Знайди `GRANT` в уроці 3.11 і пам'ятай, що `_` у шаблоні це символ підстановки.
- `schema.sql` починає з порожньої бази даних (`DROP DATABASE` і `CREATE DATABASE` з кожної Підготовки) і створює сім таблиць, спочатку батьківські, з ключами, обмеженнями та індексом твого дизайну.

Запусти обидва командою з уроку 3.03 (`init.sql` один раз і без назви бази даних, бо в ньому немає `USE`). Потім виконай `SHOW TABLES;` і `SHOW CREATE TABLE quiz_attempts\G` у базі даних `course_app`. Очікується: сім таблиць і визначення таблиці з твоїми обмеженнями та індексом.

:::tip
Підказка: пиши `CONSTRAINT name ...` для кожного правила, з назвами на кшталт `uq_users_email`, `chk_lessons_xp` і `fk_lessons_section` (урок 3.06), бо повідомлення про помилки показують цю назву. `correct BETWEEN 0 AND total` це дійсний `CHECK`. `MEDIUMTEXT` вміщує до 16 МБ, а `TEXT` на 64 КБ замалий для довгого уроку. `DEFAULT CURRENT_TIMESTAMP(6)` заповнює `DATETIME(6)`.
:::

:::solution
```sql
-- file: init.sql
-- The user of the course app's tools. It can do everything, but only in
-- databases whose names start with "course_app" (the underscore is
-- escaped, because _ is a wildcard in a GRANT pattern).
CREATE USER IF NOT EXISTS 'course_dev'@'%' IDENTIFIED BY 'course-dev-pw';
GRANT ALL ON `course\_app%`.* TO 'course_dev'@'%';
```

```sql
-- file: schema.sql
-- Start from an empty database.
DROP DATABASE IF EXISTS course_app;
CREATE DATABASE course_app;
USE course_app;

-- People. The password is stored only as a hash (Section 4 makes it).
CREATE TABLE users (
  id INT NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(50) NOT NULL,
  locale VARCHAR(5) NOT NULL DEFAULT 'en',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT uq_users_email UNIQUE (email)
);

-- Content: language-independent data and the translated texts apart.
CREATE TABLE sections (
  id VARCHAR(40) NOT NULL,
  number INT NOT NULL,
  biome VARCHAR(10) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_sections_number UNIQUE (number),
  CONSTRAINT chk_sections_number CHECK (number > 0),
  CONSTRAINT chk_sections_biome CHECK (
    biome IN ('meadow', 'forest', 'mines', 'forge', 'village', 'sky',
              'castle')
  )
);

CREATE TABLE section_translations (
  section_id VARCHAR(40) NOT NULL,
  locale VARCHAR(5) NOT NULL,
  title VARCHAR(100) NOT NULL,
  summary VARCHAR(200) NOT NULL,
  body MEDIUMTEXT NOT NULL,
  PRIMARY KEY (section_id, locale),
  CONSTRAINT fk_section_translations_section
    FOREIGN KEY (section_id) REFERENCES sections (id) ON DELETE CASCADE
);

CREATE TABLE lessons (
  id VARCHAR(8) NOT NULL,
  section_id VARCHAR(40) NOT NULL,
  slug VARCHAR(60) NOT NULL,
  position INT NOT NULL,
  type VARCHAR(6) NOT NULL,
  xp INT NOT NULL,
  duration_min INT NOT NULL,
  quiz_size INT,
  PRIMARY KEY (id),
  CONSTRAINT uq_lessons_section_slug UNIQUE (section_id, slug),
  CONSTRAINT uq_lessons_section_position UNIQUE (section_id, position),
  CONSTRAINT chk_lessons_type CHECK (type IN ('lesson', 'boss')),
  CONSTRAINT chk_lessons_xp CHECK (xp > 0),
  CONSTRAINT chk_lessons_duration CHECK (duration_min > 0),
  CONSTRAINT chk_lessons_quiz_size CHECK (
    (type = 'lesson' AND quiz_size > 0)
    OR (type = 'boss' AND quiz_size IS NULL)
  ),
  CONSTRAINT fk_lessons_section
    FOREIGN KEY (section_id) REFERENCES sections (id) ON DELETE RESTRICT
);

CREATE TABLE lesson_translations (
  lesson_id VARCHAR(8) NOT NULL,
  locale VARCHAR(5) NOT NULL,
  title VARCHAR(100) NOT NULL,
  summary VARCHAR(200) NOT NULL,
  body MEDIUMTEXT NOT NULL,
  PRIMARY KEY (lesson_id, locale),
  CONSTRAINT fk_lesson_translations_lesson
    FOREIGN KEY (lesson_id) REFERENCES lessons (id) ON DELETE CASCADE
);

-- Progress: facts only. XP, levels and statuses are always computed.
CREATE TABLE quiz_attempts (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  lesson_id VARCHAR(8) NOT NULL,
  correct INT NOT NULL,
  total INT NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  CONSTRAINT chk_quiz_attempts_total CHECK (total > 0),
  CONSTRAINT chk_quiz_attempts_correct CHECK (correct BETWEEN 0 AND total),
  CONSTRAINT fk_quiz_attempts_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_quiz_attempts_lesson
    FOREIGN KEY (lesson_id) REFERENCES lessons (id) ON DELETE RESTRICT,
  INDEX idx_quiz_attempts_user_lesson_time (user_id, lesson_id, created_at)
);

CREATE TABLE boss_completions (
  user_id INT NOT NULL,
  lesson_id VARCHAR(8) NOT NULL,
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, lesson_id),
  CONSTRAINT fk_boss_completions_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_boss_completions_lesson
    FOREIGN KEY (lesson_id) REFERENCES lessons (id) ON DELETE RESTRICT
);
```

Запусти їх від імені `root`, як в уроці 3.03. Жоден із файлів не потребує назви бази даних у командному рядку:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root < init.sql
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root < schema.sql
```

У Windows використовуй `cmd /c "docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root < schema.sql"`. Потім відкрий клієнт командою `docker exec -it journey-mysql mysql -u root -p course_app` (пароль `journey`) і виконай:

```sql
SHOW TABLES;
```

Результат:

```text
+----------------------+
| Tables_in_course_app |
+----------------------+
| boss_completions     |
| lesson_translations  |
| lessons              |
| quiz_attempts        |
| section_translations |
| sections             |
| users                |
+----------------------+
```

```sql
SHOW CREATE TABLE quiz_attempts\G
```

Результат:

```text
*************************** 1. row ***************************
       Table: quiz_attempts
Create Table: CREATE TABLE `quiz_attempts` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `lesson_id` varchar(8) NOT NULL,
  `correct` int NOT NULL,
  `total` int NOT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `fk_quiz_attempts_lesson` (`lesson_id`),
  KEY `idx_quiz_attempts_user_lesson_time` (`user_id`,`lesson_id`,`created_at`),
  CONSTRAINT `fk_quiz_attempts_lesson` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_quiz_attempts_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_quiz_attempts_correct` CHECK ((`correct` between 0 and `total`)),
  CONSTRAINT `chk_quiz_attempts_total` CHECK ((`total` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
```

Дві речі, які варто помітити. Зовнішній ключ на `lesson_id` має власний індекс (`KEY fk_quiz_attempts_lesson`), який створив для нього MySQL, бо зовнішньому ключу потрібен індекс. Зовнішній ключ на `user_id` його не має, бо його обслуговує перший стовпець `idx_quiz_attempts_user_lesson_time`. Чому MySQL так робить, пояснює урок 3.08. І рядки `CHECK` MySQL переписав: `BETWEEN` і дужки він записує по-своєму.
:::

### Крок 3: Початкові дані і перший запит

Напиши `seed.sql`: 2 розділи, 6 уроків (серед них бос, із `quiz_size`, що йому підходить), англійська для всіх і українська для частини (розділ і три уроки), та 2 користувачі. Дай першій користувачці, Ada, історію, що покриває кожне правило застосунку:

- ідеальна спроба і часткова
- ідеальна спроба, після якої йде **гірша** повторна
- спроба для вікторини, яка тепер має іншу кількість запитань
- частковий результат, де `xp * correct / total` закінчується на `.5` (наприклад, 50 × 1 / 4)
- завершений рівень боса

Другий користувач, Ben, не має прогресу. Запусти `schema.sql`, а потім `seed.sql`.

Потім напиши перший запит у `queries.sql`: курс у мові `uk`, із заголовком кожного уроку, у порядку курсу. Де перекладу немає, показується англійський заголовок, а стовпець `is_fallback` дорівнює `1`. Використай два `LEFT JOIN` і `COALESCE`.

Нарешті, перевір, що схема тримає свої обіцянки. Спробуй кожну з цих інструкцій і очікуй відмови для кожної: email, який відрізняється від email Ada лише регістром, спроба з `correct` більшим за `total`, друге завершення того самого боса, спроба для уроку, якого не існує, видалення уроку, що має спроби, і рівень боса з розміром вікторини. Потім усередині транзакції (урок 3.09) видали Ada, порахуй спроби й відкоти.

:::tip
Підказка: `lesson_translations`, з'єднана двічі, з двома псевдонімами: один на `locale = @locale`, другий на `locale = 'en'`. Став мову в умову `ON`, а не в `WHERE` (див. «Типові помилки»). `COALESCE(a, b)` повертає перше значення, яке не `NULL`, а `lt.title IS NULL` це `1` або `0`. Змінна, яку ти задаєш через `SET @locale = 'uk';`, живе протягом усієї сесії клієнта.
:::

:::solution
```sql
-- file: seed.sql
USE course_app;

INSERT INTO users (id, email, password_hash, display_name, locale, created_at)
VALUES
  (1, 'ada@example.com', 'hash-ada', 'Ada', 'uk', '2026-01-01 09:00:00'),
  (2, 'ben@example.com', 'hash-ben', 'Ben', 'en', '2026-01-02 10:30:00');

INSERT INTO sections (id, number, biome) VALUES
  ('python-basics', 1, 'meadow'),
  ('python-intermediate', 2, 'forest');

INSERT INTO lessons
  (id, section_id, slug, position, type, xp, duration_min, quiz_size)
VALUES
  ('1.01', 'python-basics', 'setup', 1, 'lesson', 30, 25, 4),
  ('1.02', 'python-basics', 'variables', 2, 'lesson', 40, 30, 5),
  ('1.03', 'python-basics', 'strings', 3, 'lesson', 50, 40, 5),
  ('2.01', 'python-intermediate', 'dataclasses', 1, 'lesson', 50, 40, 5),
  ('2.02', 'python-intermediate', 'exceptions', 2, 'lesson', 50, 45, 4),
  ('2.B', 'python-intermediate', 'refactor', 99, 'boss', 150, 180, NULL);

-- English for everything.
INSERT INTO section_translations (section_id, locale, title, summary, body)
VALUES
  ('python-basics', 'en', 'Python Basics', 'Your first programs.', 'Intro 1'),
  ('python-intermediate', 'en', 'Python Intermediate', 'Write it well.',
   'Intro 2');

INSERT INTO lesson_translations (lesson_id, locale, title, summary, body)
VALUES
  ('1.01', 'en', 'Setup', 'Install Python.', 'Text of 1.01'),
  ('1.02', 'en', 'Variables', 'Names for values.', 'Text of 1.02'),
  ('1.03', 'en', 'Strings', 'Work with text.', 'Text of 1.03'),
  ('2.01', 'en', 'Dataclasses', 'Classes for data.', 'Text of 2.01'),
  ('2.02', 'en', 'Exceptions', 'Handle errors.', 'Text of 2.02'),
  ('2.B', 'en', 'Boss: Refactor', 'Rebuild a tool.', 'Text of 2.B');

-- Ukrainian for some of them: the rest falls back to English.
INSERT INTO section_translations (section_id, locale, title, summary, body)
VALUES
  ('python-basics', 'uk', 'Основи Python', 'Ваші перші програми.', 'Вступ 1');

INSERT INTO lesson_translations (lesson_id, locale, title, summary, body)
VALUES
  ('1.01', 'uk', 'Налаштування', 'Встановіть Python.', 'Текст 1.01'),
  ('1.02', 'uk', 'Змінні', 'Імена для значень.', 'Текст 1.02'),
  ('2.B', 'uk', 'Бос: Рефакторинг', 'Перебудуйте програму.', 'Текст 2.B');

-- Ada's progress (Ben has none). The attempts are in time order.
INSERT INTO quiz_attempts (user_id, lesson_id, correct, total, created_at)
VALUES
  (1, '1.01', 4, 4, '2026-01-10 10:00:00'),  -- perfect
  (1, '1.02', 5, 5, '2026-01-11 10:00:00'),  -- perfect
  (1, '1.03', 5, 5, '2026-01-12 10:00:00'),  -- perfect ...
  (1, '1.03', 2, 5, '2026-01-15 10:00:00'),  -- ... then a worse retry
  (1, '2.01', 4, 4, '2026-01-16 10:00:00'),  -- the quiz has 5 questions now
  (1, '2.02', 1, 4, '2026-01-17 10:00:00');  -- partial: 50 * 1 / 4 = 12.5

INSERT INTO boss_completions (user_id, lesson_id, completed_at)
VALUES (1, '2.B', '2026-01-20 18:00:00');
```

Спроби йдуть у порядку часу, а коментарі кажуть, для чого кожна. Очікуваний стан Ada: `1.01` і `1.02` завершені, `1.03` у процесі (остання спроба 2 з 5), `2.01` у процесі (там 5 запитань, а її спроба була для 4), `2.02` у процесі, а бос завершений. У Ben немає нічого.

```sql
-- file: queries.sql
USE course_app;

-- 1. The course in one locale, with the fallback to English.
SET @locale = 'uk';

SELECT l.id,
       COALESCE(lt.title, en.title) AS title,
       lt.title IS NULL AS is_fallback
FROM lessons AS l
JOIN sections AS s ON s.id = l.section_id
LEFT JOIN lesson_translations AS lt
  ON lt.lesson_id = l.id AND lt.locale = @locale
LEFT JOIN lesson_translations AS en
  ON en.lesson_id = l.id AND en.locale = 'en'
ORDER BY s.number, l.position;

```

Запусти `schema.sql` і `seed.sql` (команда з кроку 2), потім запусти `queries.sql` з опцією `-t`, яка друкує рамки інтерактивного клієнта:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root -t < queries.sql
```

Результат:

```text
+------+--------------------------------+-------------+
| id   | title                          | is_fallback |
+------+--------------------------------+-------------+
| 1.01 | Налаштування                   |           0 |
| 1.02 | Змінні                         |           0 |
| 1.03 | Strings                        |           1 |
| 2.01 | Dataclasses                    |           1 |
| 2.02 | Exceptions                     |           1 |
| 2.B  | Бос: Рефакторинг               |           0 |
+------+--------------------------------+-------------+
```

`1.03`, `2.01` і `2.02` не мають українського тексту, тож показують англійський заголовок, а `is_fallback` дорівнює `1`. З'єднання `lt` нічого для них не знаходить, і `COALESCE` бере заголовок з `en`. З `SET @locale = 'en';` запасного варіанта немає, а з `'de'` кожен рядок його має. Зверни увагу, що `en` з'єднано другим `LEFT JOIN`: англійський текст вимагає дизайн, але запит не падає, якщо хтось його забуде.

Відмови. У клієнті `course_app` кожна з цих інструкцій завершується помилкою:

```sql
INSERT INTO users (email, password_hash, display_name)
VALUES ('ADA@example.com', 'x', 'Another Ada');
```

Ти побачиш помилку на кшталт цієї:

```text
ERROR 1062 (23000): Duplicate entry 'ADA@example.com' for key 'users.uq_users_email'
```

Унікальний індекс не зважає на регістр, бо так працює правило порівняння за замовчуванням у MySQL. Користувач не може зареєструватися двічі з різними великими літерами.

```sql
INSERT INTO quiz_attempts (user_id, lesson_id, correct, total)
VALUES (2, '1.01', 5, 4);
```

```text
ERROR 3819 (HY000): Check constraint 'chk_quiz_attempts_correct' is violated.
```

```sql
INSERT INTO boss_completions (user_id, lesson_id) VALUES (1, '2.B');
```

```text
ERROR 1062 (23000): Duplicate entry '1-2.B' for key 'boss_completions.PRIMARY'
```

Первинний ключ (`user_id`, `lesson_id`) і є правилом «один раз».

```sql
INSERT INTO quiz_attempts (user_id, lesson_id, correct, total)
VALUES (2, '9.99', 1, 1);
```

```text
ERROR 1452 (23000): Cannot add or update a child row: a foreign key constraint fails (`course_app`.`quiz_attempts`, CONSTRAINT `fk_quiz_attempts_lesson` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`id`) ON DELETE RESTRICT)
```

```sql
DELETE FROM lessons WHERE id = '1.01';
```

```text
ERROR 1451 (23000): Cannot delete or update a parent row: a foreign key constraint fails (`course_app`.`quiz_attempts`, CONSTRAINT `fk_quiz_attempts_lesson` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`id`) ON DELETE RESTRICT)
```

```sql
INSERT INTO lessons
  (id, section_id, slug, position, type, xp, duration_min, quiz_size)
VALUES ('2.C', 'python-intermediate', 'extra', 3, 'boss', 100, 60, 5);
```

```text
ERROR 3819 (HY000): Check constraint 'chk_lessons_quiz_size' is violated.
```

Останній тест, із транзакцією:

```sql
START TRANSACTION;
DELETE FROM users WHERE id = 1;
SELECT COUNT(*) AS attempts FROM quiz_attempts;
SELECT COUNT(*) AS boss_completions FROM boss_completions;
ROLLBACK;
SELECT COUNT(*) AS attempts FROM quiz_attempts;
```

Результат:

```text
+----------+
| attempts |
+----------+
|        0 |
+----------+
+------------------+
| boss_completions |
+------------------+
|                0 |
+------------------+
+----------+
| attempts |
+----------+
|        6 |
+----------+
```

Видалення Ada забрало з собою її 6 спроб і завершення боса, а `ROLLBACK` їх повернув.
:::

### Крок 4: Запити про прогрес

Додай наступні запити до `queries.sql`, кожен після `SET @user_id = 1;`. Перш ніж щось запускати, запиши вручну, що кожен має повернути для Ada, за правилами та початковими даними. Потім порівняй.

2. **Остання спроба** користувача для кожного уроку. Використай `ROW_NUMBER()` і залиш рядок із номером 1. Сортуй за `created_at DESC`, а потім за `id DESC`, щоб у разі рівності був переможець.
3. **Статус і XP** кожного уроку для користувача, у порядку курсу, як один CTE з назвою `lesson_state`, який повторно використовують наступні запити.
4. **Загальний XP і рівень** користувача.
5. **Прогрес кожного розділу** (завершені уроки й усі уроки) та **поточний урок**.

Запусти файл для Ada (`@user_id = 1`) і для Ben (`@user_id = 2`). Також перевір саме `ROUND`: що MySQL дає для 12.5, як це порівнюється з `round()` у Python і з `Math.round()`, який використовує власний TypeScript застосунку?

:::tip
Підказка: `lesson_state` починається з `lessons`, з'єднує `sections` для порядку курсу та використовує `LEFT JOIN` для останніх спроб і для `boss_completions` (рядок боса лише для цього користувача, в умові `ON`). Один `CASE` дає статус, а другий дає XP, з правилом боса спочатку. Залиши `xp * correct / total` як є, лише з цілими числами. `CASE` і `GROUP BY` є в уроці 3.05, а `ROW_NUMBER()` в уроці 10.04.
:::

:::solution
Вручну, для Ada (правило, потім результат):

| Урок | Остання спроба | Статус | XP |
|---|---|---|---|
| 1.01 | 4 з 4 | усе правильно, вікторина з 4: `completed` | 30 |
| 1.02 | 5 з 5 | `completed` | 40 |
| 1.03 | 2 з 5 (гірша повторна) | `in-progress` | 50 × 2 / 5 = 20 |
| 2.01 | 4 з 4, у вікторині 5 | `in-progress` | 50 × 4 / 4 = 50 |
| 2.02 | 1 з 4 | `in-progress` | 50 × 1 / 4 = 12.5, отже 13 |
| 2.B | завершення | `completed` | 150 |

Сума це 30 + 40 + 20 + 50 + 13 + 150 = 303 XP. Рівень дорівнює `FLOOR(SQRT(3.03)) + 1`, а квадратний корінь приблизно 1.74, тож рівень 2. У розділі 1 завершені 2 з 3 уроків, у розділі 2 завершений 1 з 3, а поточний урок це перший, який не завершений: `1.03`. Для Ben усе `new`: 0 XP, рівень 1, поточний урок `1.01`.

```sql
-- file: queries.sql (add at the end)
-- 2. The latest attempt of a user for each lesson.
SET @user_id = 1;

WITH latest AS (
  SELECT lesson_id, correct, total, created_at
  FROM (
    SELECT lesson_id, correct, total, created_at,
           ROW_NUMBER() OVER (
             PARTITION BY lesson_id
             ORDER BY created_at DESC, id DESC
           ) AS rn
    FROM quiz_attempts
    WHERE user_id = @user_id
  ) AS ranked
  WHERE rn = 1
)
SELECT lesson_id, correct, total, created_at
FROM latest
ORDER BY lesson_id;

-- 3. The status and the XP of every lesson for the user.
WITH latest AS (
  SELECT lesson_id, correct, total, created_at
  FROM (
    SELECT lesson_id, correct, total, created_at,
           ROW_NUMBER() OVER (
             PARTITION BY lesson_id
             ORDER BY created_at DESC, id DESC
           ) AS rn
    FROM quiz_attempts
    WHERE user_id = @user_id
  ) AS ranked
  WHERE rn = 1
),
lesson_state AS (
  SELECT s.number AS section_number, l.section_id, l.position, l.id, l.type,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN 'completed'
           WHEN l.type = 'boss' THEN 'new'
           WHEN la.lesson_id IS NULL THEN 'new'
           WHEN la.correct = la.total AND la.total = l.quiz_size
             THEN 'completed'
           ELSE 'in-progress'
         END AS status,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN l.xp
           WHEN l.type = 'boss' THEN 0
           WHEN la.lesson_id IS NULL THEN 0
           ELSE ROUND(l.xp * la.correct / la.total)
         END AS xp
  FROM lessons AS l
  JOIN sections AS s ON s.id = l.section_id
  LEFT JOIN latest AS la ON la.lesson_id = l.id
  LEFT JOIN boss_completions AS bc
    ON bc.lesson_id = l.id AND bc.user_id = @user_id
)
SELECT id, type, status, xp
FROM lesson_state
ORDER BY section_number, position;

-- 4. The total XP and the level of the user.
WITH latest AS (
  SELECT lesson_id, correct, total, created_at
  FROM (
    SELECT lesson_id, correct, total, created_at,
           ROW_NUMBER() OVER (
             PARTITION BY lesson_id
             ORDER BY created_at DESC, id DESC
           ) AS rn
    FROM quiz_attempts
    WHERE user_id = @user_id
  ) AS ranked
  WHERE rn = 1
),
lesson_state AS (
  SELECT s.number AS section_number, l.section_id, l.position, l.id, l.type,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN 'completed'
           WHEN l.type = 'boss' THEN 'new'
           WHEN la.lesson_id IS NULL THEN 'new'
           WHEN la.correct = la.total AND la.total = l.quiz_size
             THEN 'completed'
           ELSE 'in-progress'
         END AS status,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN l.xp
           WHEN l.type = 'boss' THEN 0
           WHEN la.lesson_id IS NULL THEN 0
           ELSE ROUND(l.xp * la.correct / la.total)
         END AS xp
  FROM lessons AS l
  JOIN sections AS s ON s.id = l.section_id
  LEFT JOIN latest AS la ON la.lesson_id = l.id
  LEFT JOIN boss_completions AS bc
    ON bc.lesson_id = l.id AND bc.user_id = @user_id
)
SELECT SUM(xp) AS xp,
       FLOOR(SQRT(SUM(xp) / 100)) + 1 AS level
FROM lesson_state;

-- 5. The progress of each section.
WITH latest AS (
  SELECT lesson_id, correct, total, created_at
  FROM (
    SELECT lesson_id, correct, total, created_at,
           ROW_NUMBER() OVER (
             PARTITION BY lesson_id
             ORDER BY created_at DESC, id DESC
           ) AS rn
    FROM quiz_attempts
    WHERE user_id = @user_id
  ) AS ranked
  WHERE rn = 1
),
lesson_state AS (
  SELECT s.number AS section_number, l.section_id, l.position, l.id, l.type,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN 'completed'
           WHEN l.type = 'boss' THEN 'new'
           WHEN la.lesson_id IS NULL THEN 'new'
           WHEN la.correct = la.total AND la.total = l.quiz_size
             THEN 'completed'
           ELSE 'in-progress'
         END AS status,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN l.xp
           WHEN l.type = 'boss' THEN 0
           WHEN la.lesson_id IS NULL THEN 0
           ELSE ROUND(l.xp * la.correct / la.total)
         END AS xp
  FROM lessons AS l
  JOIN sections AS s ON s.id = l.section_id
  LEFT JOIN latest AS la ON la.lesson_id = l.id
  LEFT JOIN boss_completions AS bc
    ON bc.lesson_id = l.id AND bc.user_id = @user_id
)
SELECT section_id,
       SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
       COUNT(*) AS total
FROM lesson_state
GROUP BY section_number, section_id
ORDER BY section_number;

-- 5b. The current lesson: the first one that is not completed.
WITH latest AS (
  SELECT lesson_id, correct, total, created_at
  FROM (
    SELECT lesson_id, correct, total, created_at,
           ROW_NUMBER() OVER (
             PARTITION BY lesson_id
             ORDER BY created_at DESC, id DESC
           ) AS rn
    FROM quiz_attempts
    WHERE user_id = @user_id
  ) AS ranked
  WHERE rn = 1
),
lesson_state AS (
  SELECT s.number AS section_number, l.section_id, l.position, l.id, l.type,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN 'completed'
           WHEN l.type = 'boss' THEN 'new'
           WHEN la.lesson_id IS NULL THEN 'new'
           WHEN la.correct = la.total AND la.total = l.quiz_size
             THEN 'completed'
           ELSE 'in-progress'
         END AS status,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN l.xp
           WHEN l.type = 'boss' THEN 0
           WHEN la.lesson_id IS NULL THEN 0
           ELSE ROUND(l.xp * la.correct / la.total)
         END AS xp
  FROM lessons AS l
  JOIN sections AS s ON s.id = l.section_id
  LEFT JOIN latest AS la ON la.lesson_id = l.id
  LEFT JOIN boss_completions AS bc
    ON bc.lesson_id = l.id AND bc.user_id = @user_id
)
SELECT id
FROM lesson_state
WHERE status <> 'completed'
ORDER BY section_number, position
LIMIT 1;
```

Запусти його як у кроці 3 (`mysql -u root -t < queries.sql`). Файл друкує шість результатів один за одним. Далі вони йдуть по черзі (перший запит було показано в кроці 3).

Запит 2, останні спроби. `1.03` показує гіршу повторну спробу, а не ідеальну перед нею:

```text
+-----------+---------+-------+----------------------------+
| lesson_id | correct | total | created_at                 |
+-----------+---------+-------+----------------------------+
| 1.01      |       4 |     4 | 2026-01-10 10:00:00.000000 |
| 1.02      |       5 |     5 | 2026-01-11 10:00:00.000000 |
| 1.03      |       2 |     5 | 2026-01-15 10:00:00.000000 |
| 2.01      |       4 |     4 | 2026-01-16 10:00:00.000000 |
| 2.02      |       1 |     4 | 2026-01-17 10:00:00.000000 |
+-----------+---------+-------+----------------------------+
```

Запит 3, статус і XP кожного уроку. Він збігається з таблицею вище:

```text
+------+--------+-------------+------+
| id   | type   | status      | xp   |
+------+--------+-------------+------+
| 1.01 | lesson | completed   |   30 |
| 1.02 | lesson | completed   |   40 |
| 1.03 | lesson | in-progress |   20 |
| 2.01 | lesson | in-progress |   50 |
| 2.02 | lesson | in-progress |   13 |
| 2.B  | boss   | completed   |  150 |
+------+--------+-------------+------+
```

Запит 4:

```text
+------+-------+
| xp   | level |
+------+-------+
|  303 |     2 |
+------+-------+
```

Запит 5, прогрес кожного розділу, потім поточний урок:

```text
+---------------------+-----------+-------+
| section_id          | completed | total |
+---------------------+-----------+-------+
| python-basics       |         2 |     3 |
| python-intermediate |         1 |     3 |
+---------------------+-----------+-------+
```

```text
+------+
| id   |
+------+
| 1.03 |
+------+
```

CTE `lesson_state` повністю записано в запитах 3, 4 і 5, бо кожна інструкція самодостатня. (**Представлення (view)** прибрало б повторення: це друге додаткове завдання.) Для Ben (`SET @user_id = 2;`) запит 4 і поточний урок дають:

```text
+------+-------+
| xp   | level |
+------+-------+
|    0 |     1 |
+------+-------+
```

```text
+------+
| id   |
+------+
| 1.01 |
+------+
```

Тепер `ROUND`. `50 * 1 / 4` це `DECIMAL`, бо ділення цілих чисел у MySQL дає точний десятковий результат:

```sql
SELECT 50 * 1 / 4 AS exact, ROUND(50 * 1 / 4) AS rounded;
```

Результат:

```text
+---------+---------+
| exact   | rounded |
+---------+---------+
| 12.5000 |      13 |
+---------+---------+
```

Висновок: на точному десятковому числі `ROUND` у MySQL округлює половину **від нуля**, тож 12.5 стає 13, і для додатних чисел це те саме, що `Math.round()` у застосунку. `round(12.5)` у Python дає 12, бо Python округлює половину до найближчого **парного** числа (див. «Типові помилки»). Тож запити збігаються із застосунком і не збігалися б із `round()` у Python. Тримай арифметику XP у базі даних, на цілих числах, і числа збігатимуться.
:::

### Крок 5: Моделі SQLAlchemy і міграція Alembic

Перетвори папку на проєкт uv `course-db`, як в уроці 3.12 (цього разу з `uv init --lib --vcs none --name course-db`, що створює бібліотеку без команди в папці, в якій ти перебуваєш), і перевір, що `requires-python` дорівнює `">=3.13"`. Додай `sqlalchemy pymysql cryptography alembic`, а `mypy` і `pytest` як залежності для розробки. Потім:

1. Напиши `src/course_db/config.py`: `database_url()`, як в уроці 3.12, але зі змінними `COURSE_DB_USER` (за замовчуванням `course_dev`), `COURSE_DB_PASSWORD` (обов'язкова), `COURSE_DB_HOST`, `COURSE_DB_PORT` і `COURSE_DB_NAME` (за замовчуванням `course_app`).
2. Напиши `src/course_db/models.py`: модель для кожної таблиці, у типізованому стилі 2.x. Дай **кожному** обмеженню, зовнішньому ключу та індексу ту саму назву, що в `schema.sql`, і повтори правила `CHECK`, щоб Alembic міг їх побудувати.
3. Налаштуй Alembic як в уроці 3.13 (`alembic init migrations`, ті самі зміни в `env.py` і `alembic.ini`).
4. Створи **порожню** базу даних `course_app_check` від імені `root` і згенеруй у ній міграцію з `COURSE_DB_NAME=course_app_check`. Прочитай файл.
5. Порівняй таблиці, які створила міграція, із таблицями з `schema.sql` і поясни кожну відмінність. Виправ те, що можна виправити.

Очікується: міграція створює сім таблиць, а `alembic check` каже, що нічого не бракує. Порівняння спочатку показує одну відмінність.

:::tip
Підказка: найлегше порівняти дампи обох баз даних: `mysqldump --no-data --compact` друкує кожен `CREATE TABLE`, а `diff` показує, що відрізняється. Перелічи сім назв таблиць, бо в мігрованій базі даних є ще й `alembic_version`. Для `created_at` використай `server_default=text("CURRENT_TIMESTAMP")`. Для ключа `quiz_attempts` використай `BigInteger`, а `MEDIUMTEXT` бери з `sqlalchemy.dialects.mysql`.
:::

:::solution
У терміналі, у твоїй папці `course-db` (у ній уже лежать файли SQL):

```bash
uv init --lib --vcs none --name course-db
uv add sqlalchemy pymysql cryptography alembic
uv add --dev mypy pytest
```

`uv init --lib` записує приклад функції в `src/course_db/__init__.py`: зроби цей файл порожнім. Налаштування лежать у середовищі, як в уроці 3.12. У macOS і Linux:

```bash
export COURSE_DB_PASSWORD=course-dev-pw
```

У Windows (PowerShell): `$env:COURSE_DB_PASSWORD = "course-dev-pw"`. Якщо твій контейнер використовує інший порт хоста, задай також `COURSE_DB_PORT`.

```python
# file: src/course_db/config.py
import os

from sqlalchemy import URL


def database_url() -> URL:
    return URL.create(
        "mysql+pymysql",
        username=os.environ.get("COURSE_DB_USER", "course_dev"),
        password=os.environ["COURSE_DB_PASSWORD"],
        host=os.environ.get("COURSE_DB_HOST", "localhost"),
        port=int(os.environ.get("COURSE_DB_PORT", "3306")),
        database=os.environ.get("COURSE_DB_NAME", "course_app"),
        query={"charset": "utf8mb4"},
    )
```

Без цієї змінної `database_url()` одразу зупиняється з `KeyError: 'COURSE_DB_PASSWORD'`: відсутній пароль це гучна помилка, а не тихе значення за замовчуванням.

```python
# file: src/course_db/models.py
from datetime import datetime

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    String,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.mysql import DATETIME, MEDIUMTEXT
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"
    __table_args__ = (UniqueConstraint("email", name="uq_users_email"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255))
    password_hash: Mapped[str] = mapped_column(String(255))
    display_name: Mapped[str] = mapped_column(String(50))
    locale: Mapped[str] = mapped_column(String(5), server_default="en")
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=text("CURRENT_TIMESTAMP")
    )


class Section(Base):
    __tablename__ = "sections"
    __table_args__ = (
        UniqueConstraint("number", name="uq_sections_number"),
        CheckConstraint("number > 0", name="chk_sections_number"),
        CheckConstraint(
            "biome IN ('meadow', 'forest', 'mines', 'forge', 'village', "
            "'sky', 'castle')",
            name="chk_sections_biome",
        ),
    )

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    number: Mapped[int]
    biome: Mapped[str] = mapped_column(String(10))


class SectionTranslation(Base):
    __tablename__ = "section_translations"

    section_id: Mapped[str] = mapped_column(
        String(40),
        ForeignKey(
            "sections.id",
            name="fk_section_translations_section",
            ondelete="CASCADE",
        ),
        primary_key=True,
    )
    locale: Mapped[str] = mapped_column(String(5), primary_key=True)
    title: Mapped[str] = mapped_column(String(100))
    summary: Mapped[str] = mapped_column(String(200))
    body: Mapped[str] = mapped_column(MEDIUMTEXT)


class Lesson(Base):
    __tablename__ = "lessons"
    __table_args__ = (
        UniqueConstraint("section_id", "slug", name="uq_lessons_section_slug"),
        UniqueConstraint(
            "section_id", "position", name="uq_lessons_section_position"
        ),
        CheckConstraint("type IN ('lesson', 'boss')", name="chk_lessons_type"),
        CheckConstraint("xp > 0", name="chk_lessons_xp"),
        CheckConstraint("duration_min > 0", name="chk_lessons_duration"),
        CheckConstraint(
            "(type = 'lesson' AND quiz_size > 0) "
            "OR (type = 'boss' AND quiz_size IS NULL)",
            name="chk_lessons_quiz_size",
        ),
    )

    id: Mapped[str] = mapped_column(String(8), primary_key=True)
    section_id: Mapped[str] = mapped_column(
        String(40),
        ForeignKey(
            "sections.id", name="fk_lessons_section", ondelete="RESTRICT"
        ),
    )
    slug: Mapped[str] = mapped_column(String(60))
    position: Mapped[int]
    type: Mapped[str] = mapped_column(String(6))
    xp: Mapped[int]
    duration_min: Mapped[int]
    quiz_size: Mapped[int | None]


class LessonTranslation(Base):
    __tablename__ = "lesson_translations"

    lesson_id: Mapped[str] = mapped_column(
        String(8),
        ForeignKey(
            "lessons.id",
            name="fk_lesson_translations_lesson",
            ondelete="CASCADE",
        ),
        primary_key=True,
    )
    locale: Mapped[str] = mapped_column(String(5), primary_key=True)
    title: Mapped[str] = mapped_column(String(100))
    summary: Mapped[str] = mapped_column(String(200))
    body: Mapped[str] = mapped_column(MEDIUMTEXT)


class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"
    __table_args__ = (
        CheckConstraint("total > 0", name="chk_quiz_attempts_total"),
        CheckConstraint(
            "correct BETWEEN 0 AND total", name="chk_quiz_attempts_correct"
        ),
        Index(
            "idx_quiz_attempts_user_lesson_time",
            "user_id",
            "lesson_id",
            "created_at",
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey(
            "users.id", name="fk_quiz_attempts_user", ondelete="CASCADE"
        )
    )
    lesson_id: Mapped[str] = mapped_column(
        String(8),
        ForeignKey(
            "lessons.id", name="fk_quiz_attempts_lesson", ondelete="RESTRICT"
        ),
    )
    correct: Mapped[int]
    total: Mapped[int]
    created_at: Mapped[datetime] = mapped_column(
        DATETIME(fsp=6), server_default=text("CURRENT_TIMESTAMP(6)")
    )


class BossCompletion(Base):
    __tablename__ = "boss_completions"

    user_id: Mapped[int] = mapped_column(
        ForeignKey(
            "users.id", name="fk_boss_completions_user", ondelete="CASCADE"
        ),
        primary_key=True,
    )
    lesson_id: Mapped[str] = mapped_column(
        String(8),
        ForeignKey(
            "lessons.id",
            name="fk_boss_completions_lesson",
            ondelete="RESTRICT",
        ),
        primary_key=True,
    )
    completed_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=text("CURRENT_TIMESTAMP")
    )
```

Моделі описують ті самі таблиці, що й `schema.sql`. Деякі подробиці:

- Кожен ключ і правило має **ту саму назву**, що й у SQL. Тому дві схеми можна порівняти в кінці.
- Правила `CHECK` повторено текстом. SQLAlchemy їх не перекладає: текст іде до MySQL як є.
- `Mapped[int | None]` це `quiz_size`, єдиний стовпець, що допускає `NULL`. `locale` і час мають `server_default`, значення за замовчуванням **у таблиці** (урок 3.13), яке є і в SQL.
- Об'єктів `relationship()` немає: запити це SQL, а репозиторію потрібні лише стовпці. Зв'язки можна додати пізніше, коли їх потребуватиме API.

Тепер Alembic, як в уроці 3.13:

```bash
uv run alembic init migrations
```

В `alembic.ini` заміни рядок `sqlalchemy.url = driver://user:pass@localhost/dbname` коментарем:

```ini
# file: alembic.ini (the changed line; the rest stays as generated)
# sqlalchemy.url is not used: env.py builds the URL from the environment.
```

Заміни `migrations/env.py` цим файлом (це згенерований файл зі зміненими імпортами, метаданими та engine):

```python
# file: migrations/env.py
from logging.config import fileConfig

from sqlalchemy import create_engine
from sqlalchemy import pool

from alembic import context
from course_db.config import database_url
from course_db.models import Base

# this is the Alembic Config object, which provides
# access to the values within the .ini file in use.
config = context.config

# Interpret the config file for Python logging.
# This line sets up loggers basically.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# add your model's MetaData object here
# for 'autogenerate' support
# from myapp import mymodel
# target_metadata = mymodel.Base.metadata
target_metadata = Base.metadata

# other values from the config, defined by the needs of env.py,
# can be acquired:
# my_important_option = config.get_main_option("my_important_option")
# ... etc.


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode.

    This configures the context with just a URL
    and not an Engine, though an Engine is acceptable
    here as well.  By skipping the Engine creation
    we don't even need a DBAPI to be available.

    Calls to context.execute() here emit the given string to the
    script output.

    """
    url = database_url().render_as_string(hide_password=False)
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode.

    In this scenario we need to create an Engine
    and associate a connection with the context.

    """
    connectable = create_engine(database_url(), poolclass=pool.NullPool)

    with connectable.connect() as connection:
        context.configure(
            connection=connection, target_metadata=target_metadata
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
```

Створи порожню базу даних і дай Alembic згенерувати для неї міграцію:

```bash
docker exec -e MYSQL_PWD=journey journey-mysql mysql -u root -e "CREATE DATABASE course_app_check"
COURSE_DB_NAME=course_app_check uv run alembic revision --autogenerate -m "create course tables"
```

У Windows (PowerShell) спочатку задай змінну через `$env:COURSE_DB_NAME = "course_app_check"` і запускай команди `alembic` без префікса. Результат другої команди (ідентифікатор ревізії, шлях і порядок таблиць це приклади, а Alembic друкує ще кілька рядків `INFO`):

```text
INFO  [alembic.runtime.migration] Context impl MySQLImpl.
INFO  [alembic.runtime.migration] Will assume non-transactional DDL.
INFO  [alembic.autogenerate.compare.tables] Detected added table 'sections'
INFO  [alembic.autogenerate.compare.tables] Detected added table 'users'
INFO  [alembic.autogenerate.compare.tables] Detected added table 'lessons'
INFO  [alembic.autogenerate.compare.tables] Detected added table 'section_translations'
INFO  [alembic.autogenerate.compare.tables] Detected added table 'boss_completions'
INFO  [alembic.autogenerate.compare.tables] Detected added table 'lesson_translations'
INFO  [alembic.autogenerate.compare.tables] Detected added table 'quiz_attempts'
INFO  [alembic.autogenerate.compare.constraints] Detected added index 'idx_quiz_attempts_user_lesson_time' on '('user_id', 'lesson_id', 'created_at')'
Generating /home/you/course-db/migrations/versions/83181462902d_create_course_tables.py ...  done
```

Alembic записує файл у `migrations/versions/`. Прочитай його, перш ніж йому довіряти. Ось цей файл, із перенесеними рядками, щоб він вмістився на сторінці (Alembic пише деякі рядки довшими, а ще додає рядки коментарів `# ### commands auto generated by Alembic ###`, які тут пропущено):

```python
# file: migrations/versions/83181462902d_create_course_tables.py
"""create course tables

Revision ID: 83181462902d
Revises:
Create Date: 2026-12-09 23:16:36.423917

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import mysql

# revision identifiers, used by Alembic.
revision: str = '83181462902d'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table('sections',
    sa.Column('id', sa.String(length=40), nullable=False),
    sa.Column('number', sa.Integer(), nullable=False),
    sa.Column('biome', sa.String(length=10), nullable=False),
    sa.CheckConstraint(
        "biome IN ('meadow', 'forest', 'mines', 'forge', 'village', "
        "'sky', 'castle')",
        name='chk_sections_biome'),
    sa.CheckConstraint('number > 0', name='chk_sections_number'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('number', name='uq_sections_number')
    )
    op.create_table('users',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('email', sa.String(length=255), nullable=False),
    sa.Column('password_hash', sa.String(length=255), nullable=False),
    sa.Column('display_name', sa.String(length=50), nullable=False),
    sa.Column('locale', sa.String(length=5),
              server_default='en', nullable=False),
    sa.Column('created_at', sa.DateTime(),
              server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('email', name='uq_users_email')
    )
    op.create_table('lessons',
    sa.Column('id', sa.String(length=8), nullable=False),
    sa.Column('section_id', sa.String(length=40), nullable=False),
    sa.Column('slug', sa.String(length=60), nullable=False),
    sa.Column('position', sa.Integer(), nullable=False),
    sa.Column('type', sa.String(length=6), nullable=False),
    sa.Column('xp', sa.Integer(), nullable=False),
    sa.Column('duration_min', sa.Integer(), nullable=False),
    sa.Column('quiz_size', sa.Integer(), nullable=True),
    sa.CheckConstraint(
        "(type = 'lesson' AND quiz_size > 0) "
        "OR (type = 'boss' AND quiz_size IS NULL)",
        name='chk_lessons_quiz_size'),
    sa.CheckConstraint("type IN ('lesson', 'boss')", name='chk_lessons_type'),
    sa.CheckConstraint('duration_min > 0', name='chk_lessons_duration'),
    sa.CheckConstraint('xp > 0', name='chk_lessons_xp'),
    sa.ForeignKeyConstraint(['section_id'], ['sections.id'],
                            name='fk_lessons_section', ondelete='RESTRICT'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('section_id', 'position',
                        name='uq_lessons_section_position'),
    sa.UniqueConstraint('section_id', 'slug', name='uq_lessons_section_slug')
    )
    op.create_table('section_translations',
    sa.Column('section_id', sa.String(length=40), nullable=False),
    sa.Column('locale', sa.String(length=5), nullable=False),
    sa.Column('title', sa.String(length=100), nullable=False),
    sa.Column('summary', sa.String(length=200), nullable=False),
    sa.Column('body', mysql.MEDIUMTEXT(), nullable=False),
    sa.ForeignKeyConstraint(['section_id'], ['sections.id'],
                            name='fk_section_translations_section',
                            ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('section_id', 'locale')
    )
    op.create_table('boss_completions',
    sa.Column('user_id', sa.Integer(), nullable=False),
    sa.Column('lesson_id', sa.String(length=8), nullable=False),
    sa.Column('completed_at', sa.DateTime(),
              server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
    sa.ForeignKeyConstraint(['lesson_id'], ['lessons.id'],
                            name='fk_boss_completions_lesson',
                            ondelete='RESTRICT'),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'],
                            name='fk_boss_completions_user',
                            ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('user_id', 'lesson_id')
    )
    op.create_table('lesson_translations',
    sa.Column('lesson_id', sa.String(length=8), nullable=False),
    sa.Column('locale', sa.String(length=5), nullable=False),
    sa.Column('title', sa.String(length=100), nullable=False),
    sa.Column('summary', sa.String(length=200), nullable=False),
    sa.Column('body', mysql.MEDIUMTEXT(), nullable=False),
    sa.ForeignKeyConstraint(['lesson_id'], ['lessons.id'],
                            name='fk_lesson_translations_lesson',
                            ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('lesson_id', 'locale')
    )
    op.create_table('quiz_attempts',
    sa.Column('id', sa.BigInteger(), nullable=False),
    sa.Column('user_id', sa.Integer(), nullable=False),
    sa.Column('lesson_id', sa.String(length=8), nullable=False),
    sa.Column('correct', sa.Integer(), nullable=False),
    sa.Column('total', sa.Integer(), nullable=False),
    sa.Column('created_at', mysql.DATETIME(fsp=6),
              server_default=sa.text('CURRENT_TIMESTAMP(6)'), nullable=False),
    sa.CheckConstraint('correct BETWEEN 0 AND total',
                       name='chk_quiz_attempts_correct'),
    sa.CheckConstraint('total > 0', name='chk_quiz_attempts_total'),
    sa.ForeignKeyConstraint(['lesson_id'], ['lessons.id'],
                            name='fk_quiz_attempts_lesson',
                            ondelete='RESTRICT'),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'],
                            name='fk_quiz_attempts_user', ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_quiz_attempts_user_lesson_time', 'quiz_attempts',
                    ['user_id', 'lesson_id', 'created_at'], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index('idx_quiz_attempts_user_lesson_time',
                  table_name='quiz_attempts')
    op.drop_table('quiz_attempts')
    op.drop_table('lesson_translations')
    op.drop_table('boss_completions')
    op.drop_table('section_translations')
    op.drop_table('lessons')
    op.drop_table('users')
    op.drop_table('sections')
```

Таблиці йдуть у порядку, що враховує зовнішні ключі, перевірки й індекс на місці, а `downgrade()` видаляє їх у зворотному порядку. Запусти її:

```bash
COURSE_DB_NAME=course_app_check uv run alembic upgrade head
```

Результат:

```text
INFO  [alembic.runtime.migration] Context impl MySQLImpl.
INFO  [alembic.runtime.migration] Will assume non-transactional DDL.
INFO  [alembic.runtime.migration] Running upgrade  -> 83181462902d, create course tables
```

`COURSE_DB_NAME=course_app_check uv run alembic check` порівнює моделі з базою даних і друкує `No new upgrade operations detected.` Тепер порівняння. `mysqldump` це програма, що постачається з MySQL і друкує SQL, який відтворює базу даних. З `--no-data` вона пропускає рядки, а з `--compact` коментарі, тож у результаті лише інструкції `CREATE TABLE`. Запусти `schema.sql` знову (вона створює `course_app` порожньою, що також прибирає рядки початкових даних: наприкінці знову запусти `seed.sql`) і зроби дамп обох баз даних без даних:

```bash
docker exec -e MYSQL_PWD=journey journey-mysql mysqldump -u root --no-data --compact course_app users sections section_translations lessons lesson_translations quiz_attempts boss_completions > from-schema.sql
docker exec -e MYSQL_PWD=journey journey-mysql mysqldump -u root --no-data --compact course_app_check users sections section_translations lessons lesson_translations quiz_attempts boss_completions > from-migration.sql
diff from-schema.sql from-migration.sql
```

У Windows виконуй кожну команду `docker exec ... > file` усередині `cmd /c "..."`, бо PowerShell записує перенаправлений файл в іншому кодуванні, і використовуй `fc from-schema.sql from-migration.sql` замість `diff`. Результат `diff`:

```text
50d49
<   UNIQUE KEY `uq_lessons_section_slug` (`section_id`,`slug`),
51a51
>   UNIQUE KEY `uq_lessons_section_slug` (`section_id`,`slug`),
```

Усе однаково, крім одного рядка: два ключі `UNIQUE` у `lessons` стоять в іншому порядку. Alembic сортує обмеження за назвою, а `schema.sql` перелічує їх у порядку, в якому ти їх написав. Порядок ключів не впливає на роботу таблиці, тож це відмінність **форми**. Її легко прибрати, щоб наступне порівняння було чистим: у `schema.sql` поміняй ці два рядки місцями.

```sql
-- file: schema.sql (in CREATE TABLE lessons, swap these two lines)
  CONSTRAINT uq_lessons_section_position UNIQUE (section_id, position),
  CONSTRAINT uq_lessons_section_slug UNIQUE (section_id, slug),
```

Знову запусти `schema.sql` і перший `mysqldump`, потім `diff`. Він нічого не друкує: міграція та `schema.sql` будують однакові таблиці. (Таблиця `alembic_version`, яку додає Alembic, це єдина відмінність, яку навмисно виключено зі списку.) Знову запусти `seed.sql`, щоб повернути дані.

Чого моделі **не** дають, а SQL дає: `CREATE DATABASE`, користувача з його привілеями та початкові дані. Це залишається у файлах SQL.
:::

### Крок 6: Репозиторій і його тести

Напиши `src/course_db/repository.py`, із типами, з такими функціями. Кожна приймає `Session` SQLAlchemy, і жодна не підтверджує транзакцію: транзакцією володіє код, що викликає функцію (урок 3.12), а функції лише виконують `flush()`.

- `save_quiz_attempt(session, user_id, lesson_id, correct, total)` зберігає одну спробу й відхиляє рівень боса, невідомий урок і неможливий результат (`total <= 0` або `correct` поза `0..total`), зі своїми власними помилками (урок 2.06).
- `complete_boss(session, user_id, lesson_id)` завершує рівень боса. Вона відхиляє звичайний урок, невідомий урок і боса, якого користувач уже завершив.
- `get_lesson_statuses(session, user_id)` повертає статус і XP кожного уроку, у порядку курсу.
- `get_user_xp(session, user_id)` повертає XP і рівень.

Для записів використай ORM, а для двох читань свій SQL із кроку 4, зі зв'язаним параметром замість `@user_id`.

Напиши тести з `conftest.py`, чиї фікстури **створюють** базу даних `course_app_test` з кількома уроками й **видаляють** її наприкінці. Кожен тест починається з чистого стану. Перевір: новий користувач не має прогресу, ідеальна спроба завершує урок, часткова не завершує, XP округлюється так, як у застосунку, враховується остання спроба, навіть коли вона гірша (XP зменшується), кожна спроба зберігається, змінену вікторину не можна завершити, бос дає свій XP один раз і його не можна завершити двічі (також на рівні бази даних), неможливі результати відхиляються, користувачі не ділять прогрес, а рівень починається рівно зі 100 XP.

Запусти `uv run pytest` і `uv run mypy --strict src migrations tests`. Очікується: усі тести проходять, а mypy не повідомляє про проблеми.

:::tip
Підказка: CTE із запиту 3 (з `:user_id`) винеси в константу, а кожна функція додає власний останній `SELECT`. `session.execute(text(...), {"user_id": user_id})` виконує його (зв'язані параметри показує урок 3.11, а функцію `text()` урок 3.12). У `conftest.py` фікстура з областю сесії створює базу даних через engine без бази даних (`database_url().set(database=None)`) і `create_all()`, а фікстура `session` з областю функції відкочує зміни після кожного тесту. Порушений `CHECK` доходить до Python як `OperationalError`, а не `IntegrityError`: у цьому тесті перехопи їхній батьківський клас `DBAPIError`.
:::

:::solution
```python
# file: src/course_db/repository.py
from dataclasses import dataclass
from typing import Literal, cast

from sqlalchemy import text
from sqlalchemy.orm import Session

from .models import BossCompletion, Lesson, QuizAttempt

Status = Literal["new", "in-progress", "completed"]


class CourseDbError(Exception):
    """The base class of the errors of this module."""


class LessonNotFoundError(CourseDbError):
    pass


class WrongLessonTypeError(CourseDbError):
    pass


class InvalidResultError(CourseDbError):
    pass


class BossAlreadyCompletedError(CourseDbError):
    pass


@dataclass(frozen=True)
class LessonProgress:
    lesson_id: str
    status: Status
    xp: int


@dataclass(frozen=True)
class UserXp:
    xp: int
    level: int


# The SQL of queries.sql, with a named parameter instead of @user_id.
_LESSON_STATE = """
WITH latest AS (
  SELECT lesson_id, correct, total, created_at
  FROM (
    SELECT lesson_id, correct, total, created_at,
           ROW_NUMBER() OVER (
             PARTITION BY lesson_id
             ORDER BY created_at DESC, id DESC
           ) AS rn
    FROM quiz_attempts
    WHERE user_id = :user_id
  ) AS ranked
  WHERE rn = 1
),
lesson_state AS (
  SELECT s.number AS section_number, l.section_id, l.position, l.id, l.type,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN 'completed'
           WHEN l.type = 'boss' THEN 'new'
           WHEN la.lesson_id IS NULL THEN 'new'
           WHEN la.correct = la.total AND la.total = l.quiz_size
             THEN 'completed'
           ELSE 'in-progress'
         END AS status,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN l.xp
           WHEN l.type = 'boss' THEN 0
           WHEN la.lesson_id IS NULL THEN 0
           ELSE ROUND(l.xp * la.correct / la.total)
         END AS xp
  FROM lessons AS l
  JOIN sections AS s ON s.id = l.section_id
  LEFT JOIN latest AS la ON la.lesson_id = l.id
  LEFT JOIN boss_completions AS bc
    ON bc.lesson_id = l.id AND bc.user_id = :user_id
)
"""


def _get_lesson(session: Session, lesson_id: str) -> Lesson:
    lesson = session.get(Lesson, lesson_id)
    if lesson is None:
        raise LessonNotFoundError(f"There is no lesson {lesson_id!r}.")
    return lesson


def save_quiz_attempt(
    session: Session, user_id: int, lesson_id: str, correct: int, total: int
) -> QuizAttempt:
    """Keep one more attempt. The latest attempt is the one that counts."""
    lesson = _get_lesson(session, lesson_id)
    if lesson.type != "lesson":
        raise WrongLessonTypeError(f"{lesson_id} has no quiz.")
    if total <= 0 or not 0 <= correct <= total:
        raise InvalidResultError(f"{correct} of {total} is not a result.")
    attempt = QuizAttempt(
        user_id=user_id, lesson_id=lesson_id, correct=correct, total=total
    )
    session.add(attempt)
    session.flush()
    return attempt


def complete_boss(
    session: Session, user_id: int, lesson_id: str
) -> BossCompletion:
    """Mark a boss level as completed. There is no undo."""
    lesson = _get_lesson(session, lesson_id)
    if lesson.type != "boss":
        raise WrongLessonTypeError(f"{lesson_id} is not a boss level.")
    if session.get(BossCompletion, (user_id, lesson_id)) is not None:
        raise BossAlreadyCompletedError(f"{lesson_id} is completed already.")
    completion = BossCompletion(user_id=user_id, lesson_id=lesson_id)
    session.add(completion)
    session.flush()
    return completion


def get_lesson_statuses(
    session: Session, user_id: int
) -> list[LessonProgress]:
    """The status and the XP of every lesson, in course order."""
    rows = session.execute(
        text(
            _LESSON_STATE
            + "SELECT id, status, xp FROM lesson_state"
            + " ORDER BY section_number, position"
        ),
        {"user_id": user_id},
    )
    return [
        LessonProgress(row.id, cast(Status, row.status), int(row.xp))
        for row in rows
    ]


def get_user_xp(session: Session, user_id: int) -> UserXp:
    """The total XP of the user, and the level that follows from it."""
    row = session.execute(
        text(
            _LESSON_STATE
            + "SELECT COALESCE(SUM(xp), 0) AS xp,"
            + " FLOOR(SQRT(COALESCE(SUM(xp), 0) / 100)) + 1 AS level"
            + " FROM lesson_state"
        ),
        {"user_id": user_id},
    ).one()
    return UserXp(xp=int(row.xp), level=int(row.level))
```

Деякі подробиці:

- `save_quiz_attempt()` і `complete_boss()` перевіряють те, чого база даних перевірити не може (у боса немає вікторини, а у вікторини немає боса), а неможливий результат отримує зрозумілу помилку ще до того, як його побачить база даних. База даних зберігає свої власні правила `CHECK`, тож помилка в іншій програмі теж не запише неправильних даних. Тести доводять, що працюють обидва шари.
- Читання використовують SQL із кроку 4 через `text()`, з `:user_id` як зв'язаним параметром, а не форматуванням рядка (урок 3.11). `cast` каже mypy, що `CASE` може дати лише три статуси.
- Округлення лишається в базі даних (`ROUND` на точних десяткових числах), тож репозиторій дає той самий XP, що й `queries.sql`.

```python
# file: tests/conftest.py
from collections.abc import Iterator

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from course_db.config import database_url
from course_db.models import Base, Lesson, Section, User

TEST_DB = "course_app_test"


@pytest.fixture(scope="session")
def engine() -> Iterator[Engine]:
    """A test database that exists only while the tests run."""
    server = create_engine(
        database_url().set(database=None), isolation_level="AUTOCOMMIT"
    )
    with server.connect() as connection:
        connection.execute(text(f"DROP DATABASE IF EXISTS {TEST_DB}"))
        connection.execute(text(f"CREATE DATABASE {TEST_DB}"))
    engine = create_engine(database_url().set(database=TEST_DB))
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        session.add_all(
            [
                Section(id="intermediate", number=2, biome="forest"),
                Section(id="basics", number=1, biome="meadow"),
            ]
        )
        session.flush()
        session.add_all(
            [
                Lesson(id="2.01", section_id="intermediate", slug="classes",
                       position=1, type="lesson", xp=60, duration_min=40,
                       quiz_size=5),
                Lesson(id="1.01", section_id="basics", slug="setup",
                       position=1, type="lesson", xp=40, duration_min=25,
                       quiz_size=4),
                Lesson(id="1.02", section_id="basics", slug="strings",
                       position=2, type="lesson", xp=50, duration_min=35,
                       quiz_size=4),
                Lesson(id="1.B", section_id="basics", slug="tracker",
                       position=99, type="boss", xp=150, duration_min=180,
                       quiz_size=None),
            ]
        )
        session.commit()
    yield engine
    engine.dispose()
    with server.connect() as connection:
        connection.execute(text(f"DROP DATABASE {TEST_DB}"))
    server.dispose()


@pytest.fixture
def session(engine: Engine) -> Iterator[Session]:
    """A session whose changes are rolled back after each test."""
    with Session(engine) as session:
        yield session
        session.rollback()


def make_user(session: Session, name: str) -> int:
    user = User(
        email=f"{name}@example.com", password_hash="x", display_name=name
    )
    session.add(user)
    session.flush()
    return user.id


@pytest.fixture
def ada(session: Session) -> int:
    return make_user(session, "ada")


@pytest.fixture
def ben(session: Session) -> int:
    return make_user(session, "ben")
```

```python
# file: tests/test_repository.py
import pytest
from sqlalchemy.exc import DBAPIError, IntegrityError
from sqlalchemy.orm import Session

from course_db.models import BossCompletion, QuizAttempt
from course_db.repository import (
    BossAlreadyCompletedError,
    InvalidResultError,
    LessonNotFoundError,
    UserXp,
    WrongLessonTypeError,
    complete_boss,
    get_lesson_statuses,
    get_user_xp,
    save_quiz_attempt,
)


def statuses(session: Session, user_id: int) -> dict[str, str]:
    progress = get_lesson_statuses(session, user_id)
    return {p.lesson_id: p.status for p in progress}


def test_a_new_user_has_no_progress(session: Session, ada: int) -> None:
    progress = get_lesson_statuses(session, ada)
    assert [p.lesson_id for p in progress] == ["1.01", "1.02", "1.B", "2.01"]
    assert {p.status for p in progress} == {"new"}
    assert get_user_xp(session, ada) == UserXp(xp=0, level=1)


def test_a_perfect_attempt_completes_the_lesson(
    session: Session, ada: int
) -> None:
    save_quiz_attempt(session, ada, "1.01", correct=4, total=4)
    assert statuses(session, ada)["1.01"] == "completed"
    assert get_user_xp(session, ada).xp == 40


def test_a_partial_attempt_is_in_progress(session: Session, ada: int) -> None:
    save_quiz_attempt(session, ada, "1.01", correct=3, total=4)
    assert statuses(session, ada)["1.01"] == "in-progress"
    assert get_user_xp(session, ada).xp == 30


def test_xp_is_rounded_half_up(session: Session, ada: int) -> None:
    save_quiz_attempt(session, ada, "1.02", correct=1, total=4)  # 12.5
    assert get_user_xp(session, ada).xp == 13


def test_the_latest_attempt_counts_even_when_it_is_worse(
    session: Session, ada: int
) -> None:
    save_quiz_attempt(session, ada, "1.01", correct=4, total=4)
    assert get_user_xp(session, ada).xp == 40
    save_quiz_attempt(session, ada, "1.01", correct=2, total=4)
    assert statuses(session, ada)["1.01"] == "in-progress"
    assert get_user_xp(session, ada).xp == 20
    save_quiz_attempt(session, ada, "1.01", correct=4, total=4)
    assert statuses(session, ada)["1.01"] == "completed"


def test_every_attempt_is_kept(session: Session, ada: int) -> None:
    for correct in (4, 2, 3):
        save_quiz_attempt(session, ada, "1.01", correct, total=4)
    attempts = session.query(QuizAttempt).filter_by(user_id=ada).count()
    assert attempts == 3


def test_a_quiz_that_changed_cannot_be_completed(
    session: Session, ada: int
) -> None:
    # 2.01 has 5 questions now, and this result is for a quiz of 4.
    save_quiz_attempt(session, ada, "2.01", correct=4, total=4)
    assert statuses(session, ada)["2.01"] == "in-progress"
    assert get_user_xp(session, ada).xp == 60


def test_a_boss_gives_its_xp_once(session: Session, ada: int) -> None:
    complete_boss(session, ada, "1.B")
    assert statuses(session, ada)["1.B"] == "completed"
    assert get_user_xp(session, ada).xp == 150
    with pytest.raises(BossAlreadyCompletedError):
        complete_boss(session, ada, "1.B")
    assert get_user_xp(session, ada).xp == 150


def test_the_database_also_refuses_a_second_completion(
    session: Session, ada: int
) -> None:
    complete_boss(session, ada, "1.B")
    with pytest.raises(IntegrityError):
        with session.begin_nested():
            session.add(BossCompletion(user_id=ada, lesson_id="1.B"))


@pytest.mark.parametrize(
    ("correct", "total"), [(5, 4), (-1, 4), (0, 0), (1, -4)]
)
def test_an_impossible_result_is_refused(
    session: Session, ada: int, correct: int, total: int
) -> None:
    with pytest.raises(InvalidResultError):
        save_quiz_attempt(session, ada, "1.01", correct, total)


def test_the_database_checks_results_too(session: Session, ada: int) -> None:
    # PyMySQL reports a violated CHECK as an OperationalError, not an
    # IntegrityError, so the test expects their common parent.
    with pytest.raises(DBAPIError):
        with session.begin_nested():
            session.add(
                QuizAttempt(user_id=ada, lesson_id="1.01", correct=5, total=4)
            )


def test_lessons_and_bosses_are_not_mixed_up(
    session: Session, ada: int
) -> None:
    with pytest.raises(WrongLessonTypeError):
        save_quiz_attempt(session, ada, "1.B", correct=1, total=1)
    with pytest.raises(WrongLessonTypeError):
        complete_boss(session, ada, "1.01")
    with pytest.raises(LessonNotFoundError):
        complete_boss(session, ada, "9.99")


def test_users_do_not_share_progress(
    session: Session, ada: int, ben: int
) -> None:
    save_quiz_attempt(session, ada, "1.01", correct=4, total=4)
    complete_boss(session, ada, "1.B")
    assert get_user_xp(session, ada).xp == 190
    assert get_user_xp(session, ben) == UserXp(xp=0, level=1)
    assert set(statuses(session, ben).values()) == {"new"}


@pytest.mark.parametrize(
    ("second_correct", "xp", "level"), [(5, 100, 2), (4, 88, 1)]
)
def test_a_level_starts_at_100_xp(
    session: Session, ada: int, second_correct: int, xp: int, level: int
) -> None:
    save_quiz_attempt(session, ada, "1.01", correct=4, total=4)  # 40
    save_quiz_attempt(session, ada, "2.01", second_correct, total=5)  # 60 / 48
    assert get_user_xp(session, ada) == UserXp(xp=xp, level=level)
```

Фікстури: `engine` створює й видаляє тестову базу даних один раз на весь запуск, а `session` відкочує кожен тест, тож тести не бачать рядків одне одного. Тести створюють таблиці через `create_all()`, а не через міграцію, тож вони перевіряють репозиторій і моделі, а міграцію було перевірено в кроці 5.

Запусти тести:

```bash
uv run pytest -q
```

Результат (час це приклад):

```text
..................                                                       [100%]
18 passed in 0.19s
```

І типи:

```bash
uv run mypy --strict src migrations tests
```

Результат:

```text
Success: no issues found in 8 source files
```

Після запуску `SHOW DATABASES;` не показує `course_app_test`: фікстура її видалила.
:::

### Повний проєкт

Ось кожен файл готового проєкту, щоб порівняти його зі своїм. `alembic.ini` це файл, який згенерував `alembic init`, з одним зміненим рядком із кроку 5. `README.md`, `.python-version`, `uv.lock` і `migrations/script.py.mako` генеруються і не змінюються.

```sql
-- file: init.sql
-- The user of the course app's tools. It can do everything, but only in
-- databases whose names start with "course_app" (the underscore is
-- escaped, because _ is a wildcard in a GRANT pattern).
CREATE USER IF NOT EXISTS 'course_dev'@'%' IDENTIFIED BY 'course-dev-pw';
GRANT ALL ON `course\_app%`.* TO 'course_dev'@'%';
```

```sql
-- file: schema.sql
-- Start from an empty database.
DROP DATABASE IF EXISTS course_app;
CREATE DATABASE course_app;
USE course_app;

-- People. The password is stored only as a hash (Section 4 makes it).
CREATE TABLE users (
  id INT NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(50) NOT NULL,
  locale VARCHAR(5) NOT NULL DEFAULT 'en',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT uq_users_email UNIQUE (email)
);

-- Content: language-independent data and the translated texts apart.
CREATE TABLE sections (
  id VARCHAR(40) NOT NULL,
  number INT NOT NULL,
  biome VARCHAR(10) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_sections_number UNIQUE (number),
  CONSTRAINT chk_sections_number CHECK (number > 0),
  CONSTRAINT chk_sections_biome CHECK (
    biome IN ('meadow', 'forest', 'mines', 'forge', 'village', 'sky',
              'castle')
  )
);

CREATE TABLE section_translations (
  section_id VARCHAR(40) NOT NULL,
  locale VARCHAR(5) NOT NULL,
  title VARCHAR(100) NOT NULL,
  summary VARCHAR(200) NOT NULL,
  body MEDIUMTEXT NOT NULL,
  PRIMARY KEY (section_id, locale),
  CONSTRAINT fk_section_translations_section
    FOREIGN KEY (section_id) REFERENCES sections (id) ON DELETE CASCADE
);

CREATE TABLE lessons (
  id VARCHAR(8) NOT NULL,
  section_id VARCHAR(40) NOT NULL,
  slug VARCHAR(60) NOT NULL,
  position INT NOT NULL,
  type VARCHAR(6) NOT NULL,
  xp INT NOT NULL,
  duration_min INT NOT NULL,
  quiz_size INT,
  PRIMARY KEY (id),
  CONSTRAINT uq_lessons_section_position UNIQUE (section_id, position),
  CONSTRAINT uq_lessons_section_slug UNIQUE (section_id, slug),
  CONSTRAINT chk_lessons_type CHECK (type IN ('lesson', 'boss')),
  CONSTRAINT chk_lessons_xp CHECK (xp > 0),
  CONSTRAINT chk_lessons_duration CHECK (duration_min > 0),
  CONSTRAINT chk_lessons_quiz_size CHECK (
    (type = 'lesson' AND quiz_size > 0)
    OR (type = 'boss' AND quiz_size IS NULL)
  ),
  CONSTRAINT fk_lessons_section
    FOREIGN KEY (section_id) REFERENCES sections (id) ON DELETE RESTRICT
);

CREATE TABLE lesson_translations (
  lesson_id VARCHAR(8) NOT NULL,
  locale VARCHAR(5) NOT NULL,
  title VARCHAR(100) NOT NULL,
  summary VARCHAR(200) NOT NULL,
  body MEDIUMTEXT NOT NULL,
  PRIMARY KEY (lesson_id, locale),
  CONSTRAINT fk_lesson_translations_lesson
    FOREIGN KEY (lesson_id) REFERENCES lessons (id) ON DELETE CASCADE
);

-- Progress: facts only. XP, levels and statuses are always computed.
CREATE TABLE quiz_attempts (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  lesson_id VARCHAR(8) NOT NULL,
  correct INT NOT NULL,
  total INT NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  CONSTRAINT chk_quiz_attempts_total CHECK (total > 0),
  CONSTRAINT chk_quiz_attempts_correct CHECK (correct BETWEEN 0 AND total),
  CONSTRAINT fk_quiz_attempts_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_quiz_attempts_lesson
    FOREIGN KEY (lesson_id) REFERENCES lessons (id) ON DELETE RESTRICT,
  INDEX idx_quiz_attempts_user_lesson_time (user_id, lesson_id, created_at)
);

CREATE TABLE boss_completions (
  user_id INT NOT NULL,
  lesson_id VARCHAR(8) NOT NULL,
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, lesson_id),
  CONSTRAINT fk_boss_completions_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_boss_completions_lesson
    FOREIGN KEY (lesson_id) REFERENCES lessons (id) ON DELETE RESTRICT
);
```

```sql
-- file: seed.sql
USE course_app;

INSERT INTO users (id, email, password_hash, display_name, locale, created_at)
VALUES
  (1, 'ada@example.com', 'hash-ada', 'Ada', 'uk', '2026-01-01 09:00:00'),
  (2, 'ben@example.com', 'hash-ben', 'Ben', 'en', '2026-01-02 10:30:00');

INSERT INTO sections (id, number, biome) VALUES
  ('python-basics', 1, 'meadow'),
  ('python-intermediate', 2, 'forest');

INSERT INTO lessons
  (id, section_id, slug, position, type, xp, duration_min, quiz_size)
VALUES
  ('1.01', 'python-basics', 'setup', 1, 'lesson', 30, 25, 4),
  ('1.02', 'python-basics', 'variables', 2, 'lesson', 40, 30, 5),
  ('1.03', 'python-basics', 'strings', 3, 'lesson', 50, 40, 5),
  ('2.01', 'python-intermediate', 'dataclasses', 1, 'lesson', 50, 40, 5),
  ('2.02', 'python-intermediate', 'exceptions', 2, 'lesson', 50, 45, 4),
  ('2.B', 'python-intermediate', 'refactor', 99, 'boss', 150, 180, NULL);

-- English for everything.
INSERT INTO section_translations (section_id, locale, title, summary, body)
VALUES
  ('python-basics', 'en', 'Python Basics', 'Your first programs.', 'Intro 1'),
  ('python-intermediate', 'en', 'Python Intermediate', 'Write it well.',
   'Intro 2');

INSERT INTO lesson_translations (lesson_id, locale, title, summary, body)
VALUES
  ('1.01', 'en', 'Setup', 'Install Python.', 'Text of 1.01'),
  ('1.02', 'en', 'Variables', 'Names for values.', 'Text of 1.02'),
  ('1.03', 'en', 'Strings', 'Work with text.', 'Text of 1.03'),
  ('2.01', 'en', 'Dataclasses', 'Classes for data.', 'Text of 2.01'),
  ('2.02', 'en', 'Exceptions', 'Handle errors.', 'Text of 2.02'),
  ('2.B', 'en', 'Boss: Refactor', 'Rebuild a tool.', 'Text of 2.B');

-- Ukrainian for some of them: the rest falls back to English.
INSERT INTO section_translations (section_id, locale, title, summary, body)
VALUES
  ('python-basics', 'uk', 'Основи Python', 'Ваші перші програми.', 'Вступ 1');

INSERT INTO lesson_translations (lesson_id, locale, title, summary, body)
VALUES
  ('1.01', 'uk', 'Налаштування', 'Встановіть Python.', 'Текст 1.01'),
  ('1.02', 'uk', 'Змінні', 'Імена для значень.', 'Текст 1.02'),
  ('2.B', 'uk', 'Бос: Рефакторинг', 'Перебудуйте програму.', 'Текст 2.B');

-- Ada's progress (Ben has none). The attempts are in time order.
INSERT INTO quiz_attempts (user_id, lesson_id, correct, total, created_at)
VALUES
  (1, '1.01', 4, 4, '2026-01-10 10:00:00'),  -- perfect
  (1, '1.02', 5, 5, '2026-01-11 10:00:00'),  -- perfect
  (1, '1.03', 5, 5, '2026-01-12 10:00:00'),  -- perfect ...
  (1, '1.03', 2, 5, '2026-01-15 10:00:00'),  -- ... then a worse retry
  (1, '2.01', 4, 4, '2026-01-16 10:00:00'),  -- the quiz has 5 questions now
  (1, '2.02', 1, 4, '2026-01-17 10:00:00');  -- partial: 50 * 1 / 4 = 12.5

INSERT INTO boss_completions (user_id, lesson_id, completed_at)
VALUES (1, '2.B', '2026-01-20 18:00:00');
```

```sql
-- file: queries.sql
USE course_app;

-- 1. The course in one locale, with the fallback to English.
SET @locale = 'uk';

SELECT l.id,
       COALESCE(lt.title, en.title) AS title,
       lt.title IS NULL AS is_fallback
FROM lessons AS l
JOIN sections AS s ON s.id = l.section_id
LEFT JOIN lesson_translations AS lt
  ON lt.lesson_id = l.id AND lt.locale = @locale
LEFT JOIN lesson_translations AS en
  ON en.lesson_id = l.id AND en.locale = 'en'
ORDER BY s.number, l.position;

-- 2. The latest attempt of a user for each lesson.
SET @user_id = 1;

WITH latest AS (
  SELECT lesson_id, correct, total, created_at
  FROM (
    SELECT lesson_id, correct, total, created_at,
           ROW_NUMBER() OVER (
             PARTITION BY lesson_id
             ORDER BY created_at DESC, id DESC
           ) AS rn
    FROM quiz_attempts
    WHERE user_id = @user_id
  ) AS ranked
  WHERE rn = 1
)
SELECT lesson_id, correct, total, created_at
FROM latest
ORDER BY lesson_id;

-- 3. The status and the XP of every lesson for the user.
WITH latest AS (
  SELECT lesson_id, correct, total, created_at
  FROM (
    SELECT lesson_id, correct, total, created_at,
           ROW_NUMBER() OVER (
             PARTITION BY lesson_id
             ORDER BY created_at DESC, id DESC
           ) AS rn
    FROM quiz_attempts
    WHERE user_id = @user_id
  ) AS ranked
  WHERE rn = 1
),
lesson_state AS (
  SELECT s.number AS section_number, l.section_id, l.position, l.id, l.type,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN 'completed'
           WHEN l.type = 'boss' THEN 'new'
           WHEN la.lesson_id IS NULL THEN 'new'
           WHEN la.correct = la.total AND la.total = l.quiz_size
             THEN 'completed'
           ELSE 'in-progress'
         END AS status,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN l.xp
           WHEN l.type = 'boss' THEN 0
           WHEN la.lesson_id IS NULL THEN 0
           ELSE ROUND(l.xp * la.correct / la.total)
         END AS xp
  FROM lessons AS l
  JOIN sections AS s ON s.id = l.section_id
  LEFT JOIN latest AS la ON la.lesson_id = l.id
  LEFT JOIN boss_completions AS bc
    ON bc.lesson_id = l.id AND bc.user_id = @user_id
)
SELECT id, type, status, xp
FROM lesson_state
ORDER BY section_number, position;

-- 4. The total XP and the level of the user.
WITH latest AS (
  SELECT lesson_id, correct, total, created_at
  FROM (
    SELECT lesson_id, correct, total, created_at,
           ROW_NUMBER() OVER (
             PARTITION BY lesson_id
             ORDER BY created_at DESC, id DESC
           ) AS rn
    FROM quiz_attempts
    WHERE user_id = @user_id
  ) AS ranked
  WHERE rn = 1
),
lesson_state AS (
  SELECT s.number AS section_number, l.section_id, l.position, l.id, l.type,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN 'completed'
           WHEN l.type = 'boss' THEN 'new'
           WHEN la.lesson_id IS NULL THEN 'new'
           WHEN la.correct = la.total AND la.total = l.quiz_size
             THEN 'completed'
           ELSE 'in-progress'
         END AS status,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN l.xp
           WHEN l.type = 'boss' THEN 0
           WHEN la.lesson_id IS NULL THEN 0
           ELSE ROUND(l.xp * la.correct / la.total)
         END AS xp
  FROM lessons AS l
  JOIN sections AS s ON s.id = l.section_id
  LEFT JOIN latest AS la ON la.lesson_id = l.id
  LEFT JOIN boss_completions AS bc
    ON bc.lesson_id = l.id AND bc.user_id = @user_id
)
SELECT SUM(xp) AS xp,
       FLOOR(SQRT(SUM(xp) / 100)) + 1 AS level
FROM lesson_state;

-- 5. The progress of each section.
WITH latest AS (
  SELECT lesson_id, correct, total, created_at
  FROM (
    SELECT lesson_id, correct, total, created_at,
           ROW_NUMBER() OVER (
             PARTITION BY lesson_id
             ORDER BY created_at DESC, id DESC
           ) AS rn
    FROM quiz_attempts
    WHERE user_id = @user_id
  ) AS ranked
  WHERE rn = 1
),
lesson_state AS (
  SELECT s.number AS section_number, l.section_id, l.position, l.id, l.type,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN 'completed'
           WHEN l.type = 'boss' THEN 'new'
           WHEN la.lesson_id IS NULL THEN 'new'
           WHEN la.correct = la.total AND la.total = l.quiz_size
             THEN 'completed'
           ELSE 'in-progress'
         END AS status,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN l.xp
           WHEN l.type = 'boss' THEN 0
           WHEN la.lesson_id IS NULL THEN 0
           ELSE ROUND(l.xp * la.correct / la.total)
         END AS xp
  FROM lessons AS l
  JOIN sections AS s ON s.id = l.section_id
  LEFT JOIN latest AS la ON la.lesson_id = l.id
  LEFT JOIN boss_completions AS bc
    ON bc.lesson_id = l.id AND bc.user_id = @user_id
)
SELECT section_id,
       SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
       COUNT(*) AS total
FROM lesson_state
GROUP BY section_number, section_id
ORDER BY section_number;

-- 5b. The current lesson: the first one that is not completed.
WITH latest AS (
  SELECT lesson_id, correct, total, created_at
  FROM (
    SELECT lesson_id, correct, total, created_at,
           ROW_NUMBER() OVER (
             PARTITION BY lesson_id
             ORDER BY created_at DESC, id DESC
           ) AS rn
    FROM quiz_attempts
    WHERE user_id = @user_id
  ) AS ranked
  WHERE rn = 1
),
lesson_state AS (
  SELECT s.number AS section_number, l.section_id, l.position, l.id, l.type,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN 'completed'
           WHEN l.type = 'boss' THEN 'new'
           WHEN la.lesson_id IS NULL THEN 'new'
           WHEN la.correct = la.total AND la.total = l.quiz_size
             THEN 'completed'
           ELSE 'in-progress'
         END AS status,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN l.xp
           WHEN l.type = 'boss' THEN 0
           WHEN la.lesson_id IS NULL THEN 0
           ELSE ROUND(l.xp * la.correct / la.total)
         END AS xp
  FROM lessons AS l
  JOIN sections AS s ON s.id = l.section_id
  LEFT JOIN latest AS la ON la.lesson_id = l.id
  LEFT JOIN boss_completions AS bc
    ON bc.lesson_id = l.id AND bc.user_id = @user_id
)
SELECT id
FROM lesson_state
WHERE status <> 'completed'
ORDER BY section_number, position
LIMIT 1;
```

```toml
# file: pyproject.toml
[project]
name = "course-db"
version = "0.1.0"
description = "The database of the Engineer Journey course app"
readme = "README.md"
authors = [
    { name = "Your Name", email = "you@example.com" }
]
requires-python = ">=3.13"
dependencies = [
    "alembic>=1.20.1",
    "cryptography>=51.0.1",
    "pymysql>=1.2.4",
    "sqlalchemy>=2.1.10",
]

[build-system]
requires = ["uv_build>=0.13.13,<0.14.0"]
build-backend = "uv_build"

[dependency-groups]
dev = [
    "mypy>=2.4.1",
    "pytest>=9.2.0",
]
```

```python
# file: src/course_db/config.py
import os

from sqlalchemy import URL


def database_url() -> URL:
    return URL.create(
        "mysql+pymysql",
        username=os.environ.get("COURSE_DB_USER", "course_dev"),
        password=os.environ["COURSE_DB_PASSWORD"],
        host=os.environ.get("COURSE_DB_HOST", "localhost"),
        port=int(os.environ.get("COURSE_DB_PORT", "3306")),
        database=os.environ.get("COURSE_DB_NAME", "course_app"),
        query={"charset": "utf8mb4"},
    )
```

```python
# file: src/course_db/models.py
from datetime import datetime

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    String,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.mysql import DATETIME, MEDIUMTEXT
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"
    __table_args__ = (UniqueConstraint("email", name="uq_users_email"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255))
    password_hash: Mapped[str] = mapped_column(String(255))
    display_name: Mapped[str] = mapped_column(String(50))
    locale: Mapped[str] = mapped_column(String(5), server_default="en")
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=text("CURRENT_TIMESTAMP")
    )


class Section(Base):
    __tablename__ = "sections"
    __table_args__ = (
        UniqueConstraint("number", name="uq_sections_number"),
        CheckConstraint("number > 0", name="chk_sections_number"),
        CheckConstraint(
            "biome IN ('meadow', 'forest', 'mines', 'forge', 'village', "
            "'sky', 'castle')",
            name="chk_sections_biome",
        ),
    )

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    number: Mapped[int]
    biome: Mapped[str] = mapped_column(String(10))


class SectionTranslation(Base):
    __tablename__ = "section_translations"

    section_id: Mapped[str] = mapped_column(
        String(40),
        ForeignKey(
            "sections.id",
            name="fk_section_translations_section",
            ondelete="CASCADE",
        ),
        primary_key=True,
    )
    locale: Mapped[str] = mapped_column(String(5), primary_key=True)
    title: Mapped[str] = mapped_column(String(100))
    summary: Mapped[str] = mapped_column(String(200))
    body: Mapped[str] = mapped_column(MEDIUMTEXT)


class Lesson(Base):
    __tablename__ = "lessons"
    __table_args__ = (
        UniqueConstraint("section_id", "slug", name="uq_lessons_section_slug"),
        UniqueConstraint(
            "section_id", "position", name="uq_lessons_section_position"
        ),
        CheckConstraint("type IN ('lesson', 'boss')", name="chk_lessons_type"),
        CheckConstraint("xp > 0", name="chk_lessons_xp"),
        CheckConstraint("duration_min > 0", name="chk_lessons_duration"),
        CheckConstraint(
            "(type = 'lesson' AND quiz_size > 0) "
            "OR (type = 'boss' AND quiz_size IS NULL)",
            name="chk_lessons_quiz_size",
        ),
    )

    id: Mapped[str] = mapped_column(String(8), primary_key=True)
    section_id: Mapped[str] = mapped_column(
        String(40),
        ForeignKey(
            "sections.id", name="fk_lessons_section", ondelete="RESTRICT"
        ),
    )
    slug: Mapped[str] = mapped_column(String(60))
    position: Mapped[int]
    type: Mapped[str] = mapped_column(String(6))
    xp: Mapped[int]
    duration_min: Mapped[int]
    quiz_size: Mapped[int | None]


class LessonTranslation(Base):
    __tablename__ = "lesson_translations"

    lesson_id: Mapped[str] = mapped_column(
        String(8),
        ForeignKey(
            "lessons.id",
            name="fk_lesson_translations_lesson",
            ondelete="CASCADE",
        ),
        primary_key=True,
    )
    locale: Mapped[str] = mapped_column(String(5), primary_key=True)
    title: Mapped[str] = mapped_column(String(100))
    summary: Mapped[str] = mapped_column(String(200))
    body: Mapped[str] = mapped_column(MEDIUMTEXT)


class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"
    __table_args__ = (
        CheckConstraint("total > 0", name="chk_quiz_attempts_total"),
        CheckConstraint(
            "correct BETWEEN 0 AND total", name="chk_quiz_attempts_correct"
        ),
        Index(
            "idx_quiz_attempts_user_lesson_time",
            "user_id",
            "lesson_id",
            "created_at",
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey(
            "users.id", name="fk_quiz_attempts_user", ondelete="CASCADE"
        )
    )
    lesson_id: Mapped[str] = mapped_column(
        String(8),
        ForeignKey(
            "lessons.id", name="fk_quiz_attempts_lesson", ondelete="RESTRICT"
        ),
    )
    correct: Mapped[int]
    total: Mapped[int]
    created_at: Mapped[datetime] = mapped_column(
        DATETIME(fsp=6), server_default=text("CURRENT_TIMESTAMP(6)")
    )


class BossCompletion(Base):
    __tablename__ = "boss_completions"

    user_id: Mapped[int] = mapped_column(
        ForeignKey(
            "users.id", name="fk_boss_completions_user", ondelete="CASCADE"
        ),
        primary_key=True,
    )
    lesson_id: Mapped[str] = mapped_column(
        String(8),
        ForeignKey(
            "lessons.id",
            name="fk_boss_completions_lesson",
            ondelete="RESTRICT",
        ),
        primary_key=True,
    )
    completed_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=text("CURRENT_TIMESTAMP")
    )
```

```python
# file: migrations/env.py
from logging.config import fileConfig

from sqlalchemy import create_engine
from sqlalchemy import pool

from alembic import context
from course_db.config import database_url
from course_db.models import Base

# this is the Alembic Config object, which provides
# access to the values within the .ini file in use.
config = context.config

# Interpret the config file for Python logging.
# This line sets up loggers basically.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# add your model's MetaData object here
# for 'autogenerate' support
# from myapp import mymodel
# target_metadata = mymodel.Base.metadata
target_metadata = Base.metadata

# other values from the config, defined by the needs of env.py,
# can be acquired:
# my_important_option = config.get_main_option("my_important_option")
# ... etc.


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode.

    This configures the context with just a URL
    and not an Engine, though an Engine is acceptable
    here as well.  By skipping the Engine creation
    we don't even need a DBAPI to be available.

    Calls to context.execute() here emit the given string to the
    script output.

    """
    url = database_url().render_as_string(hide_password=False)
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode.

    In this scenario we need to create an Engine
    and associate a connection with the context.

    """
    connectable = create_engine(database_url(), poolclass=pool.NullPool)

    with connectable.connect() as connection:
        context.configure(
            connection=connection, target_metadata=target_metadata
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
```

```python
# file: migrations/versions/83181462902d_create_course_tables.py
"""create course tables

Revision ID: 83181462902d
Revises:
Create Date: 2026-12-09 23:16:36.423917

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import mysql

# revision identifiers, used by Alembic.
revision: str = '83181462902d'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table('sections',
    sa.Column('id', sa.String(length=40), nullable=False),
    sa.Column('number', sa.Integer(), nullable=False),
    sa.Column('biome', sa.String(length=10), nullable=False),
    sa.CheckConstraint(
        "biome IN ('meadow', 'forest', 'mines', 'forge', 'village', "
        "'sky', 'castle')",
        name='chk_sections_biome'),
    sa.CheckConstraint('number > 0', name='chk_sections_number'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('number', name='uq_sections_number')
    )
    op.create_table('users',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('email', sa.String(length=255), nullable=False),
    sa.Column('password_hash', sa.String(length=255), nullable=False),
    sa.Column('display_name', sa.String(length=50), nullable=False),
    sa.Column('locale', sa.String(length=5),
              server_default='en', nullable=False),
    sa.Column('created_at', sa.DateTime(),
              server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('email', name='uq_users_email')
    )
    op.create_table('lessons',
    sa.Column('id', sa.String(length=8), nullable=False),
    sa.Column('section_id', sa.String(length=40), nullable=False),
    sa.Column('slug', sa.String(length=60), nullable=False),
    sa.Column('position', sa.Integer(), nullable=False),
    sa.Column('type', sa.String(length=6), nullable=False),
    sa.Column('xp', sa.Integer(), nullable=False),
    sa.Column('duration_min', sa.Integer(), nullable=False),
    sa.Column('quiz_size', sa.Integer(), nullable=True),
    sa.CheckConstraint(
        "(type = 'lesson' AND quiz_size > 0) "
        "OR (type = 'boss' AND quiz_size IS NULL)",
        name='chk_lessons_quiz_size'),
    sa.CheckConstraint("type IN ('lesson', 'boss')", name='chk_lessons_type'),
    sa.CheckConstraint('duration_min > 0', name='chk_lessons_duration'),
    sa.CheckConstraint('xp > 0', name='chk_lessons_xp'),
    sa.ForeignKeyConstraint(['section_id'], ['sections.id'],
                            name='fk_lessons_section', ondelete='RESTRICT'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('section_id', 'position',
                        name='uq_lessons_section_position'),
    sa.UniqueConstraint('section_id', 'slug', name='uq_lessons_section_slug')
    )
    op.create_table('section_translations',
    sa.Column('section_id', sa.String(length=40), nullable=False),
    sa.Column('locale', sa.String(length=5), nullable=False),
    sa.Column('title', sa.String(length=100), nullable=False),
    sa.Column('summary', sa.String(length=200), nullable=False),
    sa.Column('body', mysql.MEDIUMTEXT(), nullable=False),
    sa.ForeignKeyConstraint(['section_id'], ['sections.id'],
                            name='fk_section_translations_section',
                            ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('section_id', 'locale')
    )
    op.create_table('boss_completions',
    sa.Column('user_id', sa.Integer(), nullable=False),
    sa.Column('lesson_id', sa.String(length=8), nullable=False),
    sa.Column('completed_at', sa.DateTime(),
              server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
    sa.ForeignKeyConstraint(['lesson_id'], ['lessons.id'],
                            name='fk_boss_completions_lesson',
                            ondelete='RESTRICT'),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'],
                            name='fk_boss_completions_user',
                            ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('user_id', 'lesson_id')
    )
    op.create_table('lesson_translations',
    sa.Column('lesson_id', sa.String(length=8), nullable=False),
    sa.Column('locale', sa.String(length=5), nullable=False),
    sa.Column('title', sa.String(length=100), nullable=False),
    sa.Column('summary', sa.String(length=200), nullable=False),
    sa.Column('body', mysql.MEDIUMTEXT(), nullable=False),
    sa.ForeignKeyConstraint(['lesson_id'], ['lessons.id'],
                            name='fk_lesson_translations_lesson',
                            ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('lesson_id', 'locale')
    )
    op.create_table('quiz_attempts',
    sa.Column('id', sa.BigInteger(), nullable=False),
    sa.Column('user_id', sa.Integer(), nullable=False),
    sa.Column('lesson_id', sa.String(length=8), nullable=False),
    sa.Column('correct', sa.Integer(), nullable=False),
    sa.Column('total', sa.Integer(), nullable=False),
    sa.Column('created_at', mysql.DATETIME(fsp=6),
              server_default=sa.text('CURRENT_TIMESTAMP(6)'), nullable=False),
    sa.CheckConstraint('correct BETWEEN 0 AND total',
                       name='chk_quiz_attempts_correct'),
    sa.CheckConstraint('total > 0', name='chk_quiz_attempts_total'),
    sa.ForeignKeyConstraint(['lesson_id'], ['lessons.id'],
                            name='fk_quiz_attempts_lesson',
                            ondelete='RESTRICT'),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'],
                            name='fk_quiz_attempts_user', ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_quiz_attempts_user_lesson_time', 'quiz_attempts',
                    ['user_id', 'lesson_id', 'created_at'], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index('idx_quiz_attempts_user_lesson_time',
                  table_name='quiz_attempts')
    op.drop_table('quiz_attempts')
    op.drop_table('lesson_translations')
    op.drop_table('boss_completions')
    op.drop_table('section_translations')
    op.drop_table('lessons')
    op.drop_table('users')
    op.drop_table('sections')
```

```python
# file: src/course_db/repository.py
from dataclasses import dataclass
from typing import Literal, cast

from sqlalchemy import text
from sqlalchemy.orm import Session

from .models import BossCompletion, Lesson, QuizAttempt

Status = Literal["new", "in-progress", "completed"]


class CourseDbError(Exception):
    """The base class of the errors of this module."""


class LessonNotFoundError(CourseDbError):
    pass


class WrongLessonTypeError(CourseDbError):
    pass


class InvalidResultError(CourseDbError):
    pass


class BossAlreadyCompletedError(CourseDbError):
    pass


@dataclass(frozen=True)
class LessonProgress:
    lesson_id: str
    status: Status
    xp: int


@dataclass(frozen=True)
class UserXp:
    xp: int
    level: int


# The SQL of queries.sql, with a named parameter instead of @user_id.
_LESSON_STATE = """
WITH latest AS (
  SELECT lesson_id, correct, total, created_at
  FROM (
    SELECT lesson_id, correct, total, created_at,
           ROW_NUMBER() OVER (
             PARTITION BY lesson_id
             ORDER BY created_at DESC, id DESC
           ) AS rn
    FROM quiz_attempts
    WHERE user_id = :user_id
  ) AS ranked
  WHERE rn = 1
),
lesson_state AS (
  SELECT s.number AS section_number, l.section_id, l.position, l.id, l.type,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN 'completed'
           WHEN l.type = 'boss' THEN 'new'
           WHEN la.lesson_id IS NULL THEN 'new'
           WHEN la.correct = la.total AND la.total = l.quiz_size
             THEN 'completed'
           ELSE 'in-progress'
         END AS status,
         CASE
           WHEN l.type = 'boss' AND bc.user_id IS NOT NULL THEN l.xp
           WHEN l.type = 'boss' THEN 0
           WHEN la.lesson_id IS NULL THEN 0
           ELSE ROUND(l.xp * la.correct / la.total)
         END AS xp
  FROM lessons AS l
  JOIN sections AS s ON s.id = l.section_id
  LEFT JOIN latest AS la ON la.lesson_id = l.id
  LEFT JOIN boss_completions AS bc
    ON bc.lesson_id = l.id AND bc.user_id = :user_id
)
"""


def _get_lesson(session: Session, lesson_id: str) -> Lesson:
    lesson = session.get(Lesson, lesson_id)
    if lesson is None:
        raise LessonNotFoundError(f"There is no lesson {lesson_id!r}.")
    return lesson


def save_quiz_attempt(
    session: Session, user_id: int, lesson_id: str, correct: int, total: int
) -> QuizAttempt:
    """Keep one more attempt. The latest attempt is the one that counts."""
    lesson = _get_lesson(session, lesson_id)
    if lesson.type != "lesson":
        raise WrongLessonTypeError(f"{lesson_id} has no quiz.")
    if total <= 0 or not 0 <= correct <= total:
        raise InvalidResultError(f"{correct} of {total} is not a result.")
    attempt = QuizAttempt(
        user_id=user_id, lesson_id=lesson_id, correct=correct, total=total
    )
    session.add(attempt)
    session.flush()
    return attempt


def complete_boss(
    session: Session, user_id: int, lesson_id: str
) -> BossCompletion:
    """Mark a boss level as completed. There is no undo."""
    lesson = _get_lesson(session, lesson_id)
    if lesson.type != "boss":
        raise WrongLessonTypeError(f"{lesson_id} is not a boss level.")
    if session.get(BossCompletion, (user_id, lesson_id)) is not None:
        raise BossAlreadyCompletedError(f"{lesson_id} is completed already.")
    completion = BossCompletion(user_id=user_id, lesson_id=lesson_id)
    session.add(completion)
    session.flush()
    return completion


def get_lesson_statuses(
    session: Session, user_id: int
) -> list[LessonProgress]:
    """The status and the XP of every lesson, in course order."""
    rows = session.execute(
        text(
            _LESSON_STATE
            + "SELECT id, status, xp FROM lesson_state"
            + " ORDER BY section_number, position"
        ),
        {"user_id": user_id},
    )
    return [
        LessonProgress(row.id, cast(Status, row.status), int(row.xp))
        for row in rows
    ]


def get_user_xp(session: Session, user_id: int) -> UserXp:
    """The total XP of the user, and the level that follows from it."""
    row = session.execute(
        text(
            _LESSON_STATE
            + "SELECT COALESCE(SUM(xp), 0) AS xp,"
            + " FLOOR(SQRT(COALESCE(SUM(xp), 0) / 100)) + 1 AS level"
            + " FROM lesson_state"
        ),
        {"user_id": user_id},
    ).one()
    return UserXp(xp=int(row.xp), level=int(row.level))
```

```python
# file: tests/conftest.py
from collections.abc import Iterator

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from course_db.config import database_url
from course_db.models import Base, Lesson, Section, User

TEST_DB = "course_app_test"


@pytest.fixture(scope="session")
def engine() -> Iterator[Engine]:
    """A test database that exists only while the tests run."""
    server = create_engine(
        database_url().set(database=None), isolation_level="AUTOCOMMIT"
    )
    with server.connect() as connection:
        connection.execute(text(f"DROP DATABASE IF EXISTS {TEST_DB}"))
        connection.execute(text(f"CREATE DATABASE {TEST_DB}"))
    engine = create_engine(database_url().set(database=TEST_DB))
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        session.add_all(
            [
                Section(id="intermediate", number=2, biome="forest"),
                Section(id="basics", number=1, biome="meadow"),
            ]
        )
        session.flush()
        session.add_all(
            [
                Lesson(id="2.01", section_id="intermediate", slug="classes",
                       position=1, type="lesson", xp=60, duration_min=40,
                       quiz_size=5),
                Lesson(id="1.01", section_id="basics", slug="setup",
                       position=1, type="lesson", xp=40, duration_min=25,
                       quiz_size=4),
                Lesson(id="1.02", section_id="basics", slug="strings",
                       position=2, type="lesson", xp=50, duration_min=35,
                       quiz_size=4),
                Lesson(id="1.B", section_id="basics", slug="tracker",
                       position=99, type="boss", xp=150, duration_min=180,
                       quiz_size=None),
            ]
        )
        session.commit()
    yield engine
    engine.dispose()
    with server.connect() as connection:
        connection.execute(text(f"DROP DATABASE {TEST_DB}"))
    server.dispose()


@pytest.fixture
def session(engine: Engine) -> Iterator[Session]:
    """A session whose changes are rolled back after each test."""
    with Session(engine) as session:
        yield session
        session.rollback()


def make_user(session: Session, name: str) -> int:
    user = User(
        email=f"{name}@example.com", password_hash="x", display_name=name
    )
    session.add(user)
    session.flush()
    return user.id


@pytest.fixture
def ada(session: Session) -> int:
    return make_user(session, "ada")


@pytest.fixture
def ben(session: Session) -> int:
    return make_user(session, "ben")
```

```python
# file: tests/test_repository.py
import pytest
from sqlalchemy.exc import DBAPIError, IntegrityError
from sqlalchemy.orm import Session

from course_db.models import BossCompletion, QuizAttempt
from course_db.repository import (
    BossAlreadyCompletedError,
    InvalidResultError,
    LessonNotFoundError,
    UserXp,
    WrongLessonTypeError,
    complete_boss,
    get_lesson_statuses,
    get_user_xp,
    save_quiz_attempt,
)


def statuses(session: Session, user_id: int) -> dict[str, str]:
    progress = get_lesson_statuses(session, user_id)
    return {p.lesson_id: p.status for p in progress}


def test_a_new_user_has_no_progress(session: Session, ada: int) -> None:
    progress = get_lesson_statuses(session, ada)
    assert [p.lesson_id for p in progress] == ["1.01", "1.02", "1.B", "2.01"]
    assert {p.status for p in progress} == {"new"}
    assert get_user_xp(session, ada) == UserXp(xp=0, level=1)


def test_a_perfect_attempt_completes_the_lesson(
    session: Session, ada: int
) -> None:
    save_quiz_attempt(session, ada, "1.01", correct=4, total=4)
    assert statuses(session, ada)["1.01"] == "completed"
    assert get_user_xp(session, ada).xp == 40


def test_a_partial_attempt_is_in_progress(session: Session, ada: int) -> None:
    save_quiz_attempt(session, ada, "1.01", correct=3, total=4)
    assert statuses(session, ada)["1.01"] == "in-progress"
    assert get_user_xp(session, ada).xp == 30


def test_xp_is_rounded_half_up(session: Session, ada: int) -> None:
    save_quiz_attempt(session, ada, "1.02", correct=1, total=4)  # 12.5
    assert get_user_xp(session, ada).xp == 13


def test_the_latest_attempt_counts_even_when_it_is_worse(
    session: Session, ada: int
) -> None:
    save_quiz_attempt(session, ada, "1.01", correct=4, total=4)
    assert get_user_xp(session, ada).xp == 40
    save_quiz_attempt(session, ada, "1.01", correct=2, total=4)
    assert statuses(session, ada)["1.01"] == "in-progress"
    assert get_user_xp(session, ada).xp == 20
    save_quiz_attempt(session, ada, "1.01", correct=4, total=4)
    assert statuses(session, ada)["1.01"] == "completed"


def test_every_attempt_is_kept(session: Session, ada: int) -> None:
    for correct in (4, 2, 3):
        save_quiz_attempt(session, ada, "1.01", correct, total=4)
    attempts = session.query(QuizAttempt).filter_by(user_id=ada).count()
    assert attempts == 3


def test_a_quiz_that_changed_cannot_be_completed(
    session: Session, ada: int
) -> None:
    # 2.01 has 5 questions now, and this result is for a quiz of 4.
    save_quiz_attempt(session, ada, "2.01", correct=4, total=4)
    assert statuses(session, ada)["2.01"] == "in-progress"
    assert get_user_xp(session, ada).xp == 60


def test_a_boss_gives_its_xp_once(session: Session, ada: int) -> None:
    complete_boss(session, ada, "1.B")
    assert statuses(session, ada)["1.B"] == "completed"
    assert get_user_xp(session, ada).xp == 150
    with pytest.raises(BossAlreadyCompletedError):
        complete_boss(session, ada, "1.B")
    assert get_user_xp(session, ada).xp == 150


def test_the_database_also_refuses_a_second_completion(
    session: Session, ada: int
) -> None:
    complete_boss(session, ada, "1.B")
    with pytest.raises(IntegrityError):
        with session.begin_nested():
            session.add(BossCompletion(user_id=ada, lesson_id="1.B"))


@pytest.mark.parametrize(
    ("correct", "total"), [(5, 4), (-1, 4), (0, 0), (1, -4)]
)
def test_an_impossible_result_is_refused(
    session: Session, ada: int, correct: int, total: int
) -> None:
    with pytest.raises(InvalidResultError):
        save_quiz_attempt(session, ada, "1.01", correct, total)


def test_the_database_checks_results_too(session: Session, ada: int) -> None:
    # PyMySQL reports a violated CHECK as an OperationalError, not an
    # IntegrityError, so the test expects their common parent.
    with pytest.raises(DBAPIError):
        with session.begin_nested():
            session.add(
                QuizAttempt(user_id=ada, lesson_id="1.01", correct=5, total=4)
            )


def test_lessons_and_bosses_are_not_mixed_up(
    session: Session, ada: int
) -> None:
    with pytest.raises(WrongLessonTypeError):
        save_quiz_attempt(session, ada, "1.B", correct=1, total=1)
    with pytest.raises(WrongLessonTypeError):
        complete_boss(session, ada, "1.01")
    with pytest.raises(LessonNotFoundError):
        complete_boss(session, ada, "9.99")


def test_users_do_not_share_progress(
    session: Session, ada: int, ben: int
) -> None:
    save_quiz_attempt(session, ada, "1.01", correct=4, total=4)
    complete_boss(session, ada, "1.B")
    assert get_user_xp(session, ada).xp == 190
    assert get_user_xp(session, ben) == UserXp(xp=0, level=1)
    assert set(statuses(session, ben).values()) == {"new"}


@pytest.mark.parametrize(
    ("second_correct", "xp", "level"), [(5, 100, 2), (4, 88, 1)]
)
def test_a_level_starts_at_100_xp(
    session: Session, ada: int, second_correct: int, xp: int, level: int
) -> None:
    save_quiz_attempt(session, ada, "1.01", correct=4, total=4)  # 40
    save_quiz_attempt(session, ada, "2.01", second_correct, total=5)  # 60 / 48
    assert get_user_xp(session, ada) == UserXp(xp=xp, level=level)
```

Файл `src/course_db/__init__.py` порожній.

## 🧾 Підсумок

- Спочатку дизайн: запиши факти, таблиці та зв'язки (1:N і N:M через проміжну таблицю) і перевір кожне правило застосунку за своїми стовпцями, перш ніж писати SQL.
- Зберігай факти, а решту обчислюй: XP, рівень, статус і поточний урок беруться із запитів, тож не можуть застаріти.
- Ключі несуть зміст: власні ідентифікатори контенту для контенту, сурогатний `id` для рядків без природного ключа і складений ключ там, де «один раз» це правило. `CHECK`, `UNIQUE` і `ON DELETE` переносять правила в базу даних, а `RESTRICT` захищає історію, тоді як `CASCADE` видаляє те, що належить видаленому користувачу.
- `ROW_NUMBER()` з `PARTITION BY` знаходить останній рядок кожної групи, а CTE, `LEFT JOIN` з `COALESCE` і `CASE` будують запасний варіант, статуси та XP. `ROUND` на десятковому числі округлює половину від нуля, як `Math.round()` для додатних чисел.
- Моделі SQLAlchemy з тими самими назвами, що й у SQL, і міграція Alembic, створена з них, будують ті самі таблиці, що й `schema.sql`. Дамп і `diff` це доводять.
- Типізований репозиторій, протестований на базі даних, яку створює й видаляє фікстура, тримає правила і в коді, і в базі даних.

## ⚠️ Типові помилки

**Взяти «найкращу» спробу замість останньої.** `MAX(correct)` легко написати, і він ігнорує правило, що враховується остання спроба:

```sql
SELECT lesson_id, MAX(correct) AS correct
FROM quiz_attempts
WHERE user_id = 1 AND lesson_id = '1.03'
GROUP BY lesson_id;
```

Результат:

```text
+-----------+---------+
| lesson_id | correct |
+-----------+---------+
| 1.03      |       5 |
+-----------+---------+
```

Останній результат Ada для `1.03` це 2, а запит каже 5, її попередня спроба. Використай `ROW_NUMBER()` за `created_at DESC`, як у кроці 4.

**Фільтрувати `LEFT JOIN` у `WHERE`.** Мова належить в умові `ON`:

```sql
SET @locale = 'uk';
SELECT l.id, lt.title
FROM lessons AS l
LEFT JOIN lesson_translations AS lt ON lt.lesson_id = l.id
WHERE lt.locale = @locale
ORDER BY l.id;
```

Результат:

```text
+------+--------------------------------+
| id   | title                          |
+------+--------------------------------+
| 1.01 | Налаштування                   |
| 1.02 | Змінні                         |
| 2.B  | Бос: Рефакторинг               |
+------+--------------------------------+
```

Лишилося лише три уроки. Для решти `lt.locale` дорівнює `NULL`, умова `WHERE` не істинна, і рядки видаляються: `LEFT JOIN` став внутрішнім з'єднанням (inner join), і запасного варіанта немає. Постав `AND lt.locale = @locale` в `ON`.

**Округлення не в тому місці.** `round()` у Python і `ROUND` у MySQL на числі з плаваючою комою округлюють половину до найближчого **парного** числа:

```python
print(round(10 * 1 / 4))  # 2
print(round(50 * 1 / 4))  # 12
```

 Застосунок і `ROUND` на десятковому числі дають 3 і 13. Така сама пастка є в SQL, коли число стає числом з плаваючою комою, наприклад `ROUND(12.5e0)`:

```text
+-------------+----------+
| from_double | next_one |
+-------------+----------+
|          12 |       14 |
+-------------+----------+
```

Тримай арифметику на цілих числах (`xp * correct / total` це точне десяткове число) і дай базі даних округлити один раз.

**Забути змінну з паролем.** У `database_url()` немає пароля за замовчуванням, і це навмисно:

```text
KeyError: 'COURSE_DB_PASSWORD'
```

Задай `COURSE_DB_PASSWORD` у терміналі, де запускаєш `pytest` або `alembic`. Тому самому терміналу потрібен `COURSE_DB_PORT`, якщо твій контейнер використовує інший порт хоста.

## 🏁 Додаткові завдання

Ці додаткові завдання не мають рішень: спроєктуй їх сам.

- **Запусти схему на PostgreSQL.** Запусти `journey-postgres` (урок 10.01), напиши `schema_pg.sql` для бази даних `course_app` (стовпці identity, `TIMESTAMP`, `TEXT`), завантаж ті самі початкові дані й перепиши запит 2 з `DISTINCT ON` (урок 10.03). Чи дають обидва запити ті самі рядки?
- **Представлення `user_xp`.** Зроби CTE `lesson_state` представленням, яке бере користувача зі стовпця, щоб запити його не повторювали (представлення в PostgreSQL показує урок 10.09, і MySQL їх теж має). Що потрібно представленню, щоб воно охоплювало всіх користувачів одразу?
- **Програма імпорту.** Напиши скрипт, який читає папки `content/` цього репозиторію (`section.json`, кожен `meta.json` і frontmatter файлів `en.md` та `uk.md`) і заповнює `sections`, `lessons` та дві таблиці перекладів. Запусти його двічі: другий запуск не повинен падати чи щось дублювати.
