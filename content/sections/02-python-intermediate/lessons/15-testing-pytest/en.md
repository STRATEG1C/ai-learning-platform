---
title: Testing with pytest
summary: Write automatic tests with pytest, run them, and read the results.
---

## 🎯 Goal

How do you know your code works? You can run it and look at the output, but that doesn't scale. A **test** is a small program that checks your code for you, every time, in a second. With tests you can change code without fear, because they tell you at once if something broke.

After this lesson you will be able to:

- install pytest and write tests with `assert`;
- run `pytest` and read its output;
- check that code raises the right exception with `pytest.raises`;
- use fixtures, `tmp_path` and `parametrize` to keep tests short.

## 📖 Explanation

### Why tests?

Without tests, every change is a risk: you fix one thing, and break another, and you find out later (or your users do). Tests are a safety net. They also work as examples of how your code should behave. Professional teams treat tests as part of the code.

### Installing pytest

Python has a built-in testing tool, but most projects use **pytest**, because it is simple and powerful. It is not part of the standard library, so install it into your virtual environment (lesson 1.19):

```bash
source .venv/bin/activate     # Windows: .venv\Scripts\Activate.ps1
python3 -m pip install pytest
```

Windows:

```bash
python -m pip install pytest
```

### Your first test

We will test a small module. Save it as `trips.py`:

```python
# file: trips.py
def total_cost(days, price_per_day):
    """Return the cost of a trip."""
    return days * price_per_day

def parse_days(text):
    """Turn text such as "3" into a whole number of days."""
    days = int(text)
    if days < 1:
        raise ValueError("a trip needs at least one day")
    return days
```

Now create a test file. By default, pytest looks for files named `test_*.py` and for functions named `test_*`:

```python
# file: test_trips.py
from trips import total_cost, parse_days

def test_total_cost():
    assert total_cost(3, 90) == 270

def test_total_cost_zero_days():
    assert total_cost(0, 90) == 0

def test_parse_days():
    assert parse_days("5") == 5
```

A test is a plain function. `assert` checks that a condition is true. If it is false, the test **fails**. No special methods are needed: that's the beauty of pytest.

### Running pytest

Run `pytest` in the folder with your files:

```bash
python3 -m pytest
```

Windows: `python -m pytest`. Output (shortened):

```text
collected 3 items

test_trips.py ...                                            [100%]

============================== 3 passed in 0.01s ===============
```

Each dot is a passed test. When a test fails, pytest shows an `F` and explains the failure. If we break `total_cost` by writing `days + price_per_day`, we get something like this:

```text
    def test_total_cost():
>       assert total_cost(3, 90) == 270
E       assert 93 == 270
E        +  where 93 = total_cost(3, 90)

test_trips.py:4: AssertionError
FAILED test_trips.py::test_total_cost - assert 93 == 270
```

Read it like a traceback: the line with `>` is the failing assertion, and the `E` lines show the real values (`93` instead of `270`). Add `-v` for one line per test, and `-k name` to run only tests with that text in the name.

### Testing exceptions

Sometimes the correct behaviour is to raise an error. Use `pytest.raises` as a context manager. The test passes if the exception happens inside the block, and fails if it doesn't:

```python
# file: test_errors.py
import pytest
from trips import parse_days

def test_parse_days_rejects_zero():
    with pytest.raises(ValueError):
        parse_days("0")

def test_parse_days_error_message():
    with pytest.raises(ValueError, match="at least one day"):
        parse_days("-2")

def test_parse_days_not_a_number():
    with pytest.raises(ValueError):
        parse_days("abc")
```

The optional `match` argument checks that the error message contains the given text.

### Fixtures

When several tests need the same set-up, write it once as a **fixture**. A fixture is a function marked with `@pytest.fixture`. A test gets its result by naming the fixture as a parameter:

```python
# file: test_fixture.py
import pytest

@pytest.fixture
def stops():
    return ["Lisbon", "Porto", "Faro"]

def test_first_stop(stops):
    assert stops[0] == "Lisbon"

def test_stop_count(stops):
    assert len(stops) == 3
```

Pytest runs the fixture before each test that asks for it, so every test gets its own fresh list.

### Testing files with tmp_path

Tests that write files shouldn't leave a mess in your project. The built-in `tmp_path` fixture gives each test a fresh temporary folder (a `Path` object, lesson 2.02):

```python
# file: test_files.py
def test_write_and_read(tmp_path):
    file = tmp_path / "notes.txt"
    file.write_text("Day 1: Lisbon\n", encoding="utf-8")

    assert file.exists()
    assert file.read_text(encoding="utf-8") == "Day 1: Lisbon\n"
```

