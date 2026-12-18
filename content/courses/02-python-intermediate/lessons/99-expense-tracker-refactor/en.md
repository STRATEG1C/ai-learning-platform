---
title: "Boss: Refactor the expense tracker"
summary: Turn the Section 1 expense tracker into a tested, typed uv project with classes, custom errors and logging, and prove that it behaves the same.
---

## 🎯 Goal

This is the final challenge of Section 2. You will take the expense tracker from boss level 1.B, a working script with two files, dictionaries and `if` / `elif` chains, and rebuild it as a small professional project. The program keeps its behaviour. Its structure changes.

In this level you will:

- refactor a working program: change how it is built, not what it does
- model the data with a dataclass and an enum, and report problems with your own exceptions
- separate the logic (a class that never prints or reads input) from the user interface
- test the program with pytest, check its types with mypy and watch it with logging
- package it as a uv project with its own command, `expenses`

## 📖 Explanation

### What refactoring means

**Refactoring** means changing how code is built without changing what it does. The tracker of 1.B works, but it has weak points. An expense is a dictionary, so a typo such as `expense["amout"]` fails only when that line runs. The logic and the `print()` calls are mixed together, so you cannot reuse the logic without the screen. And nothing proves that the program still works after you change it.

A refactoring needs a safety net. In this level you have three: tests (lesson 2.15), type hints checked by mypy (lesson 2.11), and a direct comparison with the old program, which must print exactly the same text.

### The program: the same as 1.B

The new program has the same commands, prompts, messages and output formats as 1.B. This is the session from 1.B. The text after `> ` or after a question is what the user types. **The refactored program prints exactly this**:

```text
Travel expense tracker
Commands: add, list, total, summary, delete, export, quit
> add
Date (YYYY-MM-DD): 2026-13-01
Please type a real date, such as 2026-05-01.
Date (YYYY-MM-DD): 2026-05-01
Category: food
Amount: abc
Please type a number, such as 12.50.
Amount: 12.5
Note: Pastel de nata
Added: food 12.50
> add
Date (YYYY-MM-DD): 2026-05-02
Category: Transport
Amount: 3
Note: Tram 28
Added: transport 3.00
> add
Date (YYYY-MM-DD): 2026-05-02
Category: stay
Amount: 85
Note: Hotel, one night
Added: stay 85.00
> list
1. 2026-05-01  food         12.50  Pastel de nata
2. 2026-05-02  transport     3.00  Tram 28
3. 2026-05-02  stay         85.00  Hotel, one night
> total
Total: 100.50
> summary
food         12.50
stay         85.00
transport     3.00
> delete
Number to delete: 2
Deleted: 2026-05-02 transport
> export
Exported 2 expenses to expenses.csv
> list
1. 2026-05-01  food         12.50  Pastel de nata
2. 2026-05-02  stay         85.00  Hotel, one night
> quit
Goodbye!
```

### What may change

Only three things are different from 1.B, and each one has a reason:

- **The data file.** 1.B saved `expenses.json` next to the script. An installed command has no "next to the script", so the new program uses `expenses.json` in the **current folder**. The new option `--file` chooses another file. The CSV export goes next to the JSON file, with the ending `.csv`, so the default is still `expenses.csv`.
- **The categories.** 1.B accepted any text as a category. Now the categories are an enum (lesson 2.05): `food`, `transport`, `stay`, `shopping`, `tickets`, `health` and `other`. An unknown category is asked again:

  ```text
  Category: souvenirs
  Please choose one of: food, transport, stay, shopping, tickets, health, other.
  Category: other
  ```

- **New options.** `--file` and `-v` (or `--verbose`), which shows log messages.

The data format does not change, so a `expenses.json` written by 1.B loads in the new program (if it uses the seven categories above).

### The new structure

```text
expense-tracker/
├── pyproject.toml
├── README.md
├── src/expense_tracker/
│   ├── __init__.py
│   ├── __main__.py
│   ├── models.py
│   ├── errors.py
│   ├── storage.py
│   ├── tracker.py
│   └── cli.py
└── tests/
    ├── test_models.py
    ├── test_storage.py
    └── test_tracker.py
```

Each file has one job:

- `models.py`: the `Category` enum and the frozen `Expense` dataclass, which checks itself and converts to and from a dictionary.
- `errors.py`: a small hierarchy: `TrackerError`, with `InvalidExpenseError`, `ExpenseNotFoundError` and `StorageError` below it (lesson 2.06).
- `storage.py`: the class `JsonStorage`, which loads, saves and exports.
- `tracker.py`: the class `ExpenseTracker`, which holds the expenses and does the calculations. It has **no** `print`, no `input` and no files.
- `cli.py`: the only file that talks to the user: `argparse`, the command loop with `match`, the input loops, and one place that prints errors.
- `tests/`: pytest tests for the first three.

The rule that holds it together: **the user interface depends on the logic, and the logic does not know about the user interface.** `tracker.py` knows nothing about `cli.py`, so you can test it with plain function calls and reuse it in another program later.

:::note
The output in this level comes from uv 0.13, pytest 9.2 and mypy 2.4. Your versions, timings and paths will differ a little.
:::

### Requirements

**Project**

- [ ] A uv project `expense-tracker` in the src layout, with the package `expense_tracker` (lesson 2.14)
- [ ] A command `expenses` in `[project.scripts]`, and `python -m expense_tracker` works too
- [ ] `pytest` and `mypy` are development dependencies

**Code**

- [ ] `models.py`: a `Category` enum and a frozen `Expense` dataclass with `date`, `category`, `amount` and `note`. It rejects an amount that is not positive and finite, with `InvalidExpenseError`
- [ ] `Expense` converts with `to_dict()` and `from_dict()`, and the JSON format is the one of 1.B
- [ ] `errors.py`: `TrackerError` with the three subclasses
- [ ] `storage.py`: `JsonStorage` with `load()`, `save()` and `export_csv()`. A missing file gives an empty list, and a broken one raises `StorageError`
- [ ] `tracker.py`: `ExpenseTracker` with `add()`, `delete(number)`, `total()`, `summary()`, `__len__` and `__iter__`, and no input or output
- [ ] `cli.py`: `main()` with `--file` and `-v`, a `match` command loop, input loops with validation, and **one** place that catches `TrackerError`
- [ ] A broken data file prints the 1.B message, starts with an empty list and is not changed until the next save

**Quality**

- [ ] Every function and method has type hints, and `mypy --strict src tests` finds no problems
- [ ] `pytest` passes, with tests for the models, the storage and the tracker
- [ ] Every module with logic has a logger, and the important steps are logged at `DEBUG` or `INFO`

**Behaviour**

- [ ] The sample session above gives exactly the same output as 1.B, and so do wrong inputs (a bad date, `abc`, `-5`, `0`, `nan`, `inf`, `delete` with `99`, `0` and `abc`, an unknown command)

## 🛠 Try it

Build the project in six steps. Each step ends with something you can run: a command or the tests. Try each step yourself first, and open the solution only to check or if you are stuck. Every solution shows complete files, so you always know what the current version of a file is.

### Step 1: The project and an empty command

Create the project with `uv init --package --vcs none expense-tracker`, go into the folder and add `pytest` and `mypy` as development dependencies. Edit `pyproject.toml`: a description, `requires-python` set to `">=3.13"`, and a command `expenses` that calls `main` in `expense_tracker.cli`. Create `__main__.py` and a `tests` folder. Write a first `cli.py` whose `main()` prints the title `Travel expense tracker` and the help line.

Run `uv run expenses`. Expected output: the two lines of the title and the help line.

:::tip
Hint: lesson 2.14 shows `uv init --package`, `[project.scripts]` and `__main__.py`, and lesson 2.15 shows `uv add --dev`. The line `HELP = "Commands: add, list, total, summary, delete, export, quit"` is a constant in `cli.py`.
:::

:::solution
In the terminal:

```bash
uv init --package --vcs none expense-tracker
cd expense-tracker
uv add --dev pytest mypy
mkdir tests
```

The output of `uv add` ends with lines like these:

```text
 + mypy==2.4.1
 + pytest==9.2.0
```

Replace `pyproject.toml`. (uv may have added an `authors` line from your git settings. You may keep it.)

```toml
# file: pyproject.toml
[project]
name = "expense-tracker"
version = "0.1.0"
description = "A command-line tracker for travel expenses"
readme = "README.md"
requires-python = ">=3.13"
dependencies = []

[project.scripts]
expenses = "expense_tracker.cli:main"

[build-system]
requires = ["uv_build>=0.13.13,<0.14.0"]
build-backend = "uv_build"

[dependency-groups]
dev = [
    "mypy>=2.4.1",
    "pytest>=9.2.0",
]
```

