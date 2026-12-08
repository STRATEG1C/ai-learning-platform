# Section 2, batch 1: lessons 2.01–2.06 (object-oriented programming)

You are an experienced Python teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. It's the rulebook for every lesson: structure, style, quiz rules, files, verification and report.
2. Read `technical-spec.md` §3 (content model, Markdown extensions, quiz format) and §4.6 (quizzes complete lessons).
3. Read `course-outline.md`, Sections 1–2. They list every lesson of the course, so you know what comes before and after each lesson you write.
4. Read the Section 1 lessons in `content/sections/01-python-basics/lessons/` (1.01–1.26 and the boss 1.B). They are the **reference** for this batch: match their voice, depth, format and travel-journal examples. Read at least 1.14 (dictionaries), 1.17–1.19 (functions, scope, errors), 1.20 (modules) and the boss closely. Your lessons may use everything Section 1 teaches, and nothing from later lessons unless the plan below allows it.

## Who the learner is now

The learner has finished Section 1. They write functions, use lists and dicts, handle errors, import modules and save data to JSON. They have built the travel expense tracker (1.B) with functions and dicts. Section 2 is a step up: you can go a little faster on things Section 1 explained and spend the time on the new ideas. Still explain every new term the first time it appears.

## What to write

Section folder: `content/sections/02-python-intermediate/` (section `id` `python-intermediate`, number 2, biome `forest`). It has no lessons yet.