Pytest creates the folder for you and cleans old ones automatically.

### parametrize

To run the same test with many inputs, use `@pytest.mark.parametrize`. It takes the names of the arguments and a list of values:

```python
# file: test_params.py
import pytest
from trips import total_cost

@pytest.mark.parametrize(
    "days, price, expected",
    [
        (1, 100, 100),
        (3, 90, 270),
        (0, 50, 0),
    ],
)
def test_total_cost_cases(days, price, expected):
    assert total_cost(days, price) == expected
```

Pytest runs the function once for each row and reports each case as a separate test. If one row fails, you see exactly which one.

:::tip
A good test is small, tests one thing, and has a name that says what is expected: `test_parse_days_rejects_zero`. When it fails, the name alone should tell you what is wrong.
:::

## 🛠 Try it

1. Install pytest in your venv and check that `python3 -m pytest --version` works.
2. Write `is_even(n)` in `numbers_tools.py`, and a test file `test_numbers_tools.py` with two tests: `is_even(4)` is true and `is_even(7)` is false. Expected result: `2 passed`.
3. Add a test that checks `parse_days("0")` raises `ValueError`, using `pytest.raises`. Expected result: it passes.
4. Rewrite your tests for `is_even` as one parametrized test with the cases `(2, True)`, `(3, False)`, `(0, True)`. Expected result: `3 passed`.

:::solution
```python
# file: numbers_tools.py
def is_even(n):
    return n % 2 == 0
```

```python
# file: test_numbers_tools.py
import pytest
from numbers_tools import is_even

# 2.
def test_four_is_even():
    assert is_even(4)

def test_seven_is_not_even():
    assert not is_even(7)

# 3.
from trips import parse_days

def test_zero_days_rejected():
    with pytest.raises(ValueError):
        parse_days("0")

# 4.
@pytest.mark.parametrize("n, expected", [(2, True), (3, False), (0, True)])
def test_is_even_cases(n, expected):
    assert is_even(n) == expected
```

Run `python3 -m pytest`. Expect `6 passed` (2 + 1 + 3 tests in this file).
:::

## ⚠️ Common mistakes

- **Wrong file or function name.** Pytest only finds `test_*.py` files and `test_*` functions. A file called `trips_test.py` or a function `check_total()` is ignored, and pytest says `no tests ran`.
- **Forgetting `assert`.** `total_cost(3, 90) == 270` alone checks nothing. Without `assert`, the test always passes.
- **Import errors.** If `from trips import total_cost` fails with `ModuleNotFoundError: No module named 'trips'`, run pytest from the folder that contains `trips.py`, and check the file name.
- **`pytest: command not found`.** Pytest is not installed in the active environment. Activate your venv and install it, or use `python3 -m pytest`.
- **Comparing floats with `==`.** `assert 0.1 + 0.2 == 0.3` fails (lesson 1.08). Use `assert 0.1 + 0.2 == pytest.approx(0.3)`.

## ❓ Quiz

```quiz
- question: Which function name will pytest find and run automatically?
  options: ["check_total", "total_test", "test_total"]
  answer: 2
  explanation: "Pytest collects functions whose names start with `test_`, in files named `test_*.py`."
- question: What makes a test fail?
  options: ["A failed `assert`, or an unhandled exception in the test", "Printing something to the screen", "Using more than one `assert`"]
  answer: 0
  explanation: "An `assert` that is false, or any unexpected exception, marks the test as failed."
- question: "What does `with pytest.raises(ValueError):` check?"
  options: ["That no error happens in the block", "That a `ValueError` happens inside the block", "That the block returns a `ValueError` object"]
  answer: 1
  explanation: "The test passes only if the code in the block raises `ValueError`."
- question: What is a pytest fixture for?
  options: ["To skip a test", "To measure how long a test takes", "To prepare data or objects that several tests need"]
  answer: 2
  explanation: "A fixture is a reusable set-up function. Tests receive its result by naming it as a parameter."
- question: "`@pytest.mark.parametrize` with 3 rows is used on one test function. How many tests does pytest report?"
  options: ["1", "3", "0"]
  answer: 1
  explanation: "Pytest runs the function once per row and reports each case separately."
```

## 🧾 Recap

- Tests check your code automatically and protect you when you change it.
- Install pytest in your venv. Name files `test_*.py` and functions `test_*`, and use plain `assert`.
- Run `python3 -m pytest`. Dots are passes, `F` is a failure, and the `E` lines show the real values.
- `pytest.raises(SomeError)` checks that an exception is raised.
- `@pytest.fixture` shares set-up, `tmp_path` gives a temporary folder, and `@pytest.mark.parametrize` runs one test with many inputs.
