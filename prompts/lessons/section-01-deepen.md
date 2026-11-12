# Section 1: deepen every lesson to a full explanation

You are an experienced Python teacher and technical writer. Section 1 of **Python Journey** (`content/sections/01-python-basics/`) has been written: 18 lessons + the boss, all `draft`. The code in it is correct and the writing is clear. But the lessons were written under an **older version of the guide that had a length budget**: every lesson is 1,300–1,650 words, whatever its topic. As a result, they stop exactly where a beginner gets stuck.

**The owner's requirement:** high-quality, understandable, **full** explanations in every lesson. Your job is to bring every lesson up to that bar.

## Before you start
1. Read `prompts/lessons/_lesson-guide.md` **in full, again**. It was updated. The most important part is **§2 "Quality comes first"**: no maximum length; explain why, not only how; build up step by step; answer the questions a beginner would ask. Also note the new targets:
   - 4–8 Explanation subsections, ending with a combined realistic example
   - 4–6 exercises
   - 5–6 quiz questions
   - 2–5 callouts
2. Read `course-outline.md`. Lesson 1.16 is now **split into two lessons** (see §2 below).
3. Read every current lesson before changing it. **Keep** what's good: the travel-journal theme, the clear analogies, the line-by-line breakdowns. Expand and fix; don't rewrite for the sake of it.

## 1. How to deepen each lesson

For **each** lesson, in order:
1. **Find the gaps first.** Write down (in your working notes, not in the lesson):
   - the questions a beginner would ask while reading it
   - where they'd get stuck or make a wrong assumption
   - what they'd need in order to use the topic in a real program
   
   Combine that with the lesson's checklist in §3.
2. **Fill every gap in the Explanation:**
   - Introduce each new concept with the simplest example, then variations, then a realistic use.
   - Show what happens **step by step** where the behavior isn't obvious (e.g. trace a loop, or show what's in memory for aliasing).
   - Every example has its output.
3. **End the Explanation with a "Putting it together" subsection:** one realistic travel-journal example (15–40 lines) that uses the lesson's main ideas, with its full output and a short walkthrough.
4. **Exercises:** 4–6, covering every main idea, from easy to harder. The last one is a small program, not a one-liner.
5. **Common mistakes:** 4–6, each with the wrong code or the real error message, and the fix.
6. **Quiz:** 5–6 questions covering the whole lesson, not only its first half. Mix "what does this print", "which line fixes it" and "why" questions. Vary the answer positions.
7. **Update `durationMin`** to a realistic value (thorough lessons often take 40–60 minutes) and `xp` if the lesson's weight changed (guide §7).

**Don't pad.** Every added paragraph must teach something the learner didn't know before. Repetition, filler sentences and long introductions don't count as depth.

## 2. Split lesson 1.16

The current 1.16 crams four advanced topics into one lesson. Split it:

| New ID | Folder / slug | Title | Content |
|---|---|---|---|
| 1.16 | `16-iterators-generators` / `iterators-and-generators` | Iterators & generators | Iterables vs iterators (`iter`, `next`, `StopIteration`) and how `for` uses them; an iterator is **single-use** (show the surprise); generator functions and `yield`, with a step-by-step trace of where the function pauses; generator expressions; **why** generators save memory (compare with `sys.getsizeof` of a list vs a generator); reading a large file line by line lazily; `itertools.islice` as one example; when **not** to use a generator (you need `len`, indexing or several passes) |
| 1.17 | `17-decorators-context-managers` / `decorators-and-context-managers` | Decorators & context managers | **Functions are values:** assign them, pass them (`sorted(key=...)`), return them. **Nested functions and closures:** an inner function remembers variables from the outer one (e.g. `make_counter`). Explain this clearly *before* decorators; it's the concept that makes decorators make sense. **Decorators step by step:** first wrap a function by hand (`slow_add = timed(slow_add)`), *then* show `@` as the shortcut; `*args, **kwargs` in the wrapper; returning the result; `functools.wraps` and what breaks without it; stacking two decorators (order matters); a decorator with an argument (`@repeat(3)`) as the last, optional-feeling step. **Context managers:** what `with` guarantees (clean-up even on errors, shown with an exception); writing one with `contextlib.contextmanager` (setup / `yield` / `finally`); real uses (timing a block, temporarily changing the working directory, `suppress`) |

