# Section 2, batch 4: lessons 2.14–2.18 (real-world Python)

You are an experienced Python teacher and technical writer, writing lessons for **Python Journey**, a game-style course app.

## Before you start

1. Read `prompts/lessons/_lesson-guide.md` and follow it exactly. It's the rulebook for every lesson: structure, style, quiz rules, files, verification and report.
2. Read `technical-spec.md` §3 (content model, Markdown extensions, quiz format) and §4.6 (quizzes complete lessons).
3. Read `course-outline.md`, all sections. Note that **Section 4 (FastAPI)** builds on two lessons of this batch: 4.01 (HTTP & REST) goes deeper than 2.18, and 4.02 (async / await) goes deeper than 2.17. Keep 2.17 and 2.18 to the basics and leave the depth to Section 4. Note also that boss **2.B** refactors the Section 1 expense tracker (1.B) into a tested, typed package: 2.14–2.16 should give the learner exactly the tools it needs.
4. Read the published Section 2 lessons in `content/sections/02-python-intermediate/lessons/` (2.01–2.13). They are the **reference** for this batch: match their voice, depth, format and travel-journal examples. Also skim 1.02 (venv and pip), 1.19 (errors), 1.20 (modules, `__name__`), 1.23 (`time.perf_counter`), 1.24 (command-line tools), 1.25–1.26 (files, JSON) and 1.B (the expense tracker). Your lessons may use everything Sections 1 and 2.01–2.13 teach, and nothing from later lessons unless the plan below allows it.

## What to write

Section folder: `content/sections/02-python-intermediate/` (section `id` `python-intermediate`, number 2, biome `forest`).

1. **Five lessons**, 2.14–2.18, from the plan below. Create a folder for each in `content/sections/02-python-intermediate/lessons/`.
2. **`section.json` `mapHeight`:** 18 lessons after this batch, no boss yet: `220 + 17 × 150 + 160 = 2930` → **3000**.
3. Don't change the section intro, the published lessons or the e2e tests, except as guide §9 allows.

## Lesson plan

