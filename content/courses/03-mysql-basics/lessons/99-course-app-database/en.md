---
title: "Boss: Design the course app's database"
summary: Design, build and test the database behind Engineer Journey, from a schema and its queries to SQLAlchemy models, an Alembic migration and a tested repository.
---

## 🎯 Goal

This is the final challenge of Section 3, and it is about the app you are using right now. Engineer Journey has to remember its lessons in several languages and what each learner has done. You will design the database for that. In Section 5 you will build the real backend on top of it.

In this level you will:

- turn the rules of the app into tables, keys and constraints
- write a schema, a small seed and the queries that compute XP, level, status and "you are here"
- put the schema under SQLAlchemy models and an Alembic migration, and check that they match
- write a tested, typed repository for the progress rules

## 📖 Explanation

### What the database must hold

The app has two kinds of data. The **content** is the course: sections, lessons, and their titles and texts in each language. Today it lives in Markdown files, and those files stay the source of truth. The database gets a copy, loaded by an import program (the first stretch goal at the end writes a small one). The **progress** is what each learner did: quiz attempts and boss levels.

The app shows numbers: XP, level, a status for every lesson, progress for every section, and the lesson that you should do next. The first design rule of this level is that **none of these numbers is stored**. The database keeps facts (this user answered 2 of 5 questions right at this time), and a query calculates everything else. A stored total can disagree with the facts that it summarizes. A calculated total cannot.

### The rules

Every query of this level must follow these rules of the app:

- A learner can take the quiz of a lesson as often as they like. **Every finished attempt is kept**, with the number of right answers (`correct`) and the number of questions (`total`).
- The **latest attempt counts**, even when it is worse than an earlier one.
- A regular lesson is `new` with no attempt, and `completed` when the latest attempt has all answers right. Otherwise it is `in-progress`. A worse retry can turn a completed lesson back into `in-progress`.
- If the lesson's quiz has a different number of questions now than in the saved attempt (a question was added or removed), the lesson is `in-progress`, never `completed`.
- A boss level has no quiz. It is `completed` once the learner pressed "Complete", and there is no undo. Otherwise it is `new`.
- **XP follows the latest result.** A regular lesson gives `ROUND(xp * correct / total)`, so a perfect quiz gives the full `xp`. A completed boss level gives its `xp`. XP can go down after a worse retry.
- The **level** is `FLOOR(SQRT(xp / 100)) + 1` (`SQRT` is the square root, and `FLOOR` rounds down to a whole number). Level 2 starts at 100 XP, level 3 at 400 XP.
- The **current lesson** is the first lesson in course order that is not `completed`. The **progress of a section** is its completed lessons divided by all its lessons.
- Every lesson has an English text. Other languages are optional, and the app shows the English text where a translation is missing.
- When a user is deleted, their progress goes with them.

### What you will build

Work in one folder called `course-db`. It holds the SQL files first, and in step 5 it becomes a uv project. This is the finished layout:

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

The database is called `course_app` and runs in the `journey-mysql` container of lesson 3.01. This is what the finished work shows. First, a query of `queries.sql` for a learner named Ada (it is explained in step 4). Then the end of the test run:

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

### What MySQL 8.4 gives you

The queries use **window functions** (`ROW_NUMBER() OVER (...)`) and **CTEs** (`WITH name AS (...)`). Lessons 10.03 and 10.04 of PostgreSQL Basics teach them. MySQL 8.4 has both, with the same syntax, so you can use them here. You also use what this course taught about keys (3.06), joins (3.07), indexes (3.08), transactions (3.09), schema design (3.10), SQLAlchemy (3.12) and Alembic (3.13), and pytest (2.15).

The output in this level comes from MySQL 8.4.13, Python 3.13, SQLAlchemy 2.1.10, Alembic 1.20.1, mypy 2.4.1 and pytest 9.2.0. Yours may be newer. The whole level takes about three hours.

### Requirements

**Design**

- [ ] The design is written down before any SQL: the facts, the tables, the relationships (with their kind) and a diagram

**Schema** (`schema.sql`, the database `course_app`)

- [ ] The tables `users`, `sections`, `section_translations`, `lessons`, `lesson_translations`, `quiz_attempts` and `boss_completions`
- [ ] A primary key for every table, and a reason for each choice
- [ ] `NOT NULL` wherever a value is required, `UNIQUE` for a user's email, a section's `number`, and the `slug` and `position` of a lesson inside its section
- [ ] `CHECK` rules: `type` is `lesson` or `boss`, `xp` is greater than 0, `total` is greater than 0 and `correct` is between 0 and `total`
- [ ] Foreign keys with the right `ON DELETE`: deleting a user deletes their progress
- [ ] An index for the queries that read one user's attempts

