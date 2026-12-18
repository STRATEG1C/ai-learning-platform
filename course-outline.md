# Python Full-Stack Program — Outline

> Single source of truth for the course catalog: every course and its lessons. Every content-generation prompt should reference this file.
> Status: draft v4 (2026-12-08): Courses 1–2 rewritten from scratch as Python Basics and Python Intermediate; earlier lesson drafts are not reused

## Conventions

- **Lesson language:** English (`en`) is the source language. Translations are added later.
- **Lesson ID format:** `<course-number>.<lesson-number>` (e.g. `1.03`), slug in kebab-case.
- **Planned vs. published ids:** the ids in the course tables below are the **planned** positions in the finished program. In `content/`, the lessons that exist are numbered without gaps (1.01, 1.02, …), so a lesson's published id can be lower than its planned id until every lesson before it is written. Match the two by slug. After adding lessons, re-run `prompts/M8.1-contiguous-ids.md`.
- **Lesson length:** 30–45 minutes of reading + practice.
- **Boss level:** a mini-project at the end of a course, combining its lessons.

## Course categories

The course list (sidebar) groups courses under these headings, in this order; inside a heading, courses go by number. Each category is a folder in `content/categories/` (`category.json` with id, number and icon, plus a title per locale); a course names it in `category` in `course.json` (technical-spec.md §3.2.1).

| Category | Courses |
|---|---|
| Programming languages | 1 Python Basics, 2 Python Intermediate, 8 Golang Basics, 9 Golang Intermediate, 11 JavaScript + TypeScript |
| Frameworks and libraries | 4 FastAPI, 6 Learn React, 12 Next.js |
| Practice | 7 Full Stack Application |
| Databases | 3 MySQL Basics, 10 PostgreSQL Basics |
| Platform knowledge | 5 Course Backend, 13 API Design |
| Design principles | 14 Design Basics, 15 MVC Pattern, 16 TDD, 17 DDD |
| Architectural principles | 18 Microservices … 24 Feature-Sliced Design |
| Data structures and algorithms | 25 DSA Basics |
| Tools | 26 Git, 27 Centralized Logging, 28 Jenkins |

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
     courses/
       01-python-basics/
         course.json               # language-independent: id, number, biome, mapHeight
         en.md                     # course title + intro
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

Goal → Explanation → Try it → Recap → Common mistakes → Quiz (5 questions). Full rules and examples: [prompts/lessons/_lesson-guide.md](prompts/lessons/_lesson-guide.md) §5–6.

---

## Course 1: Python Basics

| ID | Lesson |
|---|---|
| **Setup & first steps** | |
| 1.01 | Installing Python: versions, python.org / Homebrew / pyenv, the REPL, VS Code |
| 1.02 | Virtual environments & pip: `venv`, activate / deactivate, `pip install`, `requirements.txt` |
| 1.03 | Hello World: a `.py` file, running it, `print()`, comments, your first error message |
| **Core data & logic** | |
| 1.04 | Variables & types: assignment, naming, dynamic typing, `type()`, `None` |
| 1.05 | Numbers: `int` / `float`, operators (`//`, `%`, `**`), rounding, `math` |
| 1.06 | Strings: indexing, slicing, methods, f-strings, escape characters |
| 1.07 | Input & type conversion: `input()`, `int()` / `float()` / `str()`, failed conversions |
| 1.08 | Booleans & comparisons: `and` / `or` / `not`, truthy and falsy values |
| 1.09 | Conditionals: `if` / `elif` / `else`, nesting, the ternary expression |
| 1.10 | While loops: `break`, `continue`, avoiding infinite loops |
| **Collections** | |
| 1.11 | Lists: indexing, slicing, methods, mutability |
| 1.12 | For loops: `range`, `enumerate`, `zip`, looping over collections |
| 1.13 | Tuples & unpacking: immutability, multiple assignment, swapping |
| 1.14 | Dictionaries: keys and values, `.get()`, `.items()`, nested dicts |
| 1.15 | Sets: uniqueness, set operations, set vs list |
| 1.16 | Comprehensions: list, dict and set comprehensions, with conditions |
| **Functions & structure** | |
| 1.17 | Functions: `def`, parameters, `return`, default and keyword arguments, docstrings |
| 1.18 | Scope & flexible arguments: local vs global, `*args` / `**kwargs`, `lambda` |
| 1.19 | Errors & exceptions: `try` / `except` / `else` / `finally`, `raise`, common exception types |
| 1.20 | Modules & imports: your own modules, `if __name__ == "__main__"`, stdlib tour (`random`, `datetime`) |
| **Built-in modules** | |
| 1.21 | Math & statistics: more of `math` (`isclose`, `gcd`, `log`, `prod`), `statistics` (`mean`, `median`, `mode`, `stdev`), exact numbers with `decimal` and `fractions` |
| 1.22 | Random: `randint`, `uniform`, `choice`, `choices` with weights, `sample`, `shuffle`, seeds; a small dice or quiz game |
| 1.23 | Dates & times: `datetime`, `date`, `time`, `timedelta`, parsing and formatting, comparing and sorting dates, time zones basics (`zoneinfo`), the `time` module (`sleep`, measuring time) |
| 1.24 | Command-line tools: `sys.argv`, `sys.exit` and exit codes, `os.environ`, `argparse`; a small CLI tool |
| **Working with data** | |
| 1.25 | Files: `open()` with `with`, reading and writing text, `pathlib` |
| 1.26 | JSON & CSV: `json.load` / `json.dump`, the `csv` module |
| 1.B | 🏆 Boss: CLI travel expense tracker that saves its data to JSON |

