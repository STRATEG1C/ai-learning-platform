# Section 1, batch 1: lessons 1.01–1.06

You are an experienced Python teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. It's the rulebook for every lesson: structure, style, quiz rules, files, verification and report.
2. Read `technical-spec.md` §3 (content model, Markdown extensions, quiz format) and §4.6 (quizzes complete lessons).
3. Read `course-outline.md`, Sections 1–2. They list every lesson of the course, so you know what comes before and after each lesson you write.

There are **no lessons** in `content/` right now. All earlier lessons were deleted on purpose. Write everything from scratch; don't look for old lesson text in git history.

## What to write

Section folder: `content/sections/01-python-basics/` (section `id` `python-basics`, number 1, biome `meadow`). The section folder, `section.json` and `en.md` already exist.

1. **Six lessons**, 1.01–1.06, from the plan below. Create a folder for each in `content/sections/01-python-basics/lessons/`.
2. **The section intro** `content/sections/01-python-basics/en.md`: rewrite it for the new Section 1 in `course-outline.md` (22 lessons, ending with the boss: a command-line to-do / expense tracker that saves its data to JSON). Keep the frontmatter fields.
3. **`section.json` `mapHeight`:** use the guide's formula for the lessons that exist after this batch (6 lessons, no boss yet): `220 + 5 × 150 + 160 = 1130` → **1200**.
4. **The e2e tests** in `frontend/e2e/` that point at old lessons (see "e2e tests" below).

## Lesson plan

Folder names: `<NN>-<short-name>`. The slugs are suggestions; choose better ones if you like, but they must be kebab-case and short.

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 1.01 | `01-installing-python` / `installing-python` | Installing Python | What Python is in 2–3 sentences. Opening a terminal (macOS Terminal, Windows Terminal / PowerShell, Linux) and running a command; there's no separate terminal lesson, so teach the minimum here. Checking for an existing Python (`python3 --version`, `py --version` on Windows). Installing the latest Python, **at least 3.13**: python.org installer (Windows: tick "Add python.exe to PATH"), Homebrew on macOS, the package manager on Linux; a short note on pyenv for managing several versions. The REPL: start it, `>>>`, try a few expressions, `exit()`. Installing VS Code and its Python extension. | venv (1.02), `.py` files (1.03), `print()` in depth (1.03; one `print("Hello")` in the REPL is fine) |
| 1.02 | `02-venv-and-pip` / `venv-and-pip` | Virtual environments & pip | Why each project gets its own environment (two projects needing different versions of one package). A project folder; `python3 -m venv .venv`; activating on macOS/Linux, Windows PowerShell and Windows cmd; how the prompt changes; checking which Python runs; `deactivate`. `pip install`, `pip list`, `pip show`, `pip uninstall`. Use a package the learner can try **without writing Python code**, for example one that installs a command (check it really works before you use it). `pip freeze > requirements.txt` and `pip install -r requirements.txt`. Don't copy or share `.venv`; recreate it from `requirements.txt`. Choosing the venv's interpreter in VS Code. | `import` (1.20), `pyproject.toml` and uv (2.14), git |
| 1.03 | `03-hello-world` / `hello-world` | Hello World: your first script | A project folder with an activated venv; creating `hello.py` in VS Code; running it with `python hello.py` and with VS Code's Run button. `print()`: text, numbers, several arguments, `sep` and `end`. Comments (`#`) and when to write them. Programs run top to bottom. Your first errors: a `SyntaxError` (missing quote or bracket) and a `NameError` (`Print`, a typo); how to read the last lines of a traceback and find the line number. | Variables (1.04), `input()` (1.07), debugging tools (2.16) |
| 1.04 | `04-variables-and-types` / `variables-and-types` | Variables & types | Assignment and what a variable name is (a label for a value). Naming rules and PEP 8 `snake_case`; reserved words. Reassignment. The core types: `int`, `float`, `str`, `bool` (`True` / `False`), `None`. `type()`. Dynamic typing in plain words. Using variables in `print()`. Multiple assignment `a, b = 1, 2` only if you explain it (unpacking is 1.13). | Type hints (2.11), operators in depth (1.05), comparisons (1.08) |
| 1.05 | `05-numbers` / `numbers` | Numbers | `int` and `float`; arithmetic `+ - * /`, `//`, `%`, `**`; precedence and parentheses; `/` always gives a float; float precision (`0.1 + 0.2`) and `round()`; `abs()`, `min()`, `max()`; augmented assignment (`+=`, `-=`, …); big integers and `_` in number literals; the `math` module (`math.sqrt`, `math.floor`, `math.ceil`, `math.pi`). `import math` appears here first: explain it in one or two sentences and say that 1.20 covers imports. | Converting user input (1.07), comparisons (1.08), `decimal` (one note at most) |
| 1.06 | `06-strings` / `strings` | Strings | Single, double and triple quotes; escape characters (`\n`, `\t`, `\\`, `\"`); `len()`; indexing (incl. negative) and slicing (incl. step); strings are immutable; concatenation and repetition (`+`, `*`); common methods (`upper`, `lower`, `title`, `strip`, `replace`, `find`, `count`, `startswith`, `endswith`); `in`; f-strings incl. expressions inside `{}`, format specs (`:.2f`, `:>10`, `:<10`, `:^10`, `:,`) and `{name=}`. | `split()` / `join()` (they use lists, 1.11), `input()` (1.07), regular expressions (2.13) |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### Commands and platforms (1.01–1.03)