`uv add --dev` wrote the `[dependency-groups]` part. Replace `src/expense_tracker/__init__.py` (uv wrote a starter `main()` there, which is not needed any more):

```python
# file: src/expense_tracker/__init__.py
"""A command-line tracker for travel expenses."""
```

Create `src/expense_tracker/__main__.py`:

```python
# file: src/expense_tracker/__main__.py
from expense_tracker.cli import main

if __name__ == "__main__":
    main()
```

Create the first `src/expense_tracker/cli.py`:

```python
# file: src/expense_tracker/cli.py
HELP = "Commands: add, list, total, summary, delete, export, quit"


def main() -> None:
    print("Travel expense tracker")
    print(HELP)
```

`README.md` was created by uv. Give it a few lines of your own:

```markdown
# expense-tracker

A command-line tracker for travel expenses. Run it with `uv run expenses`.
```

Run the command:

```bash
uv run expenses
```

```text
Travel expense tracker
Commands: add, list, total, summary, delete, export, quit
```

The first time, uv may print a few lines about building the project before this output. `uv run python -m expense_tracker` prints the same two lines. Check the types too:

```bash
uv run mypy --strict src
```

```text
Success: no issues found in 3 source files
```
:::

### Step 2: Errors and models, with tests

Create `errors.py` with `TrackerError` and its three subclasses. `ExpenseNotFoundError` takes the number and builds the message `There is no expense number 5.` itself.

Create `models.py`:

- the `Category` enum with the seven values from the Explanation (the value of `Category.FOOD` is `"food"`)
- a function `check_amount(amount)` that raises `InvalidExpenseError("The amount must be greater than zero.")` unless the amount is finite and greater than zero
- the frozen dataclass `Expense` with the fields `date` (a `datetime.date`), `category`, `amount` and `note`. `__post_init__` calls `check_amount()`. `to_dict()` returns the dictionary of 1.B, and the class method `from_dict()` builds an `Expense` from it, and raises `InvalidExpenseError` for a missing key, a bad date, an unknown category or a bad amount

Write `tests/test_models.py`: a valid expense, bad amounts with `parametrize`, a frozen expense, `to_dict()`, a round trip, and bad data for `from_dict()`.

Run `uv run pytest` and `uv run mypy --strict src tests`. Expected: `16 passed` and `Success: no issues found in 6 source files`.

:::tip
Hint: `from_dict()` should catch only `KeyError`, `TypeError` and `ValueError`: the `InvalidExpenseError` from `__post_init__` already has the right type, so let it pass. Use `raise ... from error` (lesson 2.06) to keep the original cause. Lesson 2.05 shows the dataclass and the enum, and lesson 2.15 shows `pytest.raises` and `parametrize`.
:::

:::solution
```python
# file: src/expense_tracker/errors.py
class TrackerError(Exception):
    """Base class for all errors of the expense tracker."""


class InvalidExpenseError(TrackerError):
    """An expense has a value that is not allowed."""


class ExpenseNotFoundError(TrackerError):
    """There is no expense with the given number."""

    def __init__(self, number: int) -> None:
        super().__init__(f"There is no expense number {number}.")
        self.number = number


class StorageError(TrackerError):
    """The data file could not be read or written."""
```

```python
# file: src/expense_tracker/models.py
import datetime
import logging
import math
from dataclasses import dataclass
from enum import Enum
from typing import Any

from .errors import InvalidExpenseError

logger = logging.getLogger(__name__)


class Category(Enum):
    FOOD = "food"
    TRANSPORT = "transport"
    STAY = "stay"
    SHOPPING = "shopping"
    TICKETS = "tickets"
    HEALTH = "health"
    OTHER = "other"


def check_amount(amount: float) -> None:
    """Raise InvalidExpenseError unless the amount is positive and finite."""
    # float() also accepts "nan" and "inf", so check for those
    if not math.isfinite(amount) or amount <= 0:
        logger.debug("Rejected amount %r", amount)
        raise InvalidExpenseError("The amount must be greater than zero.")


@dataclass(frozen=True)
class Expense:
    date: datetime.date
    category: Category
    amount: float
    note: str

    def __post_init__(self) -> None:
        check_amount(self.amount)

    def to_dict(self) -> dict[str, Any]:
        return {
            "date": self.date.isoformat(),
            "category": self.category.value,
            "amount": self.amount,
            "note": self.note,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "Expense":
        try:
            return cls(
                date=datetime.date.fromisoformat(data["date"]),
                category=Category(data["category"]),
                amount=float(data["amount"]),
                note=str(data["note"]),
            )
        except (KeyError, TypeError, ValueError) as error:
            logger.debug("Cannot read expense from %r", data)
            raise InvalidExpenseError(
                f"Invalid expense data: {data!r}"
            ) from error
```

A few decisions in this file:

- `check_amount()` is a function of its own, because the command line asks for the amount **before** it has the other fields, and it must use the same rule and the same message.
- `Expense` is frozen (lesson 2.05): once an expense exists, it cannot change into an invalid one.
- `from_dict()` is annotated with `-> "Expense"` in quotes. Inside the class body the name `Expense` does not exist yet, so Python 3.13 needs the quotes (mypy reads them as normal).
- `Category(data["category"])` looks up a member by its value, and raises `ValueError` for an unknown one. `from_dict()` turns every such problem into `InvalidExpenseError`.
- The `logger` (lesson 2.16) writes a debug message and does nothing else until the program configures logging in step 6.

```python
# file: tests/test_models.py
import dataclasses
import datetime

import pytest

from expense_tracker.errors import InvalidExpenseError
from expense_tracker.models import Category, Expense


def make_expense(amount: float = 12.5) -> Expense:
    return Expense(
        date=datetime.date(2026, 5, 1),
        category=Category.FOOD,
        amount=amount,
        note="Pastel de nata",
    )


def test_valid_expense() -> None:
    expense = make_expense()
    assert expense.amount == 12.5
    assert expense.category is Category.FOOD


@pytest.mark.parametrize(
    "amount", [0, -5, -0.01, float("nan"), float("inf"), float("-inf")]
)
def test_bad_amount_is_rejected(amount: float) -> None:
    with pytest.raises(InvalidExpenseError, match="greater than zero"):
        make_expense(amount)


def test_expense_is_frozen() -> None:
    expense = make_expense()
    with pytest.raises(dataclasses.FrozenInstanceError):
        setattr(expense, "amount", 1.0)


def test_to_dict_uses_plain_json_types() -> None:
    assert make_expense().to_dict() == {
        "date": "2026-05-01",
        "category": "food",
        "amount": 12.5,
        "note": "Pastel de nata",
    }


def test_from_dict_round_trip() -> None:
    expense = make_expense()
    assert Expense.from_dict(expense.to_dict()) == expense


@pytest.mark.parametrize(
    "changes",
    [
        {"date": "2026-13-01"},
        {"category": "souvenirs"},
        {"amount": "abc"},
        {"amount": -3},
        {"date": 20260501},
    ],
)
def test_from_dict_rejects_bad_data(changes: dict[str, object]) -> None:
    data = make_expense().to_dict() | changes
    with pytest.raises(InvalidExpenseError):
        Expense.from_dict(data)


def test_from_dict_rejects_missing_key() -> None:
    data = make_expense().to_dict()
    del data["note"]
    with pytest.raises(InvalidExpenseError):
        Expense.from_dict(data)
```

The helper `make_expense()` builds an expense, so each test shows only what it changes. `to_dict() | changes` joins two dictionaries. In the `parametrize` for `from_dict()`, each case replaces one value with a bad one.

Run the tests:

```bash
uv run pytest
```

```text
============================= test session starts ==============================
platform darwin -- Python 3.14.0, pytest-9.2.0, pluggy-1.7.0
rootdir: /private/tmp/claude-501/s/271440901848/scratchpad/s2boss/stage/expense-tracker
configfile: pyproject.toml
collected 16 items

tests/test_models.py ................                                    [100%]

============================== 16 passed in 0.01s ==============================
```

Then the types:

```bash
uv run mypy --strict src tests
```

```text
Success: no issues found in 6 source files
```
:::

### Step 3: The storage, with tests

Create `storage.py` with the class `JsonStorage`. Its `__init__` takes the `Path` of the JSON file and keeps it in `self.path`. It has three methods:

- `load()` returns a list of `Expense`. A missing file gives `[]`. A file that is not valid JSON, or has data that `Expense.from_dict()` rejects, raises `StorageError` with the message `expenses.json is broken` (with the real file name)
- `save(expenses)` writes the expenses to the file with the same JSON settings as 1.B: `indent=2` and `ensure_ascii=False`
- `export_csv(expenses)` writes the same file name with the ending `.csv`, with a header row, and returns its `Path`

