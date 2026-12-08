---
title: "Boss: command-line to-do app"
summary: Build a complete to-do app for the terminal that saves tasks in a JSON file and has its own tests.
---

## 🎯 Goal

You have reached the end of the forest, and the boss is waiting: a real command-line program. You will use almost everything you have learned so far: functions, dataclasses, exceptions, files, JSON, modules and tests.

After this lesson you will be able to:

- split a small program into several modules with clear jobs;
- read command-line arguments with `argparse`;
- store data in a JSON file with `pathlib`;
- report problems with exceptions and clear error messages;
- cover your code with a pytest test file.

## 📖 Explanation

### The program

You will build `todo.py`, a to-do list that you control from the terminal. It has four commands: `add`, `list`, `done` and `remove`. The tasks are saved in `tasks.json`, so they are still there the next time you run the program.

A sample terminal session:

```text
$ python3 todo.py list
No tasks yet. Add one with: add "Buy tickets"
$ python3 todo.py add "Buy tickets"
Added task 1: Buy tickets
$ python3 todo.py add "Pack the bag"
Added task 2: Pack the bag
$ python3 todo.py add "Book a hotel"
Added task 3: Book a hotel
$ python3 todo.py done 2
Done: Pack the bag
$ python3 todo.py list
[ ] 1. Buy tickets
[x] 2. Pack the bag
[ ] 3. Book a hotel
$ python3 todo.py remove 1
Removed: Buy tickets
$ python3 todo.py done 9
Error: There is no task with id 9.
```

On Windows, write `python` instead of `python3`.

### Requirements checklist

Your finished program should meet all of these:

- [ ] `add "title"` adds a task with the next free id and saves it
- [ ] `list` prints every task as `[ ] 1. title` or `[x] 1. title` (done), or a friendly message when there are no tasks
- [ ] `done <id>` marks a task as done, and `remove <id>` deletes it
- [ ] unknown ids and empty titles give a clear `Error: ...` message and exit code `1`, with no traceback
- [ ] tasks are `Task` dataclasses, and are stored in `tasks.json` with `pathlib` and `json`
- [ ] the code is split into three modules: `models.py`, `storage.py` and `todo.py`
- [ ] a `test_todo.py` file with pytest tests that pass

### Project layout

Create a new folder (for example `todo-app`), open it in VS Code, create and activate a virtual environment, and install pytest:

```bash
mkdir todo-app
cd todo-app
python3 -m venv .venv
source .venv/bin/activate     # Windows: .venv\Scripts\Activate.ps1
python3 -m pip install pytest
```

Windows:

```bash
python -m venv .venv
python -m pip install pytest
```

The finished project has these files:

```text
todo-app/
    models.py      # Task, TodoError and the operations on a task list
    storage.py     # loading and saving tasks.json
    todo.py        # the command-line interface
    test_todo.py   # the tests
```

Each module has **one job**. `models.py` knows nothing about files or the terminal, and `storage.py` knows nothing about commands. This makes every part easy to test and to change.

### A first look at argparse

`argparse` is a standard library module that reads the command-line arguments for you, shows `--help`, and prints a helpful message when the arguments are wrong. You describe the arguments, and `parse_args()` fills an object with the values:

```python
import argparse

parser = argparse.ArgumentParser(description="Greets a person.")
parser.add_argument("name", help="who to greet")
parser.add_argument("--times", type=int, default=1, help="how many times")

args = parser.parse_args(["Ada", "--times", "2"])
print(args.name, args.times)  # Ada 2
```

In a real program you call `parser.parse_args()` with no argument, and it reads what the user typed in the terminal. Here we pass a list so that the example is runnable.

Programs like `git` have **subcommands** (`git add`, `git commit`). `argparse` supports them with `add_subparsers`. You will use that in step 4.

### How to work

Do the steps in order. After each one, run the code and check it. Every step has a hint, and a solution if you get stuck. Try on your own first: you learn most when you struggle a little.

## 🛠 Try it

### Step 1: The Task model

Create `models.py`. Define a dataclass `Task` with the fields `id: int`, `title: str` and `done: bool` (default `False`). Also define a custom exception `TodoError`.

Hint: a custom exception is a class that inherits from `Exception` (lesson 2.03). Remember the `@dataclass` decorator (lesson 2.08).

:::solution
```python
# file: models.py
from dataclasses import dataclass


class TodoError(Exception):
    """Raised when a to-do command can't be completed."""


@dataclass
class Task:
    id: int
    title: str
    done: bool = False
```
:::

### Step 2: Storage

Create `storage.py` with two functions:

- `load_tasks(path)` reads a JSON file and returns a list of `Task` objects. If the file doesn't exist, return an empty list. If it contains invalid JSON, raise `TodoError`.
- `save_tasks(path, tasks)` writes the tasks to the file as indented JSON.

