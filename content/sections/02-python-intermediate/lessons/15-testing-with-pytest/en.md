---
title: Testing with pytest
summary: Write automated tests with pytest, using assert, fixtures, tmp_path and parametrize, and learn what makes code easy to test.
---

## 🎯 Goal

Every time you change a program, you risk breaking something that worked. Checking by hand is slow and you forget cases. An automated test is a small program that checks your code for you, in a second, every time you ask.

In this lesson you will learn:

- write a test with a plain `assert` and run it with `pytest`
- read a failing test
- check that code raises an exception with `pytest.raises`
- build test data with fixtures and `tmp_path`
- run one test with many inputs using `parametrize`
- write code that is easy to test

## 📖 Explanation

### Why automated tests?

Imagine that you change how the travel journal calculates a cost. Does the total still work? Does saving still work? Without tests, you run the program and look. With tests, you run one command and get an answer for every case you ever wrote down.

Tests give you two things. They catch **regressions**: things that worked before and broke after a change. And they let you change code with confidence, for example in a refactoring (a change that improves the structure but should not change the behaviour). When the tests pass, you know the behaviour is the same.

### Installing pytest

Python has a testing module (`unittest`), but most projects use **pytest**: the tests are short, plain functions. It is not part of Python, so you install it. In a uv project (lesson 2.14), add it as a **development dependency**, a package you need to work on the project, but not to run it:

```bash
uv add --dev pytest
```

The output ends with lines like these (versions from the time of writing: pytest 9.2, uv 0.13):

```text
 + pluggy==1.7.0
 + pytest==9.2.0
 ~ travel-journal==0.1.0 (from file:///Users/anna/travel-journal)
```

With pip, activate your virtual environment and run `pip install pytest`.

### The code to test

The tests in this lesson check the `storage.py` module of the travel journal project from lesson 2.14. If you didn't do that lesson, create a project with `uv init --package --vcs none travel-journal`, and replace `src/travel_journal/__init__.py` with an empty file and add this module next to it. Both `uv sync` and `pip install -e .` make the package importable:

```python
# file: src/travel_journal/storage.py
import json
from dataclasses import asdict, dataclass
from pathlib import Path


@dataclass
class Trip:
    city: str
    nights: int
    cost: float


def load_trips(path: Path) -> list[Trip]:
    if not path.exists():
        return []
    with path.open(encoding="utf-8") as file:
        data = json.load(file)
    return [Trip(**item) for item in data]


def save_trips(trips: list[Trip], path: Path) -> None:
    data = [asdict(trip) for trip in trips]
    with path.open("w", encoding="utf-8") as file:
        json.dump(data, file, indent=2)


def total_cost(trips: list[Trip]) -> float:
    return sum(trip.cost for trip in trips)


def cost_per_night(trip: Trip) -> float:
    if trip.nights <= 0:
        raise ValueError("nights must be positive")
    return trip.cost / trip.nights
```

### Your first test

Tests live in the `tests/` folder, next to `src/`. Because the package is installed (lesson 2.14), the tests import it by name, like any other user would. pytest finds tests by **name**: a file called `test_*.py`, and in it, functions called `test_*`. A test is a function that uses `assert`, followed by a condition that must be true:

```python
# file: tests/test_first.py
from travel_journal.storage import Trip, total_cost


def test_total_cost() -> None:
    trips = [Trip("Lisbon", 3, 240.0), Trip("Porto", 2, 150.5)]

    assert total_cost(trips) == 390.5
```

Test functions take no arguments (for now), return `None`, and have type hints like all functions in this course. Run all tests with `uv run pytest` (or `pytest` in an active environment):

```bash
uv run pytest
```

Output (for example; the platform, paths and time differ on your computer):

```text
============================= test session starts ==============================
platform darwin -- Python 3.14.0, pytest-9.2.0, pluggy-1.7.0
rootdir: /Users/anna/travel-journal
configfile: pyproject.toml
collected 1 item

tests/test_first.py .                                                    [100%]

============================== 1 passed in 0.01s ===============================
```

