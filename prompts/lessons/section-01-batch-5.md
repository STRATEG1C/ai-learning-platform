# Section 1, batch 5: lessons 1.21–1.24 (built-in modules)

You are an experienced Python teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. It's the rulebook for every lesson: structure, style, quiz rules, files, verification and report.
2. Read `technical-spec.md` §3 (content model, Markdown extensions, quiz format) and §4.6 (quizzes complete lessons).
3. Read `course-outline.md`, Sections 1–2. They list every lesson of the course, so you know what comes before and after each lesson you write. This batch is the "Built-in modules" group.
4. Read the published lessons in `content/sections/01-python-basics/lessons/`. They are the **reference** for this batch: match their voice, depth, format and travel-journal examples. Read **1.20 Modules & imports** closely: it already has a short tour of `random` and `datetime`, and your lessons start where that tour stops.

## Renumbering (already done)

Before this batch, the owner moved two published lessons to make room:
- `21-files` → `25-files` (id `1.25`, order 25)
- `22-json-and-csv` → `26-json-and-csv` (id `1.26`, order 26)

Their slugs didn't change. References to them in other lessons were updated. Don't change these folders.

## What to write

Section folder: `content/sections/01-python-basics/` (section `id` `python-basics`, number 1, biome `meadow`).

1. **Four lessons**, 1.21–1.24, from the plan below, in the free folders `21-` to `24-`.
2. **`section.json` `mapHeight`:** 27 nodes after this batch, including the boss: `220 + 26 × 150 + 160 = 4280` → **4300**.
3. **Section intro** (`content/sections/01-python-basics/en.md`): the second paragraph lists the topics of the section. Add the built-in modules (math and statistics, random numbers, dates and times, command-line tools) after "modules and imports". Don't change anything else in the intro.
4. Don't change the other lessons or the e2e tests. If an e2e test fails because of your lessons, fix it following guide §9 and say so in the report.

## Lesson plan

Each lesson may use everything from 1.01–1.20 and earlier lessons of this batch. **Files (1.25) and JSON & CSV (1.26) come later:** no reading or writing files, no `pathlib`, no `json`.

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 1.21 | `21-math-and-statistics` / `math-and-statistics` | Math & statistics | Recap `math` from 1.05 in one sentence. More of `math`: `isclose` (and why `==` fails for floats, linking to 1.05), `gcd`, `prod`, `log` / `log10`, `inf`, `trunc`. `statistics`: `mean`, `median`, `mode`, `stdev`, and `StatisticsError` for empty data (1.19). Exact numbers: `decimal.Decimal` created **from strings** (and why not from floats), arithmetic, `quantize` for two decimal places, money as the example; `fractions.Fraction` briefly. When to use `float`, `Decimal` or `Fraction`. A realistic example: statistics of trip costs. | Trigonometry (one sentence that it exists is fine), `numpy` / `pandas`, `cmath` |
| 1.22 | `22-random` / `random` | Random | Recap in one or two sentences what 1.20 showed (`randint`, `choice`, `shuffle`, `seed`). Then: `random()` and `uniform()`; `randrange()`; `choices()` with `k` and `weights`, vs `sample()` (with and without repeats); `shuffle()` changes the list and returns `None`, vs `sample(items, len(items))`; seeds for repeatable results and tests; `random` is not for passwords: `secrets` in two or three sentences (`token_hex`, `choice`). A small game: dice rolls or a travel-destination quiz, with a `while` loop and `input()`. | Probability theory, `numpy.random`, cryptography beyond `secrets` |
| 1.23 | `23-dates-and-times` / `dates-and-times` | Dates & times | Recap in one or two sentences what 1.20 showed (`date`, `today()`, `timedelta`, `fromisoformat`, `strftime`). Then: `datetime` (date and time together), `time`, `datetime.now()`; the parts (`.year`, `.hour`, `.weekday()`); arithmetic with `timedelta` (hours, minutes) and `.total_seconds()`; comparing and sorting dates (with `key=`, 1.18); parsing with `strptime` and formatting with `strftime` (a short table of the common codes); ISO format as the safe way to store dates as text. Time zones: naive vs aware, `zoneinfo.ZoneInfo`, converting a flight time between cities (with a note that Windows needs `pip install tzdata`). The `time` module: `time.sleep()` and measuring how long something takes with `time.perf_counter()`. | `dateutil` / `arrow` / `pendulum`, calendars (`calendar`), locales, storing dates in JSON (1.26 does that) |
| 1.24 | `24-command-line-tools` / `command-line-tools` | Command-line tools | What command-line arguments are (link to the commands from 1.02). `sys.argv` (a list of strings; the script name first) and checking how many arguments came. `sys.exit()` with a message and with exit codes (0 = success); checking the code with `echo $?` (Windows: `echo %errorlevel%` in cmd, `$LASTEXITCODE` in PowerShell). Environment variables with `os.environ.get()` and a default. `argparse`: positional arguments, options (`--nights`), `type=int`, defaults, `action="store_true"`, `choices`, the generated `--help`, and the error it prints for bad input. A small CLI tool for the travel journal, such as a trip cost calculator, using functions and `if __name__ == "__main__":` (1.20). | Files (1.25), subcommands, `click` / `typer`, `subprocess`, `os` beyond `environ`, `getcwd` |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### Running example