**Seed and queries** (`seed.sql`, `queries.sql`)

- [ ] 2 sections, 6 lessons (one is a boss), English for everything, Ukrainian for some, 2 users and attempts that cover every rule
- [ ] The course in a locale, with the fallback to English and a column that tells when the fallback was used
- [ ] The latest attempt of a user for each lesson, then each lesson's status and XP, the user's XP and level, the progress of each section and the current lesson
- [ ] Every result is checked against the rules, calculated by hand first

**Python**

- [ ] SQLAlchemy models in the typed 2.x style that match the schema, and an Alembic migration made from them
- [ ] A comparison of the migrated database with `schema.sql`
- [ ] A repository with `save_quiz_attempt()`, `complete_boss()`, `get_user_xp()` and `get_lesson_statuses()`
- [ ] pytest tests against a test database that a fixture creates and drops, and `mypy --strict` without errors

## 🛠 Try it

Build it in six steps. Each step ends with something you can run and check. Try each step yourself first, and open the solution to check your work or when you are stuck. The solutions show the complete new or changed files.

Create the folder `course-db` and work in it for the whole level. Start the container if it is not running (`docker start journey-mysql`). The commands use the `docker exec` form of lesson 3.03, run in that folder. If you published another host port in lesson 3.01, only the Python code needs it (`COURSE_DB_PORT`, in step 5).

### Step 1: Design on paper

Write `design.txt` before any SQL. It has four parts:

1. **The facts.** List what the database must store, in plain words ("a user answered 2 of 5 questions at a time"). Do not list totals.
2. **The tables.** For each entity, a table. Which of them hold content and which hold progress? Why are translations separate tables?
3. **The relationships.** For every pair of related tables, say the kind (1:N or N:M, lesson 3.06) and which table holds the foreign key. The relationship between users and lessons is special: look at it twice, once for quizzes and once for bosses.
4. **A diagram** in text, and, for each table, the primary key with a reason.

Check your design with the rules above: for every rule, point to the columns that give the answer.

:::tip
Hint: ask "what is one row of this table?" A row of `quiz_attempts` is one attempt. A row of `boss_completions` is one pair (user, boss), and a pair can only be completed once. Lesson 3.10 has the design process, and lesson 3.06 has the kinds of relationships and the keys. For the primary keys, compare two kinds: the content already has its own ids (`1.03`, `python-basics`), and some rows have no natural id at all.
:::

:::solution
**The facts**

- A user has an email, a password hash, a name and a language.
- A section has a number and a biome (its look on the map).
- A lesson belongs to one section. It has a slug, a position inside the section, a type (`lesson` or `boss`), its XP, its duration and, for a regular lesson, the number of questions of its quiz.
- Sections and lessons have a title, a summary and a text in each language.
- A user finished a quiz attempt for a lesson: `correct` of `total`, at a time.
- A user completed a boss level, at a time.

**The tables and relationships**

```text
sections ──< lessons ──< lesson_translations
    │           │
    │           ├──< quiz_attempts >── users
    │           └──< boss_completions >── users
    └──< section_translations
```

`A ──< B` means that one `A` has many `B`: the foreign key is in `B`.

| Relationship | Kind | Foreign key in |
|---|---|---|
| section – lessons | 1:N | `lessons.section_id` |
| section – translations | 1:N | `section_translations.section_id` |
| lesson – translations | 1:N | `lesson_translations.lesson_id` |
| user – quiz attempts | 1:N | `quiz_attempts.user_id` |
| lesson – quiz attempts | 1:N | `quiz_attempts.lesson_id` |
| users – lessons (quizzes) | N:M, through `quiz_attempts` | both |
| users – boss lessons | N:M, through `boss_completions` | both |

`quiz_attempts` is a junction table (lesson 3.06) that carries its own data (`correct`, `total`, the time), and the same pair can appear many times. `boss_completions` is a plain junction table, and the pair can appear **once**.

**The primary keys and the decisions**

| Table | Primary key | Why |
|---|---|---|
| `users` | `id`, an integer from `AUTO_INCREMENT` | an email can change, so it is not a good key. It gets `UNIQUE` instead |
| `sections` | `id`, the text `python-basics` | the content's own id. The import can run again and again, the API and the progress use the same id, and a row is readable (`'1.03'`) |
| `lessons` | `id`, the text `1.03` or `2.B` | the same reasons. The cost is a longer key than an integer, and an id that must never change |
| `section_translations`, `lesson_translations` | (`section_id`, `locale`) and (`lesson_id`, `locale`) | a text exists once for each language, so the pair identifies it and no extra id is needed |
| `quiz_attempts` | `id`, a `BIGINT` from `AUTO_INCREMENT` | an attempt has no natural key, and there can be many millions of them |
| `boss_completions` | (`user_id`, `lesson_id`) | the key itself says "once": a second completion is refused by the database |