Each dot is one passed test. If an `assert` fails, or any exception is raised, the test fails; otherwise it passes. Python's plain `assert` is all you need, with no special methods to learn.

### Reading a failure

A test that never fails tells you little, so look at a failing one. Here the expected total is wrong on purpose:

```python
# file: tests/test_broken.py
from travel_journal.storage import Trip, total_cost


def test_total_cost() -> None:
    trips = [Trip("Lisbon", 3, 240.0), Trip("Porto", 2, 150.5)]

    assert total_cost(trips) == 400.0


def test_trip_fields() -> None:
    trip = Trip("Lisbon", 3, 240.0)

    assert trip == Trip("Lisbon", 4, 240.0)
```

The middle of the report, one block per failing test, looks like this:

```text
_______________________________ test_total_cost ________________________________

    def test_total_cost() -> None:
        trips = [Trip("Lisbon", 3, 240.0), Trip("Porto", 2, 150.5)]
    
>       assert total_cost(trips) == 400.0
E       AssertionError: assert 390.5 == 400.0
E        +  where 390.5 = total_cost([Trip(city='Lisbon', nights=3, cost=240.0), Trip(city='Porto', nights=2, cost=150.5)])

tests/test_broken.py:8: AssertionError
_______________________________ test_trip_fields _______________________________

    def test_trip_fields() -> None:
        trip = Trip("Lisbon", 3, 240.0)
    
>       assert trip == Trip("Lisbon", 4, 240.0)
E       AssertionError: assert Trip(city='Li...3, cost=240.0) == Trip(city='Li...4, cost=240.0)
E         
E         Omitting 2 identical items, use -vv to show
E         Differing attributes:
E         ['nights']
E         
E         Drill down into differing attribute nights:
E           nights: 3 != 4

tests/test_broken.py:14: AssertionError
```

(The line numbers in the report count the `# file:` comment as line 1.) How to read it: pytest shows the test's code, and marks the failing line with `>`. The lines that start with `E` explain the failure. pytest rewrites the `assert`, so it shows the real values: the function returned `390.5`, and the test expected `400.0`. For two objects, it prints a **diff**: which attributes differ, and their values (`nights: 3 != 4`). Read the `E` lines first. Then decide: is the code wrong, or is the test wrong?

### Arrange, act, assert

Good tests have the same three steps, which make them easy to read:

1. **Arrange**: prepare the data.
2. **Act**: call the code you test, once.
3. **Assert**: check the result.

```python
# file: tests/test_costs.py
import pytest

from travel_journal.storage import Trip, cost_per_night


def test_cost_per_night() -> None:
    trip = Trip("Lisbon", 3, 240.0)  # arrange

    result = cost_per_night(trip)  # act

    assert result == 80.0  # assert


def test_zero_nights_is_an_error() -> None:
    with pytest.raises(ValueError, match="positive"):
        cost_per_night(Trip("Day trip", 0, 20.0))
```

Sometimes the correct behaviour is an exception (lesson 1.19). `pytest.raises(ValueError)` is a context manager (lesson 2.09): the test passes if the code inside raises that exception, and fails if it raises nothing, or something else. With `match="positive"`, the message must also contain that text (it is a regular expression, lesson 2.13). If your code raises your own exception from lesson 2.06, use that class here. Keep only the line that should raise inside the `with` block, so another line can't pass the test by accident.

### Fixtures

Several tests often need the same data. A **fixture** is a function that builds it, and pytest passes its result to every test that asks for it. You mark it with `@pytest.fixture` (a decorator, lesson 2.08), and ask for it by writing its name as a **parameter** of the test:

```python
# file: tests/test_fixtures.py
import pytest

from travel_journal.storage import Trip, total_cost


@pytest.fixture
def trips() -> list[Trip]:
    return [Trip("Lisbon", 3, 240.0), Trip("Porto", 2, 150.5)]


def test_total_cost(trips: list[Trip]) -> None:
    assert total_cost(trips) == 390.5


def test_total_after_adding_a_trip(trips: list[Trip]) -> None:
    trips.append(Trip("Rome", 4, 300.0))

    assert total_cost(trips) == 690.5

```

