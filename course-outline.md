# Python Full-Stack Course — Outline

> Single source of truth for the course structure. Every content-generation prompt should reference this file.
> Status: draft v1 (2026-11-12)

## Conventions

- **Lesson language:** English (`en`) is the source language. Translations are added later.
- **Lesson ID format:** `<section-number>.<lesson-number>` (e.g. `1.03`), slug in kebab-case.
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

| ID | Lesson |
|---|---|
| 1.01 | Setup: Python, venv, VS Code, the REPL |
| 1.02 | Variables & core types |
| 1.03 | Strings & f-strings |
| 1.04 | Numbers & operators |
| 1.05 | Lists & tuples |
| 1.06 | Dicts & sets |
| 1.07 | Conditionals |
| 1.08 | Loops, `range`, `enumerate`, `zip` |
| 1.09 | Functions: args, defaults, `*args` / `**kwargs` |
| 1.10 | Comprehensions |
| 1.11 | Modules, packages, pip |
| 1.12 | Files & JSON |
| 1.13 | Exceptions |
| 1.14 | Classes & OOP |
| 1.15 | Type hints & dataclasses |
| 1.16 | Iterators & generators |
| 1.17 | Decorators & context managers |
| 1.18 | async / await basics |
| 1.19 | Testing with pytest |
| 1.B | 🏆 Boss: command-line to-do app |

## Section 2: MySQL Basics

| ID | Lesson |
|---|---|
| 2.01 | Relational databases & running MySQL in Docker |
| 2.02 | Databases, tables, data types |
| 2.03 | CRUD: INSERT / SELECT / UPDATE / DELETE |
| 2.04 | WHERE, ORDER BY, LIMIT |
| 2.05 | Aggregates, GROUP BY, HAVING |
| 2.06 | Keys & relationships (1:N, N:M) |
| 2.07 | JOINs |
| 2.08 | Indexes |
| 2.09 | Transactions |
| 2.10 | Normalization & schema design |
| 2.11 | Python + PyMySQL, preventing SQL injection |
| 2.12 | SQLAlchemy ORM |
| 2.13 | Migrations with Alembic |
| 2.B | 🏆 Boss: design the course app's database schema |

## Section 3: Python Framework

> ⚠️ Framework choice pending (FastAPI vs Django). The list below assumes FastAPI.

| ID | Lesson |
|---|---|
| 3.01 | HTTP & REST fundamentals |
| 3.02 | Hello FastAPI, running with uvicorn |
| 3.03 | Path & query parameters |
| 3.04 | Pydantic models & validation |
| 3.05 | Request bodies, responses, status codes |
| 3.06 | Routers & project structure |
| 3.07 | Dependency injection |
| 3.08 | Connecting the database (SQLAlchemy sessions) |
| 3.09 | Error handling |
| 3.10 | Auth: password hashing & JWT |
| 3.11 | Settings, env variables, CORS |
| 3.12 | Testing with TestClient |
| 3.13 | Background tasks & async endpoints |
| 3.B | 🏆 Boss: notes API with auth |

## Section 4: Developing Application (course backend)

| ID | Lesson |
|---|---|
| 4.01 | Requirements & API design |
| 4.02 | Project setup |
| 4.03 | Models & migrations |
| 4.04 | Users & authentication |
| 4.05 | Lessons API (pagination, filters, locales) |
| 4.06 | Progress & XP tracking |
| 4.07 | Writing tests |
| 4.08 | Logging & error handling |
| 4.09 | Docker Compose |
| 4.10 | Deploying |
| 4.B | 🏆 Boss: complete, tested, deployed course API |

## Section 5: Learn React

| ID | Lesson |
|---|---|
| 5.01 | Modern JavaScript refresher (ES6+, modules, fetch / async) |
| 5.02 | TypeScript essentials |
| 5.03 | Vite & JSX |
| 5.04 | Components & props |
| 5.05 | State with `useState` |
| 5.06 | Events & forms |
| 5.07 | Lists, keys, conditional rendering |
| 5.08 | `useEffect` & fetching data |
| 5.09 | Styling (CSS Modules / Tailwind) |
| 5.10 | Custom hooks |
| 5.11 | Context |
| 5.12 | React Router |
| 5.13 | TanStack Query |
| 5.14 | Forms with React Hook Form + Zod |
| 5.15 | Internationalization with react-i18next |
| 5.16 | Testing with Vitest + React Testing Library |
| 5.B | 🏆 Boss: lesson browser UI with mocked data |

## Section 6: Full Stack Application

| ID | Lesson |
|---|---|
| 6.01 | Architecture & monorepo layout |
| 6.02 | Connecting React to the API (CORS, env, API client) |
| 6.03 | Login flow & protected routes |
| 6.04 | CRUD screens |
| 6.05 | Loading, error & empty states |
| 6.06 | File uploads |
| 6.07 | Full stack with Docker Compose |
| 6.08 | CI with GitHub Actions |
| 6.09 | Deploying |
| 6.B | 🏆 Final project: the course app, full stack |

---

## Open decisions

- [ ] Python framework: FastAPI or Django
- [ ] Second language(s) for translation
- [x] Styling approach for the course app: CSS Modules + design tokens (see technical-spec.md §2)
