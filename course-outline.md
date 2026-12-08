# Python Full-Stack Course — Outline

> Single source of truth for the course structure. Every content-generation prompt should reference this file.
> Status: draft v2 (2026-12-08): core Python split into Sections 1–2; later sections renumbered

## Conventions

- **Lesson language:** English (`en`) is the source language. Translations are added later.
- **Lesson ID format:** `<section-number>.<lesson-number>` (e.g. `1.03`), slug in kebab-case.
- **Planned vs. published ids:** the ids in the section tables below are the **planned** positions in the finished course. In `content/`, the lessons that exist are numbered without gaps (1.01, 1.02, …), so a lesson's published id can be lower than its planned id until every lesson before it is written. Match the two by slug (the "Draft" column). After adding lessons, re-run `prompts/M8.1-contiguous-ids.md`.
- **Lesson length:** 30–45 minutes of reading + practice.
- **Boss level:** a mini-project at the end of a section, combining its lessons.

## Multi-language strategy

Two separate layers:

1. **UI strings** (buttons, labels, map tooltips): `react-i18next` with JSON files per locale:
   ```
   src/locales/en/common.json
   src/locales/uk/common.json
   ```
2. **Lesson content:** one folder per lesson, one Markdown file per locale (full details in [technical-spec.md](technical-spec.md) §3):
   ```
   content/
     sections/
       01-python-basics/
         section.json              # language-independent: id, number, biome, mapHeight
         en.md                     # section title + intro
         lessons/
           01-setup/
             meta.json             # language-independent: id, slug, order, xp, duration, map position
             en.md                 # English content (required)
             uk.md                 # translation (optional)
   ```
   - Language-independent data (order, XP, map position) lives in `meta.json`, so translations never duplicate it.
   - Each `<locale>.md` has frontmatter with only translatable fields (`title`, `summary`).
   - If a translation is missing, the app falls back to `en` and shows a "not translated yet" badge.
   - Code examples stay identical across languages; only prose and code comments get translated.

## Lesson template (every lesson follows this structure)

1. **Goal**: what you'll be able to do after this lesson (1–3 bullets)
2. **Explanation**: concepts with short code examples
3. **Try it**: 2–4 hands-on exercises with expected output
4. **Common mistakes**: pitfalls and how to recognize them
5. **Quiz**: 3–5 questions
6. **Recap**: key takeaways + link to next lesson

---

## Section 1: Python Basics

> "Draft" column: the existing lesson folder under `content/sections/01-python-basics/lessons/` that covers it (— = to be written).

| ID | Lesson | Draft |
|---|---|---|
| 1.01 | What Python is & how code runs | — |
| 1.02 | Install Python & your first program (REPL, VS Code) | `01-setup` |
| 1.03 | Terminal basics: paths, `cd`, running scripts | — |
| 1.04 | Input, output & comments (`print`, `input`, PEP 8 naming) | — |
| 1.05 | Reading errors & debugging (tracebacks, `help()`, VS Code debugger) | — |
| 1.06 | Variables & core types | `02-variables` |
| 1.07 | Strings, slicing & f-strings | `03-strings` (expand: methods, formatting specs) |
| 1.08 | Numbers & operators | `04-numbers` |
| 1.09 | Booleans, comparisons & truthiness | — |
| 1.10 | Lists & tuples (unpacking, sorting with `key=`) | `05-lists-tuples` |
| 1.11 | Dicts & sets | `06-dicts-sets` |
| 1.12 | Mutability, references & copying | — |
| 1.13 | Conditionals & `match` | `07-conditionals` |
| 1.14 | Loops: `for`, `while`, `range`, `enumerate`, `zip` | `08-loops` |
| 1.15 | Functions: args, defaults, `*args` / `**kwargs` | `09-functions` |
| 1.16 | Scope, `lambda` & functions as values | — |
| 1.17 | Recursion | — |
| 1.18 | Comprehensions | `10-comprehensions` |
| 1.19 | Modules & packages | `11-modules-packages` |
| 1.20 | Virtual environments & dependencies (venv, pip, uv, `pyproject.toml`) | — (pieces in `01-setup`, `11-modules-packages`) |
| 1.B | 🏆 Boss: command-line quiz game | — |

## Section 2: Python Intermediate

| ID | Lesson | Draft |
|---|---|---|
| 2.01 | Standard library tour (`pathlib`, `datetime`, `collections`, `itertools`, `argparse`) | — |
| 2.02 | Files, JSON & CSV | `12-files-json` |
| 2.03 | Exceptions | `13-exceptions` |
| 2.04 | Logging | — |
| 2.05 | Classes & objects | `14-classes` |
| 2.06 | Inheritance, composition & protocols | — |
| 2.07 | Special methods, `@property`, class & static methods | — |
| 2.08 | Type hints | `15-type-hints-dataclasses` (split) |
| 2.09 | Dataclasses & enums | `15-type-hints-dataclasses` (split) |
| 2.10 | Iterators & generators | `16-iterators-decorators` (split) |
| 2.11 | Decorators | `16-iterators-decorators` (split) |
| 2.12 | Context managers | `16-iterators-decorators` (split) |
| 2.13 | Regular expressions | — |
| 2.14 | Code quality: Ruff, type checking, pre-commit | — |
| 2.15 | Testing with pytest | `18-testing-pytest` |
| 2.16 | Git & GitHub basics | — |
| 2.B | 🏆 Boss: command-line to-do app | `99-boss-cli-todo` |

