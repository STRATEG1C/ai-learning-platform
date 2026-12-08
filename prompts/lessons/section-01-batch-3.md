# Section 1, batch 3: lessons 1.13–1.18

You are an experienced Python teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. It's the rulebook for every lesson: structure, style, quiz rules, files, verification and report.
2. Read `technical-spec.md` §3 (content model, Markdown extensions, quiz format) and §4.6 (quizzes complete lessons).
3. Read `course-outline.md`, Sections 1–2. They list every lesson of the course, so you know what comes before and after each lesson you write.
4. Read the twelve published lessons in `content/sections/01-python-basics/lessons/` (1.01–1.12). They are the **reference** for this batch: match their voice, depth, format and travel-journal examples. Your lessons may use everything they teach, and nothing from later lessons unless the plan below allows it.

## What to write

Section folder: `content/sections/01-python-basics/` (section `id` `python-basics`, number 1, biome `meadow`).

1. **Six lessons**, 1.13–1.18, from the plan below. Create a folder for each in `content/sections/01-python-basics/lessons/`.
2. **`section.json` `mapHeight`:** 18 lessons after this batch, no boss yet: `220 + 17 × 150 + 160 = 2930` → **3000**.
3. Don't change the section intro, the published lessons 1.01–1.12, or the e2e tests. If an e2e test fails because of your lessons, fix it following guide §9 and say so in the report.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 1.13 | `13-tuples-and-unpacking` / `tuples-and-unpacking` | Tuples & unpacking | Creating tuples, with and without parentheses; the one-item tuple `(5,)`; indexing, slicing, `len()`, `in`, `count`, `index`. Tuples are **immutable**: what that means, the `TypeError` when you try to change one, and when to choose a tuple over a list (fixed records such as a coordinate or a date). Converting with `tuple()` and `list()`. **Unpacking**: multiple assignment (seen in 1.04), swapping two variables, unpacking in a `for` loop (`for i, place in enumerate(...)` from 1.12, and over a list of tuples or `zip()`), starred unpacking (`first, *rest = ...`), and the `ValueError` when the counts don't match. | Returning several values from a function (1.17; one sentence pointing there is fine), dicts (1.14), named tuples (2.12) |
| 1.14 | `14-dictionaries` / `dictionaries` | Dictionaries | Key–value pairs; creating, reading with `[]`, the `KeyError` for a missing key; `.get()` with and without a default; adding, changing and removing (`del`, `.pop()`); `in` checks keys; `len()`. Which values can be keys (strings, numbers, tuples; not lists). Looping with `.keys()`, `.values()`, `.items()` (unpacking from 1.13). Counting with a dict (`counts[word] = counts.get(word, 0) + 1`). `.update()`. Nested data: a dict of dicts and a list of dicts, such as a journal of trips. Insertion order is kept. | Dict comprehensions (1.16), `defaultdict` / `Counter` (2.12), JSON (1.22; one sentence that this shape is what JSON looks like is fine) |
| 1.15 | `15-sets` / `sets` | Sets | A collection of **unique** items, no order, no indexing; creating sets, and why `{}` is an empty dict and `set()` an empty set; removing duplicates from a list with `set()` (and that the order is lost); `add`, `remove` vs `discard`, `in` (and why it is fast for big collections, in one or two plain sentences); set operations `|`, `&`, `-`, `^` and their method names (`union`, `intersection`, `difference`, `symmetric_difference`), with a travel example (countries two friends have visited); `issubset`. When to use a set and when a list. | Set comprehensions (1.16), `frozenset` |
| 1.16 | `16-comprehensions` / `comprehensions` | Comprehensions | A list comprehension as a short form of the "build a new list with `append`" loop from 1.12: show the loop and the comprehension side by side. Transforming items; filtering with `if`; a conditional expression (`x if c else y`, from 1.09) inside the expression part, and the difference from the filter `if`. Converting a list of numbers to strings for `join()` (promised in 1.11). Dict comprehensions (from two lists with `zip()`, or from `.items()`), set comprehensions. When **not** to use one: long logic, side effects such as `print()`; readability first. | Generator expressions (2.07), nested comprehensions (at most one short example, optional), functions (1.17) |
| 1.17 | `17-functions` / `functions` | Functions | Why functions (reuse, naming a step, shorter programs). `def`, the name, parameters, the body, calling. Parameters vs arguments. `return`: a value back to the caller; `return` vs `print()`; a function without `return` gives `None`; `return` ends the function early. Returning several values as a tuple and unpacking them (1.13). Default parameter values; keyword arguments and mixing them with positional ones. Docstrings (`"""..."""`) and `help()`. Functions calling other functions. Refactor a small earlier program (from 1.07–1.16) into functions. | Scope and `global` (1.18), `*args` / `**kwargs` (1.18), `lambda` (1.18), type hints (Section 2), mutable default arguments (1.18) |
| 1.18 | `18-scope-and-arguments` / `scope-and-arguments` | Scope & flexible arguments | **Scope**: local variables, global variables, reading a global inside a function, why assigning to it makes a new local; `global` and why to avoid it (pass values in, `return` them out). Mutable arguments: a function that changes a list it receives changes the caller's list (link to aliasing in 1.11). The mutable default argument trap (`def add(item, items=[])`) and the `None` fix. `*args` and `**kwargs`: collecting extra arguments into a tuple and a dict; unpacking a list or dict into a call with `*` and `**`. `lambda`: a small nameless function; its main use, `key=` in `sorted()`, `min()` and `max()` (left out of 1.11 for this lesson), e.g. sorting trips by distance. | Closures and decorators (2.08), `nonlocal`, functions as objects in depth (2.08), keyword-only and positional-only parameters |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### No functions before 1.17