Problems with reading or writing a file (`OSError`) also become `StorageError`. Write `tests/test_storage.py` with `tmp_path`: a missing file, a round trip, a file in the 1.B format, broken files (they must not be changed), a file that is not text and the CSV export.

Run `uv run pytest`. Expected: `24 passed`.

:::tip
Hint: `path.read_text()` and `path.with_suffix(".csv")` come from `pathlib` (lesson 1.25), and `csv.DictWriter` from lesson 1.26. `json.JSONDecodeError` is a kind of `ValueError`, so one `except ValueError` covers broken JSON and bad bytes. A fixture can build the storage with `tmp_path`.
:::

:::solution
```python
# file: src/expense_tracker/storage.py
import csv
import json
import logging
from collections.abc import Iterable
from pathlib import Path

from .errors import InvalidExpenseError, StorageError
from .models import Expense

logger = logging.getLogger(__name__)

FIELDS = ["date", "category", "amount", "note"]


class JsonStorage:
    """Keeps the expenses in a JSON file, and exports them to CSV."""

    def __init__(self, path: Path) -> None:
        self.path = path

    def load(self) -> list[Expense]:
        """Return the saved expenses. A missing file gives []."""
        try:
            text = self.path.read_text(encoding="utf-8")
            expenses = [Expense.from_dict(item) for item in json.loads(text)]
        except FileNotFoundError:
            logger.info("No file %s, starting empty", self.path)
            return []
        except OSError as error:
            raise StorageError(f"Cannot read {self.path.name}") from error
        except (ValueError, TypeError, InvalidExpenseError) as error:
            raise StorageError(f"{self.path.name} is broken") from error
        logger.info("Loaded %d expenses from %s", len(expenses), self.path)
        return expenses

    def save(self, expenses: Iterable[Expense]) -> None:
        """Write all expenses to the JSON file."""
        data = [expense.to_dict() for expense in expenses]
        try:
            with self.path.open("w", encoding="utf-8") as file:
                json.dump(data, file, indent=2, ensure_ascii=False)
        except OSError as error:
            raise StorageError(f"Cannot write {self.path.name}") from error
        logger.debug("Saved %d expenses to %s", len(data), self.path)

    def export_csv(self, expenses: Iterable[Expense]) -> Path:
        """Write all expenses to a CSV file and return its path."""
        csv_path = self.path.with_suffix(".csv")
        rows = [expense.to_dict() for expense in expenses]
        try:
            with csv_path.open("w", newline="", encoding="utf-8") as file:
                writer = csv.DictWriter(file, fieldnames=FIELDS)
                writer.writeheader()
                writer.writerows(rows)
        except OSError as error:
            raise StorageError(f"Cannot write {csv_path.name}") from error
        logger.info("Exported %d expenses to %s", len(rows), csv_path)
        return csv_path
```

Decisions: the path is a parameter, so the tests can use a temporary folder. A missing file is normal (the first run), so it gives an empty list and only a log message. The order of the `except` lines matters (lesson 2.06): `FileNotFoundError` is a kind of `OSError`, so it comes first. Text that is not valid UTF-8 is a `ValueError` too, so it counts as a broken file. `save()` and `export_csv()` accept any iterable of expenses, which will include the tracker itself. And every problem with the file becomes a `StorageError`, so the command line has only one kind of error to handle.

```python
# file: tests/test_storage.py
import datetime
from pathlib import Path

import pytest

from expense_tracker.errors import StorageError
from expense_tracker.models import Category, Expense
from expense_tracker.storage import JsonStorage


@pytest.fixture
def storage(tmp_path: Path) -> JsonStorage:
    return JsonStorage(tmp_path / "expenses.json")


@pytest.fixture
def expenses() -> list[Expense]:
    return [
        Expense(datetime.date(2026, 5, 1), Category.FOOD, 12.5, "Pastel"),
        Expense(datetime.date(2026, 5, 2), Category.STAY, 85.0, "Hotel, one"),
    ]


def test_missing_file_gives_empty_list(storage: JsonStorage) -> None:
    assert storage.load() == []


def test_round_trip(storage: JsonStorage, expenses: list[Expense]) -> None:
    storage.save(expenses)
    assert storage.load() == expenses


def test_loads_file_in_the_section_1_format(storage: JsonStorage) -> None:
    storage.path.write_text(
        '[{"date": "2026-05-01", "category": "food",'
        ' "amount": 12.5, "note": "Pastel de nata"}]',
        encoding="utf-8",
    )
    assert storage.load() == [
        Expense(
            datetime.date(2026, 5, 1), Category.FOOD, 12.5, "Pastel de nata"
        )
    ]


@pytest.mark.parametrize(
    "text",
    [
        "{not json",
        '{"date": "2026-05-01"}',
        '[{"date": "2026-05-01", "category": "souvenirs",'
        ' "amount": 5, "note": ""}]',
    ],
)
def test_broken_file_raises_and_is_not_changed(
    storage: JsonStorage, text: str
) -> None:
    storage.path.write_text(text, encoding="utf-8")
    with pytest.raises(StorageError, match="expenses.json is broken"):
        storage.load()
    assert storage.path.read_text(encoding="utf-8") == text


def test_file_that_is_not_text_is_broken(storage: JsonStorage) -> None:
    storage.path.write_bytes(b"\xff\xfe\x00")
    with pytest.raises(StorageError, match="is broken"):
        storage.load()


def test_export_csv(storage: JsonStorage, expenses: list[Expense]) -> None:
    path = storage.export_csv(expenses)
    assert path.name == "expenses.csv"
    assert path.read_text(encoding="utf-8").splitlines() == [
        "date,category,amount,note",
        "2026-05-01,food,12.5,Pastel",
        '2026-05-02,stay,85.0,"Hotel, one"',
    ]
```

The fixture `storage` gives each test its own empty folder through `tmp_path`. The test with broken files checks two things: the error, and that the file still has its old text.

```bash
uv run pytest
```

```text
============================= test session starts ==============================
platform darwin -- Python 3.14.0, pytest-9.2.0, pluggy-1.7.0
rootdir: /private/tmp/claude-501/s/271440901848/scratchpad/s2boss/stage/expense-tracker
configfile: pyproject.toml
collected 24 items

tests/test_models.py ................                                    [ 66%]
tests/test_storage.py ........                                           [100%]

============================== 24 passed in 0.02s ==============================
```
:::

### Step 4: The tracker, with tests

Create `tracker.py` with the class `ExpenseTracker`. Its `__init__` takes an optional iterable of expenses. It has `add(expense)`, `delete(number)` (the number is counted from 1, and it returns the deleted expense or raises `ExpenseNotFoundError`), `total()`, and `summary()`, which returns a dictionary from `Category` to the total of that category, sorted by the category name. Use a `defaultdict` for the totals. Add `__len__` and `__iter__`. The class must not call `print()` or `input()`, and must not touch any file.

Write `tests/test_tracker.py` with a fixture that builds a tracker with four expenses. Test the length and iteration, `add`, `delete` (the right expense goes, the numbers shift), deleting numbers that do not exist (`0`, `-1`, `5`, `99`, with `parametrize`), `total` and `summary`.

Run `uv run pytest`. Expected: `33 passed`.

:::tip
Hint: lesson 2.04 has `__len__` and lesson 2.07 has `__iter__` (it can simply return `iter()` of the inner list). Lesson 2.12 has `defaultdict`. For the summary, `sorted(totals.items(), key=...)` and `dict()` give a sorted dictionary.
:::

:::solution
```python
# file: src/expense_tracker/tracker.py
import logging
from collections import defaultdict
from collections.abc import Iterable, Iterator

from .errors import ExpenseNotFoundError
from .models import Category, Expense

logger = logging.getLogger(__name__)


class ExpenseTracker:
    """Holds the expenses and does the calculations. No input or output."""

    def __init__(self, expenses: Iterable[Expense] = ()) -> None:
        self._expenses = list(expenses)

    def __len__(self) -> int:
        return len(self._expenses)

    def __iter__(self) -> Iterator[Expense]:
        return iter(self._expenses)

    def add(self, expense: Expense) -> None:
        self._expenses.append(expense)
        logger.debug("Added an expense, now %d", len(self))

    def delete(self, number: int) -> Expense:
        """Delete the expense with this number (counted from 1)."""
        if not 1 <= number <= len(self._expenses):
            raise ExpenseNotFoundError(number)
        removed = self._expenses.pop(number - 1)
        logger.debug("Deleted expense number %d", number)
        return removed

    def total(self) -> float:
        return sum(expense.amount for expense in self)

    def summary(self) -> dict[Category, float]:
        """Return the total of each category, sorted by category name."""
        totals: defaultdict[Category, float] = defaultdict(float)
        for expense in self:
            totals[expense.category] += expense.amount
        return dict(sorted(totals.items(), key=lambda item: item[0].value))
```

