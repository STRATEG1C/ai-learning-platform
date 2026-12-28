---
title: Packages and project structure
summary: Turn a growing program into a package, organise it with the src layout and pyproject.toml, install it, and manage it with uv.
---

## 🎯 Goal

A program that grows beyond a few files needs order: where does each file go, how do the files import each other, and how does someone else install and run the program? Python's answer is a package, a standard folder layout and one configuration file.

In this lesson you will learn:

- turn a folder of modules into a package and import from it
- choose between absolute and relative imports
- run a package with `python -m` and `__main__.py`
- describe a project in `pyproject.toml` and install it
- create and run a project with `uv`

## 📖 Explanation

### From a module to a package

In lesson 1.20 you wrote a **module**: one `.py` file you can import. A **package** is a folder of modules, which Python treats as one unit when the folder contains a file named `__init__.py`. That file runs when the package is first imported, and it is often empty or has just a short description.

Here is the package you will build in this lesson, a small travel journal. First create a project folder named `travel-journal`, and put everything inside it:

```text
travel-journal/
└── src/
    └── travel_journal/
        ├── __init__.py
        ├── __main__.py
        ├── cli.py
        └── storage.py
```

(The extra `src` folder is explained in the subsection about the src layout. More files go into `travel-journal` later.)

Start with `storage.py`, which loads and saves trips as JSON (lesson 1.26), using a dataclass (lesson 2.05):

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

Code outside the package imports from it with the package name first, then a dot, then the module:

```python
from travel_journal.storage import Trip, total_cost

print(total_cost([Trip("Lisbon", 3, 240.0), Trip("Porto", 2, 150.5)]))
```

Output:

```text
390.5
```

Until you install the project later in this lesson, Python finds the package only from the `src` folder, so run this code there. From the project root it fails with `No module named 'travel_journal'` (the subsection about the src layout explains why). `import travel_journal.storage` works too, but then you must write the full name each time. A package can also have **sub-packages**: folders inside it with their own `__init__.py`. Small projects rarely need them.

### Absolute and relative imports

Inside a package, one module can import another in two ways. An **absolute import** starts from the top-level package name: `from travel_journal.storage import load_trips`. A **relative import** starts from the current package: a single dot means "this package", so `from .storage import load_trips` means "the `storage` module next to me".

Here is `cli.py`, the module that shows the trips on the screen. It uses a relative import:

```python
# file: src/travel_journal/cli.py
import argparse
from pathlib import Path

from .storage import Trip, load_trips, total_cost


def summary(trips: list[Trip]) -> str:
    if not trips:
        return "No trips yet."
    lines = [f"{t.city}: {t.nights} nights, {t.cost:.2f}" for t in trips]
    lines.append(f"Total: {total_cost(trips):.2f}")
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Show your trips.")
    parser.add_argument(
        "file",
        nargs="?",
        default="trips.json",
        help="the JSON file with your trips (default: trips.json)",
    )
    args = parser.parse_args()
    print(summary(load_trips(Path(args.file))))
```

Which style should you use? Both work. Relative imports keep working if you rename the package, and they make clear that the module belongs to the same package. Absolute imports are the same everywhere and easier to read. Pick one style and use it in the whole project. This lesson uses relative imports between modules of the package, and an absolute import in `__main__.py`, which you will see next.

:::note
A relative import works only inside a package. If you run `cli.py` directly as a script, Python does not know its package, and the import fails (see "Common mistakes").
:::

### Running a package with python -m

Every program needs a place where it starts. For a package, that place is a file named `__main__.py`:

```python
# file: src/travel_journal/__main__.py
from travel_journal.cli import main

if __name__ == "__main__":
    main()
```

The file only starts the program: all logic stays in `cli.py`. The `if __name__ == "__main__":` guard (lesson 1.20) means that the code runs when someone starts the package, not when something imports `__main__`. For `__init__.py`, a one-line description in a docstring is enough:

```python
# file: src/travel_journal/__init__.py
"""A small travel journal."""
```

How do you start the journal? Running `python cli.py` breaks the relative import. Instead, run the package as a module with `-m` ("module"): Python imports the package and runs its `__main__.py` file. The project is not installed yet, so for now run the command from the `src` folder:

```bash
cd src
python -m travel_journal
```

Output:

```text
No trips yet.
```

`python -m` looks for the package in the current folder, and the package sits in `src`. From the project root you get `No module named travel_journal`. After you install the project (later in this lesson), the command works from the project root too.

### The src layout

Where should the package folder live? A recommended layout for a small project is the **src layout**: the package goes into a folder called `src`, next to the tests and the configuration:

