---
title: "Boss: Travel expense tracker"
summary: Build a command-line tracker for travel expenses that validates input, saves to JSON and exports to CSV, using everything from Section 1.
---

## 🎯 Goal

This is the final challenge of the section. You will build a complete program that does something useful: it keeps track of what you spend on a trip, and it remembers the data between runs.

In this level you will:

- set up a new project with its own virtual environment
- split a program into two modules, with all code in small functions
- validate user input with `try`, `except` and loops
- save and load data as JSON, and export it as CSV

## 📖 Explanation

### The program

You will build a **travel expense tracker**: a program that you control by typing commands. Each expense has a date, a category (such as `food`, `transport` or `stay`), an amount and a short note. The program saves them in a file called `expenses.json`, so they are still there the next time you start it.

This is a sample session. Your program should behave in the same way. The text after `>` or after a question is what the user types:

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

Notice what happens with wrong input: the program doesn't crash. It prints a short message and asks again.

### Requirements

**Structure**

- [ ] A new project folder with its own virtual environment (lesson 1.02)
- [ ] Two files: `storage.py` (loading, saving and exporting) and `tracker.py` (the menu and the commands)
- [ ] `tracker.py` imports from `storage.py`, and starts the program with `if __name__ == "__main__":`
- [ ] All code is in functions with one job each. The only global names are constants, such as the file path
- [ ] No classes, no type hints and no packages from pip

**Data**

- [ ] The data is a list of dictionaries with the keys `date` (ISO text such as `"2026-05-01"`), `category`, `amount` (a float) and `note`
- [ ] The program saves to `expenses.json` after every change (`add` and `delete`), so nothing is lost when the user presses `Ctrl + C`
- [ ] A missing `expenses.json` means an empty list. A broken one prints a clear message and starts with an empty list, without changing the file until the next save

**Commands** (in a `while True` loop)

- [ ] `add`, `list`, `total`, `summary`, `delete`, `export` and `quit`
- [ ] An unknown command prints a short help line
- [ ] `list` numbers the expenses from 1, `summary` shows the total of each category sorted by category, and `delete` uses the number shown in `list`
- [ ] `export` writes `expenses.csv`
- [ ] Amounts are shown with two decimals

**Robust input**

- [ ] The amount is asked again until it is a positive number
- [ ] The date is asked again until `date.fromisoformat()` accepts it
- [ ] `delete` checks the number, and the program never crashes on a typing mistake

:::note
Boss level 2.B will take this program and improve it with classes, tests and type hints. Clear functions with one job each matter more than extra features, because they will be easy to move later.
:::

## 🛠 Try it

Build the program in six steps. After each step you can run something, so you always know that the program works before you go on. Try each step yourself first, and open the solution only to check or if you are stuck.

### Step 1: The project and the storage module

