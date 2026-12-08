# Section 1, batch 2: lessons 1.07–1.12

You are an experienced Python teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. It's the rulebook for every lesson: structure, style, quiz rules, files, verification and report.
2. Read `technical-spec.md` §3 (content model, Markdown extensions, quiz format) and §4.6 (quizzes complete lessons).
3. Read `course-outline.md`, Sections 1–2. They list every lesson of the course, so you know what comes before and after each lesson you write.
4. Read the six published lessons in `content/sections/01-python-basics/lessons/` (1.01–1.06). They are the **reference** for this batch: match their voice, depth, format and travel-journal examples. Your lessons may use everything they teach, and nothing from later lessons unless the plan below allows it.

## What to write

Section folder: `content/sections/01-python-basics/` (section `id` `python-basics`, number 1, biome `meadow`).

1. **Six lessons**, 1.07–1.12, from the plan below. Create a folder for each in `content/sections/01-python-basics/lessons/`.
2. **`section.json` `mapHeight`:** 12 lessons after this batch, no boss yet: `220 + 11 × 150 + 160 = 2030` → **2100**.
3. Don't change the section intro, the published lessons 1.01–1.06, or the e2e tests. If an e2e test fails because of your lessons, fix it following guide §9 and say so in the report.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 1.07 | `07-input-and-conversion` / `input-and-conversion` | Input & type conversion | `input()` with a prompt text; it **always returns a string**, and why that matters (`"5" + "3"`). Converting with `int()`, `float()` and `str()`; converting a float to an int cuts off the fraction. Cleaning input with `strip()` before converting. Failed conversions: `int("abc")`, `int("3.5")`, `int("")` and the `ValueError` they raise; reading that error. A small program that asks for values and calculates with them. | Handling errors with `try` (1.19; one sentence pointing there is fine), checking input with `if` (1.09), `bool()` conversion (1.08) |
| 1.08 | `08-booleans-and-comparisons` / `booleans-and-comparisons` | Booleans & comparisons | `True` / `False` as results of questions. Comparison operators `==`, `!=`, `<`, `>`, `<=`, `>=`; `=` vs `==`. Comparing numbers, strings (alphabetical order, case matters), int with float. Chained comparisons (`0 < x < 10`). `and`, `or`, `not`, with small truth tables; precedence (`not`, then `and`, then `or`) and parentheses for clarity. Truthy and falsy values: `bool()` of `0`, `0.0`, `""`, `None` and non-empty values. Comparing with `None` using `is None`. | `if` (1.09): show results with `print()`, not with conditions. Lists in examples (1.11) |
| 1.09 | `09-conditionals` / `conditionals` | Conditionals | `if`, `else`, `elif`; indentation as structure (4 spaces, the colon, what a block is); only the first true branch runs; ordering `elif` conditions; combining conditions with `and` / `or`; truthiness in conditions (`if name:`); nested `if` and when to flatten it; the conditional expression (`x if condition else y`). A realistic example that checks user input. | `match` (2.10), loops (1.10), `try` (1.19) |
| 1.10 | `10-while-loops` / `while-loops` | While loops | Repeating while a condition is true; a counter loop; the three parts of a working loop (start value, condition, change). Infinite loops: why they happen, stopping a program with `Ctrl + C`. `while True` with `break`; `continue`. A loop that asks for input until the user types `quit`. Input validation with a loop (ask again until the value is valid, using `.isdigit()`). | `for` loops (1.12), lists (1.11), `while … else` |
| 1.11 | `11-lists` / `lists` | Lists | Creating lists, mixed types, the empty list; `len()`, indexing and slicing (link back to strings, 1.06); `in`. Lists are **mutable**: changing an item; `append`, `insert`, `extend`, `remove`, `pop`, `del`; `index`, `count`; `sort()` vs `sorted()` (and `reverse=True`), `reverse()`; `min`, `max`, `sum`. `split()` and `join()` (left out of 1.06 for this lesson). Two names, one list (aliasing) and copying with `.copy()` or `[:]`. Nested lists shown once (a list of trips, each a list). | Loops over lists (1.12), comprehensions (1.16), tuples (1.13), `key=` in sorting |
| 1.12 | `12-for-loops` / `for-loops` | For loops | `for` over a list and over a string; the loop variable; `range()` with one, two and three arguments; accumulating a total; building a new list with `append`; `enumerate()` (incl. `start=1`); `zip()` over two lists; `break` and `continue` in `for`; a short nested loop; when to use `for` and when `while`. | Dicts and `.items()` (1.14), comprehensions (1.16), tuple unpacking in depth (1.13; `for i, item in enumerate(...)` is fine with one sentence) |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### Programs that use input()

Lessons 1.07, 1.09 and 1.10 use `input()`. A reader can't see what was typed in a plain output block, so:
- Show such a run in a `text` block introduced with **"Example run:"**, exactly as it looks in the terminal: the prompt, the text the user typed, then the output.
- Say in the sentence before the block what the user types, for example: "Example run (the user types `Lisbon`):".
- Exercises with `input()` give the expected output **for a stated input**.

### Running example

Keep the **travel journal** (places, trips, distances, notes) where it fits, as in 1.01–1.06. Don't force it.

### XP

- 1.07–1.10: 45–55
- 1.11–1.12: 50–60

## Lessons learned from batch 1

Batch 1 had these problems. Avoid them:
- **An exercise's expected output was wrong**, because the verification only checked the code examples, not the Try it solutions. See the extra checks below.
- **Too many exercises.** The guide allows **3–5**. Not 6.
- **Unexplained steps in examples**, such as `days - 1` without saying it means nights. If an example uses a step that isn't obvious, say why in a short comment or sentence.
- **Made-up output.** A `text` block must show exactly what the terminal shows. Don't use it for descriptions like "(no output)".
- **Comments that don't match the code** in solutions.

## Extra verification for this batch

In addition to guide §8:

1. **Try it solutions.** Run every `:::solution` block. For each exercise, compare the output with the expected output written in the exercise text, character by character. List each exercise as passed or failed in the report.
2. **Blocks with `input()`.** Feed the input values given in the "Example run" (or the exercise) on standard input. Compare the output with the example run after removing the typed text (when input comes from a pipe, the terminal doesn't echo it). No block may wait for input that isn't fed.
3. **Loops.** Every loop example must stop. Run each block with a timeout. A block that shows an infinite loop on purpose must not be run: list it in the report as skipped, with the reason.
4. **`npm run content:check`:** exactly **two warnings** are expected ("Section has no lessons" for `02-python-intermediate` and `03-mysql-basics`). Every other warning must be fixed.

## Order of work

1. Write 1.07–1.09 and verify them.
2. Write 1.10–1.12 and verify them.
3. Update `mapHeight`.
4. Run the full verification (guide §8, all five steps, and the extra checks above).

Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column (the number of Try it exercises).
