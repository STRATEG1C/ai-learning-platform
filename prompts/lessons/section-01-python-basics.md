# Section 1: Python Basics (write all lessons)

You are an experienced Python teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start
1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. It's the rulebook for every lesson.
2. Read `technical-spec.md` §3 and §4.6, and `course-outline.md`.
3. Read the existing draft lessons in `content/sections/01-python-basics/` to see the format in practice. **They're placeholders.** You'll rewrite them following the guide; don't copy their content as-is.

## What to write

Section folder: `content/sections/01-python-basics/` (section `id` `python-basics`, number 1, biome `meadow`).

1. **Rewrite** the section intro `en.md`, and update `section.json` `mapHeight` with the formula in the guide (19 lessons → **3000**).
2. **Write all 19 lessons** below (18 lessons + the boss). Lessons 1.01, 1.02, 1.03 and 1.B already exist as placeholders: rewrite them (you may rename their folders and slugs). Create the others as new folders.
3. **Remove `map` fields** from the existing `meta.json` files. The map lays out every node automatically.
4. **Delete** the outdated Ukrainian files `content/sections/01-python-basics/uk.md` and `content/sections/01-python-basics/lessons/01-setup/uk.md`. They no longer match the English, and translations are a separate step later.

### Quality over everything
- Write the best possible lessons. You **may** change any existing folder name, slug, title or XP value if it makes the lesson better.
- When you're done with the content, update the e2e tests in `frontend/e2e/` that refer to specific lessons, so they match the new content (guide §9). This includes paths like `/en/python-basics/strings-and-f-strings`, the 1.03 quiz used by `learner-flow.spec.ts`, and its XP value.
- The "Must cover" column is the **minimum**. Add whatever else a beginner needs to fully understand the topic.

## Lesson plan

Folder names: `<NN>-<short-name>`, e.g. `04-numbers`. The slugs below are suggestions.