## Course 2: Python Intermediate

Requires Python Basics.

| ID | Lesson |
|---|---|
| **Object-oriented programming** | |
| 2.01 | Classes & objects: `class`, `__init__`, `self`, attributes, methods |
| 2.02 | Inheritance & polymorphism: subclasses, `super()`, overriding |
| 2.03 | Encapsulation: `_private` naming, `@property`, `@classmethod` / `@staticmethod` |
| 2.04 | Dunder methods: `__str__` / `__repr__`, `__eq__`, `__len__`, operator overloading |
| 2.05 | Dataclasses & enums: `@dataclass`, `Enum` |
| 2.06 | Custom exceptions: an exception hierarchy for your app |
| **Language deep dive** | |
| 2.07 | Iterators & generators: the iteration protocol, `yield`, lazy evaluation |
| 2.08 | Closures & decorators: functions as objects, writing decorators, `functools.wraps` |
| 2.09 | Context managers: how `with` works, `__enter__` / `__exit__`, `contextlib` |
| 2.10 | Pattern matching: `match` / `case`, structural patterns |
| 2.11 | Type hints: annotations, `list[int]`, optional values, generics basics, `mypy` |
| 2.12 | Standard library power tools: `collections`, `itertools`, `functools` |
| 2.13 | Regular expressions: the `re` module, common patterns |
| **Real-world Python** | |
| 2.14 | Packages & project structure: `__init__.py`, `pyproject.toml`, `uv` / `poetry` |
| 2.15 | Testing with pytest: asserts, fixtures, parametrize |
| 2.16 | Logging & debugging: `logging`, `breakpoint()`, the VS Code debugger |
| 2.17 | Concurrency intro: threads vs processes, `asyncio` / `async` / `await` basics |
| 2.18 | Working with the web: HTTP basics with `requests` / `httpx`, calling a JSON API |
| 2.B | 🏆 Boss: refactor the Course 1 tracker with OOP, tests, type hints and a package layout |

## Course 3: MySQL Basics

No requirements.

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

## Course 10: PostgreSQL Basics

Biome `mines`, like Course 3. No requirements, but it builds on MySQL Basics (3.01–3.13): what PostgreSQL does differently or adds, on the same travel journal. Later courses keep MySQL. Saved results of the old ids 3.14–3.24 move to 10.01–10.11 when progress is loaded.

| ID | Lesson |
|---|---|
| 10.01 | PostgreSQL: first steps (Docker, `psql`, schemas and roles, types, the travel journal schema) |
| 10.02 | Writing & reading data the PostgreSQL way: `RETURNING`, sequences, upserts, case-sensitive text, dates and intervals, `FILTER` |
| 10.03 | CTEs, recursive queries, `generate_series`, `DISTINCT ON` |
| 10.04 | Window functions |
| 10.05 | JSONB and arrays |
| 10.06 | Your own types and constraints: enums, domains, generated columns, ranges and exclusion constraints |
| 10.07 | Indexes in PostgreSQL & `EXPLAIN ANALYZE`: B-tree, GIN, partial and expression indexes |
| 10.08 | Transactions & MVCC: isolation levels, `VACUUM`, transactional DDL |
| 10.09 | Views, materialized views, functions and triggers |
| 10.10 | Full-text search |
| 10.11 | Python + psycopg 3; SQLAlchemy and Alembic on PostgreSQL |

