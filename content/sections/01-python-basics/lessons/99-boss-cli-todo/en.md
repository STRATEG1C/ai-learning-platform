---
title: "Boss: command-line to-do app"
summary: Build a to-do list program that runs in the terminal and saves its tasks to a file.
---

## 🎯 Goal

Combine what you have learned in this section into one small program: a to-do app you control from the terminal.

## 📖 Explanation

### The task

Build `todo.py`, a command-line program that keeps tasks in a JSON file named `tasks.json`.

It must support these commands:

```bash
python todo.py add "Buy milk"
python todo.py list
python todo.py done 1
python todo.py remove 1
```

Example session:

```text
$ python todo.py add "Buy milk"
Added task 1: Buy milk
$ python todo.py list
1. [ ] Buy milk
$ python todo.py done 1
Task 1 marked as done
$ python todo.py list
1. [x] Buy milk
```

### Hints

- `sys.argv` holds the command-line arguments: `sys.argv[1]` is the command.
- Store tasks as a list of dicts: `{"text": "Buy milk", "done": False}`.
- Use the `json` module to load and save the file, and handle the case when the file does not exist yet.

```python
# file: todo.py
import json
import sys
from pathlib import Path

FILE = Path("tasks.json")


def load_tasks():
    if FILE.exists():
        return json.loads(FILE.read_text())
    return []
```

:::note
You have not seen functions, files and JSON in depth yet. This is a boss level: look up the missing pieces in the documentation and in later lessons, then come back.
:::

## 🛠 Try it

Work through the acceptance checklist:

- [ ] `add` creates the file if it does not exist
- [ ] `list` shows numbered tasks with `[ ]` or `[x]`
- [ ] `done` and `remove` accept a task number
- [ ] a wrong number prints a friendly message instead of a traceback
- [ ] a missing or unknown command prints usage help
- [ ] tasks are still there after you run the program again

:::solution
One possible start for the `add` command:

```python
# file: todo.py
def add_task(text):
    tasks = load_tasks()
    tasks.append({"text": text, "done": False})
    FILE.write_text(json.dumps(tasks, indent=2))
    print(f"Added task {len(tasks)}: {text}")
```
:::

## ⚠️ Common mistakes

- Reading the numbers from the command line as strings: convert with `int()`.
- Renumbering tasks without saving. Save after every change.
- Crashing on an empty or missing `tasks.json`.

## 🧾 Recap

You wrote a real tool: arguments, functions, files, JSON, and error handling. Share a screenshot of your finished program with a friend, then move on to the next section.