Other decisions:

- **Constraints.** `NOT NULL` everywhere except `lessons.quiz_size`, where `NULL` means "this is a boss level and has no quiz". `UNIQUE`: `users.email`, `sections.number`, and (`section_id`, `slug`) and (`section_id`, `position`) of `lessons`. A `CHECK` ties `quiz_size` to the type: a lesson has a quiz of at least one question, a boss has none. The other checks are the ones in the requirements.
- **The position of a lesson** is stored in a column called `position`, because `ORDER` is a reserved word. The course order is `sections.number`, then `lessons.position`. A boss has the position 99, as in the content folders.
- **`ON DELETE`.** Deleting a **user** deletes their attempts and completions (`CASCADE`). Deleting a **section** or a **lesson** that has lessons or progress is refused (`RESTRICT`): removing a lesson from the course must never erase what learners did, so it has to be a deliberate act. Translations belong to their section or lesson, so they are deleted with it (`CASCADE`).
- **The index.** Every query reads the attempts of one user, then groups them by lesson and looks at the latest: an index on (`user_id`, `lesson_id`, `created_at`).
- **Passwords** are stored as a hash in `password_hash`. Section 4 creates it (lesson 4.11). Here it is only a column.
- **The locale** is a short code (`en`, `uk`, or `pt-BR`), so `VARCHAR(5)`. Which codes are supported is a matter for the app.
- **Times** are `DATETIME`, stored in UTC. Attempts use `DATETIME(6)`, with microseconds, so two quick attempts do not tie.
- **A limit of MySQL:** a `CHECK` cannot look at another table. "This lesson is a boss level" cannot be checked in `boss_completions`, so the repository of step 6 checks it.

Every rule has an answer in these columns. The latest attempt: `quiz_attempts.created_at`. The status: the latest attempt, `lessons.quiz_size` and `lessons.type`, and `boss_completions`. XP: `lessons.xp` and the latest attempt. The current lesson and the section progress: the statuses, in the order of `sections.number` and `lessons.position`. The fallback: the two translation tables. The deleted user: the foreign keys.
:::

### Step 2: The schema

Create a user for your tools and the database with its tables. Write two files:

- `init.sql` creates a database user `course_dev` (password `course-dev-pw`) that has all privileges on databases whose names start with `course_app`. You need that pattern because the tests create `course_app_test`. Look up `GRANT` in lesson 3.11 and remember that `_` is a wildcard in a pattern.
- `schema.sql` starts from an empty database (the `DROP DATABASE` and `CREATE DATABASE` of every Set-up) and creates the seven tables, parents first, with the keys, constraints and the index of your design.

Run both with the command of lesson 3.03 (`init.sql` once, and without a database name, because it has no `USE`). Then run `SHOW TABLES;` and `SHOW CREATE TABLE quiz_attempts\G` in the `course_app` database. Expected: the seven tables, and a table definition with your constraints and index.

:::tip
Hint: write `CONSTRAINT name ...` for every rule, with names such as `uq_users_email`, `chk_lessons_xp` and `fk_lessons_section` (lesson 3.06), because the error messages show the name. `correct BETWEEN 0 AND total` is a valid `CHECK`. `MEDIUMTEXT` holds up to 16 MB, and the `TEXT` of 64 KB is too small for a long lesson. `DEFAULT CURRENT_TIMESTAMP(6)` fills a `DATETIME(6)`.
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