The list is stored in `self._expenses` with a leading underscore (lesson 2.03): code outside the class should use `add()` and `delete()`, which keep the rules in one place. `delete()` checks the number before it removes anything, so a wrong number changes nothing. `summary()` sorts by `item[0].value`, the text of the category, as 1.B sorted by the category text. Without the sort the order would follow the order of the expenses.

```python
# file: tests/test_tracker.py
import datetime

import pytest

from expense_tracker.errors import ExpenseNotFoundError
from expense_tracker.models import Category, Expense
from expense_tracker.tracker import ExpenseTracker


@pytest.fixture
def tracker() -> ExpenseTracker:
    return ExpenseTracker(
        [
            Expense(datetime.date(2026, 5, 1), Category.FOOD, 12.5, "Pastel"),
            Expense(datetime.date(2026, 5, 2), Category.TRANSPORT, 3, "Tram"),
            Expense(datetime.date(2026, 5, 2), Category.STAY, 85, "Hotel"),
            Expense(datetime.date(2026, 5, 3), Category.FOOD, 7.5, "Lunch"),
        ]
    )


def test_len_and_iteration(tracker: ExpenseTracker) -> None:
    assert len(tracker) == 4
    assert [expense.note for expense in tracker][0] == "Pastel"


def test_add(tracker: ExpenseTracker) -> None:
    expense = Expense(datetime.date(2026, 5, 4), Category.OTHER, 1, "Gift")
    tracker.add(expense)
    assert len(tracker) == 5
    assert list(tracker)[-1] == expense


def test_delete_returns_the_expense_and_renumbers(
    tracker: ExpenseTracker,
) -> None:
    removed = tracker.delete(2)
    assert removed.note == "Tram"
    assert [expense.note for expense in tracker] == [
        "Pastel",
        "Hotel",
        "Lunch",
    ]


@pytest.mark.parametrize("number", [0, -1, 5, 99])
def test_delete_unknown_number(tracker: ExpenseTracker, number: int) -> None:
    with pytest.raises(ExpenseNotFoundError, match=f"number {number}"):
        tracker.delete(number)
    assert len(tracker) == 4


def test_total(tracker: ExpenseTracker) -> None:
    assert tracker.total() == 108.0
    assert ExpenseTracker().total() == 0


def test_summary_is_sorted_by_category(tracker: ExpenseTracker) -> None:
    summary = tracker.summary()
    assert summary == {
        Category.FOOD: 20.0,
        Category.STAY: 85.0,
        Category.TRANSPORT: 3.0,
    }
    assert list(summary) == [Category.FOOD, Category.STAY, Category.TRANSPORT]
```

```bash
uv run pytest
```

```text
============================= test session starts ==============================
platform darwin -- Python 3.14.0, pytest-9.2.0, pluggy-1.7.0
rootdir: /private/tmp/claude-501/s/271440901848/scratchpad/s2boss/stage/expense-tracker
configfile: pyproject.toml
collected 33 items

tests/test_models.py ................                                    [ 48%]
tests/test_storage.py ........                                           [ 72%]
tests/test_tracker.py .........                                          [100%]

============================== 33 passed in 0.03s ==============================
```
:::

### Step 5: The command line

Create the real `cli.py`. It is the only file with `print()` and `input()`. Write these functions, each with one job (they are the functions of 1.B, now typed):

- `format_expense(number, expense)`, `list_expenses(tracker)` and `show_summary(tracker)`
- `ask_date()` (returns a `datetime.date`), `ask_category()` (returns a `Category`, and prints `Please choose one of: ...` for an unknown one) and `ask_amount()` (uses `check_amount()` and prints its message)
- `add_expense(tracker, storage)`, `delete_expense(tracker, storage)` and `export_expenses(tracker, storage)`. After `add` and `delete` they save
- `command_loop(tracker, storage)`: the loop with `match command:`, and **one** `try` / `except TrackerError` around the `match`, which prints the message of the error
- `load_tracker(storage)`: a broken file prints the message and the text `, starting with an empty list.`, and gives an empty tracker
- `parse_args()` with `--file` (a `Path`, default `expenses.json`) and `main()`

Run `uv run expenses` and type the whole session of the Explanation. The output must be the one shown there. Also run `uv run expenses --help`.

:::tip
Hint: the structure of `command_loop()` is the loop of lesson 2.10, with the command as one string: `match command:` with `case "list":` and so on, and `case _:` for the unknown command. A `return` inside the `match` leaves the loop. `if not tracker:` works because the tracker has `__len__` (lesson 2.04). Lesson 1.24 has `argparse`.
:::

:::solution
```python
# file: src/expense_tracker/cli.py
import argparse
import datetime
from collections.abc import Sequence
from pathlib import Path

from .errors import InvalidExpenseError, StorageError, TrackerError
from .models import Category, Expense, check_amount
from .storage import JsonStorage
from .tracker import ExpenseTracker

HELP = "Commands: add, list, total, summary, delete, export, quit"


def format_expense(number: int, expense: Expense) -> str:
    """Return one line of the list."""
    return (
        f"{number}. {expense.date.isoformat()}  "
        f"{expense.category.value:<10}"
        f"{expense.amount:>8.2f}  {expense.note}"
    )


def list_expenses(tracker: ExpenseTracker) -> None:
    """Print all expenses, numbered from 1."""
    if not tracker:
        print("No expenses yet.")
        return
    for number, expense in enumerate(tracker, start=1):
        print(format_expense(number, expense))


def ask_date() -> datetime.date:
    """Ask until the user types a real date."""
    while True:
        text = input("Date (YYYY-MM-DD): ").strip()
        try:
            return datetime.date.fromisoformat(text)
        except ValueError:
            print("Please type a real date, such as 2026-05-01.")


def ask_category() -> Category:
    """Ask until the user types one of the known categories."""
    names = ", ".join(category.value for category in Category)
    while True:
        text = input("Category: ").strip().lower()
        try:
            return Category(text)
        except ValueError:
            print(f"Please choose one of: {names}.")


def ask_amount() -> float:
    """Ask until the user types a positive number."""
    while True:
        text = input("Amount: ").strip()
        try:
            amount = float(text)
        except ValueError:
            print("Please type a number, such as 12.50.")
            continue
        try:
            check_amount(amount)
        except InvalidExpenseError as error:
            print(error)
            continue
        return amount


def add_expense(tracker: ExpenseTracker, storage: JsonStorage) -> None:
    """Ask for one expense, add it and save."""
    expense = Expense(
        date=ask_date(),
        category=ask_category(),
        amount=ask_amount(),
        note=input("Note: ").strip(),
    )
    tracker.add(expense)
    storage.save(tracker)
    print(f"Added: {expense.category.value} {expense.amount:.2f}")


def show_summary(tracker: ExpenseTracker) -> None:
    """Print the total of each category, sorted by category."""
    totals = tracker.summary()
    if not totals:
        print("No expenses yet.")
        return
    for category, total in totals.items():
        print(f"{category.value:<10}{total:>8.2f}")


def delete_expense(tracker: ExpenseTracker, storage: JsonStorage) -> None:
    """Ask for the number shown in the list and delete that expense."""
    if not tracker:
        print("No expenses yet.")
        return
    text = input("Number to delete: ").strip()
    try:
        number = int(text)
    except ValueError:
        print("Please type the number shown in the list.")
        return
    removed = tracker.delete(number)
    storage.save(tracker)
    print(f"Deleted: {removed.date.isoformat()} {removed.category.value}")


def export_expenses(tracker: ExpenseTracker, storage: JsonStorage) -> None:
    """Export all expenses to a CSV file."""
    path = storage.export_csv(tracker)
    print(f"Exported {len(tracker)} expenses to {path.name}")


def command_loop(tracker: ExpenseTracker, storage: JsonStorage) -> None:
    """Ask for commands until the user types quit."""
    print("Travel expense tracker")
    print(HELP)
    while True:
        command = input("> ").strip().lower()
        try:
            match command:
                case "quit":
                    print("Goodbye!")
                    return
                case "list":
                    list_expenses(tracker)
                case "add":
                    add_expense(tracker, storage)
                case "total":
                    print(f"Total: {tracker.total():.2f}")
                case "summary":
                    show_summary(tracker)
                case "delete":
                    delete_expense(tracker, storage)
                case "export":
                    export_expenses(tracker, storage)
                case _:
                    print(f"Unknown command. {HELP}")
        except TrackerError as error:
            print(error)


def load_tracker(storage: JsonStorage) -> ExpenseTracker:
    """Load the saved expenses. A broken file gives an empty tracker."""
    try:
        return ExpenseTracker(storage.load())
    except StorageError as error:
        print(f"{error}, starting with an empty list.")
        return ExpenseTracker()


def parse_args(argv: Sequence[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="expenses", description="Track your travel expenses."
    )
    parser.add_argument(
        "--file",
        type=Path,
        default=Path("expenses.json"),
        help="the JSON file with your expenses (default: expenses.json)",
    )
    return parser.parse_args(argv)


def main(argv: Sequence[str] | None = None) -> None:
    args = parse_args(argv)
    storage = JsonStorage(args.file)
    command_loop(load_tracker(storage), storage)
```