| ID | Folder / slug | Title | Must cover | Leave out (comes later) |
|---|---|---|---|---|
| 1.01 | `01-setup` / `setup` | Setup: Python, venv, VS Code, the REPL | Install Python 3.13+ (macOS, Windows, Linux notes); check `python3 --version`; the REPL (`>>>`, `exit()`); write and run `hello.py` from the terminal; what a virtual environment is, `python3 -m venv .venv`, activate/deactivate; VS Code + the Python extension, choosing the interpreter | pip and packages (1.11) |
| 1.02 | `02-variables` / `variables` | Variables & core types | Assignment, naming rules and conventions; `int`, `float`, `str`, `bool`, `None`; `type()`; reassignment; dynamic typing in plain words; `print()` with several arguments | Type hints (1.15) |
| 1.03 | `03-strings` / `strings-and-f-strings` | Strings & f-strings | Quotes, escapes, multi-line strings; indexing and slicing; immutability; common methods (`strip`, `lower`, `upper`, `replace`, `split`, `join`, `startswith`, `in`); f-strings incl. format specs (`:.2f`, `:>10`, `:,`) and `{name=}`; `len()` | Regular expressions |
| 1.04 | `04-numbers` / `numbers-and-operators` | Numbers & operators | Arithmetic, `//`, `%`, `**`; precedence; int vs float, float precision (`0.1 + 0.2`) and `round()`; augmented assignment (`+=`); converting with `int()`, `float()`, `str()`; `input()` returns a string; comparison operators returning `bool` | `decimal` module (mention in one note at most) |
| 1.05 | `05-lists-tuples` / `lists-and-tuples` | Lists & tuples | Creating, indexing, slicing; `append`, `insert`, `remove`, `pop`, `sort` vs `sorted`, `len`, `in`; mutability and aliasing (two names, one list); tuples, immutability, unpacking (`x, y = point`) | Comprehensions (1.10) |
| 1.06 | `06-dicts-sets` / `dicts-and-sets` | Dicts & sets | Dict literals, access, `get` with default, add/update/delete, `keys`/`values`/`items`, `in`; nested dicts (a user record); sets: uniqueness, `add`, membership, union/intersection/difference; when to use which | JSON (1.12) |
| 1.07 | `07-conditionals` / `conditionals` | Conditionals | `if`/`elif`/`else`; indentation as structure; `and`, `or`, `not`; truthiness (empty values are falsy); chained comparisons; the conditional expression (`x if c else y`); `match` with simple literal patterns, shown as an option | Loops |
| 1.08 | `08-loops` / `loops` | Loops, `range`, `enumerate`, `zip` | `for` over lists, strings, dicts (`.items()`); `range`; `while` with a clear stop condition; `break`, `continue`; `enumerate`; `zip`; accumulating a total or building a list in a loop | Comprehensions, generators |
| 1.09 | `09-functions` / `functions` | Functions | `def`, parameters, `return` vs `print`; default values (and the mutable default trap); keyword arguments; `*args` / `**kwargs`; scope basics (local vs global, why to avoid `global`); docstrings | Decorators (1.16), type hints |
| 1.10 | `10-comprehensions` / `comprehensions` | Comprehensions | List comprehensions with and without `if`; dict and set comprehensions; when a plain loop is clearer; nested comprehension shown once, with a warning about readability | Generator expressions (one note pointing to 1.16 is fine) |
| 1.11 | `11-modules-packages` / `modules-and-packages` | Modules, packages, pip | `import`, `from … import`, aliases; the standard library (show `random`, `datetime`, `pathlib`); your own module in two files; `if __name__ == "__main__":`; packages as folders; `pip install` inside an activated venv; `requirements.txt` (`pip freeze`) | Building/publishing packages |
| 1.12 | `12-files-json` / `files-and-json` | Files & JSON | `open()` with `with`; read/write text; modes `r`, `w`, `a`; encoding (`utf-8`); `pathlib.Path` for paths and `read_text`/`write_text`; JSON: `json.dumps`/`loads`/`dump`/`load`, `indent`; saving and loading a list of dicts | CSV (one note at most), exceptions in depth (1.13) |
| 1.13 | `13-exceptions` / `exceptions` | Exceptions | Reading a traceback; common errors (`ValueError`, `KeyError`, `TypeError`, `FileNotFoundError`, `ZeroDivisionError`); `try`/`except`/`else`/`finally`; catching specific errors (never bare `except:`); `raise`; a custom exception class (2 lines, classes are explained fully in 1.14) | Exception groups |
| 1.14 | `14-classes` / `classes-and-oop` | Classes & OOP | Why classes; `class`, `__init__`, `self`, attributes, methods; creating objects; `__repr__`/`__str__`; inheritance and `super()` with one clear example; composition vs inheritance in two sentences | Dataclasses (1.15), abstract classes |
| 1.15 | `15-type-hints-dataclasses` / `type-hints-and-dataclasses` | Type hints & dataclasses | Annotating variables and functions; `list[str]`, `dict[str, int]`, `X \| None`; hints aren't enforced at runtime; VS Code catching mistakes; `@dataclass`: fields, defaults, `field(default_factory=list)`, `frozen=True`; rewrite a 1.14 class as a dataclass | Protocols, generics |
| 1.16 | `16-iterators-decorators` / `iterators-generators-decorators` | Iterators, generators, decorators, context managers | Iterables vs iterators (`iter`, `next`) briefly; generator functions with `yield` and generator expressions, why they save memory; decorators: functions as values, a simple timing/logging decorator with `functools.wraps`; context managers: what `with` does, writing one with `contextlib.contextmanager` | Class-based context managers in depth, `itertools` beyond one example |
| 1.17 | `17-async-basics` / `async-basics` | async / await basics | Why async (waiting for I/O; FastAPI uses it); `async def`, `await`, `asyncio.run`; running tasks concurrently with `asyncio.gather` and `asyncio.sleep` to simulate I/O, with timings that show the difference; what **not** to do (blocking calls like `time.sleep` inside async code) | Event loop internals, threads |
| 1.18 | `18-testing-pytest` / `testing-with-pytest` | Testing with pytest | Why tests; installing pytest in the venv; a `test_*.py` file and `assert`; running `pytest` and reading its output; testing for exceptions with `pytest.raises`; fixtures (one simple example); `tmp_path` for file tests; parametrize once | Mocking, coverage tools |
| 1.B | `99-boss-cli-todo` / `boss-cli-todo` | Boss: command-line to-do app | A complete CLI to-do app: `add`, `list`, `done`, `remove` commands via `sys.argv` or `argparse` (introduce `argparse` briefly in the boss itself); tasks as dataclasses; stored in `tasks.json` with `pathlib`; clear error messages via exceptions; split into 2–3 modules; plus a small pytest file. Follow the boss format from the guide. | A database, a GUI |

**Running theme:** where it fits naturally, use examples from one small world, a **"travel journal"** (places, trips, distances, notes), so lessons feel connected. Don't force it: use the clearest example for each concept.

**XP guidance:**
- 1.01: 40
- 1.02–1.08: 40–55
- 1.09–1.16: 55–75
- 1.17–1.18: 60–70
- boss: 250

## Order of work
1. Write 1.01–1.06, run the verification script on them, and fix any problems.
2. Write 1.07–1.12, then verify.
3. Write 1.13–1.18, then verify.
4. Write the boss and the section intro.
5. Update the e2e expectations that refer to specific lessons (guide §9).
6. Run the full verification (guide §8), all five steps.

Finish with the report from the guide (§10).