Create a folder `travel-expenses`, open it in VS Code, and create a virtual environment in it. Then write `storage.py` with two functions: `load_expenses()` returns the saved list (an empty list when `expenses.json` doesn't exist, or is broken, with a message), and `save_expenses(expenses)` writes the list to the file. Find the file next to the script, not in the current folder.

When you are ready, run `python3 -c "import storage; print(storage.load_expenses())"`. Expected output: `[]`

:::tip
Hint: lesson 1.22 has the pattern for loading with a missing or broken file, and lesson 1.21 shows `Path(__file__).parent`.
:::

:::solution
In the terminal (macOS and Linux):

```bash
mkdir travel-expenses
cd travel-expenses
python3 -m venv .venv
source .venv/bin/activate
```

On Windows, use `py -m venv .venv` and then `.venv\Scripts\Activate.ps1`. The program needs no packages from pip, but a project of its own always gets its own environment. Then create `storage.py`:

```python
# file: storage.py
import json
from pathlib import Path

DATA_FILE = Path(__file__).parent / "expenses.json"


def load_expenses():
    """Return the saved expenses. A missing or broken file gives []."""
    try:
        with open(DATA_FILE, encoding="utf-8") as file:
            return json.load(file)
    except FileNotFoundError:
        return []
    except json.JSONDecodeError:
        print(f"{DATA_FILE.name} is broken, starting with an empty list.")
        return []


def save_expenses(expenses):
    """Write all expenses to the JSON file."""
    with open(DATA_FILE, "w", encoding="utf-8") as file:
        json.dump(expenses, file, indent=2, ensure_ascii=False)
```

`DATA_FILE` is a constant: the path of `expenses.json` next to `storage.py`. A missing file gives `[]` without a message, because that is normal on the first run. Broken JSON prints a message and also gives `[]`. The broken file stays untouched until the program saves.

Check it:

```bash
python3 -c "import storage; print(storage.load_expenses())"
```

```text
[]
```
:::

### Step 2: The menu loop with list and quit

Create `tracker.py`. It imports `load_expenses` from `storage`, and its `main()` function loads the expenses, prints a title and the help line, and runs a `while True` loop that asks for a command with the prompt `> `. Normalise the command with `strip()` and `lower()`. Write the commands `list` and `quit`, and for everything else print `Unknown command.` followed by the help line. Write `format_expense(number, expense)` (one line of the list) and `list_expenses(expenses)` as separate functions. The amount uses two decimals.

Run `python3 tracker.py` and type `list`, `help` and `quit`.

:::tip
Hint: put each command in a branch of one `if` / `elif` / `else` chain. Format a line with an f-string: `{expense['amount']:>8.2f}` aligns a number with two decimals (lesson 1.06), and `enumerate(..., start=1)` numbers the lines (lesson 1.12).
:::

:::solution
The whole `tracker.py` at this step:

```python
# file: tracker.py
from storage import load_expenses

HELP = "Commands: add, list, total, summary, delete, export, quit"


def format_expense(number, expense):
    """Return one line of the list."""
    return (
        f"{number}. {expense['date']}  {expense['category']:<10}"
        f"{expense['amount']:>8.2f}  {expense['note']}"
    )


def list_expenses(expenses):
    """Print all expenses, numbered from 1."""
    if not expenses:
        print("No expenses yet.")
        return
    for number, expense in enumerate(expenses, start=1):
        print(format_expense(number, expense))


def main():
    expenses = load_expenses()
    print("Travel expense tracker")
    print(HELP)
    while True:
        command = input("> ").strip().lower()
        if command == "quit":
            print("Goodbye!")
            break
        elif command == "list":
            list_expenses(expenses)
        else:
            print(f"Unknown command. {HELP}")


if __name__ == "__main__":
    main()
```

Output of a run (the user types `list`, `help` and `quit`):

```text
Travel expense tracker
Commands: add, list, total, summary, delete, export, quit
> list
No expenses yet.
> help
Unknown command. Commands: add, list, total, summary, delete, export, quit
> quit
Goodbye!
```

`main()` is a loop with one branch for each command. The `else` branch catches every unknown command. The list is empty, because nothing was saved yet.
:::

### Step 3: Add an expense, with validated input

Write three functions that ask until the answer is valid: `ask_date()` (accept only what `date.fromisoformat()` accepts, and return it as ISO text), `ask_category()` (not empty, lowercase) and `ask_amount()` (a number greater than zero). Then write `add_expense(expenses)`: it asks for the four values (date, category, amount, note), appends the expense, **saves** and prints `Added: ` with the category and the amount. Add the `add` command to `main()`.

Run it, add two expenses (type `abc` as the first amount), and then type `list` and `quit`.

:::tip
Hint: `ask_amount()` has the same shape as the loop in lesson 1.19: `while True`, `try` / `except ValueError` with `continue`, and an `if` for the number that is converted but not valid. Don't use today's date: the user always types the date.
:::

:::solution
In `tracker.py`, replace the imports at the top with:

```python
# tracker.py
import math
from datetime import date

from storage import load_expenses, save_expenses
```

Add these functions above `main()`:

```python
# tracker.py
def ask_date():
    """Ask until the user types a real date. Return it as ISO text."""
    while True:
        text = input("Date (YYYY-MM-DD): ").strip()
        try:
            return date.fromisoformat(text).isoformat()
        except ValueError:
            print("Please type a real date, such as 2026-05-01.")


def ask_category():
    """Ask until the user types a category. Return it in lowercase."""
    while True:
        category = input("Category: ").strip().lower()
        if category:
            return category
        print("Please type a category, such as food.")


def ask_amount():
    """Ask until the user types a positive number. Return a float."""
    while True:
        text = input("Amount: ").strip()
        try:
            amount = float(text)
        except ValueError:
            print("Please type a number, such as 12.50.")
            continue
        # float() also accepts "nan" and "inf", so check for those
        if not math.isfinite(amount) or amount <= 0:
            print("The amount must be greater than zero.")
            continue
        return amount


def add_expense(expenses):
    """Ask for one expense, add it and save."""
    expense = {
        "date": ask_date(),
        "category": ask_category(),
        "amount": ask_amount(),
        "note": input("Note: ").strip(),
    }
    expenses.append(expense)
    save_expenses(expenses)
    print(f"Added: {expense['category']} {expense['amount']:.2f}")
```

In `main()`, add this branch before the `else`:

```python
# tracker.py, in main()
        elif command == "add":
            add_expense(expenses)
```

Output of a run (the user types `add`, the values below, `list` and `quit`):

```text
Travel expense tracker
Commands: add, list, total, summary, delete, export, quit
> add
Date (YYYY-MM-DD): 2026-05-01
Category: food
Amount: abc
Please type a number, such as 12.50.
Amount: 12.5
Note: Pastel de nata
Added: food 12.50
> add
Date (YYYY-MM-DD): 2026-05-02
Category: transport
Amount: 3
Note: Tram 28
Added: transport 3.00
> list
1. 2026-05-01  food         12.50  Pastel de nata
2. 2026-05-02  transport     3.00  Tram 28
> quit
Goodbye!
```

`date.fromisoformat(text).isoformat()` checks the date and also gives the date in the standard form. `math.isfinite()` rejects `nan` and `inf`, which `float()` accepts as text. The expenses are saved inside `add_expense()`, so the data is in `expenses.json` even if the program is stopped right after.
:::

### Step 4: Total and summary

Write `total_amount(expenses)` that returns the sum of all amounts. Write `totals_by_category(expenses)` that returns a dictionary with the total of each category, and `show_summary(expenses)` that prints the totals sorted by category. Add the commands `total` (it prints `Total: ` and the sum with two decimals) and `summary` to `main()`.

Run the program again. The expenses from step 3 should still be there. Type `total`, `summary` and `quit`.

:::tip
Hint: `.get(category, 0)` gives the total so far (lesson 1.14), and `sorted(totals)` gives the categories in order.
:::

:::solution
Add these functions above `main()` in `tracker.py`:

```python
# tracker.py
def total_amount(expenses):
    """Return the sum of all amounts."""
    return sum([expense["amount"] for expense in expenses])


def totals_by_category(expenses):
    """Return a dictionary: category -> total amount."""
    totals = {}
    for expense in expenses:
        category = expense["category"]
        totals[category] = totals.get(category, 0) + expense["amount"]
    return totals


def show_summary(expenses):
    """Print the total of each category, sorted by category."""
    totals = totals_by_category(expenses)
    if not totals:
        print("No expenses yet.")
        return
    for category in sorted(totals):
        print(f"{category:<10}{totals[category]:>8.2f}")
```

Add these branches in `main()`, before the `else`:

```python
# tracker.py, in main()
        elif command == "total":
            print(f"Total: {total_amount(expenses):.2f}")
        elif command == "summary":
            show_summary(expenses)
```

Output of a run (the user types `total`, `summary` and `quit`):

```text
Travel expense tracker
Commands: add, list, total, summary, delete, export, quit
> total
Total: 15.50
> summary
food         12.50
transport     3.00
> quit
Goodbye!
```

`totals_by_category()` only calculates, and `show_summary()` only prints. Each function has one job, and that makes them easy to reuse later.
:::

### Step 5: Delete an expense

Write `delete_expense(expenses)`. It asks `Number to delete: `, checks that the answer is a whole number from 1 to the number of expenses, removes that expense, **saves**, and prints `Deleted: ` with the date and the category. For a wrong number it prints a message and returns to the menu. Add the `delete` command.

Run `list`, `delete` with the number `5`, `delete` with `2`, and `list` again.

:::tip
Hint: the list shows numbers from 1, but list positions start at 0, so use `pop(number - 1)`. A chained comparison `1 <= number <= len(expenses)` checks the range (lesson 1.08).
:::

:::solution
Add this function above `main()` in `tracker.py`:

```python
# tracker.py
def delete_expense(expenses):
    """Ask for the number shown in the list and delete that expense."""
    if not expenses:
        print("No expenses yet.")
        return
    text = input("Number to delete: ").strip()
    try:
        number = int(text)
    except ValueError:
        print("Please type the number shown in the list.")
        return
    if not 1 <= number <= len(expenses):
        print(f"There is no expense number {number}.")
        return
    removed = expenses.pop(number - 1)
    save_expenses(expenses)
    print(f"Deleted: {removed['date']} {removed['category']}")
```

Add this branch in `main()`, before the `else`:

```python
# tracker.py, in main()
        elif command == "delete":
            delete_expense(expenses)
```

Output of a run (the user types `list`, `delete`, `5`, `delete`, `2`, `list` and `quit`):

```text
Travel expense tracker
Commands: add, list, total, summary, delete, export, quit
> list
1. 2026-05-01  food         12.50  Pastel de nata
2. 2026-05-02  transport     3.00  Tram 28
> delete
Number to delete: 5
There is no expense number 5.
> delete
Number to delete: 2
Deleted: 2026-05-02 transport
> list
1. 2026-05-01  food         12.50  Pastel de nata
> quit
Goodbye!
```
:::

### Step 6: Export to CSV

Add `export_csv(expenses)` to `storage.py`. It writes `expenses.csv` next to the script, with a header row and one row for each expense, and returns the file name. Add the command `export` to `main()`, which prints `Exported ` and the number of expenses, `expenses to ` and the file name.

Run the program, add one more expense, type `export` and open `expenses.csv`.

:::tip
Hint: `csv.DictWriter` writes a list of dictionaries (lesson 1.22). Open the file with `newline=""`.
:::

:::solution
In `storage.py`, replace the top of the file (the imports and the constants) with:

```python
# file: storage.py (top of the file)
import csv
import json
from pathlib import Path

BASE_DIR = Path(__file__).parent
DATA_FILE = BASE_DIR / "expenses.json"
CSV_FILE = BASE_DIR / "expenses.csv"
FIELDS = ["date", "category", "amount", "note"]
```

Add this function at the end of `storage.py`:

```python
# storage.py
def export_csv(expenses):
    """Write all expenses to the CSV file and return the file name."""
    with open(CSV_FILE, "w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(expenses)
    return CSV_FILE.name
```

In `tracker.py`, change the `storage` import to:

```python
# tracker.py
import math
from datetime import date

from storage import export_csv, load_expenses, save_expenses
```

Add this branch in `main()`, before the `else`:

```python
# tracker.py, in main()
        elif command == "export":
            name = export_csv(expenses)
            print(f"Exported {len(expenses)} expenses to {name}")
```

Output of a run (the user types `add`, the values below, `export` and `quit`):

```text
Travel expense tracker
Commands: add, list, total, summary, delete, export, quit
> add
Date (YYYY-MM-DD): 2026-05-02
Category: stay
Amount: 85
Note: Hotel, one night
Added: stay 85.00
> export
Exported 2 expenses to expenses.csv
> quit
Goodbye!
```

The file `expenses.csv` now contains:

```text
date,category,amount,note
2026-05-01,food,12.5,Pastel de nata
2026-05-02,stay,85.0,"Hotel, one night"
```

The note with a comma is in quotes. The `csv` module did that, so the file is still valid.
:::

### The complete program

Here are both files as they are after step 6, so you can compare them with yours.

```python
# file: storage.py
import csv
import json
from pathlib import Path

BASE_DIR = Path(__file__).parent
DATA_FILE = BASE_DIR / "expenses.json"
CSV_FILE = BASE_DIR / "expenses.csv"
FIELDS = ["date", "category", "amount", "note"]


def load_expenses():
    """Return the saved expenses. A missing or broken file gives []."""
    try:
        with open(DATA_FILE, encoding="utf-8") as file:
            return json.load(file)
    except FileNotFoundError:
        return []
    except json.JSONDecodeError:
        print(f"{DATA_FILE.name} is broken, starting with an empty list.")
        return []


def save_expenses(expenses):
    """Write all expenses to the JSON file."""
    with open(DATA_FILE, "w", encoding="utf-8") as file:
        json.dump(expenses, file, indent=2, ensure_ascii=False)


def export_csv(expenses):
    """Write all expenses to the CSV file and return the file name."""
    with open(CSV_FILE, "w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(expenses)
    return CSV_FILE.name
```

```python
# file: tracker.py
import math
from datetime import date

from storage import export_csv, load_expenses, save_expenses

HELP = "Commands: add, list, total, summary, delete, export, quit"


def format_expense(number, expense):
    """Return one line of the list."""
    return (
        f"{number}. {expense['date']}  {expense['category']:<10}"
        f"{expense['amount']:>8.2f}  {expense['note']}"
    )


def list_expenses(expenses):
    """Print all expenses, numbered from 1."""
    if not expenses:
        print("No expenses yet.")
        return
    for number, expense in enumerate(expenses, start=1):
        print(format_expense(number, expense))


def ask_date():
    """Ask until the user types a real date. Return it as ISO text."""
    while True:
        text = input("Date (YYYY-MM-DD): ").strip()
        try:
            return date.fromisoformat(text).isoformat()
        except ValueError:
            print("Please type a real date, such as 2026-05-01.")


def ask_category():
    """Ask until the user types a category. Return it in lowercase."""
    while True:
        category = input("Category: ").strip().lower()
        if category:
            return category
        print("Please type a category, such as food.")


def ask_amount():
    """Ask until the user types a positive number. Return a float."""
    while True:
        text = input("Amount: ").strip()
        try:
            amount = float(text)
        except ValueError:
            print("Please type a number, such as 12.50.")
            continue
        # float() also accepts "nan" and "inf", so check for those
        if not math.isfinite(amount) or amount <= 0:
            print("The amount must be greater than zero.")
            continue
        return amount


def add_expense(expenses):
    """Ask for one expense, add it and save."""
    expense = {
        "date": ask_date(),
        "category": ask_category(),
        "amount": ask_amount(),
        "note": input("Note: ").strip(),
    }
    expenses.append(expense)
    save_expenses(expenses)
    print(f"Added: {expense['category']} {expense['amount']:.2f}")


def total_amount(expenses):
    """Return the sum of all amounts."""
    return sum([expense["amount"] for expense in expenses])


def totals_by_category(expenses):
    """Return a dictionary: category -> total amount."""
    totals = {}
    for expense in expenses:
        category = expense["category"]
        totals[category] = totals.get(category, 0) + expense["amount"]
    return totals


def show_summary(expenses):
    """Print the total of each category, sorted by category."""
    totals = totals_by_category(expenses)
    if not totals:
        print("No expenses yet.")
        return
    for category in sorted(totals):
        print(f"{category:<10}{totals[category]:>8.2f}")


def delete_expense(expenses):
    """Ask for the number shown in the list and delete that expense."""
    if not expenses:
        print("No expenses yet.")
        return
    text = input("Number to delete: ").strip()
    try:
        number = int(text)
    except ValueError:
        print("Please type the number shown in the list.")
        return
    if not 1 <= number <= len(expenses):
        print(f"There is no expense number {number}.")
        return
    removed = expenses.pop(number - 1)
    save_expenses(expenses)
    print(f"Deleted: {removed['date']} {removed['category']}")


def main():
    expenses = load_expenses()
    print("Travel expense tracker")
    print(HELP)
    while True:
        command = input("> ").strip().lower()
        if command == "quit":
            print("Goodbye!")
            break
        elif command == "list":
            list_expenses(expenses)
        elif command == "add":
            add_expense(expenses)
        elif command == "total":
            print(f"Total: {total_amount(expenses):.2f}")
        elif command == "summary":
            show_summary(expenses)
        elif command == "delete":
            delete_expense(expenses)
        elif command == "export":
            name = export_csv(expenses)
            print(f"Exported {len(expenses)} expenses to {name}")
        else:
            print(f"Unknown command. {HELP}")


if __name__ == "__main__":
    main()
```

:::tip
Test your program like a user who makes mistakes: type a word for the amount, a negative amount, a date such as `2026-02-30`, `delete` with `99`, and a command that doesn't exist. Then stop the program with `Ctrl + C` and start it again. Your data must still be there. Finally, open `expenses.json` in VS Code, break it on purpose (delete a bracket), and start the program: it should say that the file is broken and start with an empty list.
:::

## 🧾 Recap

- A program of this size is split into modules: `storage.py` knows about files, and `tracker.py` knows about the user.
- Functions with one job each (`ask_date()`, `totals_by_category()`) are easier to write, test and change than one long block.
- `while True` with `try` / `except` and `continue` asks again until the input is valid.
- Load at the start and save after every change. A missing file means an empty list, and a broken file gets a clear message.
- JSON keeps the structure of the data, and CSV exports a flat table that a spreadsheet can open.

## ⚠️ Common mistakes

**Saving only when the program quits.**

If the user presses `Ctrl + C`, or the computer stops, `quit` never runs, and all new expenses are lost. Save inside `add_expense()` and `delete_expense()`, right after the change.

**Using the current folder instead of the script's folder.**

`open("expenses.json")` depends on the terminal's folder, so running the program from another folder creates a second file with the same name. Build the path from `Path(__file__).parent`, as `DATA_FILE` does.

**Comparing the number from `list` with a list index.**

`list` shows `1` for the first expense, but `expenses[1]` is the second one. Use `expenses.pop(number - 1)`.

**Catching too much around the conversion.**

Don't put the whole `add_expense()` in one `try`. Keep `try` around the conversion only (`float(text)`), and check the rest with `if`, so real bugs still show their error message.

## 🏁 Stretch goals

If you have time, make the tracker better. These extras have no solutions: you are ready to design them yourself.

- Add a command `search` that asks for a word and lists only the expenses whose note or category contains it.
- Add a `budget` command: ask for a limit, and print how much is left after the total. Save the limit in a second file.
- Let `list` accept a category, so `list food` shows only that category.