Run them as `root`, as in lesson 3.03. Neither file needs a database name on the command line:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root < init.sql
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root < schema.sql
```

On Windows, use `cmd /c "docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root < schema.sql"`. Then open the client with `docker exec -it journey-mysql mysql -u root -p course_app` (the password is `journey`) and run:

```sql
SHOW TABLES;
```

Output:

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

Output:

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

Two things to notice. The foreign key on `lesson_id` has an index of its own (`KEY fk_quiz_attempts_lesson`) that MySQL created for it, because a foreign key needs an index. The foreign key on `user_id` has none, because the first column of `idx_quiz_attempts_user_lesson_time` serves it. Lesson 3.08 explains why MySQL does this. And the `CHECK` lines were rewritten by MySQL: it writes `BETWEEN` and the parentheses in its own way.
:::

### Step 3: The seed, and the first query

Write `seed.sql`: 2 sections, 6 lessons (a boss among them, with the `quiz_size` that fits it), English for all of them and Ukrainian for some (a section and three lessons), and 2 users. Give the first user, Ada, a history that covers every rule of the app:

- a perfect attempt, and a partial one
- a perfect attempt followed by a **worse** retry
- an attempt for a quiz that has a different number of questions now
- a partial result where `xp * correct / total` ends in `.5` (for example 50 × 1 / 4)
- a completed boss level

The second user, Ben, has no progress. Run `schema.sql` and then `seed.sql`.

Then write the first query of `queries.sql`: the course in the locale `uk`, with the title of every lesson, in course order. Where a translation is missing, it shows the English title, and a column `is_fallback` is `1`. Use two `LEFT JOIN`s and `COALESCE`.

Finally, check that the schema keeps its promises. Try each of these statements, and expect a refusal for each: an email that differs from Ada's only in case, an attempt with `correct` larger than `total`, a second completion of the same boss, an attempt for a lesson that does not exist, deleting a lesson that has attempts, and a boss level with a quiz size. Then, inside a transaction (lesson 3.09), delete Ada and count the attempts, and roll back.

:::tip
Hint: `lesson_translations` joined twice, with two aliases: one on `locale = @locale`, one on `locale = 'en'`. Put the language in the `ON` condition, not in `WHERE` (see "Common mistakes"). `COALESCE(a, b)` returns the first value that is not `NULL`, and `lt.title IS NULL` is `1` or `0`. A variable that you set with `SET @locale = 'uk';` stays for the whole client session.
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

The attempts are in the order of time, and the comments say what each one is for. Ada's expected state: `1.01` and `1.02` completed, `1.03` in progress (the last attempt is 2 of 5), `2.01` in progress (it has 5 questions, and her attempt was for 4), `2.02` in progress, and the boss completed. Ben has none.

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

Run `schema.sql` and `seed.sql` (the command of step 2), then run `queries.sql` with the option `-t`, which prints the boxes of the interactive client:

```bash
docker exec -i -e MYSQL_PWD=journey journey-mysql mysql -u root -t < queries.sql
```

Output:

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

`1.03`, `2.01` and `2.02` have no Ukrainian text, so they show the English title and `is_fallback` is `1`. The `lt` join finds nothing for them, and `COALESCE` takes the title from `en`. With `SET @locale = 'en';` there is no fallback, and with `'de'` every row is one. Note that `en` is joined as a second `LEFT JOIN`: the English text is required by the design, but the query does not fail if someone forgets it.

The refusals. In the `course_app` client, each of these statements fails:

```sql
INSERT INTO users (email, password_hash, display_name)
VALUES ('ADA@example.com', 'x', 'Another Ada');
```

You'll see an error like this:

```text
ERROR 1062 (23000): Duplicate entry 'ADA@example.com' for key 'users.uq_users_email'
```

The unique index ignores case, because the default collation of MySQL does. A user cannot register twice with different capitals.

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

The primary key (`user_id`, `lesson_id`) is the "once" rule.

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

The last test, with a transaction:

```sql
START TRANSACTION;
DELETE FROM users WHERE id = 1;
SELECT COUNT(*) AS attempts FROM quiz_attempts;
SELECT COUNT(*) AS boss_completions FROM boss_completions;
ROLLBACK;
SELECT COUNT(*) AS attempts FROM quiz_attempts;
```

Output:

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

Deleting Ada took her 6 attempts and her boss completion with her, and `ROLLBACK` gave them back.
:::

### Step 4: The progress queries

Add the next queries to `queries.sql`, each one after `SET @user_id = 1;`. Before you run anything, write down by hand what each must return for Ada, from the rules and the seed. Then compare.

2. The **latest attempt** of the user for each lesson. Use `ROW_NUMBER()` and keep the row numbered 1. Order by `created_at DESC`, and then by `id DESC`, so a tie has a winner.
3. The **status and the XP** of every lesson for the user, in course order, as one CTE named `lesson_state` that the next queries reuse.
4. The user's **total XP and level**.
5. The **progress of each section** (completed lessons and all lessons), and the **current lesson**.

Run the file for Ada (`@user_id = 1`) and for Ben (`@user_id = 2`). Also check `ROUND` itself: what does MySQL give for 12.5, and how does it compare with the `round()` of Python, and with the `Math.round()` that the app's own TypeScript uses?

:::tip
Hint: `lesson_state` starts from `lessons`, joins `sections` for the course order, and uses `LEFT JOIN` for the latest attempts and for `boss_completions` (the boss row only for this user, in the `ON` condition). One `CASE` gives the status, and a second one gives the XP, with the boss rule first. Keep `xp * correct / total` as it is, with integers only. Lesson 3.05 has `CASE` and `GROUP BY`, and 10.04 has `ROW_NUMBER()`.
:::

:::solution
By hand, for Ada (rule, then result):

| Lesson | Latest attempt | Status | XP |
|---|---|---|---|
| 1.01 | 4 of 4 | all right, quiz of 4: `completed` | 30 |
| 1.02 | 5 of 5 | `completed` | 40 |
| 1.03 | 2 of 5 (a worse retry) | `in-progress` | 50 × 2 / 5 = 20 |
| 2.01 | 4 of 4, the quiz has 5 | `in-progress` | 50 × 4 / 4 = 50 |
| 2.02 | 1 of 4 | `in-progress` | 50 × 1 / 4 = 12.5, so 13 |
| 2.B | a completion | `completed` | 150 |

The total is 30 + 40 + 20 + 50 + 13 + 150 = 303 XP. The level is `FLOOR(SQRT(3.03)) + 1`, and the square root is about 1.74, so the level is 2. Section 1 has 2 of 3 lessons completed, section 2 has 1 of 3, and the current lesson is the first one that is not completed: `1.03`. For Ben, everything is `new`: 0 XP, level 1, current lesson `1.01`.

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

Run it as in step 3 (`mysql -u root -t < queries.sql`). The file prints six results one after another. They follow one by one (the first query was shown in step 3).

Query 2, the latest attempts. `1.03` shows the worse retry, not the perfect attempt before it:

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

Query 3, the status and XP of every lesson. It matches the table above:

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

Query 4:

```text
+------+-------+
| xp   | level |
+------+-------+
|  303 |     2 |
+------+-------+
```

Query 5, the progress of each section, then the current lesson:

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

The CTE `lesson_state` is written in full in queries 3, 4 and 5, because each statement stands on its own. (A **view** would remove the repetition: that is the second stretch goal.) For Ben (`SET @user_id = 2;`), query 4 and the current lesson give:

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

Now `ROUND`. `50 * 1 / 4` is a `DECIMAL`, because dividing integers in MySQL gives an exact decimal result:

```sql
SELECT 50 * 1 / 4 AS exact, ROUND(50 * 1 / 4) AS rounded;
```

Output:

```text
+---------+---------+
| exact   | rounded |
+---------+---------+
| 12.5000 |      13 |
+---------+---------+
```

The finding: on an exact decimal, MySQL's `ROUND` rounds a half **away from zero**, so 12.5 becomes 13, and for positive numbers this is the same as `Math.round()` in the app. Python's `round(12.5)` gives 12, because Python rounds a half to the nearest **even** number (see "Common mistakes"). The queries therefore match the app, and they would not match Python's `round()`. Keep the XP arithmetic in the database, on integers, and the numbers agree.
:::

### Step 5: SQLAlchemy models and an Alembic migration

Turn the folder into the uv project `course-db`, as in lesson 3.12 (this time with `uv init --lib --vcs none --name course-db`, which makes a library without a command, in the folder that you are in), and check that `requires-python` is `">=3.13"`. Add `sqlalchemy pymysql cryptography alembic`, and `mypy` and `pytest` as development dependencies. Then:

1. Write `src/course_db/config.py`: `database_url()`, as in lesson 3.12, but with the variables `COURSE_DB_USER` (default `course_dev`), `COURSE_DB_PASSWORD` (required), `COURSE_DB_HOST`, `COURSE_DB_PORT` and `COURSE_DB_NAME` (default `course_app`).
2. Write `src/course_db/models.py`: a model for each table, in the typed 2.x style. Give **every** constraint, foreign key and index the same name as in `schema.sql`, and repeat the `CHECK` rules, so that Alembic can build them.
3. Set up Alembic as in lesson 3.13 (`alembic init migrations`, the same edits of `env.py` and `alembic.ini`).
4. Create an **empty** database `course_app_check` as `root`, and generate the migration into it with `COURSE_DB_NAME=course_app_check`. Read the file.
5. Compare the tables that the migration made with the ones of `schema.sql`, and explain every difference. Fix what you can fix.

Expected: the migration creates the seven tables and `alembic check` says that nothing is missing. The comparison shows one difference at first.

:::tip
Hint: the dump of both databases is the easiest comparison: `mysqldump --no-data --compact` prints every `CREATE TABLE`, and `diff` shows what differs. List the seven table names, because the migrated database also has `alembic_version`. For `created_at`, use `server_default=text("CURRENT_TIMESTAMP")`. Use `BigInteger` for the key of `quiz_attempts`, and `MEDIUMTEXT` from `sqlalchemy.dialects.mysql`.
:::

:::solution
In the terminal, in your `course-db` folder (it already holds the SQL files):

```bash
uv init --lib --vcs none --name course-db
uv add sqlalchemy pymysql cryptography alembic
uv add --dev mypy pytest
```

`uv init --lib` writes a sample function into `src/course_db/__init__.py`: make that file empty. The settings are in the environment, as in lesson 3.12. On macOS and Linux:

```bash
export COURSE_DB_PASSWORD=course-dev-pw
```

On Windows (PowerShell): `$env:COURSE_DB_PASSWORD = "course-dev-pw"`. If your container uses another host port, set `COURSE_DB_PORT` too.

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

Without the variable, `database_url()` stops at once with `KeyError: 'COURSE_DB_PASSWORD'`: a missing password is a loud error and not a silent default. 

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

The models describe the same tables as `schema.sql`. Some details:

- Every key and rule has the **same name** as in the SQL. This is why the two schemas can be compared at the end.
- The `CHECK` rules are repeated as text. SQLAlchemy does not translate them: the text goes to MySQL as it is.
- `Mapped[int | None]` is `quiz_size`, the only nullable column. `locale` and the times have a `server_default`, a default **in the table** (lesson 3.13), which is what the SQL has.
- There are no `relationship()` objects: the queries are SQL, and the repository needs only the columns. You can add relationships later, when the API needs them.

Now Alembic, as in lesson 3.13:

```bash
uv run alembic init migrations
```

In `alembic.ini`, replace the line `sqlalchemy.url = driver://user:pass@localhost/dbname` with a comment:

