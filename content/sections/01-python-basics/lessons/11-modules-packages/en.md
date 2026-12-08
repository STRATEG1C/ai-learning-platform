---
title: Modules, packages, pip
summary: Split code into files, use the standard library, and install third-party packages with pip.
---

## 🎯 Goal

A real program is never one giant file. You split code into **modules**, reuse code written by others, and install extra libraries. This lesson shows how Python organises code, and how to install packages safely in your virtual environment.

After this lesson you will be able to:

- import modules and names from them, with aliases;
- use a few standard library modules: `random`, `datetime` and `pathlib`;
- write your own module and use it from another file;
- install a package with `pip` and record it in `requirements.txt`.

## 📖 Explanation

### Importing a module

A **module** is simply a Python file that you can use from another file. Python comes with a big collection of ready-made modules, called the **standard library**. Use `import` to load one:

```python
import math

print(math.sqrt(16))  # 4.0
print(math.pi)        # 3.141592653589793
```

After `import math`, you reach its contents with a dot: `math.sqrt`. If you only need a few names, use `from ... import`. Then you can use them without the module prefix:

```python
from math import sqrt, floor

print(sqrt(25))    # 5.0
print(floor(3.9))  # 3
```

You can give a module or a name a shorter **alias** with `as`:

```python
import datetime as dt

print(dt.date(2026, 11, 12))  # 2026-11-12
```

Put all imports at the top of the file, one per line. Prefer `import math` for clarity. Avoid `from math import *`, because you can't tell where a name comes from.

### Three useful standard modules

**`random`** makes random choices:

```python
import random

number = random.randint(1, 6)
print(1 <= number <= 6)  # True

stops = ["Lisbon", "Porto", "Faro"]
print(random.choice(stops) in stops)  # True
```

Every run gives a different `number`, so the examples above print only whether it is in the right range.

**`datetime`** works with dates and times:

```python
from datetime import date, timedelta

start = date(2026, 11, 12)
end = start + timedelta(days=10)
print(end)                    # 2026-11-22
print((end - start).days)     # 10
print(start.strftime("%d %B %Y"))  # 12 November 2026
```

`date.today()` gives today's date. `strftime` formats a date as text: `%d` is the day, `%B` the month name and `%Y` the year.

**`pathlib`** works with file and folder paths in a way that is the same on every operating system:

```python
from pathlib import Path

path = Path("notes") / "trip.txt"
print(path)         # notes/trip.txt
print(path.name)    # trip.txt
print(path.stem)    # trip
print(path.suffix)  # .txt
print(path.parent)  # notes
```

(On Windows, the first line shows `notes\trip.txt`.) You will use `pathlib` more in lesson 2.01.

### Your own module

Any `.py` file is a module. Create two files in the same folder. First, a module with some helpers:

```python
# file: journal_tools.py
def format_trip(city, days):
    return f"{city} ({days} days)"

def total_days(trips):
    total = 0
    for _, days in trips:
        total += days
    return total
```

(In `for _, days in trips`, each trip is a (city, days) pair. The underscore `_` is the convention for "I don't need this value".)

Second, a program that imports it. The module name is the file name without `.py`:

```python
# file: main.py
import journal_tools

trips = [("Lisbon", 3), ("Porto", 2)]
for city, days in trips:
    print(journal_tools.format_trip(city, days))
print("Total days:", journal_tools.total_days(trips))
```

Run `python3 main.py`. Output:

```text
Lisbon (3 days)
Porto (2 days)
Total days: 5
```

The import only works when both files are in the same folder (or the module is in a place Python searches).

### if __name__ == "__main__"

When Python **imports** a module, it runs all the code in that file from top to bottom. If your module also contains a test call or a demo, it would run on every import.

Every module has a special variable `__name__`. It equals `"__main__"` only when the file is run directly (`python3 file.py`). When it is imported, `__name__` is the module's name. This lets you write code that runs only in the first case:

```python
# file: journal_tools.py
def format_trip(city, days):
    return f"{city} ({days} days)"

if __name__ == "__main__":
    print(format_trip("Faro", 4))
```

Run `python3 journal_tools.py` and you see `Faro (4 days)`. Import it from another file and nothing is printed. You will see this `if` at the bottom of almost every Python script.

### Packages

A **package** is a folder of modules. Put an `__init__.py` file in the folder (it can be empty) to mark it as a package:

```text
journal/
    __init__.py
    trips.py
    places.py
main.py
```

Then import from it with dots:

```python
from journal import trips
from journal.places import find_place
```

You don't have to create packages now. It is enough to know that "a folder with modules" is what Python means by a package.

### Installing packages with pip

Besides the standard library, thousands of **third-party packages** are available on the Python Package Index (PyPI). The tool that installs them is **pip**. It comes with Python.

Always install packages **inside an activated virtual environment** (lesson 1.01), so they stay in this project:

```bash
source .venv/bin/activate        # Windows: .venv\Scripts\Activate.ps1
python3 -m pip install requests
```

