# Section 2, batch 3: lessons 2.11–2.13 (language deep dive, part 2)

You are an experienced Python teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. It's the rulebook for every lesson: structure, style, quiz rules, files, verification and report.
2. Read `technical-spec.md` §3 (content model, Markdown extensions, quiz format) and §4.6 (quizzes complete lessons).
3. Read `course-outline.md`, Sections 1–2. They list every lesson of the course, so you know what comes before and after each lesson you write.
4. Read the published Section 2 lessons in `content/sections/02-python-intermediate/lessons/` (2.01–2.10). They are the **reference** for this batch: match their voice, depth, format and travel-journal examples. Also skim Section 1 lessons 1.13 (tuples), 1.14 (dictionaries, counting with `.get()`), 1.02 (venv and pip) and 1.20 (modules). Your lessons may use everything Sections 1 and 2.01–2.10 teach, and nothing from later lessons unless the plan below allows it.

## Promises from earlier lessons

Earlier lessons point to this batch. Keep these promises:
- 2.05: "Lesson 2.11 covers type hints fully, including how to check them."
- 2.02 explained duck typing; 2.11 shows how to type it (`Protocol`).
- 2.04: writing all comparison methods is long, "lesson 2.12 shows a shortcut" (`functools.total_ordering`).
- 2.07: "The `itertools` module (lesson 2.12) has more tools for this" (infinite generators).
- 2.08: "`functools.cache` remembers results of a function, and lesson 2.12 shows it."
- 1.13 left named tuples for 2.12; 1.14 counted with `counts.get(word, 0) + 1`, which `Counter` replaces.

## What to write

Section folder: `content/sections/02-python-intermediate/` (section `id` `python-intermediate`, number 2, biome `forest`).