Lessons 1.13–1.16 come before `def`. Their examples and exercises must not define functions. Built-in functions and methods (`len()`, `sorted()`, `.get()` and so on) are fine.

### Running example

Keep the **travel journal** (places, trips, distances, notes) where it fits, as in 1.01–1.12. Lessons 1.14–1.18 are a good place for a list of trip dicts that grows from lesson to lesson. Don't force it.

### Programs that use input()

The rules from batch 2 still apply. Show a run with `input()` in a `text` block introduced with **"Example run"**, say in the sentence before it what the user types, and give exercises with `input()` an expected output for a stated input. Most examples in this batch don't need `input()`; use it only where it helps.

### XP

- 1.13, 1.15: 45–55
- 1.14, 1.16: 50–60
- 1.17, 1.18: 55–65

## Length

Lessons 1.01–1.06 are about 2,000 words each. Batch 2 grew to 2,200–2,600 words. Aim for the length of 1.01–1.06. Cover every item in the plan, but explain each one once, with one good example, and don't repeat the same point in the Explanation, the Recap and the Common mistakes. This is a target, not a hard limit: a lesson with a lot of scope, such as 1.14 or 1.18, may be longer.

## Lessons learned from batches 1–2

Avoid these problems from earlier batches:
- **An exercise's expected output was wrong**, because the verification only checked the code examples, not the Try it solutions. See the extra checks below.
- **Too many exercises.** The guide allows **3–5**. Not 6.
- **Unexplained steps in examples**, such as `days - 1` without saying it means nights. If an example uses a step that isn't obvious, say why in a short comment or sentence.
- **Made-up output.** A `text` block must show exactly what the terminal shows. Don't use it for descriptions like "(no output)".
- **Comments that don't match the code** in solutions.
- **Lessons growing longer** with each batch. See "Length" above.

## Extra verification for this batch

In addition to guide §8:

1. **Try it solutions.** Run every `:::solution` block. For each exercise, compare the output with the expected output written in the exercise text, character by character. List each exercise as passed or failed in the report.
2. **Blocks with `input()`.** Feed the input values given in the "Example run" (or the exercise) on standard input. Compare the output with the example run after removing the typed text (when input comes from a pipe, the terminal doesn't echo it). No block may wait for input that isn't fed.
3. **Set output.** Sets have no order, and the order of a printed set can differ between runs. Don't show the printed contents of a set with more than one item as exact output. Print `sorted(...)` instead, or say the order may differ. Then run each such block twice to check.
4. **Error examples.** Every example that shows an error (`TypeError`, `KeyError`, `ValueError`, `UnboundLocalError` and others) must be run, and the error line in the lesson must match the real last line of the traceback.
5. **`npm run content:check`:** exactly **two warnings** are expected ("Section has no lessons" for `02-python-intermediate` and `03-mysql-basics`). Every other warning must be fixed.

## Order of work

1. Write 1.13–1.15 and verify them.
2. Write 1.16–1.18 and verify them.
3. Update `mapHeight`.
4. Run the full verification (guide §8, all five steps, and the extra checks above).

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column (the number of Try it exercises).