Keep the **travel journal** (places, trips, distances, costs, flights) where it fits, as in the earlier lessons. Don't force it.

### Programs that use input() or command-line arguments

- **`input()`:** the rules from earlier batches apply. Show a run in a `text` block introduced with **"Example run"**, say in the sentence before it what the user types, and give exercises with `input()` an expected output for a stated input.
- **Command-line arguments (1.24):** show the command in a `bash` block (`python3 trip_cost.py Lisbon --nights 3`, with the file name given in a `# file:` comment in the code block before), then the output in a `text` block introduced with "Output:". Exercises give the exact command and the expected output.

### Output that changes between runs

- **`random`:** don't show exact output unless the example calls `random.seed()` first. Otherwise say "for example" and show one possible output. Seeded results are the same on every run of the same Python version; you may say so.
- **`now()`, `today()`, `perf_counter()`, `sleep()`:** don't show exact output. Say what it shows and give one example. Use fixed dates and times (`datetime(2026, 5, 1, 14, 30)`) for everything you calculate with.
- **Environment variables:** an example that reads `os.environ` must say what is printed when the variable is set and when it isn't, and the verification checks both.

### XP

- 1.21, 1.23: 55–65
- 1.22: 50–60
- 1.24: 55–65

## Length

Aim for about 2,000–2,300 words per lesson. Batch 4 went over (2,460–2,960). Cover every item in the plan, but explain each one once, with one good example, and don't repeat the same point in the Explanation, the Recap and the Common mistakes. Don't re-teach what 1.05 and 1.20 already explained: link back in one sentence and go on.

## Lessons learned from batches 1–4

Avoid these problems from earlier batches:
- **An exercise's expected output was wrong**, because the verification only checked the code examples, not the Try it solutions. See the extra checks below.
- **Too many exercises.** The guide allows **3–5**. Not 6.
- **Unexplained steps in examples.** If an example uses a step that isn't obvious, say why in a short comment or sentence.
- **Made-up output.** A `text` block must show exactly what the terminal shows. Don't use it for descriptions like "(no output)".
- **Comments that don't match the code** in solutions.
- **Error messages that differ between Python versions.** You run Python 3.14. When an error message is new in recent versions, add a short note on what older versions show.
- **The same error shown twice**, once in the Explanation and again in Common mistakes. Show it in one place.
- **Lessons growing longer** than the target. See "Length" above.

## Extra verification for this batch

In addition to guide §8:

1. **Try it solutions.** Run every `:::solution` block. For each exercise, compare the output with the expected output written in the exercise text, character by character. List each exercise as passed or failed in the report.
2. **Blocks with `input()`.** Feed the input values given in the "Example run" (or the exercise) on standard input. Compare the output with the example run after removing the typed text (when input comes from a pipe, the terminal doesn't echo it). No block may wait for input that isn't fed.
3. **Command-line examples (1.24).** Save each script under the file name the lesson gives it, run every command shown in the lesson (including `--help` and the bad-input cases) with the same arguments, and compare the output and the exit code with the lesson. `argparse` prints the program name from the file name, so the names must match. Note that `--help` output wording can differ between Python versions; say so in the lesson if you show it.
4. **Environment variables.** Run each `os.environ` example with the variable set and unset.
5. **Time zones.** Check every converted time against a second source (for example, convert back, or compute the UTC offset by hand for that date) and mention daylight saving time where the example crosses it.
6. **Output that changes between runs.** Run every block with `random`, `now()`, `today()` or `perf_counter()` twice and check that the lesson doesn't claim an exact output where the two runs differ.
7. **Error examples.** Run every example that shows an error. The error line in the lesson must match the real last line of the traceback.
8. **Decimal and float output.** Check every printed `Decimal`, `Fraction` and float exactly as Python prints it (`Decimal('0.30')`, not `0.30`, when you print the object with `repr`).
9. **`npm run content:check`:** exactly **two warnings** are expected ("Section has no lessons" for `02-python-intermediate` and `03-mysql-basics`). Every other warning must be fixed.

## Order of work

1. Write 1.21–1.22 and verify them.
2. Write 1.23–1.24 and verify them.
3. Update `mapHeight` and the intro sentence.
4. Run the full verification (guide §8, all five steps, and the extra checks above).

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column (the number of Try it exercises).