```text
travel-journal/
├── pyproject.toml
├── README.md
├── src/
│   └── travel_journal/
│       ├── __init__.py
│       ├── __main__.py
│       ├── cli.py
│       └── storage.py
└── tests/
```

`pyproject.toml` describes the project (next subsection). `README.md` tells people what the project is. Create it now in the project root, next to `src`: one line such as `# Travel journal` is enough, but the file must exist, or the installation fails (see "Common mistakes"). The `tests/` folder is empty for now, and lesson 2.15 fills it.

Why the extra `src` folder? Python puts the **current folder** on the import path. If the package sat in the project's root, then `python` or your tests, started from the root, would import the code **from the folder**, even if the package was not installed. A project that works only from its own folder is a project that you have not really tested as an installed package. With the src layout, the package is not in the root, so Python cannot find it by accident. You must install it, and you always run the same code that your users get.

Notice that the project folder is `travel-journal` (with a hyphen), but the package is `travel_journal` (with an underscore). Package names are import names, so they must be valid Python names: no hyphens.

### pyproject.toml

`pyproject.toml` is the standard configuration file of a Python project. It uses the **TOML** format: `[sections]` with `key = "value"` lines, and lists in square brackets. Save it in the project root:

```toml
# file: pyproject.toml
[project]
name = "travel-journal"
version = "0.1.0"
description = "A small travel journal"
readme = "README.md"
requires-python = ">=3.13"
dependencies = []

[project.scripts]
journal = "travel_journal.cli:main"

[build-system]
requires = ["uv_build>=0.13.13,<0.14.0"]
build-backend = "uv_build"
```

The `[project]` section holds the project's data:

- `name` and `version`: how the project is called, and which release this is.
- `requires-python`: the Python versions it supports. The course's minimum is 3.13.
- `dependencies`: the packages from PyPI that the project needs (lesson 1.02). It is empty for now.

`[project.scripts]` creates a **command**. The line `journal = "travel_journal.cli:main"` means: when someone installs the project, create a command `journal` that calls the function `main` in the module `travel_journal.cli`. That is why `main()` has no parameters and reads the arguments itself.

`[build-system]` says which tool builds the project when it is installed. This course uses `uv_build`, the builder of the tool `uv` (see below), but other builders, such as `hatchling` or `setuptools`, are common too. The exact version numbers in the file change over time. `uv_build` finds your package from `name`: it changes the hyphens to underscores, so `travel-journal` becomes `src/travel_journal/`. The name and the package folder must match.

### Installing your project in editable mode

To use the project like any other package, install it into a virtual environment (lesson 1.02). Run these commands from the project root, the `travel-journal` folder with `pyproject.toml` in it. If you are still in the `src` folder from the previous step, go back to the project root first with `cd ..`. Then create and activate the environment, and run pip with `-e` ("editable") and a dot for "the project in this folder":

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -e .
```

The output ends with:

```text
Successfully built travel-journal
Installing collected packages: travel-journal
Successfully installed travel-journal-0.1.0
```

On Windows, activate the environment as shown in lesson 1.02. The `-e` option installs a link to your source folder instead of a copy, so every change in your code is used at once, without installing again. (Change `pyproject.toml`, for example by adding a script, and you must run the command again.)

Now the package can be imported from anywhere, and the `journal` command exists. Create a file `trips.json` in the project folder:

```json
[
  {"city": "Lisbon", "nights": 3, "cost": 240.0},
  {"city": "Porto", "nights": 2, "cost": 150.5}
]
```

The journal looks for `trips.json` in the folder you run it from, so stay in the project folder. Then run the package in both ways:

```bash
journal
python -m travel_journal
```

Both print the same text. Output:

```text
Lisbon: 3 nights, 240.00
Porto: 2 nights, 150.50
Total: 390.50
```

The command also accepts the file name: `journal other-trips.json`. If the file does not exist, the journal prints `No trips yet.`.

### uv: one tool for the whole project

You created the environment, activated it and installed the project in separate steps. **uv** is a modern tool that does all of this, and is very fast. It manages the project's environment, its dependencies and the Python version. This lesson used uv 0.13, and its messages change between versions.

**Install uv.** uv is a tool that you install globally on your machine, so you can use it in all your projects. Install it with its official installer. On macOS and Linux, run:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

On macOS with Homebrew, `brew install uv` works too. On Windows, run this in PowerShell:

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

Then open a new terminal window, so that it finds the new `uv` command, and check the installation:

```bash
uv --version
```

The output is `uv` and a version number, for example `uv 0.13.5`. Don't install uv with `pip install uv`: outside a virtual environment, many computers have no `pip` command (`command not found: pip`), or they refuse to install packages into the system Python.

**Choose where to create the project.** `uv init` creates a new project folder inside the current folder, so run it in the folder where you keep your projects, never inside a project. If you followed the previous subsections, you already have a `travel-journal` folder, and uv will not create a project where one exists. If the environment from the previous subsection is still active (you see `(.venv)` at the start of the prompt), leave it with `deactivate`. Then, starting from the old project root, give the old project another name:

```bash
cd ..
mv travel-journal travel-journal-pip
```

Now create the new project with a package inside, and go into its folder:

```bash
uv init --package --vcs none travel-journal
cd travel-journal
```

`--package` asks for the src layout with a package, and `--vcs none` skips the version control repository (you will learn about git later). The tree now looks like this:

```text
travel-journal/
├── .python-version
├── README.md
├── pyproject.toml
└── src/
    └── travel_journal/
        └── __init__.py