Hint: `dataclasses.asdict(task)` turns a `Task` into a dict. To build a `Task` back from a dict `item`, write `Task(**item)`. The `**` unpacks the dict into keyword arguments, so it is the same as `Task(id=..., title=..., done=...)`. Catch `json.JSONDecodeError` for broken files.

:::solution
```python
# file: storage.py
import json
from dataclasses import asdict
from pathlib import Path

from models import Task, TodoError


def load_tasks(path: Path) -> list[Task]:
    """Read the tasks from a JSON file. A missing file means no tasks."""
    if not path.exists():
        return []
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        raise TodoError(f"{path} is not valid JSON.")
    return [Task(**item) for item in data]


def save_tasks(path: Path, tasks: list[Task]) -> None:
    """Write the tasks to a JSON file."""
    data = [asdict(task) for task in tasks]
    path.write_text(json.dumps(data, indent=2), encoding="utf-8")
```
:::

### Step 3: The operations

Back in `models.py`, add four functions that work on a list of tasks:

- `add_task(tasks, title)` strips the title, raises `TodoError` if it is empty, gives the task the next free id (the highest id plus one, or `1` for an empty list), appends it and returns it;
- `find_task(tasks, task_id)` returns the task with that id, or raises `TodoError("There is no task with id ...")`;
- `mark_done(tasks, task_id)` and `remove_task(tasks, task_id)` use `find_task`.

Hint: `max((task.id for task in tasks), default=0) + 1` gives the next id, also for an empty list. Don't reuse ids, even after a task is removed.

:::solution
```python
# add to models.py
def add_task(tasks: list[Task], title: str) -> Task:
    """Add a new task to the list and return it."""
    title = title.strip()
    if not title:
        raise TodoError("The task title can't be empty.")
    new_id = max((task.id for task in tasks), default=0) + 1
    task = Task(new_id, title)
    tasks.append(task)
    return task


def find_task(tasks: list[Task], task_id: int) -> Task:
    """Return the task with this id, or raise TodoError."""
    for task in tasks:
        if task.id == task_id:
            return task
    raise TodoError(f"There is no task with id {task_id}.")


def mark_done(tasks: list[Task], task_id: int) -> Task:
    """Mark a task as done and return it."""
    task = find_task(tasks, task_id)
    task.done = True
    return task


def remove_task(tasks: list[Task], task_id: int) -> Task:
    """Remove a task from the list and return it."""
    task = find_task(tasks, task_id)
    tasks.remove(task)
    return task
```
:::

### Step 4: The command-line interface

Create `todo.py`. Write `build_parser()` that creates an `ArgumentParser` with four subcommands: `add` (argument `title`), `list`, `done` (argument `task_id`, `type=int`) and `remove` (same). Also write `format_task(task)` that returns `[ ] 1. title` or `[x] 1. title`.

Hint: use `parser.add_subparsers(dest="command", required=True)`, and call `.add_parser("add", help="...")` on the result for each command.

:::solution
```python
# file: todo.py
import argparse
import sys
from pathlib import Path

from models import Task, TodoError, add_task, mark_done, remove_task
from storage import load_tasks, save_tasks

DATA_FILE = Path("tasks.json")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="A tiny to-do list.")
    commands = parser.add_subparsers(dest="command", required=True)

    add = commands.add_parser("add", help="add a new task")
    add.add_argument("title", help="what you need to do")

    commands.add_parser("list", help="show all tasks")

    done = commands.add_parser("done", help="mark a task as done")
    done.add_argument("task_id", type=int, help="the id of the task")

    remove = commands.add_parser("remove", help="delete a task")
    remove.add_argument("task_id", type=int, help="the id of the task")
    return parser


def format_task(task: Task) -> str:
    mark = "x" if task.done else " "
    return f"[{mark}] {task.id}. {task.title}"
```
:::

### Step 5: Connect everything in main

Add `main(argv=None, path=DATA_FILE)` to `todo.py`. It should parse the arguments, load the tasks, run the chosen command, print a message, and save the tasks. If a `TodoError` is raised, print `Error: <message>` and return `1`. Otherwise return `0`. At the bottom of the file, call `main()` only when the file is run directly, and pass its result to `sys.exit()`.

Hint: `argv` lets tests pass their own arguments, and `path` lets them use a temporary file. Use `if args.command == "add":` / `elif ...` to choose the action. Try all the commands from the sample session.