```ini
# file: alembic.ini (the changed line; the rest stays as generated)
# sqlalchemy.url is not used: env.py builds the URL from the environment.
```

Replace `migrations/env.py` with this file (it is the generated file, with the imports, the metadata and the engine changed):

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

Create the empty database, and let Alembic generate the migration for it:

```bash
docker exec -e MYSQL_PWD=journey journey-mysql mysql -u root -e "CREATE DATABASE course_app_check"
COURSE_DB_NAME=course_app_check uv run alembic revision --autogenerate -m "create course tables"
```

On Windows (PowerShell), set the variable with `$env:COURSE_DB_NAME = "course_app_check"` first, and run the `alembic` commands without the prefix. Output of the second command (the revision id, the path and the order of the tables are examples, and Alembic prints a few more `INFO` lines):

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

Alembic writes a file in `migrations/versions/`. Read it before you trust it. This is the file, wrapped to fit the page (Alembic writes some lines longer, and it also adds the comment lines `# ### commands auto generated by Alembic ###`, which are left out here):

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

The tables come in an order that follows the foreign keys, the checks and the index are there, and `downgrade()` drops them in the reverse order. Run it:

```bash
COURSE_DB_NAME=course_app_check uv run alembic upgrade head
```

Output:

```text
INFO  [alembic.runtime.migration] Context impl MySQLImpl.
INFO  [alembic.runtime.migration] Will assume non-transactional DDL.
INFO  [alembic.runtime.migration] Running upgrade  -> 83181462902d, create course tables
```