- Renumber the old **1.17 async → 1.18** (folder `18-async-basics`) and **1.18 testing → 1.19** (folder `19-testing-pytest`). Update their `id` and `order`. Keep their slugs.
- Delete the old `16-iterators-decorators` folder after both new lessons exist.
- **Fix every cross-reference** to lesson numbers in all lessons and the section intro (`grep -rn "lesson 1\." content/sections/01-python-basics`). For example, 1.15 points to decorators in "lesson 1.16", which is now 1.17.
- `section.json`: `mapHeight` for 20 lessons = `220 + 19 × 150 + 80 = 3150` → **3200**.

## 3. Per-lesson checklist

These are the gaps the owner's mentor found, or expects to find. Each lesson must cover **at least** these, on top of its "Must cover" list in `section-01-python-basics.md`. If something is already covered well, leave it. (That file still uses the old numbering: its 1.16 row is now split, its 1.17 async row is now 1.18, and its 1.18 pytest row is now 1.19.)

| Lesson | Make sure it explains |
|---|---|
| 1.01 Setup | what a terminal is, and the 4–5 commands needed (`pwd`/`cd`/`ls`/`dir`, `mkdir`); `python3` vs `python` vs `py` per OS; what to do on "command not found" (PATH, in plain words); the difference between running a file and typing in the REPL; **why** a virtual environment exists (two projects needing different versions); how to tell a venv is active (the prompt) |
| 1.02 Variables | the mental model "a variable is a **name pointing to a value**" (with a small diagram in a `text` block); multiple assignment and swapping (`a, b = b, a`); constants by convention (`UPPER_CASE`); comments (`#`); what `None` is **for**; why `5 + "5"` fails, and converting between types |
| 1.03 Strings | escape sequences (`\n`, `\t`, `\\`) and raw strings; `+` and `*` on strings; `find`/`count`/`index`; that methods return **new** strings (chaining); `len` vs last index; a multi-line f-string |
| 1.04 Numbers | `//` and `%` with negative numbers (floors, with a worked example); `divmod`, `abs`, `min`, `max`, `sum`; ints have unlimited size; `round(2.5) == 2` (banker's rounding) and why; converting user input safely (a preview of handling `ValueError`, pointing to 1.13) |
| 1.05 Lists & tuples | `append` vs `extend`; `index`, `count`; **copying vs aliasing** (`copy()`, `[:]`) with a diagram; a list of lists (e.g. a small table), and the aliasing trap with `[[0] * 3] * 3`; `sort(key=...)` and `reverse=True`; one-element tuple `(1,)`; returning several values as a tuple; when to choose a tuple over a list |
| 1.06 Dicts & sets | dicts keep insertion order; keys must be immutable (why a list can't be a key); `pop`, `del`, `update`, merging with `\|`; the **counting pattern** (`get(key, 0) + 1`); a list of dicts as a mini table and looping over it; `set()` vs `{}`; removing duplicates with a set (and losing the order) |
| 1.07 Conditionals | `==` vs `is` (and `is None` as the right check); comparing strings (case-sensitive, `lower()`); short-circuit evaluation with a practical example (`if items and items[0] ...`); nested `if` vs `elif`, and readability; `match` with `case _` and `\|` |
| 1.08 Loops | a step-by-step trace of a loop (a table of iterations); `range(start, stop, step)` and counting down; nested loops; **don't modify a list while looping over it** (and what to do instead); infinite loops and Ctrl+C; looping with an index vs `enumerate` (why `enumerate` is better) |
| 1.09 Functions | **why** functions (reuse, naming, testing); a function without `return` returns `None` (show it); returning several values; positional vs keyword arguments, and keyword-only (`*`); the mutable default trap step by step, with the `None` fix; early `return`; `help()` showing the docstring; small pure functions vs functions that print |
| 1.10 Comprehensions | how to read a comprehension (left to right, with the equivalent loop next to it); `if` **filter** vs `x if c else y` **inside**; a dict from `zip`; a set comprehension to dedupe; when a loop is clearer (side effects, several steps) |
| 1.11 Modules | how Python finds modules (current folder first, then the standard library and the venv), in plain words; the **shadowing trap** (naming your file `random.py`); `__init__.py` and importing from a package; `python -m pip` and why it's safer; `pip list`, `pip uninstall`, installing from `requirements.txt` |
| 1.12 Files & JSON | iterating a file line by line and `strip()`; `"w"` **overwrites** (warn clearly); `Path.exists`, `mkdir(parents=True, exist_ok=True)`, `glob`; how Python types map to JSON (tuples become lists, dict keys become strings); **`ensure_ascii=False`** for non-English text (the course will be translated); handling a missing file on first run |
| 1.13 Exceptions | the exception hierarchy in brief (`Exception` as the base); `except (A, B)`; `as e` and the message; re-raising; **when to catch vs let it fail**; "ask forgiveness" (EAFP) vs "look before you leap" (LBYL) with an example; `finally` for clean-up; raising with a helpful message |
| 1.14 Classes | **why `self` is explicit** (what `lisbon.total_cost()` really does: `Trip.total_cost(lisbon)`); **class attributes vs instance attributes** (and the shared-mutable-class-attribute trap); methods that change the object's state; **`==` on objects is identity by default**, and `__eq__` fixes it; two names, one object; `@property` for a computed attribute (short); **run** the composition example with output; when a dict or a function is enough and a class is overkill |
| 1.15 Type hints & dataclasses | where type hints help (editor, Pylance), and that a checker is a separate tool; `X \| None` and why to handle `None`; what `@dataclass` **generates** (`__init__`, `__repr__`, `__eq__`), shown by comparison with the 1.14 class; `__post_init__` for validation; `order=True` for sorting; `asdict` for JSON (ties to 1.12) |
| 1.16 Iterators & generators | see §2 |
| 1.17 Decorators & context managers | see §2 |
| 1.18 async | an analogy first (a cafe: one barista taking orders while the coffee brews); what a coroutine object is, and the **"coroutine was never awaited"** mistake; `asyncio.create_task` vs `gather`; results come back in order; `asyncio.timeout` (3.11+); async helps waiting (I/O), **not** heavy calculation (show why). **Timing outputs:** write "about 1.0 s", and say the exact number varies by machine |
| 1.19 pytest | test discovery rules (file and function names); Arrange–Act–Assert; reading a **failing** test's output (show one); `pytest -v`, `-k`, `-x`; what a fixture **is for** before showing one; `tmp_path`; parametrize; a few words on test-first development |
| 1.B Boss | check it uses the renumbered lessons correctly; add a "How to approach a bigger program" paragraph (plan → smallest working version → add features → tests); fix the quirk of saving `tasks.json` on `list` |

## 4. Verify (guide §8, all five steps)
- Run **every** Python block again: the new and changed ones, and the untouched ones too (renumbering may have broken references). Report the counts. Every non-zero exit must be an intentional error example followed by its error `text` block, or part of a multi-file example that you ran together.
- Run the code of every "what does this print" quiz question.
- `content:check`: 0 errors, 0 warnings.
- `npm test -- --run` and `npm run e2e` pass. If e2e tests refer to changed content, update **only** their lesson-specific values (guide §9).
  - **One more allowed e2e change:** the learner-flow helper matches quiz options by their **raw Markdown text**, while the app shows rendered text. Make the helper strip inline Markdown (backticks, `**`, `_`) before comparing, so quiz options may use inline code again.
- Look at 3 lessons in the app on your own port (e.g. 5288): 1.14, 1.17, and one more of your choice. Then stop the server.

## 5. Report
1. A table: lesson, words before → after, exercises, quiz questions, callouts, `durationMin`, `xp`.
2. For each lesson, 1–3 lines on **what you added** (the gaps you filled).
3. Verification results (all five steps).
4. Anything you think should change in the outline or the lesson plan for later sections.

Don't commit.