pytest runs the fixture again for **each** test, so every test gets a fresh list, and the `append` in the second test cannot affect any other test. Tests stay independent of each other, which is important: the order of the tests must not matter.

Code that writes files needs somewhere to write, and a test must not touch your real data. The built-in fixture **`tmp_path`** gives each test a new, empty temporary folder, as a `Path` object (lesson 1.25). pytest creates it, and deletes old ones later:

```python
# file: tests/test_files.py
from pathlib import Path

from travel_journal.storage import Trip, load_trips, save_trips


def test_save_then_load(tmp_path: Path) -> None:
    path = tmp_path / "trips.json"
    trips = [Trip("Lisbon", 3, 240.0)]

    save_trips(trips, path)

    assert load_trips(path) == trips


def test_missing_file_gives_empty_list(tmp_path: Path) -> None:
    assert load_trips(tmp_path / "missing.json") == []

```

A fixture can use other fixtures in the same way: it asks for them as parameters. You will see that in the final file.

### Many inputs: parametrize

To check a function with many inputs, you could copy a test again and again. Better: `@pytest.mark.parametrize` runs one test function with several sets of values. Give it the parameter names as one string, and a list of tuples with the values:

```python
# file: tests/test_param.py
import pytest

from travel_journal.storage import Trip, cost_per_night


@pytest.mark.parametrize(
    "nights, cost, expected",
    [
        (1, 100.0, 100.0),
        (4, 100.0, 25.0),
        (10, 50.0, 5.0),
    ],
)
def test_cost_per_night(nights: int, cost: float, expected: float) -> None:
    assert cost_per_night(Trip("Test", nights, cost)) == expected
```

pytest creates one test for each tuple, with its own result. When one case fails, you see which one, and the others still run.

### Running tests, and running only some

By default, `pytest` collects every test in the project. Useful options:

```bash
uv run pytest -v
uv run pytest tests/test_costs.py
uv run pytest tests/test_costs.py::test_cost_per_night
uv run pytest -k zero
```

- `-v` (verbose) prints one line per test, such as `tests/test_costs.py::test_cost_per_night PASSED`.
- A file path runs one file, and `file::test_name` runs one test.
- `-k` runs the tests whose name contains the given text. Here, `test_zero_nights_is_an_error`.

If you work with pip, use `pytest` in the active environment instead of `uv run pytest`. Where do the tests go? In `tests/`, outside the package, so they are not shipped with the code. Name each file after the module it tests: `test_storage.py` for `storage.py`.

### What makes code easy to test

Compare two ways to write the same calculation:

```python
TRIPS = [("Lisbon", 240.0), ("Porto", 150.5)]


def total_from_global() -> float:
    return sum(cost for _, cost in TRIPS)


def total_from_argument(trips: list[tuple[str, float]]) -> float:
    return sum(cost for _, cost in trips)


print(total_from_global())  # 390.5
print(total_from_argument([("Rome", 100.0)]))  # 100.0
```

The first function reads a global variable (lesson 1.18), so a test must change shared data to try other inputs. The second takes its data as an argument, so a test just passes what it wants. Code is easy to test when it is made of **pure functions** (the result depends only on the arguments, and nothing else changes) and when it receives what it needs instead of reaching for it. That is why `cost_per_night` takes a `Trip`, and `load_trips` takes a `path`. Code that mixes calculation with `print()` or `input()` is hard to test: put the calculation in a function that returns a value, and keep the printing in a thin outer layer.

**Test-first development** (also called TDD) turns the order around: you write a failing test for the behaviour you want, then write the code that makes it pass. It forces you to think about the function's interface first. You don't have to use it always, but it is a good way to fix a bug: write a test that fails because of the bug, and then fix the bug.

Tools exist for more: `monkeypatch` replaces parts of the program during a test, `pytest-cov` measures which lines the tests run, and `unittest` is the older test module in the standard library. You don't need them yet.

### Putting it together

Here is the real test file of the project. It replaces the small learning files above (delete them, or keep them if you like):

