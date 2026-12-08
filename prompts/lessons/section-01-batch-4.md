# Section 1, batch 4: lessons 1.19–1.22 and the boss level 1.B

You are an experienced Python teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. It's the rulebook for every lesson: structure, style, quiz rules, boss levels (§5, "Boss levels"), files, verification and report.
2. Read `technical-spec.md` §3 (content model, Markdown extensions, quiz format) and §4.6 (quizzes complete lessons; boss levels have a "Complete" button and no quiz).
3. Read `course-outline.md`, Sections 1–2. They list every lesson of the course, so you know what comes before and after each lesson you write. Note that boss 2.B will refactor this section's boss with OOP, tests and type hints.
4. Read the eighteen published lessons in `content/sections/01-python-basics/lessons/` (1.01–1.18). They are the **reference** for this batch: match their voice, depth, format and travel-journal examples. Your lessons may use everything they teach, and nothing from later lessons unless the plan below allows it.

## What to write

Section folder: `content/sections/01-python-basics/` (section `id` `python-basics`, number 1, biome `meadow`).

1. **Four lessons**, 1.19–1.22, and **the boss level 1.B**, from the plan below. Create a folder for each in `content/sections/01-python-basics/lessons/`.
2. **`section.json` `mapHeight`:** 23 nodes after this batch, including the boss: `220 + 22 × 150 + 160 = 3680` → **3700**.
3. **Section intro** (`content/sections/01-python-basics/en.md`): its last paragraph calls the boss "a command-line to-do and expense tracker". Change only that sentence so it matches the boss below (a travel expense tracker that saves to JSON). Don't change anything else in the intro.
4. Don't change the published lessons 1.01–1.18 or the e2e tests. If an e2e test fails because of your lessons, fix it following guide §9 and say so in the report.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 1.19 | `19-errors-and-exceptions` / `errors-and-exceptions` | Errors & exceptions | Syntax errors vs exceptions. Reading a full traceback, bottom line first, including one that goes through two functions (1.17). `try` / `except` with a specific type; several `except` clauses; `except ... as e` and printing the message. `else` and `finally`, and when each runs. The common types and what causes them: `ValueError`, `TypeError`, `KeyError`, `IndexError`, `ZeroDivisionError`, `NameError`, `FileNotFoundError` (one sentence, files come in 1.21). Why a bare `except:` or `except Exception` everywhere hides bugs; keep the `try` block small. `raise` with a message, inside a function that checks its argument. **The input loop promised in 1.07:** ask for a number again until `int()` works (combine with `while True`, 1.10). Asking before doing (`if`) vs trying and catching (`try`), briefly. | Custom exception classes (2.06), `with` and context managers in depth (2.09), logging (2.16), exception chaining (`raise ... from`), `assert` |
| 1.20 | `20-modules-and-imports` / `modules-and-imports` | Modules & imports | What a module is: any `.py` file. `import math` revisited (1.05 promised this lesson explains imports properly); `from ... import ...`; `import ... as ...`; why `from x import *` is a bad idea. Writing your own module: two files in one folder (`helpers.py` and `main.py`), importing a function from it. `if __name__ == "__main__":` — what `__name__` is when a file runs vs is imported, and why scripts use this line. A short standard library tour: `random` (`randint`, `choice`, `shuffle`, and `random.seed()` for repeatable results), `datetime` (`date`, `date.today()`, `timedelta`, subtracting dates, `isoformat()`, `strftime()` with two or three codes such as `%d.%m.%Y`). The difference between the standard library and packages installed with pip (1.02), in one or two sentences. | Packages, `__init__.py`, project layout (2.14), `sys.path` details, time zones, `time`, `os` |
| 1.21 | `21-files` / `files` | Files | `open()` with `with` (the file is closed for you; the "why" in one or two sentences, the details come in 2.09); modes `"r"`, `"w"`, `"a"`, and that `"w"` empties the file; always `encoding="utf-8"`. Writing lines and `\n`; reading with `.read()`, reading line by line in a `for` loop, `.strip()` for the newline, `.readlines()`. Relative paths and the **current working directory** (the folder the terminal is in, not the folder of the script): the most common beginner problem. `pathlib.Path`: joining with `/`, `.exists()`, `.name`, `.stem`, `.suffix`, `.read_text()` / `.write_text()`, `.mkdir(exist_ok=True)`, `Path(__file__).parent` to find files next to the script. Handling `FileNotFoundError` with `try` (1.19). A realistic example: a travel notes file the program appends to and reads back. | Binary files, `os` / `shutil`, `glob` patterns beyond one example, CSV and JSON (1.22), how `with` works inside (2.09) |
| 1.22 | `22-json-and-csv` / `json-and-csv` | JSON & CSV | What JSON is and why programs use it to save data (1.14 said a list of dicts looks like JSON). Python ↔ JSON types: dict ↔ object, list ↔ array, `True` ↔ `true`, `None` ↔ `null`; tuples become lists, keys become strings. `json.dump` / `json.load` with a file; `json.dumps` / `json.loads` with strings; `indent=2` and `ensure_ascii=False`. A save / load round trip of the trip journal. Handling a missing file (start with an empty list) and broken JSON (`json.JSONDecodeError`). CSV: what it is; `csv.writer` / `csv.reader` with `newline=""`; `csv.DictWriter` / `csv.DictReader`; every value read from CSV is a string, so convert numbers. When to use JSON and when CSV. | Calling web APIs (2.18), `pandas`, dataclasses (2.05), type hints (Section 2) |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