Decisions:

- The functions are the ones of 1.B, with the tracker and the storage passed as parameters instead of a global list. `format_expense()` uses `expense.category.value`, because formatting the enum member itself would give `Category.FOOD`.
- The error handling is in **one** place: the `except TrackerError` in `command_loop()`. `delete_expense()` does not check the range of the number. `tracker.delete()` raises `ExpenseNotFoundError`, and the loop prints its message, `There is no expense number 99.`, which is the message of 1.B. Every future error of the tracker or the storage gets a friendly message in the same way.
- `load_tracker()` catches `StorageError` only, because it must act at the start, before the loop exists. The broken file is not touched: nothing is saved until the user adds or deletes something.
- `main(argv=None)` passes its argument list to `argparse`, which uses the real command line when it is `None`.

Run the session. The output is the one in the Explanation:

```bash
uv run expenses
```

```text
Travel expense tracker
Commands: add, list, total, summary, delete, export, quit
> add
Date (YYYY-MM-DD): 2026-13-01
Please type a real date, such as 2026-05-01.
Date (YYYY-MM-DD): 2026-05-01
Category: food
Amount: abc
Please type a number, such as 12.50.
Amount: 12.5
Note: Pastel de nata
Added: food 12.50
> add
Date (YYYY-MM-DD): 2026-05-02
Category: Transport
Amount: 3
Note: Tram 28
Added: transport 3.00
> add
Date (YYYY-MM-DD): 2026-05-02
Category: stay
Amount: 85
Note: Hotel, one night
Added: stay 85.00
> list
1. 2026-05-01  food         12.50  Pastel de nata
2. 2026-05-02  transport     3.00  Tram 28
3. 2026-05-02  stay         85.00  Hotel, one night
> total
Total: 100.50
> summary
food         12.50
stay         85.00
transport     3.00
> delete
Number to delete: 2
Deleted: 2026-05-02 transport
> export
Exported 2 expenses to expenses.csv
> list
1. 2026-05-01  food         12.50  Pastel de nata
2. 2026-05-02  stay         85.00  Hotel, one night
> quit
Goodbye!
```

Now the help text:

```bash
uv run expenses --help
```

```text
usage: expenses [-h] [--file FILE]

Track your travel expenses.

options:
  -h, --help   show this help message and exit
  --file FILE  the JSON file with your expenses (default: expenses.json)
```
:::

### Step 6: Logging and the final checks

Add logging to `cli.py` (the other modules already have their loggers): a `logger`, the option `-v` / `--verbose`, and a `basicConfig()` call in `main()` with the level `DEBUG` for `-v` and `WARNING` otherwise. Log each command at `DEBUG`, and log the message of a failed command at `DEBUG` too, before it is printed.

Then run the final checks:

1. `uv run pytest` and `uv run mypy --strict src tests`: all tests pass, and mypy finds no problems.
2. Run `uv run expenses -v` and look at the log lines.
3. **Compare with 1.B.** Save the inputs of the sample session in a file `session.txt` (one line for each answer). Run it through both programs and compare the outputs.

:::tip
Hint: lesson 2.16 shows `basicConfig()` and `-v` in `main()`. The log messages go to the error stream, not to the normal output, so they do not change what the program prints. For the comparison, `program < session.txt` gives the program its input from a file, and `> old.txt` saves its output.
:::

:::solution
Only `cli.py` changes. The new lines are the `logging` import, the `logger`, the two `logger.debug()` calls in `command_loop()`, the `-v` option and the `basicConfig()` call:

```python
# file: src/expense_tracker/cli.py
import argparse
import datetime
import logging
from collections.abc import Sequence
from pathlib import Path

from .errors import InvalidExpenseError, StorageError, TrackerError
from .models import Category, Expense, check_amount
from .storage import JsonStorage
from .tracker import ExpenseTracker

logger = logging.getLogger(__name__)

HELP = "Commands: add, list, total, summary, delete, export, quit"


def format_expense(number: int, expense: Expense) -> str:
    """Return one line of the list."""
    return (
        f"{number}. {expense.date.isoformat()}  "
        f"{expense.category.value:<10}"
        f"{expense.amount:>8.2f}  {expense.note}"
    )


def list_expenses(tracker: ExpenseTracker) -> None:
    """Print all expenses, numbered from 1."""
    if not tracker:
        print("No expenses yet.")
        return
    for number, expense in enumerate(tracker, start=1):
        print(format_expense(number, expense))


def ask_date() -> datetime.date:
    """Ask until the user types a real date."""
    while True:
        text = input("Date (YYYY-MM-DD): ").strip()
        try:
            return datetime.date.fromisoformat(text)
        except ValueError:
            print("Please type a real date, such as 2026-05-01.")


def ask_category() -> Category:
    """Ask until the user types one of the known categories."""
    names = ", ".join(category.value for category in Category)
    while True:
        text = input("Category: ").strip().lower()
        try:
            return Category(text)
        except ValueError:
            print(f"Please choose one of: {names}.")


def ask_amount() -> float:
    """Ask until the user types a positive number."""
    while True:
        text = input("Amount: ").strip()
        try:
            amount = float(text)
        except ValueError:
            print("Please type a number, such as 12.50.")
            continue
        try:
            check_amount(amount)
        except InvalidExpenseError as error:
            print(error)
            continue
        return amount


def add_expense(tracker: ExpenseTracker, storage: JsonStorage) -> None:
    """Ask for one expense, add it and save."""
    expense = Expense(
        date=ask_date(),
        category=ask_category(),
        amount=ask_amount(),
        note=input("Note: ").strip(),
    )
    tracker.add(expense)
    storage.save(tracker)
    print(f"Added: {expense.category.value} {expense.amount:.2f}")


def show_summary(tracker: ExpenseTracker) -> None:
    """Print the total of each category, sorted by category."""
    totals = tracker.summary()
    if not totals:
        print("No expenses yet.")
        return
    for category, total in totals.items():
        print(f"{category.value:<10}{total:>8.2f}")


def delete_expense(tracker: ExpenseTracker, storage: JsonStorage) -> None:
    """Ask for the number shown in the list and delete that expense."""
    if not tracker:
        print("No expenses yet.")
        return
    text = input("Number to delete: ").strip()
    try:
        number = int(text)
    except ValueError:
        print("Please type the number shown in the list.")
        return
    removed = tracker.delete(number)
    storage.save(tracker)
    print(f"Deleted: {removed.date.isoformat()} {removed.category.value}")


def export_expenses(tracker: ExpenseTracker, storage: JsonStorage) -> None:
    """Export all expenses to a CSV file."""
    path = storage.export_csv(tracker)
    print(f"Exported {len(tracker)} expenses to {path.name}")


def command_loop(tracker: ExpenseTracker, storage: JsonStorage) -> None:
    """Ask for commands until the user types quit."""
    print("Travel expense tracker")
    print(HELP)
    while True:
        command = input("> ").strip().lower()
        logger.debug("Command: %r", command)
        try:
            match command:
                case "quit":
                    print("Goodbye!")
                    return
                case "list":
                    list_expenses(tracker)
                case "add":
                    add_expense(tracker, storage)
                case "total":
                    print(f"Total: {tracker.total():.2f}")
                case "summary":
                    show_summary(tracker)
                case "delete":
                    delete_expense(tracker, storage)
                case "export":
                    export_expenses(tracker, storage)
                case _:
                    print(f"Unknown command. {HELP}")
        except TrackerError as error:
            logger.debug("Command %r failed: %s", command, error)
            print(error)


def load_tracker(storage: JsonStorage) -> ExpenseTracker:
    """Load the saved expenses. A broken file gives an empty tracker."""
    try:
        return ExpenseTracker(storage.load())
    except StorageError as error:
        print(f"{error}, starting with an empty list.")
        return ExpenseTracker()


def parse_args(argv: Sequence[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="expenses", description="Track your travel expenses."
    )
    parser.add_argument(
        "--file",
        type=Path,
        default=Path("expenses.json"),
        help="the JSON file with your expenses (default: expenses.json)",
    )
    parser.add_argument(
        "-v",
        "--verbose",
        action="store_true",
        help="show log messages, including DEBUG",
    )
    return parser.parse_args(argv)


def main(argv: Sequence[str] | None = None) -> None:
    args = parse_args(argv)
    logging.basicConfig(
        level=logging.DEBUG if args.verbose else logging.WARNING,
        format="%(levelname)s %(name)s: %(message)s",
    )
    storage = JsonStorage(args.file)
    command_loop(load_tracker(storage), storage)
```