```python
# file: tests/test_storage.py
from pathlib import Path

import pytest

from travel_journal.storage import (
    Trip,
    cost_per_night,
    load_trips,
    save_trips,
    total_cost,
)


@pytest.fixture
def trips() -> list[Trip]:
    return [Trip("Lisbon", 3, 240.0), Trip("Porto", 2, 150.5)]


@pytest.fixture
def journal_file(trips: list[Trip], tmp_path: Path) -> Path:
    path = tmp_path / "trips.json"
    save_trips(trips, path)
    return path


def test_total_cost(trips: list[Trip]) -> None:
    assert total_cost(trips) == 390.5


def test_total_cost_of_empty_journal() -> None:
    assert total_cost([]) == 0


def test_cost_per_night() -> None:
    trip = Trip("Lisbon", 3, 240.0)

    result = cost_per_night(trip)

    assert result == 80.0


def test_zero_nights_is_an_error() -> None:
    with pytest.raises(ValueError, match="positive"):
        cost_per_night(Trip("Day trip", 0, 20.0))


@pytest.mark.parametrize(
    "nights, cost, expected",
    [
        (1, 100.0, 100.0),
        (4, 100.0, 25.0),
        (10, 50.0, 5.0),
    ],
)
def test_cost_per_night_values(
    nights: int, cost: float, expected: float
) -> None:
    assert cost_per_night(Trip("Test", nights, cost)) == expected


def test_load_returns_the_saved_trips(
    trips: list[Trip], journal_file: Path
) -> None:
    assert load_trips(journal_file) == trips


def test_load_missing_file_gives_empty_list(tmp_path: Path) -> None:
    assert load_trips(tmp_path / "missing.json") == []
```

Run it with `-q` (quiet):

```bash
uv run pytest tests/test_storage.py -q
```

Output (for example):

```text
.........                                                                [100%]
9 passed in 0.01s
```

There are nine tests: the parametrized one counts three times. The next time you change `storage.py`, run `uv run pytest` and you know in a second whether something broke. Boss level 2.B asks you to do this for your expense tracker.

## 🛠 Try it

Use the project from lesson 2.14 and its `storage.py`. Put each test in a new file `tests/test_exercises.py`, and run it with `uv run pytest tests/test_exercises.py -q`.

1. Write a test that checks `total_cost([Trip("Rome", 2, 100.0)])` equals `100.0`. Expected output: the last line is `1 passed` (followed by the time).
2. Change the expected value in your test to `99.0` and run it. Find the line with the values. Expected output: a line `E       AssertionError: assert 100.0 == 99.0`. Then change the value back to `100.0`.
3. Write a test with `tmp_path`: save `[Trip("Rome", 2, 100.0)]` to a file in the temporary folder, and check that `load_trips` returns the same list. Expected output: `1 passed`.
4. Write one parametrized test for `total_cost`. Make the cases from lists of costs: `[]` gives `0`, `[10.0]` gives `10.0` and `[10.0, 5.5]` gives `15.5`. Build the trips from the costs inside the test. Expected output: `3 passed`.
5. Write a test that `cost_per_night` raises `ValueError` for a trip with `-1` nights, with the message matching `positive`. Expected output: `1 passed`.

:::solution
```python
# file: tests/test_exercises.py
from pathlib import Path

import pytest

from travel_journal.storage import (
    Trip,
    cost_per_night,
    load_trips,
    save_trips,
    total_cost,
)


# 1. (for 2, change 100.0 to 99.0 in the assert, run, then change it back)
def test_one_trip_total() -> None:
    assert total_cost([Trip("Rome", 2, 100.0)]) == 100.0


# 3.
def test_round_trip(tmp_path: Path) -> None:
    path = tmp_path / "trips.json"
    trips = [Trip("Rome", 2, 100.0)]

    save_trips(trips, path)

    assert load_trips(path) == trips


# 4.
@pytest.mark.parametrize(
    "costs, expected",
    [
        ([], 0),
        ([10.0], 10.0),
        ([10.0, 5.5], 15.5),
    ],
)
def test_total_of_costs(costs: list[float], expected: float) -> None:
    trips = [Trip("Test", 1, cost) for cost in costs]

    assert total_cost(trips) == expected


# 5.
def test_negative_nights() -> None:
    with pytest.raises(ValueError, match="positive"):
        cost_per_night(Trip("Rome", -1, 100.0))
```