:::solution
```python
# add to todo.py
def main(argv: list[str] | None = None, path: Path = DATA_FILE) -> int:
    args = build_parser().parse_args(argv)
    try:
        tasks = load_tasks(path)
        if args.command == "add":
            task = add_task(tasks, args.title)
            print(f"Added task {task.id}: {task.title}")
        elif args.command == "list":
            if not tasks:
                print("No tasks yet. Add one with: add \"Buy tickets\"")
            for task in tasks:
                print(format_task(task))
        elif args.command == "done":
            task = mark_done(tasks, args.task_id)
            print(f"Done: {task.title}")
        elif args.command == "remove":
            task = remove_task(tasks, args.task_id)
            print(f"Removed: {task.title}")
        save_tasks(path, tasks)
    except TodoError as error:
        print(f"Error: {error}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
```
:::

### Step 6: Tests

Create `test_todo.py` with at least these tests:

- adding a task gives the next id;
- adding an empty title raises `TodoError`;
- `mark_done` and `remove_task` change the list, and an unknown id raises `TodoError`;
- saving and then loading gives the same tasks (use `tmp_path`);
- loading a missing file gives an empty list;
- `main` returns `0` for `["add", "Pack bags"]` and `1` for `["done", "99"]` (use `tmp_path / "tasks.json"` as the path).

Run `python3 -m pytest`. Everything should pass.

Hint: `main(["done", "99"], path=tmp_path / "tasks.json")` runs the whole program without touching your real `tasks.json`.

:::solution
```python
# file: test_todo.py
import pytest

from models import Task, TodoError, add_task, mark_done, remove_task
from storage import load_tasks, save_tasks
from todo import main


def test_add_task_gives_next_id():
    tasks = [Task(1, "Pack bags")]
    task = add_task(tasks, "Book hotel")
    assert task.id == 2
    assert len(tasks) == 2


def test_add_task_rejects_empty_title():
    with pytest.raises(TodoError, match="empty"):
        add_task([], "   ")


def test_mark_done_and_remove():
    tasks = [Task(1, "Pack bags"), Task(2, "Book hotel")]
    mark_done(tasks, 1)
    assert tasks[0].done is True
    remove_task(tasks, 2)
    assert [task.id for task in tasks] == [1]


def test_unknown_id_raises():
    with pytest.raises(TodoError):
        mark_done([], 5)


def test_save_and_load_round_trip(tmp_path):
    path = tmp_path / "tasks.json"
    tasks = [Task(1, "Pack bags", True), Task(2, "Book hotel")]
    save_tasks(path, tasks)
    assert load_tasks(path) == tasks


def test_load_missing_file_gives_empty_list(tmp_path):
    assert load_tasks(tmp_path / "nothing.json") == []


@pytest.mark.parametrize(
    "argv, exit_code",
    [
        (["add", "Pack bags"], 0),
        (["done", "99"], 1),
        (["remove", "99"], 1),
        (["list"], 0),
    ],
)
def test_main_exit_codes(tmp_path, argv, exit_code):
    assert main(argv, path=tmp_path / "tasks.json") == exit_code
```

Run `python3 -m pytest`. The output ends with `10 passed`.
:::

### Final check

Run through the sample session from the top of this lesson and compare it with your output. Then go through the requirements checklist one item at a time. Open `tasks.json` in VS Code and look at the saved data. Finally, run `python3 todo.py done abc` and `python3 todo.py` with no command, and see how `argparse` reports the wrong input for you.

### Stretch goals

These are optional, and have no solutions. Try them when you feel like it:

- add an `edit <id> "new title"` command that changes a task's title;
- add `list --pending` to show only the tasks that are not done yet (an `argparse` option);
- store a creation date for every task, using the `datetime` module, and show it in the list.

## ⚠️ Common mistakes

- **Running the program from another folder.** `tasks.json` is created in the folder where you run the command. Always run `todo.py` from your project folder, and check that `models.py` and `storage.py` are next to it.
- **`ModuleNotFoundError: No module named 'models'`.** The modules must be in the same folder as `todo.py` and the tests, and the names must match exactly.
- **Forgetting that command-line arguments are strings.** Without `type=int`, `task_id` is `"2"` and `find_task` never matches the integer id `2`. You'd get "There is no task with id 2".
- **Catching too much.** A bare `except:` in `main` hides real bugs. Catch only `TodoError`.
- **Editing the real `tasks.json` in tests.** Tests should use `tmp_path`, so your own tasks never change.

## 🧾 Recap

- A bigger program is easier when it is split into modules with **one job** each.
- A `@dataclass` is a short way to define a record like `Task`, and `asdict()` turns it into a dict for JSON.
- `pathlib` and `json` give you simple, safe file storage. A missing file can mean "empty".
- Custom exceptions let the deepest code report problems, and `main` turns them into friendly messages and exit codes.
- `argparse` with subcommands builds a clean command-line interface, and gives you `--help` for free.
- Tests with `tmp_path` and `parametrize` check the whole program without touching real data.