These three lessons are mostly about the terminal, so be careful and consistent:
- Show macOS/Linux first, then Windows, each labelled. Where Windows PowerShell and cmd differ (activating a venv), show both.
- **`python3` vs `python`:** before a venv is active, use `python3` (macOS/Linux) and `py` (Windows). Inside an activated venv, `python` works everywhere, so from 1.03 on use `python`. Explain this once, in 1.02.
- Show what the learner should see after each important command (a short `text` block), so they can tell it worked.
- Say what to do when the most likely thing goes wrong: "command not found", the wrong Python version, PowerShell refusing to run the activate script.

### Running example

Where it fits naturally, use examples from one small world, a **travel journal** (places, trips, distances, notes), so the lessons feel connected. Don't force it: use the clearest example for each concept.

### XP

- 1.01–1.03: 30–40
- 1.04–1.06: 45–55

## e2e tests

All lessons were deleted, so these tests point at lessons that no longer exist. Update them to the new lessons (guide §9: keep what each test checks, change only the lesson-specific values):

- `learner-flow.spec.ts`: it reads `01-python-basics/lessons/03-strings/en.md`, clicks "1.03 Strings" in the list and expects +50 XP. Use the new **Strings** lesson (1.06) and its XP.
- `a11y.spec.ts`, `overflow.spec.ts`, `lesson-layout.spec.ts`: the lesson page `/en/python-basics/strings-and-f-strings` → the new Strings lesson's path. In `overflow.spec.ts`, the Ukrainian lesson page `/uk/python-basics/setup` → the new 1.01 slug (there's no `uk.md`; the page falls back to English, which is what the test covers).
- `helpers.ts`: `SOME_PROGRESS` seeds quiz results for `1.01` and `1.02` with `total: 3`. Use `total: 5` (the new quiz size) and keep one passed and one partial result.

## Exceptions to the guide for this batch

- **Shell blocks are verified too.** For 1.01–1.03, run every `bash` command you can on this machine, in a temporary directory outside the repository (create the venv, install the package, freeze, reinstall from `requirements.txt`, run `hello.py`), and check the output you show. Windows-only commands can't be run here: list them in the report and double-check them against the official docs (docs.python.org's venv page).
- **`npm run content:check`:** Sections 2 and 3 have no lessons yet, so exactly **two warnings** ("Section has no lessons" for `02-python-intermediate` and `03-mysql-basics`) are expected. Every other warning must be fixed.
- If the app misbehaves because Sections 2–3 have no lessons (empty map areas, broken list view), don't fix the app. Describe it in the report.

## Order of work

1. Write 1.01–1.03 and verify their commands and code blocks.
2. Write 1.04–1.06 and verify their code blocks.
3. Rewrite the section intro and update `mapHeight`.
4. Update the e2e tests.
5. Run the full verification (guide §8), all five steps.

Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included), so the owner can compare lesson lengths.