`COURSE_DB_NAME=course_app_check uv run alembic check` compares the models with the database and prints `No new upgrade operations detected.` Now the comparison. `mysqldump` is a program that comes with MySQL and prints the SQL that recreates a database. With `--no-data` it leaves out the rows, and with `--compact` the comments, so the output is only the `CREATE TABLE` statements. Run `schema.sql` again (it recreates `course_app` empty, which also removes the seed rows: run `seed.sql` again at the end), and dump both databases without data:

```bash
docker exec -e MYSQL_PWD=journey journey-mysql mysqldump -u root --no-data --compact course_app users sections section_translations lessons lesson_translations quiz_attempts boss_completions > from-schema.sql
docker exec -e MYSQL_PWD=journey journey-mysql mysqldump -u root --no-data --compact course_app_check users sections section_translations lessons lesson_translations quiz_attempts boss_completions > from-migration.sql
diff from-schema.sql from-migration.sql
```

On Windows, run each `docker exec ... > file` inside `cmd /c "..."`, because PowerShell writes a redirected file in another encoding, and use `fc from-schema.sql from-migration.sql` instead of `diff`. The output of `diff`:

```text
50d49
<   UNIQUE KEY `uq_lessons_section_slug` (`section_id`,`slug`),
51a51
>   UNIQUE KEY `uq_lessons_section_slug` (`section_id`,`slug`),
```