```

uv wrote a `pyproject.toml` like the one above and a starter `main()` in `__init__.py`. It sets `requires-python` to the Python version it found, so edit it to `">=3.13"`. `.python-version` records the Python version of the environment.

The main uv commands:

- `uv run <command>` runs a command inside the project's environment. It creates the environment and installs the project first, if needed, so there is nothing to activate. Try `uv run travel-journal`.
- `uv add <package>` adds a dependency: it updates `dependencies` in `pyproject.toml` and installs the package. For example, `uv add rich`.
- `uv remove <package>` removes a dependency: it deletes it from `dependencies` in `pyproject.toml` and uninstalls the package.
- `uv sync` installs everything the project needs.

After `uv add rich`, the file shows:

```toml
dependencies = [
    "rich>=15.0.0",
]
```

(The version is the newest one at the time.) uv also creates a file named `uv.lock`. It records the **exact** version of every package, including the packages that your packages need. **Commit `uv.lock`** (keep it in version control) so that everyone who works on the project, and the server that runs it, gets exactly the same versions. Do not commit the `.venv` folder: it can always be created again from the lock file.

Poetry is another well-known tool with the same goals. It works in a similar way, with its own commands. You will meet it in older projects, but this course uses uv.

### Putting it together

Now you have the whole skeleton of the travel journal. To finish the uv version, work in the `travel-journal` folder that `uv init` created: add the files `storage.py`, `cli.py` and `__main__.py` to `src/travel_journal/`, create an empty `tests` folder, and copy `trips.json` from `travel-journal-pip`.

Then fix the command in `pyproject.toml`. uv wrote the command `travel-journal`, which calls the starter `main()` in `__init__.py`, but the journal's `main()` lives in `cli.py`. Replace the `[project.scripts]` section with the one from above:

```toml
[project.scripts]
journal = "travel_journal.cli:main"
```

Now run the journal in both ways, in the `travel-journal` folder:

```bash
uv run journal
uv run python -m travel_journal
```

`uv run journal` runs the `journal` command from `[project.scripts]`, and `uv run python -m travel_journal` runs the package's `__main__.py`. Both run inside the project's environment, and both print the three lines of the summary you saw earlier. Without a `trips.json` file in the folder, they print `No trips yet.`.

Every project in this course from now on uses this shape. In lesson 2.15 you will test it. In boss level 2.B you will turn your Section 1 expense tracker into a package like this one, with tests and type hints.

## 🛠 Try it

1. Create a new project with `uv init --package --vcs none notes-app`, go into the folder and run `uv run notes-app`. Expected output: `Hello from notes-app!`
2. Add a module `src/notes_app/greeting.py` with a function `greet(name: str) -> str` that returns `Hello, <name>!`. In `__init__.py`, import it with a relative import and make `main()` print `greet("Anna")`. Run `uv run notes-app`. Expected output: `Hello, Anna!`
3. Add `src/notes_app/__main__.py` so that `uv run python -m notes_app` prints the same text. Expected output: `Hello, Anna!`
4. In `pyproject.toml`, rename the command from `notes-app` to `notes`, and run `uv run notes`. Expected output: `Hello, Anna!`

:::solution
```bash
# 1.
uv init --package --vcs none notes-app
cd notes-app
uv run notes-app
```

```python
# 2.
# file: src/notes_app/greeting.py
def greet(name: str) -> str:
    return f"Hello, {name}!"
```

```python
# file: src/notes_app/__init__.py
from .greeting import greet


def main() -> None:
    print(greet("Anna"))
```

```python
# 3.
# file: src/notes_app/__main__.py
from notes_app import main

if __name__ == "__main__":
    main()
