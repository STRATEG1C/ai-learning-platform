# Section 2, batch 2: lessons 2.07–2.10 (language deep dive, part 1)

You are an experienced Python teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. It's the rulebook for every lesson: structure, style, quiz rules, files, verification and report.
2. Read `technical-spec.md` §3 (content model, Markdown extensions, quiz format) and §4.6 (quizzes complete lessons).
3. Read `course-outline.md`, Sections 1–2. They list every lesson of the course, so you know what comes before and after each lesson you write.
4. Read the published Section 2 lessons in `content/sections/02-python-intermediate/lessons/` (2.01–2.06). They are the **reference** for this batch: match their voice, depth, format and travel-journal examples. Also skim Section 1, especially 1.16 (comprehensions), 1.18 (scope, `*args` / `**kwargs`, `lambda`), 1.23 (`time.perf_counter`) and 1.25 (files and `with open`). Your lessons may use everything Sections 1 and 2.01–2.06 teach, and nothing from later lessons unless the plan below allows it.

## Who the learner is now

The learner has finished Section 1 and the object-oriented group of Section 2: classes, inheritance, properties, dunder methods, dataclasses, enums and custom exceptions. These four lessons explain how Python works under the surface: things the learner has used since Section 1 (`for`, `with`, `@property`, `@dataclass`) get explained, and new tools build on them. Explain every new term the first time it appears.

## What to write

Section folder: `content/sections/02-python-intermediate/` (section `id` `python-intermediate`, number 2, biome `forest`).