1. **Three lessons**, 2.11–2.13, from the plan below. Create a folder for each in `content/sections/02-python-intermediate/lessons/`.
2. **`section.json` `mapHeight`:** 13 lessons after this batch, no boss yet: `220 + 12 × 150 + 160 = 2180` → **2200**.
3. Don't change the section intro, the published lessons or the e2e tests, except as guide §9 allows.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 2.11 | `11-type-hints` / `type-hints` | Type hints | Why type hints: readable code, editor help, and tools that find bugs before the program runs. **Python doesn't check them when the code runs**: show a wrongly typed call that still runs. Annotating parameters, return values (`-> None` included) and variables (link to dataclass fields, 2.05). Built-in generic types: `list[str]`, `dict[str, float]`, `tuple[str, int]`, `set[str]`. Optional values with `str \| None`, and checking for `None` before using the value; unions such as `int \| float`. Your own classes as types (`Trip`, `list[Trip]`). `Iterator[int]` for generators (2.07) and `Callable` for functions passed as arguments (2.08), both from `collections.abc`. Type aliases with the `type` statement (`type Money = float`). Generics basics: a function that works with any item type, with the new syntax (`def first[T](items: list[T]) -> T`). Duck typing with `typing.Protocol` (link to 2.02). `Any` as an escape hatch, in two sentences. **mypy**: install it in a venv (1.02), run it on a file, read its error messages, fix them; what "Success: no issues found" means. | `TypedDict`, `Literal`, `overload`, `ParamSpec`, `TypeVar` with the old syntax (one sentence is fine), runtime checking libraries such as pydantic |
| 2.12 | `12-standard-library-power-tools` / `standard-library-power-tools` | Standard library power tools | **`collections`:** `Counter` (counting, `most_common()`, replacing the 1.14 pattern), `defaultdict` (grouping trips by country), `namedtuple` (a lighter record than a class; compare with a tuple from 1.13 and a dataclass from 2.05), `deque` (`append` / `popleft`, and `maxlen` for "the last 5 searches"). **`itertools`:** `islice` and `count` (taking items from an infinite generator, 2.07), `chain`, `groupby` (and that it needs sorted input, the classic trap), `combinations` / `permutations` / `product` (route options between cities), `pairwise` (legs of a route), `accumulate` (running totals). **`functools`:** `cache` / `lru_cache` (link to closures and decorators, 2.08; when caching is safe), `partial`, `total_ordering` (link to 2.04), `reduce` in two or three sentences (and why a loop or `sum()` is usually clearer). | `OrderedDict`, `ChainMap`, `heapq` and `bisect` (one sentence is fine), `more-itertools`, `functools.singledispatch` |
| 2.13 | `13-regular-expressions` / `regular-expressions` | Regular expressions | What a regular expression is and **when not to use one** (string methods from 1.06 are often enough). Raw strings `r"..."` and why. `re.search` vs `re.match` vs `re.fullmatch`; the match object, `.group()`, and `None` when nothing matches (link to 1.08's `is None`). Character classes (`\d`, `\w`, `\s`, `[A-Z]`, `[^...]`), quantifiers (`*`, `+`, `?`, `{2,4}`), anchors (`^`, `$`, `\b`), greedy vs lazy (`.*` vs `.*?`). Groups `(...)`, named groups `(?P<city>...)`, alternation `\|`. `re.findall`, `re.finditer`, `re.sub` (with group references and with a function), `re.split`. Flags: `re.IGNORECASE` and `re.VERBOSE` (a long pattern written readably with comments). `re.compile` for a pattern used many times. A realistic example: parsing journal lines such as `2026-05-01 Lisbon 320km "Great food"` into dicts, and validating a booking code. A short warning that some formats (HTML, all valid e-mail addresses) are too complex for a regex. | Lookahead / lookbehind (one sentence is fine), the third-party `regex` module, catastrophic backtracking in depth (one sentence is fine) |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### Type hints from 2.11 on

This batch is where type hints start (guide §4). From 2.11 on, every function and method in examples, exercises and solutions has type hints in its signature: parameters and return type, `-> None` included. Keep them simple and correct; examples in 2.12 and 2.13 use the types 2.11 taught (`Counter[str]`, `defaultdict[str, list[str]]`, `re.Match[str] | None` and so on). Every complete example in 2.11–2.13 must pass `mypy --strict` (see the extra checks), except the examples in 2.11 that show a type error on purpose.

### Running example

Keep the **travel journal** (trips, places, distances, costs, expenses) as in Sections 1 and 2. Each lesson must still work on its own: define every class or function an example needs in that example.

### Programs that use the terminal

- **mypy (2.11):** show the command in a `bash` block (`mypy trip.py`, with the file name given in a `# file:` comment in the code block before), then its output in a `text` block introduced with "Output:". Install mypy with `pip install mypy` inside an active venv, as in 1.02. Exercises give the exact command and the expected mypy output.
- **`input()`:** if you use it, follow the "Example run" rules of earlier batches.

### Output that changes between runs

Nothing in this batch should change between runs. If an example prints a set or a `Counter` with ties, check that the printed order is the one Python always gives (insertion order for ties in `most_common()`), or sort it.

### XP

- 2.11: 65–75
- 2.12, 2.13: 60–70

## Length

Aim for about 2,000–2,300 words per lesson; earlier Section 2 batches ran to 2,200–2,650. 2.12 covers three modules: pick one good example per tool, keep each tool short, and don't explain every parameter. Don't re-teach earlier lessons: link back in one sentence and go on.

## Lessons learned from earlier batches

Avoid these problems:
- **An exercise's expected output was wrong**, because the verification only checked the code examples, or compared the solutions by eye. See the extra checks below.
- **Example blocks that only run after an earlier block**, because they use a function or class defined there. Every code block must run on its own (blocks that read a file an earlier block wrote are the only exception).
- **Too many exercises.** The guide allows **3–5**. Not 6.
- **Syntax from later lessons.** Check every example against the "Leave out" column and the outline.
- **Unexplained steps in examples.** If an example uses a step that isn't obvious, say why in a short comment or sentence.
- **Made-up output.** A `text` block must show exactly what the terminal shows. Don't use it for descriptions like "(no output)".
- **Comments that don't match the code** in solutions.
- **Error messages that differ between versions.** You run Python 3.14; the course's minimum is 3.13 (guide §4). When an error message is new in 3.14, add a short note on what 3.13 shows, or show only the part both versions print. mypy's messages change between mypy versions too: say which version you used in a short note, once.
- **The same error shown twice**, once in the Explanation and again in Common mistakes. Show it in one place.
- **Long inline code in quiz questions** made a page scroll sideways on phones. Keep inline code in quiz questions and options short (under about 25 characters).
- **Lessons growing longer** than the target.

## Extra verification for this batch

In addition to guide §8:

1. **Try it solutions.** Run every `:::solution` block. For each exercise, compare the output with the expected output written in the exercise text, **character by character, with a script, not by eye**. List each exercise as passed or failed in the report.
2. **Standalone blocks.** Run every `python` block **on its own** in a fresh folder, and report any block that fails because it needs something from another block.
3. **mypy.** Create a venv in the scratchpad and `pip install mypy`. Run `mypy --strict` on every complete example and every solution of 2.11–2.13: all must pass, except the 2.11 examples that show an error on purpose. For those, the mypy output in the lesson must match the real output (file name and line numbers included, for the file name the lesson uses). Report the mypy version.
4. **Type hints present.** Search 2.11–2.13 for `def ` lines without `->` and fix them.
5. **Regex results.** For every pattern in 2.13, run it on the example text and compare the printed result with the lesson. For each validation pattern, also test two strings it must reject and say in the report which ones you tried.
6. **Error examples.** Run every example that shows an error. The error line in the lesson must match the real last line of the traceback.
7. **`npm run content:check`:** exactly **one warning** is expected ("Section has no lessons" for `03-mysql-basics`). Every other warning must be fixed.
8. **Narrow screens.** Open each lesson in the app at 320px wide and check that nothing makes the page scroll sideways. Regex patterns are long and have no spaces: watch inline code in headings, tables and quiz questions.

## Order of work

1. Write 2.11 and verify it (including mypy).
2. Write 2.12–2.13 and verify them.
3. Update `mapHeight`.
4. Run the full verification (guide §8, all five steps, and the extra checks above).

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column (the number of Try it exercises).