## Course 4: Python Framework (FastAPI)

Requires Python Intermediate and MySQL Basics.

> 4.01–4.02 go deeper than 2.17–2.18 and focus on what FastAPI needs: REST design, and `async` endpoints.

| ID | Lesson |
|---|---|
| 4.01 | HTTP & REST fundamentals (builds on 2.18) |
| 4.02 | async / await in depth (builds on 2.17) |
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

## Course 5: Developing Application (course backend)

Requires Python Intermediate and MySQL Basics.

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

## Course 6: Learn React

No requirements.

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

## Course 7: Full Stack Application

Requires Python Intermediate or Golang Intermediate, MySQL Basics and Course Backend.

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

## Course 8: Golang Basics

Biome `prairie`. Doesn't require another course. Only the first lessons are planned so far; the rest of the list comes later.

| ID | Lesson |
|---|---|
| 8.01 | What Go is (who made it, when and why, the problems it solves, strengths and trade-offs, comparison with other languages, the Go Playground) |
| 8.02 | Installing Go (Go 1.26+, `go version`, PATH, first module and `go run .`, VS Code Go extension) |
| 8.03 | The parts of a program (`package main`, `import`, `go build`, several files, own packages and exported names, standard packages, `pkg.go.dev` and `go doc`, syntax tour) |
| 8.04 | Variables and constants (`var` and `:=`, zero values, a variable keeps its type, `const`, untyped constants, `iota`) |
| 8.05 | Basic types (booleans and operators, integer sizes and ranges, number literals, integer division, overflow, floating-point precision, `math`, strings and escapes, UTF-8 bytes and runes, `for range`, conversions, `strconv`, defined types and aliases) |

## Course 9: Golang Intermediate

Biome `prairie`, like Course 8. Requires Golang Basics. Planned: shown as "Coming soon" on the world map; no lessons yet.

## Courses 11–28: planned

Shown as "Coming soon" on the world map and in the course list; no lessons yet.

| # | Course | Category |
|---|---|---|
| 11 | JavaScript + TypeScript | Programming languages |
| 12 | Next.js | Frameworks and libraries |
| 13 | API Design (REST, GraphQL, gRPC) | Platform knowledge |
| 14 | Design Basics (OOP, clean code, CAP theorem, ACID, GoF patterns) | Design principles |
| 15 | MVC Pattern | Design principles |
| 16 | TDD | Design principles |
| 17 | DDD | Design principles |
| 18 | Microservices | Architectural principles |
| 19 | Publish-Subscribe | Architectural principles |
| 20 | Layered Architecture | Architectural principles |
| 21 | Event-Driven Architecture | Architectural principles |
| 22 | Client-Server | Architectural principles |
| 23 | Hexagonal Architecture | Architectural principles |
| 24 | Feature-Sliced Design | Architectural principles |
| 25 | DSA Basics (Big O, sorting, trees, graphs) | Data structures and algorithms |
| 26 | Git | Tools |
| 27 | Centralized Logging (ELK, Loki, Grafana) | Tools |
| 28 | Jenkins | Tools |

---

## Open decisions

- [x] Migrate `content/sections/` (now `content/courses/`) to the new numbering: split `01-python-basics` into Courses 1–2, rename `02-mysql-basics` → `03-…`, add Course 2 (`python-intermediate`, biome `forest`)
- [x] Rewrite Courses 1–2 content from scratch to match the v4 lists above (old lesson folders are replaced, not reused)
- [x] Overlaps with Course 4: keep 4.01 (HTTP & REST) and 4.02 (async / await) as deeper, FastAPI-focused versions of 2.17–2.18
- [x] Python framework: FastAPI
- [ ] Second language(s) for translation
- [ ] React 6.01 (JavaScript refresher) overlaps JavaScript + TypeScript (Course 11): drop it or keep it short once Course 11 exists
- [x] Styling approach for the course app: CSS Modules + design tokens (see technical-spec.md §2)