## Boss level 1.B

| ID | Folder / slug | Title |
|---|---|---|
| 1.B | `99-expense-tracker` / `expense-tracker` | Boss: Travel expense tracker |

`meta.json`: `"id": "1.B"`, `"order": 99`, `"type": "boss"`, `"xp"` 200–250, a realistic `durationMin` (90–150), `"status": "draft"`. Follow guide §5 "Boss levels": same headings without the quiz, the Explanation describes the program with a sample terminal session and a requirements checklist, Try it is the build in **4–7 steps**, each with a hint and its own `:::solution`, and it ends with "Stretch goals" (2–3, no solutions).

### The program

A command-line tracker for travel expenses. The learner builds it in a new project folder with its own virtual environment (1.02), and it saves its data in `expenses.json` next to the script.

- **Two files:** `storage.py` (loading and saving the expenses) and `tracker.py` (the menu and the commands). `tracker.py` imports from `storage.py` and starts with `if __name__ == "__main__":`. All code is in functions; no global variables except constants such as the file path.
- **Data:** a list of dicts, each with `date` (an ISO string such as `"2026-05-01"`), `category` (for example `food`, `transport`, `stay`), `amount` (a float) and `note`.
- **Commands** in a `while True` loop: `add`, `list`, `total`, `summary` (total per category), `delete` (by the number shown in `list`), `export` (writes `expenses.csv`), `quit`. An unknown command prints a short help line.
- **Robust input:** the amount is asked again until it is a positive number (`try` / `except ValueError`); the date is asked again until `date.fromisoformat()` accepts it; `delete` checks the number. A missing `expenses.json` means an empty list; a broken one prints a clear message and starts with an empty list without overwriting the file until the next save.
- **Saving:** after every change (`add`, `delete`), so nothing is lost when the user presses `Ctrl + C`.
- **Output:** amounts with two decimals (f-strings, 1.06); `list` numbered from 1 (`enumerate`, 1.12); `summary` sorted by category (`sorted`, or `key=` from 1.18).
- Keep it within Section 1: no classes, no type hints, no packages from pip. Boss 2.B refactors this program later, so clear functions with one job each matter more than features.

Use the date the user types; don't default to today's date, so every run in the lesson gives the same output.

The steps should build the program in order, each ending with something the learner can run: for example (1) project folder, venv and the storage functions, (2) the menu loop with `list` and `quit`, (3) `add` with validated input, (4) `total` and `summary`, (5) `delete`, (6) `export` to CSV. Each step's `:::solution` shows the new or changed functions and says clearly in which file they go. The **last** step's solution, or a final "Complete program" block after the steps, shows both files in full.

## Running example

Keep the **travel journal** (places, trips, distances, notes) where it fits, as in 1.01–1.18. 1.21 and 1.22 are a good place to save the journal to a file. Don't force it.

## Programs that use input()

The rules from batch 2 still apply. Show a run with `input()` in a `text` block introduced with **"Example run"**, say in the sentence before it what the user types, and give exercises with `input()` an expected output for a stated input. The boss's sample terminal session follows the same rule.