```

```bash
uv run python -m notes_app
```

```toml
# 4.
# file: pyproject.toml, section [project.scripts]
[project.scripts]
notes = "notes_app:main"
```

```bash
uv run notes
```
:::

## 🧾 Recap

- A package is a folder with an `__init__.py` file. You import from it with `from package.module import name`.
- Inside a package, `from .storage import load_trips` is a relative import, and `from travel_journal.storage import ...` is an absolute one. Relative imports work only inside a package.
- `python -m package` runs the package's `__main__.py`, so the entry point stays small.
- In the src layout the package lives in `src/`, so Python can't import it from the project folder by accident, and you always test the installed code.
- `pyproject.toml` holds the name, version, `requires-python`, `dependencies`, commands in `[project.scripts]`, and the `[build-system]`.
- `pip install -e .` installs your project in editable mode. `uv` does the environment, the dependencies and `uv run` for you, and you commit its `uv.lock` file.

## ⚠️ Common mistakes

**Running a module of a package as a script.**

```bash
python3 src/travel_journal/cli.py
```

You'll see an error like this:

```text
ImportError: attempted relative import with no known parent package
```

When you start a file directly, Python does not treat it as part of a package, so the dot in `from .storage` means nothing. Run the package instead: `python -m travel_journal`, or use the `journal` command.

**Forgetting to install the project.**

```bash
python3 -m travel_journal
```

You'll see an error like this:

```text
/usr/bin/python3: No module named travel_journal
```

In the src layout the package is not in the project root, so Python finds it only when the project is installed into the active environment. Activate the environment and run `pip install -e .`, or use `uv run`. (The start of the message is the path to your Python. It differs on your computer.)

**Using a hyphen in the package name.**

```python
import travel-journal
```

You'll see an error like this:

```text
SyntaxError: invalid syntax
```

Python reads `travel-journal` as "travel minus journal". Name the folder `travel_journal`, and import it with the underscore. The project name in `pyproject.toml` may have a hyphen, but the folder inside `src` may not.

**A project name that does not match the package folder.**

```toml
# file: pyproject.toml
[project]
name = "travel-jornal"
```

`pip install -e .` fails, and you'll see an error like this in its output:

```text
Error: Expected a Python module at: src/travel_jornal/__init__.py
```

`uv_build` looks for the package folder that matches `name`, and a typo sends it to a folder that does not exist. Fix `name` so that it matches the folder in `src`, with hyphens instead of underscores: `travel-journal` for `src/travel_journal/`.

**Forgetting the README file.** `pyproject.toml` has the line `readme = "README.md"`, but the project root has no `README.md`. `pip install -e .` fails, and you'll see an error like this in its output:

```text
Error: failed to open file `/home/anna/travel-journal/README.md`: No such file or directory (os error 2)
```

The builder reads the file named in `readme` and stops if it is missing. Create `README.md` in the project root, next to `pyproject.toml`. (The path in the message is the path to your project. It differs on your computer.)

**Committing the wrong files.** Commit `pyproject.toml` and `uv.lock`, but not `.venv`. The environment is large and specific to your computer. The lock file is small, and it is what lets other people rebuild the same environment.

## ❓ Quiz

```quiz
- question: "What makes a folder of modules a package?"
  options: ["A file named `__init__.py` in it", "A name that ends with `_pkg`", "A `pyproject.toml` next to it", "A `main()` function in each module"]
  answer: 0
  explanation: "The `__init__.py` file marks the folder as a package, and it runs when the package is first imported."
- question: "What does the dot in `from .storage import x` mean?"
  options: ["The import is optional", "Import from the current package", "Import from the standard library", "Import every name from the module"]
  answer: 1
  explanation: "A single dot means the package that contains the current module, so `storage` is the module next to it."
- question: "Why does the src layout help?"
  options: ["It makes the code run faster", "It lets you skip `pyproject.toml`", "The package can't be imported by accident from the project folder", "It installs the dependencies by itself"]
  answer: 2
  explanation: "The package is not in the folder that Python adds to the import path, so you must install it, and you test the same code your users get."
- question: "A script entry maps `journal` to `travel_journal.cli:main`. What happens after the project is installed?"
  options: ["The file `journal.py` is created", "Python checks that `main` has type hints", "The package is published on PyPI", "A `journal` command calls `main` in `travel_journal.cli`"]
  answer: 3
  explanation: "The installer creates a command with that name, and the command calls the function after the colon."
- question: "Which file should you commit to version control to give everyone the same package versions?"
  options: ["`.venv`", "`uv.lock`", "`__pycache__`", "`.python-version` only"]
  answer: 1
  explanation: "`uv.lock` records the exact version of every package. The `.venv` folder can be created again from it."
```