The checks:

```bash
uv run pytest
uv run mypy --strict src tests
```

```text
============================= test session starts ==============================
platform darwin -- Python 3.14.0, pytest-9.2.0, pluggy-1.7.0
rootdir: /private/tmp/claude-501/s/271440901848/scratchpad/s2boss/stage/expense-tracker
configfile: pyproject.toml
collected 33 items

tests/test_models.py ................                                    [ 48%]
tests/test_storage.py ........                                           [ 72%]
tests/test_tracker.py .........                                          [100%]

============================== 33 passed in 0.03s ==============================
```

```text
Success: no issues found in 10 source files
```

Run `uv run expenses -v` in a folder that has the two expenses from the session (the log lines go to the same terminal):

```text
INFO expense_tracker.storage: Loaded 2 expenses from expenses.json
Travel expense tracker
Commands: add, list, total, summary, delete, export, quit
> list
DEBUG expense_tracker.cli: Command: 'list'
1. 2026-05-01  food         12.50  Pastel de nata
2. 2026-05-02  stay         85.00  Hotel, one night
> add
DEBUG expense_tracker.cli: Command: 'add'
Date (YYYY-MM-DD): 2026-05-03
Category: souvenirs
Please choose one of: food, transport, stay, shopping, tickets, health, other.
Category: food
Amount: 0
DEBUG expense_tracker.models: Rejected amount 0.0
The amount must be greater than zero.
Amount: 4.5
Note: Coffee
DEBUG expense_tracker.tracker: Added an expense, now 3
DEBUG expense_tracker.storage: Saved 3 expenses to expenses.json
Added: food 4.50
> delete
DEBUG expense_tracker.cli: Command: 'delete'
Number to delete: 9
DEBUG expense_tracker.cli: Command 'delete' failed: There is no expense number 9.
There is no expense number 9.
> quit
DEBUG expense_tracker.cli: Command: 'quit'
Goodbye!
```

Each log line shows the level, the module that wrote it, and the message. Without `-v` only warnings are shown, so the program looks as before.

Now the comparison. Create `session.txt` in the project folder with the answers of the session:

```text
add
2026-13-01
2026-05-01
food
abc
12.5
Pastel de nata
add
2026-05-02
Transport
3
Tram 28
add
2026-05-02
stay
85
Hotel, one night
list
total
summary
delete
2
export
list
quit
```

Run both programs, each with an empty data file, and compare. On macOS and Linux:

```bash
# in the folder of the 1.B program
rm -f expenses.json
python3 tracker.py < ../expense-tracker/session.txt > ../old.txt

# in the folder expense-tracker
rm -f expenses.json
uv run expenses < session.txt > ../new.txt

diff ../old.txt ../new.txt
```

On Windows, use `del expenses.json` and `fc ..\old.txt ..\new.txt`. When the two files are the same, `diff` prints nothing. Try the same with wrong inputs: a bad date, `word`, `-5`, `0`, `nan`, `inf`, `delete` with `99`, `0` and `abc`, an unknown command and an empty line. The outputs are the same, with one allowed difference: the new program rejects an unknown category.

Also copy the `expenses.json` that 1.B wrote into the project folder and run `uv run expenses`. Type `list`: your old expenses are there.
:::

### The complete project

Here is every file of the finished project, so you can compare it with yours. Files that are not shown above are the same as in step 1.

```toml
# file: pyproject.toml
[project]
name = "expense-tracker"
version = "0.1.0"
description = "A command-line tracker for travel expenses"
readme = "README.md"
requires-python = ">=3.13"
dependencies = []

[project.scripts]
expenses = "expense_tracker.cli:main"

[build-system]
requires = ["uv_build>=0.13.13,<0.14.0"]
build-backend = "uv_build"

[dependency-groups]
dev = [
    "mypy>=2.4.1",
    "pytest>=9.2.0",
]
```

```markdown
# expense-tracker

A command-line tracker for travel expenses. Run it with `uv run expenses`.
```

```python
# file: src/expense_tracker/__init__.py
"""A command-line tracker for travel expenses."""
```

```python
# file: src/expense_tracker/__main__.py
from expense_tracker.cli import main

if __name__ == "__main__":
    main()
```

```python
# file: src/expense_tracker/errors.py
class TrackerError(Exception):
    """Base class for all errors of the expense tracker."""


class InvalidExpenseError(TrackerError):
    """An expense has a value that is not allowed."""


class ExpenseNotFoundError(TrackerError):
    """There is no expense with the given number."""

    def __init__(self, number: int) -> None:
        super().__init__(f"There is no expense number {number}.")
        self.number = number


class StorageError(TrackerError):
    """The data file could not be read or written."""
```

```python
# file: src/expense_tracker/models.py
import datetime
import logging
import math
from dataclasses import dataclass
from enum import Enum
from typing import Any

from .errors import InvalidExpenseError

logger = logging.getLogger(__name__)


class Category(Enum):
    FOOD = "food"
    TRANSPORT = "transport"
    STAY = "stay"
    SHOPPING = "shopping"
    TICKETS = "tickets"
    HEALTH = "health"
    OTHER = "other"


def check_amount(amount: float) -> None:
    """Raise InvalidExpenseError unless the amount is positive and finite."""
    # float() also accepts "nan" and "inf", so check for those
    if not math.isfinite(amount) or amount <= 0:
        logger.debug("Rejected amount %r", amount)
        raise InvalidExpenseError("The amount must be greater than zero.")


@dataclass(frozen=True)
class Expense:
    date: datetime.date
    category: Category
    amount: float
    note: str

    def __post_init__(self) -> None:
        check_amount(self.amount)

    def to_dict(self) -> dict[str, Any]:
        return {
            "date": self.date.isoformat(),
            "category": self.category.value,
            "amount": self.amount,
            "note": self.note,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "Expense":
        try:
            return cls(
                date=datetime.date.fromisoformat(data["date"]),
                category=Category(data["category"]),
                amount=float(data["amount"]),
                note=str(data["note"]),
            )
        except (KeyError, TypeError, ValueError) as error:
            logger.debug("Cannot read expense from %r", data)
            raise InvalidExpenseError(
                f"Invalid expense data: {data!r}"
            ) from error
```

```python
# file: src/expense_tracker/storage.py
import csv
import json
import logging
from collections.abc import Iterable
from pathlib import Path

from .errors import InvalidExpenseError, StorageError
from .models import Expense

logger = logging.getLogger(__name__)

FIELDS = ["date", "category", "amount", "note"]


class JsonStorage:
    """Keeps the expenses in a JSON file, and exports them to CSV."""

    def __init__(self, path: Path) -> None:
        self.path = path

    def load(self) -> list[Expense]:
        """Return the saved expenses. A missing file gives []."""
        try:
            text = self.path.read_text(encoding="utf-8")
            expenses = [Expense.from_dict(item) for item in json.loads(text)]
        except FileNotFoundError:
            logger.info("No file %s, starting empty", self.path)
            return []
        except OSError as error:
            raise StorageError(f"Cannot read {self.path.name}") from error
        except (ValueError, TypeError, InvalidExpenseError) as error:
            raise StorageError(f"{self.path.name} is broken") from error
        logger.info("Loaded %d expenses from %s", len(expenses), self.path)
        return expenses

    def save(self, expenses: Iterable[Expense]) -> None:
        """Write all expenses to the JSON file."""
        data = [expense.to_dict() for expense in expenses]
        try:
            with self.path.open("w", encoding="utf-8") as file:
                json.dump(data, file, indent=2, ensure_ascii=False)
        except OSError as error:
            raise StorageError(f"Cannot write {self.path.name}") from error
        logger.debug("Saved %d expenses to %s", len(data), self.path)

    def export_csv(self, expenses: Iterable[Expense]) -> Path:
        """Write all expenses to a CSV file and return its path."""
        csv_path = self.path.with_suffix(".csv")
        rows = [expense.to_dict() for expense in expenses]
        try:
            with csv_path.open("w", newline="", encoding="utf-8") as file:
                writer = csv.DictWriter(file, fieldnames=FIELDS)
                writer.writeheader()
                writer.writerows(rows)
        except OSError as error:
            raise StorageError(f"Cannot write {csv_path.name}") from error
        logger.info("Exported %d expenses to %s", len(rows), csv_path)
        return csv_path
```