Everything is the same, except one line: the two `UNIQUE` keys of `lessons` are in another order. Alembic sorts the constraints by name, and `schema.sql` lists them in the order that you wrote them. The order of the keys has no effect on how the table works, so this is a difference of **form**. It is easy to remove, so that the next comparison is clean: in `schema.sql`, swap the two lines.

```sql
-- file: schema.sql (in CREATE TABLE lessons, swap these two lines)
  CONSTRAINT uq_lessons_section_position UNIQUE (section_id, position),
  CONSTRAINT uq_lessons_section_slug UNIQUE (section_id, slug),
```

Run `schema.sql` and the first `mysqldump` again, then `diff`. It prints nothing: the migration and `schema.sql` build the same tables. (The table `alembic_version`, which Alembic adds, is the one difference that you left out of the list on purpose.) Run `seed.sql` again to have the data back.

What the models do **not** give you, and the SQL does: the `CREATE DATABASE`, the user and its grants, and the seed. Those stay in SQL files.
:::

### Step 6: The repository and its tests

Write `src/course_db/repository.py`, typed, with these functions. Each takes a SQLAlchemy `Session`, and none of them commits: the caller owns the transaction (lesson 3.12), and the functions only `flush()`.

- `save_quiz_attempt(session, user_id, lesson_id, correct, total)` saves one attempt, and refuses a boss level, an unknown lesson and a result that is not possible (`total <= 0`, or `correct` outside `0..total`), with errors of your own (lesson 2.06).
- `complete_boss(session, user_id, lesson_id)` completes a boss level. It refuses a regular lesson, an unknown lesson, and a boss that the user completed already.
- `get_lesson_statuses(session, user_id)` returns the status and the XP of every lesson, in course order.
- `get_user_xp(session, user_id)` returns the XP and the level.

Use the ORM for the writes and your SQL of step 4, with a bound parameter instead of `@user_id`, for the two reads.

Write the tests, with a `conftest.py` whose fixtures **create** the database `course_app_test` with a few lessons, and **drop** it at the end. Each test starts with a clean state. Check: a new user has no progress, a perfect attempt completes a lesson, a partial one does not, XP is rounded as the app does, the latest attempt counts even when it is worse (XP goes down), every attempt is kept, a changed quiz cannot be completed, a boss gives its XP once and cannot be completed twice (also at the database level), impossible results are refused, users do not share progress, and a level starts at exactly 100 XP.

Run `uv run pytest` and `uv run mypy --strict src migrations tests`. Expected: all tests pass, and mypy reports no issues.

:::tip
Hint: the CTE of query 3 (with `:user_id`) goes in a constant, and each function adds its own last `SELECT`. `session.execute(text(...), {"user_id": user_id})` runs it (lesson 3.11 shows bound parameters, and lesson 3.12 the `text()` function). In `conftest.py`, a session-scoped fixture creates the database through an engine without a database (`database_url().set(database=None)`) and `create_all()`, and the function-scoped `session` fixture rolls back after each test. A violated `CHECK` reaches Python as an `OperationalError`, not an `IntegrityError`: catch their parent `DBAPIError` in that test.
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

Some details:

- `save_quiz_attempt()` and `complete_boss()` check what the database cannot check (a boss has no quiz, a quiz has no boss), and a result that is not possible gets a clear error before the database sees it. The database keeps its own `CHECK` rules, so a bug in another program cannot write wrong data either. The tests prove that both layers work.
- The reads use the SQL of step 4 through `text()`, with `:user_id` as a bound parameter, and not string formatting (lesson 3.11). The `cast` tells mypy that the `CASE` can only produce the three statuses.
- Rounding stays in the database (`ROUND` on exact decimals), so the repository gives the same XP as `queries.sql`.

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

The fixtures: `engine` creates and drops the test database once for the whole run, and `session` rolls back every test, so tests do not see each other's rows. The tests create the tables with `create_all()`, not with the migration, so they check the repository and the models, and the migration was checked in step 5.

Run the tests:

```bash
uv run pytest -q
```

Output (the time is an example):

```text
..................                                                       [100%]
18 passed in 0.19s
```

And the types:

```bash
uv run mypy --strict src migrations tests
```

Output:

```text
Success: no issues found in 8 source files
```

After the run, `SHOW DATABASES;` shows no `course_app_test`: the fixture dropped it.
:::

### The complete project

Here is every file of the finished project, so you can compare it with yours. `alembic.ini` is the file that `alembic init` generated, with the one changed line of step 5. `README.md`, `.python-version`, `uv.lock` and `migrations/script.py.mako` are generated and not changed.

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