Windows:

```bash
python -m pip install requests
```

After the install, `import requests` works in this environment. A few more commands:

```bash
python3 -m pip list                 # show installed packages
python3 -m pip uninstall requests   # remove a package
```

Because every project has its own environment, you need a way to tell others (and your future self) what the project needs. Save the list of packages in a file called `requirements.txt`:

```bash
python3 -m pip freeze > requirements.txt
```

The file contains lines such as `requests==2.32.3`. Anyone can recreate your setup with a new environment and one command:

```bash
python3 -m pip install -r requirements.txt
```

:::tip
Using `python3 -m pip` (instead of just `pip`) makes sure you install into the same Python that you run.
:::

## 🛠 Try it

1. Use `datetime` to print the date 30 days after `2026-12-01`. Expected output: `2026-12-31`.
2. Use `pathlib` to build the path `data/trips.json` and print its `.suffix`. Expected output: `.json`.
3. Create `geo.py` with a function `km_to_miles(km)` that returns `km * 0.621371`. In `main.py`, import it and print `km_to_miles(100)` rounded to 1 decimal. Expected output: `62.1`.
4. Add a block to `geo.py` that prints `km_to_miles(10)` only when `geo.py` is run directly. Check that importing it from `main.py` doesn't print that extra line.

:::solution
```python
# 1.
from datetime import date, timedelta

print(date(2026, 12, 1) + timedelta(days=30))  # 2026-12-31

# 2.
from pathlib import Path

print((Path("data") / "trips.json").suffix)  # .json
```

For 3 and 4, `geo.py` looks like this:

```python
# file: geo.py
def km_to_miles(km):
    return km * 0.621371

if __name__ == "__main__":
    print(km_to_miles(10))  # 6.21371
```

And `main.py`:

```python
# file: main.py
from geo import km_to_miles

print(round(km_to_miles(100), 1))  # 62.1
```

Running `python3 geo.py` prints `6.21371`. Running `python3 main.py` prints only `62.1`.
:::

## ⚠️ Common mistakes

- **Naming your file like a standard module.** A file called `random.py` or `datetime.py` hides the real module, and you get strange errors such as `AttributeError: module 'random' has no attribute 'randint'`. Use different names.
- **`ModuleNotFoundError`.** You'll see an error like this:

  ```text
  ModuleNotFoundError: No module named 'requests'
  ```

  Usually the package is not installed in the environment you are running. Activate the right `.venv` and run `python3 -m pip install requests`.
- **Installing packages globally.** Without an active virtual environment, `pip install` changes your system Python. Check that the prompt shows `(.venv)` first.
- **Importing a module from the wrong folder.** `import journal_tools` fails if you run the program from another folder, or the file is somewhere else. Keep the files together.
- **Forgetting the `if __name__ == "__main__":` guard.** Demo code in a module then runs on every import.

## ❓ Quiz

```quiz
- question: What is the difference between `import math` and `from math import sqrt`?
  options: ["The first needs `math.sqrt(...)`, the second lets you write `sqrt(...)`", "The first is only for built-in modules", "There is no difference at all"]
  answer: 0
  explanation: "`import math` brings in the module name, while `from math import sqrt` brings in the name `sqrt` directly."
- question: "A module has `print(\"hello\")` at the top level. What happens when another file does `import that_module`?"
  options: ["Nothing is printed", "`hello` is printed once, during the import", "An error is raised"]
  answer: 1
  explanation: "Importing a module runs all its top-level code. A `__main__` guard prevents this for demo code."
- question: When is `__name__` equal to `\"__main__\"`?
  options: ["When the file is imported", "Always", "When the file is run directly with `python3 file.py`"]
  answer: 2
  explanation: "Python sets `__name__` to `\"__main__\"` only for the file that you run directly."
- question: Where should you run `pip install` for a project?
  options: ["In an activated virtual environment for that project", "Anywhere, it makes no difference", "Only as an administrator"]
  answer: 0
  explanation: "An activated venv keeps the packages inside the project and away from your system Python."
- question: What does `python3 -m pip freeze > requirements.txt` do?
  options: ["Locks the packages so they can't be changed", "Installs all packages from the file", "Saves the list of installed packages with versions into a file"]
  answer: 2
  explanation: "`freeze` lists the installed packages, and `>` writes that list into `requirements.txt`."
```

## 🧾 Recap

- A **module** is a `.py` file. Use `import name`, `from name import thing` and `import name as alias`.
- The **standard library** has many modules. `random`, `datetime` and `pathlib` are common ones.
- Put reusable code in your own module and import it by its file name (without `.py`).
- `if __name__ == "__main__":` runs code only when the file is run directly.
- A **package** is a folder of modules (with an `__init__.py`).
- `python3 -m pip install name` installs a package into the active venv. `pip freeze > requirements.txt` saves the list, and `pip install -r requirements.txt` restores it.