```python
# file: src/expense_tracker/tracker.py
import logging
from collections import defaultdict
from collections.abc import Iterable, Iterator

from .errors import ExpenseNotFoundError
from .models import Category, Expense

logger = logging.getLogger(__name__)


class ExpenseTracker:
    """Holds the expenses and does the calculations. No input or output."""

    def __init__(self, expenses: Iterable[Expense] = ()) -> None:
        self._expenses = list(expenses)

    def __len__(self) -> int:
        return len(self._expenses)

    def __iter__(self) -> Iterator[Expense]:
        return iter(self._expenses)

    def add(self, expense: Expense) -> None:
        self._expenses.append(expense)
        logger.debug("Added an expense, now %d", len(self))

    def delete(self, number: int) -> Expense:
        """Delete the expense with this number (counted from 1)."""
        if not 1 <= number <= len(self._expenses):
            raise ExpenseNotFoundError(number)
        removed = self._expenses.pop(number - 1)
        logger.debug("Deleted expense number %d", number)
        return removed

    def total(self) -> float:
        return sum(expense.amount for expense in self)

    def summary(self) -> dict[Category, float]:
        """Return the total of each category, sorted by category name."""
        totals: defaultdict[Category, float] = defaultdict(float)
        for expense in self:
            totals[expense.category] += expense.amount
        return dict(sorted(totals.items(), key=lambda item: item[0].value))
```

```python
# file: src/expense_tracker/cli.py
import argparse
import datetime
import logging
from collections.abc import Sequence
from pathlib import Path

from .errors import InvalidExpenseError, StorageError, TrackerError
from .models import Category, Expense, check_amount
from .storage import JsonStorage
from .tracker import ExpenseTracker

logger = logging.getLogger(__name__)

HELP = "Commands: add, list, total, summary, delete, export, quit"


def format_expense(number: int, expense: Expense) -> str:
    """Return one line of the list."""
    return (
        f"{number}. {expense.date.isoformat()}  "
        f"{expense.category.value:<10}"
        f"{expense.amount:>8.2f}  {expense.note}"
    )


def list_expenses(tracker: ExpenseTracker) -> None:
    """Print all expenses, numbered from 1."""
    if not tracker:
        print("No expenses yet.")
        return
    for number, expense in enumerate(tracker, start=1):
        print(format_expense(number, expense))


def ask_date() -> datetime.date:
    """Ask until the user types a real date."""
    while True:
        text = input("Date (YYYY-MM-DD): ").strip()
        try:
            return datetime.date.fromisoformat(text)
        except ValueError:
            print("Please type a real date, such as 2026-05-01.")


def ask_category() -> Category:
    """Ask until the user types one of the known categories."""
    names = ", ".join(category.value for category in Category)
    while True:
        text = input("Category: ").strip().lower()
        try:
            return Category(text)
        except ValueError:
            print(f"Please choose one of: {names}.")


def ask_amount() -> float:
    """Ask until the user types a positive number."""
    while True:
        text = input("Amount: ").strip()
        try:
            amount = float(text)
        except ValueError:
            print("Please type a number, such as 12.50.")
            continue
        try:
            check_amount(amount)
        except InvalidExpenseError as error:
            print(error)
            continue
        return amount


def add_expense(tracker: ExpenseTracker, storage: JsonStorage) -> None:
    """Ask for one expense, add it and save."""
    expense = Expense(
        date=ask_date(),
        category=ask_category(),
        amount=ask_amount(),
        note=input("Note: ").strip(),
    )
    tracker.add(expense)
    storage.save(tracker)
    print(f"Added: {expense.category.value} {expense.amount:.2f}")


def show_summary(tracker: ExpenseTracker) -> None:
    """Print the total of each category, sorted by category."""
    totals = tracker.summary()
    if not totals:
        print("No expenses yet.")
        return
    for category, total in totals.items():
        print(f"{category.value:<10}{total:>8.2f}")


def delete_expense(tracker: ExpenseTracker, storage: JsonStorage) -> None:
    """Ask for the number shown in the list and delete that expense."""
    if not tracker:
        print("No expenses yet.")
        return
    text = input("Number to delete: ").strip()
    try:
        number = int(text)
    except ValueError:
        print("Please type the number shown in the list.")
        return
    removed = tracker.delete(number)
    storage.save(tracker)
    print(f"Deleted: {removed.date.isoformat()} {removed.category.value}")


def export_expenses(tracker: ExpenseTracker, storage: JsonStorage) -> None:
    """Export all expenses to a CSV file."""
    path = storage.export_csv(tracker)
    print(f"Exported {len(tracker)} expenses to {path.name}")


def command_loop(tracker: ExpenseTracker, storage: JsonStorage) -> None:
    """Ask for commands until the user types quit."""
    print("Travel expense tracker")
    print(HELP)
    while True:
        command = input("> ").strip().lower()
        logger.debug("Command: %r", command)
        try:
            match command:
                case "quit":
                    print("Goodbye!")
                    return
                case "list":
                    list_expenses(tracker)
                case "add":
                    add_expense(tracker, storage)
                case "total":
                    print(f"Total: {tracker.total():.2f}")
                case "summary":
                    show_summary(tracker)
                case "delete":
                    delete_expense(tracker, storage)
                case "export":
                    export_expenses(tracker, storage)
                case _:
                    print(f"Unknown command. {HELP}")
        except TrackerError as error:
            logger.debug("Command %r failed: %s", command, error)
            print(error)


def load_tracker(storage: JsonStorage) -> ExpenseTracker:
    """Load the saved expenses. A broken file gives an empty tracker."""
    try:
        return ExpenseTracker(storage.load())
    except StorageError as error:
        print(f"{error}, starting with an empty list.")
        return ExpenseTracker()


def parse_args(argv: Sequence[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="expenses", description="Track your travel expenses."
    )
    parser.add_argument(
        "--file",
        type=Path,
        default=Path("expenses.json"),
        help="the JSON file with your expenses (default: expenses.json)",
    )
    parser.add_argument(
        "-v",
        "--verbose",
        action="store_true",
        help="show log messages, including DEBUG",
    )
    return parser.parse_args(argv)


def main(argv: Sequence[str] | None = None) -> None:
    args = parse_args(argv)
    logging.basicConfig(
        level=logging.DEBUG if args.verbose else logging.WARNING,
        format="%(levelname)s %(name)s: %(message)s",
    )
    storage = JsonStorage(args.file)
    command_loop(load_tracker(storage), storage)
```

```python
# file: tests/test_models.py
import dataclasses
import datetime

import pytest

from expense_tracker.errors import InvalidExpenseError
from expense_tracker.models import Category, Expense


def make_expense(amount: float = 12.5) -> Expense:
    return Expense(
        date=datetime.date(2026, 5, 1),
        category=Category.FOOD,
        amount=amount,
        note="Pastel de nata",
    )


def test_valid_expense() -> None:
    expense = make_expense()
    assert expense.amount == 12.5
    assert expense.category is Category.FOOD


@pytest.mark.parametrize(
    "amount", [0, -5, -0.01, float("nan"), float("inf"), float("-inf")]
)
def test_bad_amount_is_rejected(amount: float) -> None:
    with pytest.raises(InvalidExpenseError, match="greater than zero"):
        make_expense(amount)


def test_expense_is_frozen() -> None:
    expense = make_expense()
    with pytest.raises(dataclasses.FrozenInstanceError):
        setattr(expense, "amount", 1.0)


def test_to_dict_uses_plain_json_types() -> None:
    assert make_expense().to_dict() == {
        "date": "2026-05-01",
        "category": "food",
        "amount": 12.5,
        "note": "Pastel de nata",
    }


def test_from_dict_round_trip() -> None:
    expense = make_expense()
    assert Expense.from_dict(expense.to_dict()) == expense


@pytest.mark.parametrize(
    "changes",
    [
        {"date": "2026-13-01"},
        {"category": "souvenirs"},
        {"amount": "abc"},
        {"amount": -3},
        {"date": 20260501},
    ],
)
def test_from_dict_rejects_bad_data(changes: dict[str, object]) -> None:
    data = make_expense().to_dict() | changes
    with pytest.raises(InvalidExpenseError):
        Expense.from_dict(data)


def test_from_dict_rejects_missing_key() -> None:
    data = make_expense().to_dict()
    del data["note"]
    with pytest.raises(InvalidExpenseError):
        Expense.from_dict(data)
```