1. **Four lessons**, 2.07–2.10, from the plan below. Create a folder for each in `content/sections/02-python-intermediate/lessons/`.
2. **`section.json` `mapHeight`:** 10 lessons after this batch, no boss yet: `220 + 9 × 150 + 160 = 1730` → **1800**.
3. Don't change the section intro, the published lessons or the e2e tests, except as guide §9 allows.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 2.07 | `07-iterators-and-generators` / `iterators-and-generators` | Iterators & generators | Iterable vs iterator; `iter()` and `next()`; `StopIteration`; what a `for` loop really does (rewrite one with `while` and `next()`). An iterator is used up after one pass (and why a list isn't). Making your own class iterable: `__iter__` returning a generator is the easy way; one short example of a full iterator class with `__iter__` and `__next__`. Generator functions with `yield`: the function pauses and resumes, step by step. **Lazy evaluation**: `range()`, reading a big file line by line (1.25), and a generator that yields only what's needed; memory compared with a list. **Generator expressions** (Section 1 left them out): `sum(x for x in ...)` vs a list comprehension, and when to use which. An infinite generator with a stop condition. `yield from` in two or three sentences. A realistic example: a generator that reads trips from a text file and yields only the valid ones. | `send()` / `throw()`, `itertools` (2.12; one sentence is fine), async generators (2.17), `__getitem__`-based iteration |
| 2.08 | `08-closures-and-decorators` / `closures-and-decorators` | Closures & decorators | Functions are objects: assign them, put them in a list or dict, pass them (as with `key=` in 1.18), return them. Inner functions. **Closures**: an inner function remembers variables of the outer one; a counter or a price calculator with a tax rate. `nonlocal` (left out in 1.18) to change such a variable. **Decorators**: a function that takes a function and returns a new one; write one by hand first (`timed = timer(plan_trip)`), then show `@timer` as a shorter way to write the same thing. A wrapper with `*args` / `**kwargs` (1.18) that passes the return value on. `functools.wraps` and what breaks without it (`__name__`, the docstring, `help()`). A decorator with arguments (`@repeat(3)` or `@retry(times=3)`): the three levels, step by step. Realistic uses: timing with `time.perf_counter()` (1.23), printing calls, checking arguments. Finally, how this explains `@property`, `@classmethod`, `@staticmethod` and `@dataclass` from 2.03 and 2.05 (they are decorators Python gives you). Stacking two decorators and their order. | `functools.cache` / `lru_cache` (2.12; one sentence is fine), class-based decorators, decorating classes yourself, `ParamSpec` and typing decorators (2.11) |
| 2.09 | `09-context-managers` / `context-managers` | Context managers | What `with open(...)` (1.25) guarantees, and the problem it solves: set-up and clean-up that must happen even when an error occurs; the same code with `try` / `finally` for comparison. The protocol: a class with `__enter__` and `__exit__`; what `as` receives (the return value of `__enter__`); the three arguments of `__exit__`; returning `True` swallows the exception, and why you almost never want that. `contextlib.contextmanager`: a generator (2.07) with one `yield`, and `try` / `finally` around the `yield` so the clean-up runs after an error. `contextlib.suppress`. Several managers in one `with` statement (with parentheses over several lines). Realistic examples: a timer, temporarily changing a setting and restoring it, and a journal "transaction" that restores the old list of trips if an error happens inside the block. | `async with` (2.17), `ExitStack` (one sentence is fine), `closing`, `redirect_stdout` |
| 2.10 | `10-pattern-matching` / `pattern-matching` | Pattern matching | `match` / `case` as a better fit than a long `if` / `elif` chain for some problems (and when `if` is still better). Literal patterns; `_` as the wildcard; `\|` (or-patterns); capture patterns (a bare name **captures**, it doesn't compare); guards with `if`. **Sequence patterns**: commands split into words (`["add", city, nights]`, `["delete", number]`, `["quit"]`, `[command, *rest]`). **Mapping patterns**: dicts like the JSON data from 1.26, with only the keys you name having to be there. **Class patterns**: dataclasses (2.05) with keyword and positional patterns (dataclasses set `__match_args__` for you), and built-in types like `int()` and `str()`. **Enums** (2.05) in patterns, and the trap: a dotted name (`Category.FOOD`) compares, a bare name captures. `as` to name a matched part. A realistic example: the command loop of the Section 1 expense tracker, rewritten with `match`. | Nothing big; don't go into every pattern form (value patterns with complex expressions, nested class patterns beyond one example) |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### Syntax allowed in this batch

- **Type hints:** still none in function or method signatures (they come in 2.11). Dataclass field annotations are fine.
- **Generator expressions:** from 2.07 on.
- **Your own decorators:** from 2.08 on. Before that, only the built-in ones from 2.03 and 2.05.
- **`with`** beyond `open()`: from 2.09 on.
- **`match`:** only in 2.10.

### Running example

Keep the **travel journal** (trips, places, distances, costs, expenses) as in Sections 1 and 2. Each lesson must still work on its own: define every class or function an example needs in that example.

### Programs that use input() or files

- **`input()`:** show a run in a `text` block introduced with **"Example run"**, say in the sentence before it what the user types, and give exercises with `input()` an expected output for a stated input (2.10's command loop is the likely place).
- **Files** (2.07's generator over a text file, 2.09's examples): create the file in an earlier block of the lesson, or show its content in a `text` block that names the file, so the learner can make it.

### Output that changes between runs

Timing output (`perf_counter()` in decorators and context managers) differs on every run. Say "for example" and show one possible output. Everything else is exact.

### XP

- 2.07, 2.08: 60–70
- 2.09, 2.10: 55–65

## Length

Aim for about 2,000–2,300 words per lesson. Batch 1 ran to 2,200–2,540. Cover every item in the plan, but explain each one once, with one good example, and don't repeat the same point in the Explanation, the Recap and the Common mistakes. Don't re-teach earlier lessons: link back in one sentence and go on.

## Lessons learned from earlier batches

Avoid these problems:
- **An exercise's expected output was wrong**, because the verification only checked the code examples, or compared the solutions by eye. See the extra checks below.
- **Too many exercises.** The guide allows **3–5**. Not 6.
- **Syntax from later lessons.** See "Syntax allowed in this batch" above, and check every example against the "Leave out" column.
- **Unexplained steps in examples.** If an example uses a step that isn't obvious, say why in a short comment or sentence.
- **Made-up output.** A `text` block must show exactly what the terminal shows. Don't use it for descriptions like "(no output)".
- **Comments that don't match the code** in solutions.
- **Error messages that differ between Python versions.** You run Python 3.14; the course's minimum is 3.13 (guide §4). When an error message is new in 3.14, add a short note on what 3.13 shows, or show only the part both versions print.
- **The same error shown twice**, once in the Explanation and again in Common mistakes. Show it in one place.
- **Long inline code in quiz questions.** Keep inline code in quiz questions and options short (under about 25 characters); put longer code in the question as a separate line of text or reword it.
- **Lessons growing longer** than the target.

## Extra verification for this batch

In addition to guide §8:

1. **Try it solutions.** Run every `:::solution` block. For each exercise, compare the output with the expected output written in the exercise text, **character by character, with a script, not by eye**. List each exercise as passed or failed in the report.
2. **Blocks with `input()`.** Feed the input values given in the "Example run" (or the exercise) on standard input and compare the output with the example run after removing the typed text. No block may wait for input that isn't fed.
3. **Files.** Run the blocks of a lesson that use files **in order** in one fresh temporary folder, so that a block can read a file an earlier block wrote.
4. **Step-by-step claims.** Where a lesson explains the order in which things happen (a generator pausing and resuming, `__enter__` / `__exit__`, the order of stacked decorators, the clean-up in a `contextmanager` after an error), add `print()` calls in a copy of the code and confirm that the order in the lesson is the real one.
5. **Error examples.** Run every example that shows an error. The error line in the lesson must match the real last line of the traceback.
6. **Timing output.** Run every block with `perf_counter()` twice and check that the lesson doesn't claim an exact time.
7. **Later syntax.** Search your lessons for the syntax listed in "Syntax allowed in this batch" and fix anything used too early.
8. **`npm run content:check`:** exactly **one warning** is expected ("Section has no lessons" for `03-mysql-basics`). Every other warning must be fixed.
9. **Narrow screens.** Open each lesson in the app at 320px wide and check that nothing makes the page scroll sideways (long inline code in headings, quiz questions or tables).

## Order of work

1. Write 2.07–2.08 and verify them.
2. Write 2.09–2.10 and verify them.
3. Update `mapHeight`.
4. Run the full verification (guide §8, all five steps, and the extra checks above).

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column (the number of Try it exercises).
