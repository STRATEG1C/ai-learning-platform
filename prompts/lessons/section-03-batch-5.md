# Section 3, batch 5: lesson 3.13 (migrations with Alembic)

You are an experienced database and Python teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly.
2. Read `prompts/lessons/section-03-common.md`: the shared rules for Section 3, including "Lessons learned".
3. Read `technical-spec.md` §3 and §4.6, and `course-outline.md`, Sections 3–5. Note that 5.03 (models & migrations) uses Alembic in the course app: 3.13 teaches Alembic itself.
4. Read the published Section 3 lessons, 3.01–3.12, in `content/sections/03-mysql-basics/lessons/`. **3.12 is the starting point**: this lesson takes its project (the same folder layout, models, engine setup and settings) and replaces `Base.metadata.create_all()` with migrations. Reuse exactly the container, the app user, the environment variables and the commands of 3.11–3.12. Note the app user's privileges: 3.11 granted `SELECT, INSERT, UPDATE, DELETE`, and 3.12 added `CREATE`. Migrations also need `ALTER`, `DROP`, `INDEX` and `REFERENCES`. Choose one way and explain it in a few sentences: a separate **migration user** with these privileges (the safer habit: the running app keeps its small set), or granting them to the app user. Create it in the Set-up.

## What to write

Section folder: `content/sections/03-mysql-basics/`.

1. **One lesson**, 3.13, from the plan below, in `content/sections/03-mysql-basics/lessons/`.
2. **`section.json` `mapHeight`:** 13 lessons: `220 + 12 × 150 + 160 = 2180` → **2200**.
3. Don't change the section intro or the published lessons.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 3.13 | `13-migrations-with-alembic` / `migrations-with-alembic` | Migrations with Alembic | **Why migrations:** the schema changes as the app grows (a new column, a new table), every copy of the database (yours, a teammate's, the server's) must change the same way, and `create_all()` only creates missing tables, it never changes existing ones. A **migration** is a small versioned script that changes the schema one step, forwards (`upgrade`) and back (`downgrade`). **Setting up Alembic** in the 3.12 project: `uv add alembic`, `alembic init` (the files it creates, and which ones you edit), pointing `env.py` at the models (`target_metadata = Base.metadata`) and at the database URL from the environment variable of 3.11–3.12 instead of a password in `alembic.ini`. **The first migration** from an empty database: `alembic revision --autogenerate -m "..."`, reading the generated file (revision ids, `down_revision`, `upgrade()` / `downgrade()` with `op.create_table` and friends), `alembic upgrade head`, the `alembic_version` table, `alembic current`, `alembic history`. **A second migration:** change a model (for example a `rating` column on `Trip`, or a new table), autogenerate, review, upgrade; adding a `NOT NULL` column to a table that has rows (`server_default`, or add it nullable, fill it, then make it `NOT NULL`). **Downgrading** one step (`alembic downgrade -1`) and back. **A data migration** with `op.execute()` (or `op.bulk_insert`) in a short example. **What autogenerate can't see or gets wrong:** a renamed column or table looks like drop + add (and loses the data), some changes to constraints and types; so always read the generated file, and fix it by hand (`op.alter_column(..., new_column_name=...)`). **The rules:** migrations go into git with the code; never edit a migration that has already run somewhere, write a new one; one migration per change. **A database that already exists** (the tables 3.12 made with `create_all()`): `alembic stamp head` in two or three sentences, or starting from an empty database (choose one for the lesson, explain it, mention the other). | Alembic branches and merges (one sentence), multiple databases, migrations in CI/CD and deploys (5.10), FastAPI (Section 4), async engines |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### Python and commands

- Python 3.13+, the uv project of 3.12, the current version of Alembic. Say which version the shown output comes from.
- Every function in the lesson's own code has type hints. Run `mypy --strict` on the project code and on the migration files (the current Alembic templates generate typed `upgrade() -> None` functions; if `env.py` doesn't pass `mypy --strict` as generated, say how the lesson handles it, and don't hide it).
- Show each file with `# file: <path>` (for an `.ini` file, `; file: alembic.ini` in an `ini` block). Show only the parts of the generated files the learner reads or edits, and say that the rest is left as generated.
- Alembic's output contains revision ids, which are random: show them as examples ("yours will differ"), and use the same example ids consistently in the commands and the files of the lesson. Log lines with times are examples.
- The lesson's Set-up: start from an empty `travel_journal` database and the 3.12 project files (show them, or the short command that gets them, so the lesson works on its own).

### XP

- 3.13: 60–70

## Length

Aim for about 2,000–2,500 words, code included. The target is a guide, not a limit: never cut an explanation the learner needs. Don't re-teach earlier lessons: link back in one sentence and go on.

## Extra verification

In addition to the common rules:
1. Build the project exactly as the lesson shows it, in an empty folder, against your own container (started like 3.01's `docker run`, with your own name and port). Run every `alembic` command in order and compare its output with the lesson (revision ids and times aside).
2. After each `upgrade` and `downgrade`, check the real schema with `SHOW CREATE TABLE` / `DESCRIBE`, and that it matches what the lesson says.
3. Run the "rename looks like drop + add" example for real, and check that the lesson's claim about the generated code is what this Alembic version produces.
4. Run `mypy --strict` as described above, and report the versions of Alembic, SQLAlchemy and mypy.

## Order of work

1. Write 3.13 and verify it.
2. Update `mapHeight`.
3. Run the full verification (common rules and guide §8).

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column.