## Output that changes between runs

- **`random`:** don't show exact output for random results unless the example calls `random.seed()` first. Otherwise say "for example" and show one possible output.
- **`date.today()` and `datetime.now()`:** don't show exact output. Say it shows today's date and give one example. Use fixed dates (`date(2026, 5, 1)`) for everything you calculate with.
- **Files and folders:** output that depends on the learner's own paths (such as `Path.cwd()`) is an example, like the paths in 1.02.

## XP

- 1.19, 1.20, 1.22: 55–65
- 1.21: 50–60
- 1.B: 200–250

## Length

Aim for about 2,000–2,300 words per lesson, as in batch 3. Cover every item in the plan, but explain each one once, with one good example, and don't repeat the same point in the Explanation, the Recap and the Common mistakes. The boss level is longer because of its code; that's fine, but keep its prose short.

## Lessons learned from batches 1–3

Avoid these problems from earlier batches:
- **An exercise's expected output was wrong**, because the verification only checked the code examples, not the Try it solutions. See the extra checks below.
- **Too many exercises.** The guide allows **3–5**. Not 6.
- **Unexplained steps in examples.** If an example uses a step that isn't obvious, say why in a short comment or sentence.
- **Made-up output.** A `text` block must show exactly what the terminal shows. Don't use it for descriptions like "(no output)".
- **Comments that don't match the code** in solutions.
- **Error messages that differ between Python versions.** You run Python 3.14. When an error message is new in recent versions, add a short note on what older versions show, as 1.13 and 1.14 do.
- **The same error shown twice**, once in the Explanation and again in Common mistakes. Show it in one place.

## Extra verification for this batch

In addition to guide §8:

1. **Try it solutions.** Run every `:::solution` block. For each exercise, compare the output with the expected output written in the exercise text, character by character. List each exercise as passed or failed in the report.
2. **Blocks with `input()`.** Feed the input values given in the "Example run" (or the exercise) on standard input. Compare the output with the example run after removing the typed text (when input comes from a pipe, the terminal doesn't echo it). No block may wait for input that isn't fed.
3. **Files.** Run the blocks of 1.21 and 1.22 in a fresh temporary folder per lesson, **in order**, so that a block can read a file an earlier block wrote. A block that reads a file nobody created in the lesson must show that file's content before it (a `text` block that names the file). After each lesson, check that the files the lesson describes really exist with that content.
4. **Multi-file examples** (1.20 and the boss). Write each file to a temporary folder under the name the lesson gives it, and run the entry file from that folder.
5. **The boss program.** Assemble the final `storage.py` and `tracker.py` from the lesson, exactly as shown. In an empty folder:
   - Run the sample terminal session with its inputs piped in, and compare the output with the session in the lesson.
   - Run the program a second time and check that `list` shows the data saved by the first run.
   - Check `expenses.json` (valid JSON, the expected entries) and `expenses.csv` after `export`.
   - Feed invalid input (a word as the amount, `-5`, a bad date, `delete 99`, an unknown command) and check that the program asks again or prints its message, and never crashes.
   - Replace `expenses.json` with broken text and check that the program starts with the message from the lesson.
   - Also run each step's solution on its own, together with the earlier steps, to check that the program runs after every step.
6. **Output that changes between runs.** Run every block with `random` or `today()` twice and check that the lesson doesn't claim an exact output where the two runs differ.
7. **Error examples.** Run every example that shows an error. The error line in the lesson must match the real last line of the traceback. Where the lesson shows a full traceback, file names and line numbers must match what a learner sees when they save the file under the name the lesson uses.
8. **`npm run content:check`:** exactly **two warnings** are expected ("Section has no lessons" for `02-python-intermediate` and `03-mysql-basics`). Every other warning must be fixed. Check that it accepts the boss without a quiz.

## Order of work

1. Write 1.19–1.20 and verify them.
2. Write 1.21–1.22 and verify them.
3. Write the boss 1.B and verify it (extra check 5).
4. Update `mapHeight` and the intro sentence.
5. Run the full verification (guide §8, all five steps, and the extra checks above).
6. Open the boss level in the app and check that it shows the "Complete" button and no quiz.

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column (the number of Try it exercises, or steps for the boss). Add a section with the results of the boss checks from extra check 5.