> `17-async-basics` moves to Section 4 (lesson 4.02), where it's taught right before FastAPI. Until Section 4 has content, the draft is parked in `drafts/`.

## Section 3: MySQL Basics

| ID | Lesson |
|---|---|
| 3.01 | Relational databases & running MySQL in Docker |
| 3.02 | Databases, tables, data types |
| 3.03 | CRUD: INSERT / SELECT / UPDATE / DELETE |
| 3.04 | WHERE, ORDER BY, LIMIT |
| 3.05 | Aggregates, GROUP BY, HAVING |
| 3.06 | Keys & relationships (1:N, N:M) |
| 3.07 | JOINs |
| 3.08 | Indexes |
| 3.09 | Transactions |
| 3.10 | Normalization & schema design |
| 3.11 | Python + PyMySQL, preventing SQL injection |
| 3.12 | SQLAlchemy ORM |
| 3.13 | Migrations with Alembic |
| 3.B | 🏆 Boss: design the course app's database schema |

## Section 4: Python Framework

> ⚠️ Framework choice pending (FastAPI vs Django). The list below assumes FastAPI.

| ID | Lesson |
|---|---|
| 4.01 | HTTP & REST fundamentals |
| 4.02 | async / await basics (moved from Section 1) |
| 4.03 | Hello FastAPI, running with uvicorn |
| 4.04 | Path & query parameters |
| 4.05 | Pydantic models & validation |
| 4.06 | Request bodies, responses, status codes |
| 4.07 | Routers & project structure |
| 4.08 | Dependency injection |
| 4.09 | Connecting the database (SQLAlchemy sessions) |
| 4.10 | Error handling |
| 4.11 | Auth: password hashing & JWT |
| 4.12 | Settings, env variables, CORS |
| 4.13 | Testing with TestClient |
| 4.14 | Background tasks & async endpoints |
| 4.B | 🏆 Boss: notes API with auth |

## Section 5: Developing Application (course backend)

| ID | Lesson |
|---|---|
| 5.01 | Requirements & API design |
| 5.02 | Project setup |
| 5.03 | Models & migrations |
| 5.04 | Users & authentication |
| 5.05 | Lessons API (pagination, filters, locales) |
| 5.06 | Progress & XP tracking |
| 5.07 | Writing tests |
| 5.08 | Logging & error handling |
| 5.09 | Docker Compose |
| 5.10 | Deploying |
| 5.B | 🏆 Boss: complete, tested, deployed course API |

## Section 6: Learn React

| ID | Lesson |
|---|---|
| 6.01 | Modern JavaScript refresher (ES6+, modules, fetch / async) |
| 6.02 | TypeScript essentials |
| 6.03 | Vite & JSX |
| 6.04 | Components & props |
| 6.05 | State with `useState` |
| 6.06 | Events & forms |
| 6.07 | Lists, keys, conditional rendering |
| 6.08 | `useEffect` & fetching data |
| 6.09 | Styling (CSS Modules / Tailwind) |
| 6.10 | Custom hooks |
| 6.11 | Context |
| 6.12 | React Router |
| 6.13 | TanStack Query |
| 6.14 | Forms with React Hook Form + Zod |
| 6.15 | Internationalization with react-i18next |
| 6.16 | Testing with Vitest + React Testing Library |
| 6.B | 🏆 Boss: lesson browser UI with mocked data |

## Section 7: Full Stack Application

| ID | Lesson |
|---|---|
| 7.01 | Architecture & monorepo layout |
| 7.02 | Connecting React to the API (CORS, env, API client) |
| 7.03 | Login flow & protected routes |
| 7.04 | CRUD screens |
| 7.05 | Loading, error & empty states |
| 7.06 | File uploads |
| 7.07 | Full stack with Docker Compose |
| 7.08 | CI with GitHub Actions |
| 7.09 | Deploying |
| 7.B | 🏆 Final project: the course app, full stack |

---

## Open decisions

- [ ] Migrate `content/sections/` to the new numbering: split `01-python-basics` into Sections 1–2, rename `02-mysql-basics` → `03-…`, add Section 2 (`python-intermediate`, biome `forest`)

- [ ] Python framework: FastAPI or Django
- [ ] Second language(s) for translation
- [x] Styling approach for the course app: CSS Modules + design tokens (see technical-spec.md §2)