The file `src/course_db/__init__.py` is empty.

## 🧾 Recap

- Design first: write down the facts, the tables and the relationships (1:N, and N:M through a junction table), and check each rule of the app against your columns before you write SQL.
- Store facts and calculate the rest: XP, level, status and the current lesson come from queries, so they cannot go stale.
- Keys carry meaning: the content's own ids for content, a surrogate id for rows without a natural key, and a composite key where "once" is a rule. `CHECK`, `UNIQUE` and `ON DELETE` put the rules in the database, and `RESTRICT` protects history while `CASCADE` removes what belongs to a deleted user.
- `ROW_NUMBER()` with `PARTITION BY` finds the latest row of each group, and CTEs, `LEFT JOIN` with `COALESCE`, and `CASE` build the fallback, the statuses and the XP. `ROUND` on a decimal rounds a half away from zero, like `Math.round()` for positive numbers.
- SQLAlchemy models with the same names as the SQL, and an Alembic migration made from them, build the same tables as `schema.sql`. A dump and `diff` prove it.
- A typed repository, tested against a database that a fixture creates and drops, keeps the rules in code as well as in the database.

## ⚠️ Common mistakes

**Taking the "best" attempt instead of the latest.** `MAX(correct)` is easy to write, and it ignores the rule that the latest attempt counts:

```sql
SELECT lesson_id, MAX(correct) AS correct
FROM quiz_attempts
WHERE user_id = 1 AND lesson_id = '1.03'
GROUP BY lesson_id;
```

Output:

```text
+-----------+---------+
| lesson_id | correct |
+-----------+---------+
| 1.03      |       5 |
+-----------+---------+
```

Ada's latest result for `1.03` is 2, and the query says 5, her earlier attempt. Use `ROW_NUMBER()` over `created_at DESC`, as in step 4.

**Filtering a `LEFT JOIN` in `WHERE`.** The language belongs in the `ON` condition:

```sql
SET @locale = 'uk';
SELECT l.id, lt.title
FROM lessons AS l
LEFT JOIN lesson_translations AS lt ON lt.lesson_id = l.id
WHERE lt.locale = @locale
ORDER BY l.id;
```

Output:

```text
+------+--------------------------------+
| id   | title                          |
+------+--------------------------------+
| 1.01 | Налаштування                   |
| 1.02 | Змінні                         |
| 2.B  | Бос: Рефакторинг               |
+------+--------------------------------+
```

Only three lessons are left. For the others `lt.locale` is `NULL`, the `WHERE` condition is not true, and the rows are removed: the `LEFT JOIN` has become an inner join, and the fallback is gone. Put `AND lt.locale = @locale` in the `ON`.

**Rounding in the wrong place.** Python's `round()` and MySQL's `ROUND` on a floating-point number round a half to the nearest **even** number:

```python
print(round(10 * 1 / 4))  # 2
print(round(50 * 1 / 4))  # 12
```

 The app and `ROUND` on a decimal give 3 and 13. The same trap is in SQL when a number becomes a floating-point number, for example `ROUND(12.5e0)`:

```text
+-------------+----------+
| from_double | next_one |
+-------------+----------+
|          12 |       14 |
+-------------+----------+
```

Keep the arithmetic on integers (`xp * correct / total` is an exact decimal) and let the database round once.

**Forgetting the password variable.** `database_url()` has no default password, on purpose:

```text
KeyError: 'COURSE_DB_PASSWORD'
```

Set `COURSE_DB_PASSWORD` in the terminal where you run `pytest` or `alembic`. The same terminal needs `COURSE_DB_PORT` if your container uses another host port.

## 🏁 Stretch goals

These extras have no solutions: you are ready to design them yourself.

- **Run the schema on PostgreSQL.** Start `journey-postgres` (lesson 10.01), write `schema_pg.sql` for a database `course_app` (identity columns, `TIMESTAMP`, `TEXT`), load the same seed, and rewrite query 2 with `DISTINCT ON` (lesson 10.03). Do both queries give the same rows?
- **A `user_xp` view.** Make the CTE `lesson_state` a view that takes the user from a column, so the queries do not repeat it (lesson 10.09 shows views on PostgreSQL, and MySQL has them too). What does the view need, so that it covers every user at once?
- **An import program.** Write a script that reads the `content/` folders of this repository (`section.json`, each `meta.json` and the frontmatter of `en.md` and `uk.md`) and fills `sections`, `lessons` and the two translation tables. Run it twice: the second run must not fail or duplicate anything.