```python
# file: tests/test_storage.py
import datetime
from pathlib import Path

import pytest

from expense_tracker.errors import StorageError
from expense_tracker.models import Category, Expense
from expense_tracker.storage import JsonStorage


@pytest.fixture
def storage(tmp_path: Path) -> JsonStorage:
    return JsonStorage(tmp_path / "expenses.json")


@pytest.fixture
def expenses() -> list[Expense]:
    return [
        Expense(datetime.date(2026, 5, 1), Category.FOOD, 12.5, "Pastel"),
        Expense(datetime.date(2026, 5, 2), Category.STAY, 85.0, "Hotel, one"),
    ]


def test_missing_file_gives_empty_list(storage: JsonStorage) -> None:
    assert storage.load() == []


def test_round_trip(storage: JsonStorage, expenses: list[Expense]) -> None:
    storage.save(expenses)
    assert storage.load() == expenses


def test_loads_file_in_the_section_1_format(storage: JsonStorage) -> None:
    storage.path.write_text(
        '[{"date": "2026-05-01", "category": "food",'
        ' "amount": 12.5, "note": "Pastel de nata"}]',
        encoding="utf-8",
    )
    assert storage.load() == [
        Expense(
            datetime.date(2026, 5, 1), Category.FOOD, 12.5, "Pastel de nata"
        )
    ]


@pytest.mark.parametrize(
    "text",
    [
        "{not json",
        '{"date": "2026-05-01"}',
        '[{"date": "2026-05-01", "category": "souvenirs",'
        ' "amount": 5, "note": ""}]',
    ],
)
def test_broken_file_raises_and_is_not_changed(
    storage: JsonStorage, text: str
) -> None:
    storage.path.write_text(text, encoding="utf-8")
    with pytest.raises(StorageError, match="expenses.json is broken"):
        storage.load()
    assert storage.path.read_text(encoding="utf-8") == text


def test_file_that_is_not_text_is_broken(storage: JsonStorage) -> None:
    storage.path.write_bytes(b"\xff\xfe\x00")
    with pytest.raises(StorageError, match="is broken"):
        storage.load()


def test_export_csv(storage: JsonStorage, expenses: list[Expense]) -> None:
    path = storage.export_csv(expenses)
    assert path.name == "expenses.csv"
    assert path.read_text(encoding="utf-8").splitlines() == [
        "date,category,amount,note",
        "2026-05-01,food,12.5,Pastel",
        '2026-05-02,stay,85.0,"Hotel, one"',
    ]
```

```python
# file: tests/test_tracker.py
import datetime

import pytest

from expense_tracker.errors import ExpenseNotFoundError
from expense_tracker.models import Category, Expense
from expense_tracker.tracker import ExpenseTracker


@pytest.fixture
def tracker() -> ExpenseTracker:
    return ExpenseTracker(
        [
            Expense(datetime.date(2026, 5, 1), Category.FOOD, 12.5, "Pastel"),
            Expense(datetime.date(2026, 5, 2), Category.TRANSPORT, 3, "Tram"),
            Expense(datetime.date(2026, 5, 2), Category.STAY, 85, "Hotel"),
            Expense(datetime.date(2026, 5, 3), Category.FOOD, 7.5, "Lunch"),
        ]
    )


def test_len_and_iteration(tracker: ExpenseTracker) -> None:
    assert len(tracker) == 4
    assert [expense.note for expense in tracker][0] == "Pastel"


def test_add(tracker: ExpenseTracker) -> None:
    expense = Expense(datetime.date(2026, 5, 4), Category.OTHER, 1, "Gift")
    tracker.add(expense)
    assert len(tracker) == 5
    assert list(tracker)[-1] == expense


def test_delete_returns_the_expense_and_renumbers(
    tracker: ExpenseTracker,
) -> None:
    removed = tracker.delete(2)
    assert removed.note == "Tram"
    assert [expense.note for expense in tracker] == [
        "Pastel",
        "Hotel",
        "Lunch",
    ]


@pytest.mark.parametrize("number", [0, -1, 5, 99])
def test_delete_unknown_number(tracker: ExpenseTracker, number: int) -> None:
    with pytest.raises(ExpenseNotFoundError, match=f"number {number}"):
        tracker.delete(number)
    assert len(tracker) == 4


def test_total(tracker: ExpenseTracker) -> None:
    assert tracker.total() == 108.0
    assert ExpenseTracker().total() == 0


def test_summary_is_sorted_by_category(tracker: ExpenseTracker) -> None:
    summary = tracker.summary()
    assert summary == {
        Category.FOOD: 20.0,
        Category.STAY: 85.0,
        Category.TRANSPORT: 3.0,
    }
    assert list(summary) == [Category.FOOD, Category.STAY, Category.TRANSPORT]
```

:::tip
Test the program like a user who makes mistakes: type a word for the amount, a negative amount, a date such as `2026-02-30`, `delete` with `99`, and a command that doesn't exist. Stop it with `Ctrl + C` and start it again: the data must still be there. Then break `expenses.json` on purpose (delete a bracket) and start the program: it says that the file is broken, starts with an empty list and leaves the file as it is until your next `add`.
:::

## 🧾 Recap

- Refactoring changes the structure, not the behaviour. Tests, types and a comparison with the old program are the safety net.
- A dataclass and an enum (`Expense`, `Category`) replace loose dictionaries and strings, and `__post_init__` keeps invalid data out.
- A small hierarchy of exceptions (`TrackerError` and its subclasses) lets the command line handle every expected problem in one place.
- The logic lives in classes with no input or output (`ExpenseTracker`, `JsonStorage`), so tests can call them directly. Only `cli.py` talks to the user.
- A uv project in the src layout has a `pyproject.toml`, a command in `[project.scripts]`, and `pytest` and `mypy` as development dependencies.
- Type hints with `mypy --strict` and logging at `DEBUG` or `INFO` help you to find problems before and while the program runs.

## ⚠️ Common mistakes

**Changing the behaviour while you refactor.** A message with a new wording, a different column width or a missing line looks harmless, but it means the program is no longer the same. Compare the output with the old program after every bigger change, as in step 6, and fix the new code, not the comparison.

**Putting `print()` or `input()` into the logic.** If `ExpenseTracker.add()` printed `Added: ...`, every test would print too, and you could not use the class in a program with another kind of interface. The class returns values or raises an error, and `cli.py` decides what to show.

**Formatting an enum member instead of its value.**

```python
from enum import Enum


class Category(Enum):
    FOOD = "food"


print(f"{Category.FOOD}")  # Category.FOOD
print(f"{Category.FOOD.value}")  # food
```

The first line shows the name of the member, not the text of 1.B. Use `.value` wherever the text is shown or saved.

**Leaving the hints out of the tests.** `mypy --strict src tests` checks the tests too:

```python
# file: tests/test_empty.py
from expense_tracker.tracker import ExpenseTracker


def test_empty():
    assert ExpenseTracker().total() == 0
```

You'll see an error like this:

```text
tests/test_empty.py:5: error: Function is missing a return type annotation  [no-untyped-def]
tests/test_empty.py:5: note: Use "-> None" if function does not return a value
```

A test function returns nothing, so write `def test_empty() -> None:`. Fixtures need a return type too, and parameters such as `tmp_path: Path`.

**Looking for the data in the wrong folder.** The new program uses `expenses.json` in the **current** folder. If you start `expenses` in another folder, it starts empty, and the old expenses look lost: they are in the file of the first folder. Start the program in the same folder each time, or give the file with `--file`.

## 🏁 Stretch goals

If you have time, make the tracker better. These extras have no solutions: you are ready to design them yourself.

- Define a `Storage` `Protocol` (lesson 2.11) with `load()`, `save()` and `export_csv()`, and write an `InMemoryStorage` that keeps the expenses in a list. Use it in the tests of the command loop, so they need no files.
- Add a `month` command, or a `--month 2026-05` option, that lists and totals only the expenses of one month. Use the `date` objects from lesson 1.23, and put the filter in `ExpenseTracker`.
- Show the totals in another currency with a live exchange-rate API (lesson 2.18). Keep the HTTP call in its own function, and replace it with a fake in the tests, so the tests never use the network.
