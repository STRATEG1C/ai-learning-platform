---
title: "Setup: Python, venv, VS Code, the REPL"
summary: Install Python, create a virtual environment, set up VS Code and try the REPL.
---

## 🎯 Goal

After this lesson you will be able to:

- check which Python version is installed and run a script from the terminal;
- create and activate a virtual environment for a project;
- use the REPL to try small pieces of code quickly.

## 📖 Explanation

### Installing Python

Download Python 3.12 or newer from [python.org](https://www.python.org/downloads/). Then check the installation in a terminal:

```bash
python3 --version
```

You should see something like `Python 3.12.4`. On Windows the command is usually `python` or `py`.

:::note
macOS and Linux often ship an old system Python. Always check the version, and use the one you installed for your projects.
:::

### Virtual environments

A **virtual environment** (venv) is a private folder with its own Python and its own installed packages. Every project gets its own, so projects never break each other.

```bash
mkdir hello-python
cd hello-python
python3 -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
```

When the environment is active, your prompt starts with `(.venv)`. Leave it with the command `deactivate`.

:::tip
Add `.venv/` to your `.gitignore`. A venv is rebuilt from `requirements.txt`, so it never belongs in Git.
:::

### VS Code

Install [VS Code](https://code.visualstudio.com/) and its **Python** extension. Open your project folder, press `Ctrl+Shift+P` (`Cmd+Shift+P` on macOS), choose **Python: Select Interpreter** and pick the one inside `.venv`.

### The REPL

REPL means *read, evaluate, print, loop*. Start it by typing `python3` with no arguments:

```python
>>> 2 + 3
5
>>> name = "Ada"
>>> "Hello, " + name
'Hello, Ada'
```

Press `Ctrl+D` (or type `exit()`) to leave.

## 🛠 Try it

1. Create the folder `hello-python` and its virtual environment as shown above.
2. Create a file `main.py` with the code below and run it with `python main.py`.

```python
# file: main.py
import sys

print("Hello from Python!")
print("Version:", sys.version.split()[0])
```

Expected output (your version may differ):

```text
Hello from Python!
Version: 3.12.4
```

3. In the REPL, calculate how many seconds are in a day.
4. In the REPL, run `print("-" * 20)` and explain what happened.

:::solution
Exercise 3 and 4 in the REPL:

```python
>>> 24 * 60 * 60
86400
>>> print("-" * 20)
--------------------
```

Multiplying a string by a number repeats it.
:::

## ⚠️ Common mistakes

:::warning
**Forgetting to activate the venv.** If `pip install` puts packages in the wrong place, check that your prompt starts with `(.venv)`.
:::

- Running `python` when only `python3` exists. Try both.
- Naming your file `random.py` or `json.py`. It hides the standard library module with the same name.
- Typing `>>>` when copying REPL examples. Copy only the code after it.

## ❓ Quiz

```quiz
- question: What is a virtual environment for?
  options:
    - "To make Python run faster"
    - "To keep each project's packages separate"
    - "To run Python in the browser"
  answer: 1
  explanation: "Each project gets its own Python packages, so versions never clash."
- question: Which command creates a virtual environment named `.venv`?
  options:
    - "python3 -m venv .venv"
    - "python3 venv create .venv"
    - "pip install venv .venv"
  answer: 0
- question: How do you leave the REPL on macOS or Linux?
  options:
    - "Ctrl+C twice"
    - "Ctrl+D"
    - "Close the terminal only"
  answer: 1
  explanation: "`Ctrl+D` sends end-of-file. `exit()` works everywhere."
```

## 🧾 Recap

- Check your version with `python3 --version`.
- One virtual environment per project: create it with `python3 -m venv .venv` and activate it.
- VS Code needs the right interpreter selected.
- The REPL is the fastest place to experiment.

Next: Variables & core types.