1. **Six lessons**, 2.01–2.06, from the plan below. Create a folder for each in `content/sections/02-python-intermediate/lessons/`. Ids are `2.01` to `2.06`.
2. **`section.json` `mapHeight`:** 6 lessons, no boss yet: `220 + 5 × 150 + 160 = 1130` → **1200**.
3. **Section intro** (`content/sections/02-python-intermediate/en.md`): it is out of date (it mentions files, JSON, Git and a to-do app, which are no longer in this section). Rewrite its body following guide §7: 2–4 short paragraphs on what the learner will be able to do after the section, following the outline's three groups (object-oriented programming, language deep dive, real-world Python), and how the boss level ties it together (2.B refactors the Section 1 expense tracker with classes, tests, type hints and a package layout). Update the frontmatter `summary` to match. Keep the forest welcome in the first sentence.
4. Don't change Section 1 or the e2e tests, except as guide §9 allows. With Section 2 no longer empty, `content:check` should give **one** warning ("Section has no lessons" for `03-mysql-basics`). If an e2e test assumed Section 2 was empty, update its expectation following §9 and say so in the report.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 2.01 | `01-classes-and-objects` / `classes-and-objects` | Classes & objects | Why classes: a trip as a dict (1.14) vs a `Trip` class that keeps its data and behaviour together. `class`, objects (instances), `__init__` and `self` (what `self` is, step by step), instance attributes, methods, calling a method. Every object has its own attributes. Class attributes vs instance attributes, and the trap of a mutable class attribute shared by all objects (link to 1.11 aliasing). What `print(trip)` shows by default (the address differs per run: show it as an example). `type()` and `isinstance()`. A realistic example: a `Journal` class that holds a list of `Trip` objects and has methods to add a trip and compute totals. | Inheritance (2.02), `@property` and private names (2.03), `__str__` / `__repr__` and other dunder methods (2.04; one sentence that `print` can be improved later is fine), dataclasses (2.05), type hints |
| 2.02 | `02-inheritance-and-polymorphism` / `inheritance-and-polymorphism` | Inheritance & polymorphism | A subclass and the "is a" relationship; inheriting attributes and methods; `super().__init__()`; overriding a method, and extending it with `super().method()`; `isinstance` and `issubclass` with subclasses; every class inherits from `object`. Polymorphism: one loop calls the same method on different kinds of objects (for example `Flight`, `TrainRide` and `CarTrip` each with `cost()`); duck typing in two or three sentences. Composition ("has a") vs inheritance ("is a"), with one example, and the rule of thumb to prefer composition when "is a" doesn't fit. | Abstract base classes (`abc`), multiple inheritance and the MRO (one sentence that they exist is fine), protocols (2.11), dataclasses (2.05) |
| 2.03 | `03-encapsulation` / `encapsulation` | Encapsulation | Why protect an object's data: a `Trip` with negative nights. The `_name` convention ("internal, don't touch"); `__name` and name mangling in two or three sentences (and why `_name` is usually enough). `@property`: a getter, a setter that validates and raises `ValueError` (1.19), a read-only computed property (e.g. `total_cost`). `@classmethod` as an alternative constructor (`Trip.from_dict()`, linking to the dicts of 1.26). `@staticmethod` for a helper that needs neither `self` nor `cls`. When to use a method, a property, a class method or a static method. | Descriptors, `__slots__`, `__setattr__`, dataclasses (2.05), decorators in general (2.08: say `@property` is a decorator and that 2.08 explains how decorators work) |
| 2.04 | `04-dunder-methods` / `dunder-methods` | Dunder methods | What "dunder" (double underscore) methods are: Python calls them for you (`__init__` already did). `__str__` vs `__repr__`: which one `print`, f-strings, the REPL and lists use; a good `__repr__`. `__eq__`, and that defining it makes objects unhashable unless you add `__hash__` (two sentences, linking to 1.14 and 1.15). `__lt__` so `sorted()` works. `__len__`, `__contains__` (`in`), `__bool__`. Operator overloading with `__add__` (for example a `Money` or `Distance` class), returning `NotImplemented` for types you don't support. | `__iter__` / `__next__` (2.07), `__enter__` / `__exit__` (2.09), `__call__` (2.08), `__getitem__` slicing in depth, `functools.total_ordering` (2.12), metaclasses |
| 2.05 | `05-dataclasses-and-enums` / `dataclasses-and-enums` | Dataclasses & enums | `@dataclass` writes `__init__`, `__repr__` and `__eq__` for you: compare a hand-written class from 2.01/2.04 with the dataclass. **Field annotations** (`city: str`): explain this syntax here, only as far as dataclasses need it (simple types such as `str`, `int`, `float`, `list[str]`), and say that 2.11 covers type hints fully. Defaults; `field(default_factory=list)` and why (link to the mutable default trap in 1.18); `__post_init__` for validation; `frozen=True`; `order=True`; `dataclasses.asdict()` to turn an object into a dict for JSON (1.26). `Enum`: why named constants are better than strings like `"food"`; defining one, `.name` and `.value`, looking up a member by value (`Category("food")`) and the `ValueError` for a bad value, iterating over an enum, comparing members, `auto()`. A realistic example: an `Expense` dataclass with a `Category` enum (the Section 1 boss's data, ready for 2.B). | Full type hints and `mypy` (2.11), `slots=True`, `kw_only`, `NamedTuple` (2.12), `Flag` / `IntEnum`, `StrEnum` (one sentence is fine) |
| 2.06 | `06-custom-exceptions` / `custom-exceptions` | Custom exceptions | Why your own exceptions: callers can catch exactly your app's problems. A minimal custom exception (`class TripError(Exception): pass`) and the `Error` naming convention. A small **hierarchy**: a base `JournalError` and specific subclasses (`TripNotFoundError`, `InvalidTripError`); catching a specific one or the base class, and the order of `except` clauses. Adding data to an exception (an attribute plus a message via `super().__init__()`). Exception chaining with `raise ... from error` (left out in 1.19) and what the traceback shows. Where to catch: deep code raises, the outer layer (for example `main()`) catches and prints a friendly message. When not to create a custom exception (a built-in such as `ValueError` already fits). | `with` and context managers (2.09), logging (2.16), exception groups and `except*`, `add_note()` |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### Type hints

No type hints in function or method signatures in this batch: they come in 2.11. The only annotations allowed are dataclass fields, from 2.05 on (and 2.06 may use dataclasses).

### Running example

Keep the **travel journal** (trips, places, distances, costs, expenses) as in Section 1. The classes can grow from lesson to lesson: `Trip` and `Journal` in 2.01, kinds of journeys in 2.02, validation in 2.03, nice printing and comparing in 2.04, `Expense` and `Category` in 2.05, the journal's own errors in 2.06. Each lesson must still work on its own: define every class an example needs in that example.

### Output that changes between runs

The default `print(obj)` output contains a memory address (`<__main__.Trip object at 0x10a3c2d50>`), which differs on every run and every computer. Say so, and show it as "for example". Everything else (your own `__repr__`, dataclass reprs, enum reprs) is exact.

### XP

- 2.01, 2.02, 2.04: 55–65
- 2.03, 2.05: 60–70
- 2.06: 50–60

## Length

Aim for about 2,000–2,300 words per lesson. Cover every item in the plan, but explain each one once, with one good example, and don't repeat the same point in the Explanation, the Recap and the Common mistakes. Don't re-teach Section 1: link back in one sentence and go on.

## Lessons learned from Section 1

Avoid these problems from earlier batches:
- **An exercise's expected output was wrong**, because the verification only checked the code examples, not the Try it solutions, or compared them carelessly. See the extra checks below.
- **Too many exercises.** The guide allows **3–5**. Not 6.
- **Syntax from later lessons**, for example a generator expression (`sum(x for x in ...)`) before 2.07. Use a list comprehension (`sum([x for x in ...])`) instead. Check every example against the "Leave out" column and the outline.
- **Unexplained steps in examples.** If an example uses a step that isn't obvious, say why in a short comment or sentence.
- **Made-up output.** A `text` block must show exactly what the terminal shows. Don't use it for descriptions like "(no output)".
- **Comments that don't match the code** in solutions.
- **Error messages that differ between Python versions.** You run Python 3.14; the course's minimum is 3.13 (guide §4). When an error message is new in 3.14, add a short note on what 3.13 shows, or show only the part both versions print.
- **The same error shown twice**, once in the Explanation and again in Common mistakes. Show it in one place.
- **Lessons growing longer** than the target.

## Extra verification for this batch

In addition to guide §8:

1. **Try it solutions.** Run every `:::solution` block. For each exercise, compare the output with the expected output written in the exercise text, **character by character, with a script, not by eye**. List each exercise as passed or failed in the report.
2. **Blocks with `input()`.** Feed the input values given in the "Example run" (or the exercise) on standard input and compare the output with the example run after removing the typed text. No block may wait for input that isn't fed.
3. **Error examples.** Run every example that shows an error. The error line in the lesson must match the real last line of the traceback. For 2.06, where the lesson shows a chained traceback (`raise ... from`), check that the shown lines, including "The above exception was the direct cause of the following exception:", match the real output.
4. **Memory addresses.** Run every block that prints an object without `__repr__` twice and check that the lesson doesn't claim an exact address.
5. **Later syntax.** Search your lessons for generator expressions, `match`, `yield`, `with` (other than `open`, which Section 1 taught), decorators other than `@property`, `@classmethod`, `@staticmethod` and `@dataclass`, and type hints in signatures. Fix any you find.
6. **`npm run content:check`:** exactly **one warning** is expected ("Section has no lessons" for `03-mysql-basics`). Every other warning must be fixed.

## Order of work

1. Write 2.01–2.03 and verify them.
2. Write 2.04–2.06 and verify them.
3. Rewrite the section intro and update `mapHeight`.
4. Run the full verification (guide §8, all five steps, and the extra checks above).

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column (the number of Try it exercises).
