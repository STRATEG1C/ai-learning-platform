# Course 03 (MySQL Basics): translate into Ukrainian

You translate **one file** of the MySQL Basics course from English into Ukrainian. The file is named at the end of your task message. Other agents translate the other files at the same time, so use the glossary below exactly: the whole course must use the same words.

## What to make

- Source: `content/courses/03-mysql-basics/<path>/en.md`.
- Result: a new file `uk.md` in the **same folder**. Don't change `en.md`, `meta.json`, `course.json` or any other file.
- Read the format rules first: `technical-spec.md` §3.4–3.6 (frontmatter, lesson headings, callouts, quiz and lesson blocks).

## Tone and style

- Natural, modern Ukrainian, as a friendly mentor writes it. Not a word-for-word copy of the English sentence order.
- Speak to the learner with **"ти"** (the app's interface does this too: "Твій профіль", "Спробуй ще раз").
- Don't guess the learner's gender. Avoid past-tense verbs about the learner and never write forms like «зберіг(-ла)»: rephrase instead («ти вже знаєш з уроку 1.25», «файл, який ти створив» → «створений файл», «Скільки ти витратив?» → «Скільки грошей витрачено?»). Before you finish, run this and rephrase every real hit (it also finds false positives such as «ти правила»):

  ```bash
  python3 -c "import re,sys;[print(i,m.group()) for i,l in enumerate(open(sys.argv[1]),1) for m in re.finditer(r\"ти [а-яіїєґ']+(в|ла)[ ,.:;]\",l)]" uk.md
  ```
- Keep sentences short and simple, as in the English text. Don't add explanations, don't drop anything, don't shorten.
- Use Ukrainian quotes «…» in normal text. Use the Ukrainian apostrophe `'` the same way in every word (з'єднання, об'єкт).

## Technical terms

When a technical term has a good Ukrainian translation, translate it, and the **first time** it appears in the lesson, add the English term in parentheses: `первинний ключ (primary key)`. After that, write only the Ukrainian. Also add the English again in a heading or a table if it helps the learner find the term.

Never translate:
- product, library and tool names: MySQL, PostgreSQL, Docker, Docker Compose, Python, PyMySQL, SQLAlchemy, Alembic, pip, venv, VS Code, the terminal app names;
- SQL keywords, statement and function names in the text: `SELECT`, `WHERE`, `JOIN`, `COUNT()`, `AUTO_INCREMENT` (keep them in backticks as in the source);
- names of tables, columns, databases, files, folders, variables, functions, classes, commands and options: `travel_journal`, `trips`, `setup-3-03.sql`, `session.commit()`;
- words that Ukrainian developers simply use in English (CRUD, ORM, ACID, SQL injection as a name is fine as `SQL-ін'єкція (SQL injection)`).

### Glossary (use these words)

| English | Ukrainian |
|---|---|
| database | база даних |
| relational database | реляційна база даних |
| table | таблиця |
| row | рядок |
| column | стовпець |
| value | значення |
| data type | тип даних |
| query | запит |
| statement (SQL) | інструкція |
| clause (`WHERE` clause) | вираз (`WHERE`) |
| result set | результат запиту |
| constraint | обмеження |
| primary key | первинний ключ |
| foreign key | зовнішній ключ |
| unique key | унікальний ключ |
| relationship | зв'язок |
| one-to-many / many-to-many | один-до-багатьох / багато-до-багатьох |
| join | з'єднання |
| index | індекс |
| aggregate function | агрегатна функція |
| grouping | групування |
| transaction | транзакція |
| commit / rollback | підтвердити (commit) / відкотити (rollback) |
| isolation level | рівень ізоляції |
| lock / deadlock | блокування / взаємне блокування (deadlock) |
| normalization / normal form | нормалізація / нормальна форма |
| schema | схема |
| migration | міграція |
| container / image / volume | контейнер / образ / том (volume) |
| connection / cursor | з'єднання (connection) / курсор |
| placeholder (`%s`) | заповнювач (placeholder) |
| SQL injection | SQL-ін'єкція |
| model (ORM) | модель |
| session (ORM) | сесія |
| boss level | рівень боса |
| server / client | сервер / клієнт |
| image tag | тег (tag) |
| named volume | іменований том (named volume) |
| environment variable | змінна середовища |
| character set | набір символів |
| collation | правила порівняння (collation) |
| current database | поточна база даних |
| warning (MySQL) | попередження |
| backticks | зворотні лапки |
| condition | умова |
| pattern (`LIKE`) / wildcard | шаблон / символ підстановки |
| alias / column alias | псевдонім / псевдонім стовпця |
| offset | зміщення |
| `DEFAULT` value | значення за замовчуванням |
| Set-up step (lesson) | Підготовка |
| seed (data) | початкові дані |
| "Output:" | «Результат:» |
| "Expected output" | «Очікуваний результат» |
| "You'll see an error like this:" | «Ти побачиш помилку на кшталт цієї:» |
| subquery / scalar subquery | підзапит / скалярний підзапит |
| natural key / surrogate key | природний ключ / сурогатний ключ |
| composite primary key / composite index | складений первинний ключ / складений індекс |
| referential integrity | посилальна цілісність |
| junction table | проміжна таблиця |
| parent / child (table, row) | батьківська / дочірня |
| inner join / self join | внутрішнє з'єднання / самоз'єднання |
| derived table | похідна таблиця |
| table alias | псевдонім таблиці |
| full table scan | повне сканування таблиці |
| covering index | покривний індекс |
| selectivity / cardinality | селективність / кардинальність |
| B-tree | B-дерево |
| autocommit | автопідтвердження (autocommit) |
| savepoint | точка збереження |
| storage engine | рушій зберігання |
| ACID: atomicity / consistency / isolation / durability | атомарність / узгодженість / ізоляція / довговічність (keep the English word next to each, so the letters A, C, I, D make sense) |
| anomaly (update / insert / delete) | аномалія (оновлення / вставлення / видалення) |
| partial / transitive dependency | часткова / транзитивна залежність |
| denormalization / entity | денормалізація / сутність |
| driver / dialect | драйвер / діалект |
| connection pool | пул з'єднань |
| context manager | менеджер контексту |
| type checker / type hints | засіб перевірки типів / підказки типів |
| caller | код, що викликає функцію (never «викликач») |
| repository | репозиторій |
| lazy loading | ліниве завантаження |
| unit of work | одиниця роботи |
| privilege | привілей |
| `Engine` (SQLAlchemy) | keep in English: «об'єкт `Engine`» |

"Join" and "connection" are both "з'єднання": the first time each appears, the English in parentheses makes clear which one it is.

## What must stay exactly the same

Copy these **byte for byte**, without translating anything inside them:

- **Every code block** in the languages `sql`, `python`, `bash`, `text`, `ini`, `toml` and any other code language, including comments, strings, `-- file:` / `# file:` labels and the output tables. SQL code is never translated. The Python, Bash and output blocks stay too, so that they match each other and what the learner sees in the terminal.
- Inline code in backticks: `` `trips` ``, `` `NULL` ``, `` `docker compose up -d` ``.
- Data values from the examples when they appear in the text: city names, trip titles such as "Lisbon in March", amounts, dates.
- Emoji in the headings, the Markdown structure (heading levels, lists, tables, links, blank lines), callout names (`:::tip`, `:::warning`, `:::note`, `:::solution`) and URLs.
- Lesson numbers in the text: "lesson 3.02" → "урок 3.02".

## What to translate

- **Frontmatter**: `title` (at most 60 characters) and `summary` (at most 200 characters; Ukrainian is longer than English, so shorten it if needed). In the course file (`03-mysql-basics/en.md`) also the group titles under `groups:` — keep the keys (`sql`, `design`, `python`), translate only the values.
- **Headings.** The six lesson headings are always these:
  - `## 🎯 Мета`
  - `## 📖 Пояснення`
  - `## 🛠 Спробуй сам`
  - `## ⚠️ Типові помилки`
  - `## ❓ Вікторина`
  - `## 🧾 Підсумок`

  Translate all `###` and lower headings.
- All normal text, lists, table cells (except code and data), callout text, the text in `:::solution` blocks outside code.
- **Quiz** (` ```quiz `): translate `question`, `options` and `explanation`. Keep `answer` and the number and order of `options` exactly. Keep inline code inside them as it is. The body must stay valid YAML: put a value in quotes if it contains `: ` or starts with a special character, and don't break the quoting style used in the source.
- **Lesson blocks** (` ```flow `, ` ```tabs `, ` ```check `, ` ```facts `, ` ```timeline `, ` ```scene `): translate only text fields (`title`, `text`, `caption`, `label`, `body`, `value` if it is words, the `check` question fields). Keep `icon`, `biome`, `answer`, keys and structure. Code blocks inside a `tabs` `body` stay untranslated. Valid YAML, as with the quiz.

## Check your work

1. Compare `uk.md` with `en.md` section by section: the same headings in the same order, the same number of code blocks, callouts, list items and table rows. Nothing missing, nothing added.
2. Make sure every code block is identical to the source. For example, in the lesson folder:

   ```bash
   diff <(awk '/^```/{f=!f; print; next} f' en.md) <(awk '/^```/{f=!f; print; next} f' uk.md)
   ```

   The only differences allowed are inside `quiz` and lesson blocks (`flow`, `tabs`, `check`, ...).
3. Run the content check in `frontend/` and fix every error and warning about your file:

   ```bash
   cd frontend && npm run content:check
   ```

   Errors in other `uk.md` files belong to other agents working at the same time: ignore them.
4. Read your translation once more as a Ukrainian learner: it should sound natural, and every term should match the glossary.

## Finish

Don't commit. Reply in English with:
1. The file you created.
2. The result of the code block `diff` and of `content:check` for your file.
3. Terms you translated that are not in the glossary, as `English → Ukrainian`, so the other files can be made consistent.
4. Anything in the source that looked wrong (typos, broken examples). Don't fix the source, only report it.
