# Section 2 boss level 2.B: Refactor the expense tracker

You are an experienced Python teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly, including §5 "Boss levels": the same headings as a lesson **without the quiz**, an Explanation with a sample terminal session and a requirements checklist (`- [ ]`), Try it as the build in **4–7 steps**, each with a hint and its own `:::solution`, and "Stretch goals" at the end (2–3, no solutions).
2. Read `technical-spec.md` §3 and §4.6 (boss levels have a "Complete" button and no quiz).
3. Read `course-outline.md`, Sections 1–2.
4. Read the Section 1 boss **1.B** (`content/sections/01-python-basics/lessons/99-expense-tracker/en.md`) completely. This boss refactors exactly that program. Its "The complete program" (`storage.py` and `tracker.py`) is the starting point, and its sample terminal session is the behaviour to keep.
5. Read the Section 2 lessons (`content/sections/02-python-intermediate/lessons/`, 2.01–2.18), especially 2.05 (dataclasses and enums, with an `Expense` / `Category` example), 2.06 (custom exceptions), 2.10 (pattern matching, with the tracker's command loop), 2.11 (type hints and mypy), 2.14 (packages, the src layout and uv), 2.15 (pytest) and 2.16 (logging). Match their voice, format and conventions. The boss may use everything Sections 1–2 teach and nothing later.

## What to write

Section folder: `content/sections/02-python-intermediate/` (section `id` `python-intermediate`, number 2, biome `forest`).

1. **The boss level 2.B** in `content/sections/02-python-intermediate/lessons/99-expense-tracker-refactor/`:
   - `meta.json`: `"id": "2.B"`, `"slug": "expense-tracker-refactor"`, `"order": 99`, `"type": "boss"`, `"xp"` 250–300, a realistic `"durationMin"` (150–240), `"status": "draft"`.
   - `en.md`: title "Boss: Refactor the expense tracker" (or close to it), and a one-sentence summary.
2. **`section.json` `mapHeight`:** 19 nodes including the boss: `220 + 18 × 150 + 160 = 3080` → **3100**.
3. Don't change the section intro, the lessons or the e2e tests, except as guide §9 allows.

## The goal of the boss

**Refactoring** means changing how code is built without changing what it does. The learner turns the 1.B script (two files, dicts, functions, `if` / `elif`) into a small, professional project, and proves with tests that it still behaves the same. Say this clearly in the 🎯 Goal and the Explanation: the behaviour stays, the structure changes.

### The result

A uv project `expense-tracker` in the src layout (2.14), with a package `expense_tracker` and a command `expenses` in `[project.scripts]`:

```text
expense-tracker/
├── pyproject.toml
├── README.md
├── src/expense_tracker/
│   ├── __init__.py
│   ├── __main__.py
│   ├── models.py
│   ├── errors.py
│   ├── storage.py
│   ├── tracker.py
│   └── cli.py
└── tests/
    ├── test_models.py
    ├── test_storage.py
    └── test_tracker.py
```

- **`models.py`:** a `Category` enum (2.05) and a frozen `Expense` dataclass with `date: datetime.date` (1.23), `category: Category`, `amount: float`, `note: str`. `__post_init__` validates (amount positive and finite, as 1.B checked) and raises `InvalidExpenseError`. Conversion to and from the JSON dict (`to_dict()` and a `from_dict()` class method, 2.03).
- **`errors.py`:** a small hierarchy (2.06): `TrackerError` → `InvalidExpenseError`, `ExpenseNotFoundError`, `StorageError`.
- **`storage.py`:** a `JsonStorage` class with `load()`, `save()` and `export_csv()`. A missing file gives an empty list; a broken one raises `StorageError` (the CLI prints the 1.B message and starts empty, **without** overwriting the file until the next save). The JSON format stays the same as 1.B's (`date`, `category`, `amount`, `note`), so a file written by 1.B loads.
- **`tracker.py`:** an `ExpenseTracker` class that holds the expenses and has the logic: `add()`, `delete(number)` (raising `ExpenseNotFoundError`), `total()`, `summary()` (with `defaultdict` or `Counter`, 2.12), and `__len__` / `__iter__` (2.04, 2.07). It does no input or output: no `print`, no `input`, no files.
- **`cli.py`:** the only part that talks to the user. `main()` with `argparse` (`--file`, default `expenses.json` in the current folder, and `-v` / `--verbose` for logging, 2.16), the command loop with **`match`** (2.10), the input loops with validation, and **one** place that catches `TrackerError` and prints a friendly message (2.06).
- **`tests/`:** pytest tests (2.15) for the models (validation with `pytest.raises`, `parametrize` for bad amounts), the storage (`tmp_path`, a round trip, a broken file, CSV export) and the tracker (a fixture with sample expenses; add, delete, total, summary, deleting a number that doesn't exist).
- **Quality:** every function and method is type-hinted, and `mypy --strict src tests` passes (2.11). Each module has a logger (`logging.getLogger(__name__)`), and the important steps are logged at `DEBUG` or `INFO`.

### Behaviour that stays

The commands, prompts and messages of 1.B stay **exactly** the same: `add`, `list`, `total`, `summary`, `delete`, `export`, `quit`, the date, category, amount and note prompts, the error messages, and the output formats. Running 1.B's sample session against the finished `expenses` command must give **the same output**. Show this in the Explanation: reuse 1.B's sample session (or a shortened version of it) and say that the refactored program prints exactly this.

### Changes that are allowed (say each one in the lesson)

- **Data file:** 1.B stored `expenses.json` next to the script. An installed command has no "next to the script", so 2.B uses the current folder by default and `--file` to choose another file.
- **Categories:** 1.B accepted any text as a category. 2.B uses the `Category` enum, so an unknown category is asked again (show the message). Include at least the categories 1.B's examples use (`food`, `transport`, `stay`) plus a few more and `other`. 1.B's sample session must still work unchanged.
- **New options:** `--file` and `-v` / `--verbose`.

### Steps

Build it in 5–7 steps. Each step ends with something the learner can **run**: a command that works, or tests that pass. A suggested order:

1. Create the project with uv (`uv init --package`, `uv add --dev pytest mypy`), the layout, and an `expenses` command that prints the help line.
2. `errors.py` and `models.py`, with `tests/test_models.py`.
3. `storage.py`, with `tests/test_storage.py`.
4. `tracker.py`, with `tests/test_tracker.py`.
5. `cli.py`: the command loop with `match`, the input loops and the error handling; run the sample session.
6. Logging, `--verbose`, and the final checks: `pytest`, `mypy --strict src tests`, and the sample session compared with 1.B.

Each step's `:::solution` shows the complete new or changed files, with `# file:` paths. After the steps, a section "The complete project" shows every file of the finished project in full, the source and the tests.

### Stretch goals (no solutions)

2–3 of these, or similar: a `Storage` `Protocol` (2.11) and an in-memory storage for faster tests; a `month` command or option that filters by month (1.23); converting the totals to another currency with a live exchange-rate API (2.18), with the HTTP call kept out of the tests.

### XP and length

- `xp` 250–300 (it is the largest task so far).
- The boss is long because of its code. Keep the prose short: explain each design decision once, in the step where it appears, and link back to the lesson that taught the tool instead of re-teaching it.

## Lessons learned from earlier batches

- **Example blocks that only run after an earlier block.** Each step's solution must show complete files; the learner never has to guess which version of a file is current.
- **Line numbers in shown output** (pytest failures, tracebacks, pdb) count the `# file:` comment line, because the Copy button copies it.
- **Made-up output.** A `text` block must show exactly what the terminal shows. Timings (pytest's `in 0.05s`, uv's output) are examples.
- **Tool versions.** Say once which versions of uv, pytest and mypy the output comes from.
- **Long inline code** in headings and tables can make a page scroll sideways on phones.

## Extra verification

Work in the scratchpad, with a fresh venv or uv project.

1. **Build the project from the lesson.** Create every file exactly as "The complete project" shows it, in an empty folder, install it (with uv, and once with `pip install -e .` in a plain venv), and run `expenses`.
2. **Same behaviour as 1.B.** Assemble 1.B's final `storage.py` and `tracker.py` from its lesson. Feed 1.B's sample-session input to both programs on standard input (each in its own empty folder) and compare the outputs: they must be identical. Then run each with the same invalid inputs (a bad date, a word, `-5`, `0`, `nan` and `inf` as the amount, `delete` with `99`, `0` and `abc`, an unknown command, an empty line) and compare again. The only allowed difference is the category check: list it.
3. **Compatibility.** Copy the `expenses.json` that 1.B wrote into the 2.B folder, run `expenses` and type `list`: the same expenses appear. Then write a broken `expenses.json` and check the message, and that the file is unchanged until the next save.
4. **Tests and types.** `pytest` passes (report the number of tests), and `mypy --strict src tests` reports no issues. Report the versions.
5. **Every step runs.** Rebuild the project step by step from the step solutions only, and after each step run what the step says to run (the command, the tests). Each step must work with only the files of that step and the earlier ones.
6. **Shown outputs.** Every terminal output shown in the lesson (uv, pytest, mypy, the program, `--verbose` logging) matches a real run, timings and paths aside.
7. **`npm run content:check`:** exactly **one warning** is expected ("Section has no lessons" for `03-mysql-basics`). Every other warning must be fixed.
8. **In the app.** Open the boss in the app (port 5288 or 5289, never 5173) and check that it shows the "Complete" button and no quiz, and that nothing scrolls sideways at 320px wide.

## Order of work

1. Build and test the finished project in the scratchpad first (checks 1–4).
2. Write the lesson around it, step by step (check 5).
3. Update `mapHeight`.
4. Run checks 6–8 and the guide's §8 checks that apply to a boss.

Don't commit. Finish with the report from the guide (§10), with a word count, the number of steps, the test count, and a section with the results of checks 1–5.