With all five tests in the file, the run ends with `6 passed`: one for exercise 1, one for 3, three for 4 and one for 5. Run each exercise on its own with `-k`, or with the `::` syntax, to see the single results.
:::

## 🧾 Recap

- Automated tests catch regressions and let you change code with confidence.
- pytest finds files `test_*.py` and functions `test_*`. A test is a plain function with `assert`, and a failure report shows the real values in the `E` lines.
- Arrange the data, act once, assert the result. `pytest.raises(ValueError)` checks that an exception is raised.
- A `@pytest.fixture` builds test data and is passed in by parameter name. `tmp_path` gives each test its own temporary folder.
- `@pytest.mark.parametrize` runs one test with many sets of values.
- `-v`, a file path, `file::test` and `-k` choose what to run. Pure functions that receive their data are easiest to test.

## ⚠️ Common mistakes

**Naming a test wrongly.** A file `journal_test.py`, or a function `check_total`, is not collected:

```python
# file: tests/journal_test.py
from travel_journal.storage import total_cost


def check_total() -> None:
    assert total_cost([]) == 100
```

You'll see this at the end of the output:

```text
collected 0 items

============================ no tests ran in 0.00s =============================
```

Rename the file to `test_journal.py` and the function to `test_total`. A silent "0 tests" is a danger: you think the code is checked, but nothing runs.

**Comparing floats with `==`.**

```python
def test_sum() -> None:
    assert 0.1 + 0.2 == 0.3
```

You'll see an error like this:

```text
E       assert (0.1 + 0.2) == 0.3
```

Computers store decimal fractions as approximate binary numbers, so `0.1 + 0.2` is `0.30000000000000004`. Compare with a tolerance: `assert 0.1 + 0.2 == pytest.approx(0.3)`.

**Testing the wrong copy of the code, or none.** If pytest comes from another environment than your project, or the project is not installed, the import fails:

```text
E   ModuleNotFoundError: No module named 'travel_journal'
```

Run `uv run pytest`, or activate the project's environment and install the project with `pip install -e .` and `pip install pytest`.

**Tests that depend on each other or on real files.** A test that reads `trips.json` from your own folder, or needs another test to run first, breaks on another computer or in another order. Build the data in a fixture, and use `tmp_path` for files.

## ❓ Quiz

```quiz
- question: "How does pytest decide which functions are tests?"
  options: ["They use the `@test` decorator", "They have a name that starts with `test_`, in a `test_*.py` file", "They return `True`", "They are listed in `pyproject.toml`"]
  answer: 1
  explanation: "pytest collects by name: files called `test_*.py`, and functions called `test_*` in them."
- question: "A test fails with `assert 390.5 == 400.0`. What does it tell you?"
  options: ["The code returned `400.0` and the test expected `390.5`", "The code returned `390.5` and the test expected `400.0`", "The test file has a syntax error", "The test did not run"]
  answer: 1
  explanation: "The left side of `==` is the value from the code, and the right side is the expected value."
- question: "What does `pytest.raises(ValueError)` check?"
  options: ["That the code inside the `with` block raises a `ValueError`", "That the code never raises an exception", "That the function returns `ValueError`", "That the test prints an error"]
  answer: 0
  explanation: "The test passes only when the code in the block raises that exception. If nothing is raised, the test fails."
- question: "Why is a fixture such as `trips()` run again for each test that uses it?"
  options: ["To make the tests run slower", "So that one test can use the changes of another", "So that every test gets fresh data and tests stay independent", "Because pytest cannot store the result"]
  answer: 2
  explanation: "A fresh value for each test means that a change in one test can't affect another, so the order of tests doesn't matter."
- question: "A test is decorated with `parametrize` and three tuples of values. How many tests does pytest run?"
  options: ["One, with all the values together", "Two, one for the first value and one for the others", "Zero, until you add `-v`", "Three, one for each tuple"]
  answer: 3
  explanation: "Each tuple creates its own test, with its own result in the report."
```