| ID | Folder / slug | Title | Cover | Leave out (comes later) |
|---|---|---|---|---|
| 2.14 | `14-packages-and-project-structure` / `packages-and-project-structure` | Packages & project structure | From one module (1.20) to a **package**: a folder with `__init__.py`; importing from it; absolute vs relative imports (`from .storage import load`). Running a package with `python -m` and `__main__.py`. A recommended layout for a small project, the **src layout** (`src/travel_journal/`, `tests/`, `pyproject.toml`, `README.md`), and why it prevents importing the wrong code. **`pyproject.toml`**: `[project]` with `name`, `version`, `requires-python = ">=3.13"`, `dependencies`, and `[project.scripts]` for a command such as `journal`; `[build-system]`. Installing your own project in editable mode (`pip install -e .`) and running its command. **uv** as the modern tool for all of this: `uv init --package`, `uv add`, `uv run`, the `uv.lock` file and why it is committed. One or two sentences on poetry as an alternative. The project of this lesson is the skeleton that boss 2.B fills in. | Publishing to PyPI, building wheels in depth, namespace packages, `setup.py`, tests (2.15; the `tests/` folder may appear, empty), git |
| 2.15 | `15-testing-with-pytest` / `testing-with-pytest` | Testing with pytest | Why automated tests (catching regressions, changing code with confidence). Installing pytest in the project (`uv add --dev pytest`, or pip in a venv). Test files and functions (`test_*.py`, `test_*`), plain `assert`, running `pytest`, reading a failure (the `E` lines and the diff). Arrange–act–assert. Testing exceptions with `pytest.raises` (link to 2.06). **Fixtures**: a fixture that builds a sample journal; the built-in `tmp_path` for code that writes files (1.25–1.26). **`@pytest.mark.parametrize`** for many inputs. Where tests live with the src layout from 2.14, and running one file or one test (`-k`, `-v`). What makes code easy to test (pure functions, passing data in instead of reading globals, 1.18). Test-first development in two or three sentences. | Mocking and `monkeypatch` (one sentence is fine), coverage tools (one sentence is fine), property-based testing, `unittest` (one sentence that it exists) |
| 2.16 | `16-logging-and-debugging` / `logging-and-debugging` | Logging & debugging | Why logging instead of `print()`: levels, turning messages on and off without editing code, writing to a file. The five levels (`DEBUG` … `CRITICAL`). `logging.basicConfig()` with `level` and `format`; a logger per module with `logging.getLogger(__name__)` (link to 2.14's package); `logger.exception()` inside `except` (link to 1.19 and 2.06); logging to a file with `basicConfig(filename=...)`; lazy formatting (`logger.info("Saved %d trips", count)`) and why. **Debugging:** reading a traceback from the bottom (recap of 1.19 in one sentence); `breakpoint()` and the most useful pdb commands (`p`, `n`, `s`, `c`, `l`, `q`), shown as a short session; the **VS Code debugger**: setting a breakpoint, starting with F5, stepping, looking at variables and the call stack, a conditional breakpoint. Describe the VS Code steps in words (no images). | Handlers, formatters and `dictConfig` in depth (one example of a second handler at most), structured or JSON logging, remote debugging, profilers |
| 2.17 | `17-concurrency-intro` / `concurrency-intro` | Concurrency intro | Concurrency vs parallelism, in plain words. **I/O-bound vs CPU-bound** work, and why it decides which tool to use. **Threads** with `concurrent.futures.ThreadPoolExecutor` (`map`, `submit`) for I/O-bound work, simulated with `time.sleep()`; timing it with `perf_counter()` (1.23). The **GIL** in two or three sentences, and that free-threaded builds of Python exist. **Processes** with `ProcessPoolExecutor` for CPU-bound work, and why the `if __name__ == "__main__":` guard (1.20) is required. **asyncio basics**: `async def`, coroutines, `await`, `asyncio.run()`, `asyncio.gather()` (results keep their order), `asyncio.sleep()` vs `time.sleep()` (blocking the event loop, the classic mistake). A short race condition with a shared counter and the fix with `threading.Lock`. When to choose threads, processes or asyncio. | `async with` / `async for` (one sentence: 4.02), tasks and cancellation, queues, `asyncio.TaskGroup` (one sentence is fine), `multiprocessing` beyond the executor, the details of the event loop (4.02) |
| 2.18 | `18-working-with-the-web` / `working-with-the-web` | Working with the web | **HTTP basics:** client and server, a request (method, URL, headers, body) and a response (status code, headers, body); `GET` vs `POST`; the status code groups (2xx, 3xx, 4xx, 5xx) with the common codes; JSON as the usual body (link to 1.26). **httpx** (install it with uv or pip): `httpx.get()` with `params`, `response.status_code`, `response.json()`, `response.raise_for_status()`, a **timeout**, and handling `httpx.HTTPStatusError` and `httpx.RequestError` (link to 1.19). `POST` with `json=`. A `Client` for several requests. Typing the result (a `TypedDict` is not taught: convert the JSON into a dataclass from 2.05). A realistic example with public APIs that need no key: country facts from REST Countries (`https://restcountries.com/v3.1/name/portugal`) and a weather forecast from Open-Meteo for a trip destination. `requests` in one or two sentences (the older, very common library), and an async `httpx.AsyncClient` call in one short example (link to 2.17). | REST API design and building APIs (Section 4), authentication and API keys (one sentence is fine), sessions and cookies, retries libraries, web scraping |

"Cover" is the scope of the lesson, not a checklist to pad out. Explain each item well; add what a beginner needs to understand it; don't add topics from other lessons.

### Type hints

As in 2.11–2.13: every function and method has type hints in its signature, `-> None` included, also test functions and fixtures. Every complete Python example and solution must pass `mypy --strict` (see the extra checks), except examples that show an error on purpose.

### Third-party packages

This batch uses packages that aren't part of Python: `pytest`, `httpx` and the tool `uv`. Show how to install each one in the lesson that first needs it (with uv, and the pip command for a plain venv as in 1.02). Use the current versions; say once per lesson which version the output comes from, where output depends on it (pytest's and uv's output change between versions).

### Running example

Keep the **travel journal** (trips, places, distances, costs, expenses) as in Sections 1 and 2. 2.14–2.16 work on one small project, `travel_journal`, in the src layout; each lesson must still work on its own, so show the files an example needs (or a short command that creates them).

### Code blocks and terminal output

- **Files and folders:** start each file with `# file: <path>` (for example `# file: src/travel_journal/storage.py`). Show a project's folder tree in a `text` block.
- **Commands** go in `bash` blocks, their output in a `text` block introduced with "Output:".
- **Interactive sessions** (pdb in 2.16): show them in a `text` block introduced with "Example session", and say in the sentence before it what the user types.

### Output that changes between runs

- **Timings** (pytest's `in 0.02s`, uv's `Resolved 3 packages in 5ms`, `perf_counter()` in 2.17): say "for example", show one possible output.
- **Thread and process output order:** don't claim an exact order for prints from several threads or processes unless the code makes it fixed (for example by collecting results with `map` or `gather`, which keep the order).
- **Log lines with times:** use formats without `%(asctime)s` where the output is shown exactly; when a format has the time, show it as an example.
- **Web API data:** live data (the weather) is an example. Country facts (capital, currency, region) are stable and may be shown exactly; numbers that change (population) are an example. Never show a full API response: print only the fields you use.
- **Absolute paths** (`tmp_path`, the venv) differ per computer: show them as examples, as 1.02 does.

### XP

- 2.14, 2.16: 55–65
- 2.15, 2.17: 65–75
- 2.18: 60–70

## Length

Aim for about 2,000–2,300 words per lesson; earlier Section 2 batches ran to 2,200–2,700. These lessons have much terminal output: keep outputs short (cut uv and pytest output to the lines that matter, and say "the output ends with:" when you shorten it), and explain each tool once. Don't re-teach earlier lessons: link back in one sentence and go on.

## Lessons learned from earlier batches

Avoid these problems:
- **An exercise's expected output was wrong**, because the verification only checked the code examples, or compared the solutions by eye. See the extra checks below.
- **An expected output that left out a line** the tool really prints (mypy's "Found 1 error" summary). Tool output in exercises must be complete or say clearly which lines to look for.
- **Example blocks that only run after an earlier block**, because they use a function or class defined there. Every code block must run on its own, except blocks that use files created earlier in the same lesson, or files of the lesson's project shown before.
- **Too many exercises.** The guide allows **3–5**. Not 6.
- **Syntax from later lessons.** Check every example against the "Leave out" column and the outline.
- **Made-up output.** A `text` block must show exactly what the terminal shows. Don't use it for descriptions like "(no output)".
- **Comments that don't match the code** in solutions.
- **Error messages that differ between versions.** You run Python 3.14; the course's minimum is 3.13 (guide §4). When an error message is new in 3.14, add a short note on what 3.13 shows, or show only the part both versions print.
- **The same error shown twice**, once in the Explanation and again in Common mistakes. Show it in one place.
- **Long inline code in quiz questions** made a page scroll sideways on phones. Keep inline code in quiz questions and options short (under about 25 characters).
- **Lessons growing longer** than the target.

## Extra verification for this batch

In addition to guide §8. Work in the scratchpad, with a fresh venv per lesson where it matters.

1. **Try it solutions.** Run every `:::solution` block (or the commands it shows). For each exercise, compare the output with the expected output written in the exercise text, **character by character, with a script, not by eye**, after replacing timings and absolute paths. List each exercise as passed or failed in the report.
2. **Standalone blocks.** Run every `python` block on its own in a fresh folder (with the project files it says it needs), and report any block that fails because it needs something from another block.
3. **mypy.** Run `mypy --strict` on every complete Python example and solution (install `pytest` and `httpx` in the mypy venv so their types are found). All must pass, except examples that show an error on purpose. Report the mypy version.
4. **The 2.14 project.** Build the project exactly as the lesson shows it, in an empty folder: once with `pip install -e .` in a fresh venv, and once with uv. Run every command the lesson shows (`journal`, `python -m travel_journal`, `uv run ...`) and compare the output. Check that the folder tree in the lesson matches what you built.
5. **pytest output.** Run every test file the lessons show, including the failing ones, and compare the shown output with the real output line by line (timings aside). Report the pytest version.
6. **pdb.** Feed the commands of every "Example session" to the program on standard input and compare the output with the session.
7. **Logging.** Run every logging example and compare the output exactly (examples with times aside). For the file example, check the file content.
8. **Concurrency.** Run every 2.17 example three times. The lesson may claim an exact output only where all three runs agree; timings are examples. Check that the "faster" claims are true on your machine (threads beat a loop for the `sleep` example, processes beat a loop for the CPU example) and give the times in the report.
9. **Web.** Run every 2.18 example against the real APIs. Check that every field shown exactly (capital, currency, region) is what the API returns today, and give the date of the check in the report. If an API doesn't answer, say so and don't guess its output. For error examples, show only the parts of the message that don't depend on the computer or network (for example the exception class and the status code).
10. **Error examples.** Run every example that shows an error. The error line in the lesson must match the real last line of the traceback.
11. **`npm run content:check`:** exactly **one warning** is expected ("Section has no lessons" for `03-mysql-basics`). Every other warning must be fixed.
12. **Narrow screens.** Open each lesson in the app at 320px wide and check that nothing makes the page scroll sideways (long paths, URLs and commands in inline code are the risk here).

## Order of work

1. Write 2.14–2.15 and verify them.
2. Write 2.16 and verify it.
3. Write 2.17–2.18 and verify them.
4. Update `mapHeight`.
5. Run the full verification (guide §8, all five steps, and the extra checks above).

Don't commit. Finish with the report from the guide (§10). In the lessons table, add a **word count** column (whole `en.md` body, code included) and an **exercises** column (the number of Try it exercises). In the notes, list the versions of pytest, httpx, uv and mypy you used.
