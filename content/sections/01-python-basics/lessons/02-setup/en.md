---
title: "Setup: Python, venv, VS Code, the REPL"
summary: Install Python 3.13+, run your first script, and set up a virtual environment and VS Code.
---

## 🎯 Goal

Every journey starts with packing your bag. In this lesson you set up everything you need to write and run Python on your own computer.

After this lesson you will be able to:

- install Python and check its version in the terminal;
- try code quickly in the REPL and run a script file;
- create and activate a virtual environment;
- open a project in VS Code with the right Python interpreter.

## 📖 Explanation

### Install Python

This course needs **Python 3.13 or newer**. Python is free. Newer versions add features and fix bugs, and the code in this course is checked on 3.13 and later.

- **macOS:** download the installer from the official download page at python.org, or run `brew install python` if you use Homebrew.
- **Windows:** download the installer from python.org. On the first screen, tick **"Add python.exe to PATH"**, then click Install.
- **Linux:** most systems already have Python. If yours is older than 3.13, install a newer one with your package manager (for example `sudo apt install python3` on Ubuntu) or use the python.org source build.

Now open a **terminal** (Terminal on macOS, PowerShell on Windows, any terminal on Linux). A terminal is a window where you type commands as text. Check the version:

```bash
python3 --version
```

On Windows the command is usually `python` (or `py`):

```bash
python --version
```

You should see something like `Python 3.13.1`. If the number is lower than 3.13, install a newer version before you continue.

:::note
On macOS and Linux this course always writes `python3`. On Windows, use `python` instead. If one name is not found, try the other.
:::

### The REPL: Python as a calculator

**REPL** stands for Read-Eval-Print Loop. It is an interactive window: you type one line of Python, it runs the line, prints the result, and waits for the next one. It is perfect for small experiments.

Start it by typing `python3` (Windows: `python`) and pressing Enter:

```text
$ python3
Python 3.13.1 (main, ...) on darwin
Type "help", "copyright", "credits" or "license" for more information.
>>> 2 + 3
5
>>> print("Hello, Python!")
Hello, Python!
>>> exit()
```

The `>>>` is the **prompt**. It means "Python is waiting for you". You don't type it. To leave the REPL, type `exit()` and press Enter (or press `Ctrl+D` on macOS and Linux, `Ctrl+Z` then Enter on Windows).

In this course, code blocks never contain `>>>`, so you can copy them safely. This lesson is the one place where we show the prompt.

### Your first script

The REPL forgets everything when you close it. To keep your code, save it in a file. A Python file ends with `.py` and is called a **script**.

Create a folder for your practice, for example `python-journey`, and open it in the terminal:

```bash
mkdir python-journey
cd python-journey
```

Now create a file named `hello.py` with this content (you will use an editor for this in a minute):

```python
# file: hello.py
print("Hello from my first script!")
```

Run it from the terminal:

```bash
python3 hello.py
```

Output:

```text
Hello from my first script!
```

`print()` is a **function** that shows text on the screen. You will learn what functions are in lesson 1.15. For now, think of `print()` as "show this".

### Virtual environments

Later you will install extra tools and libraries for your projects. Different projects may need different versions of the same library. If everything is installed in one shared place, projects can break each other.

A **virtual environment** (venv) solves this. It is a private folder with its own copy of Python for one project. You create one per project, and you can delete it any time without damage.

Inside `python-journey`, create one named `.venv`:

```bash
python3 -m venv .venv
```

Windows:

```bash
python -m venv .venv
```

The environment exists now, but it is not **active** yet. Activate it:

```bash
source .venv/bin/activate
```

Windows (PowerShell):

```bash
.venv\Scripts\Activate.ps1
```

After activation your prompt shows `(.venv)` at the start of the line. Now `python` means the Python from this environment. To leave it, run:

```bash
deactivate
```

:::tip
On Windows PowerShell, activation can be blocked by a security policy. If you see an error about "running scripts is disabled", run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, then try again.
:::

You will install packages into a virtual environment in lesson 1.19. For now, it is enough to know how to create, activate and leave one.

### VS Code and the Python extension

You can write Python in any text editor. This course uses **Visual Studio Code** (VS Code), a free editor that is popular for Python and web development.

1. Install VS Code from code.visualstudio.com.
2. Open the extensions panel (the square icon on the left, or `Ctrl+Shift+X` / `Cmd+Shift+X`).
3. Search for **Python** (published by Microsoft) and install it.
4. Use **File → Open Folder** and open your `python-journey` folder.

VS Code must know which Python to use. Press `Ctrl+Shift+P` (macOS: `Cmd+Shift+P`) to open the command palette, type **Python: Select Interpreter**, and choose the one inside `.venv`. It is marked with the path `.venv`.

Now you can open `hello.py` and press the **Run** button (the triangle at the top right). VS Code opens a terminal at the bottom and runs the file. You can also open that terminal yourself with ``Ctrl+` `` and type `python3 hello.py`.

## 🛠 Try it

1. Check your Python version in the terminal. Expected: a number that starts with `3.13` or higher.
2. Open the REPL and calculate `12 * 7`. Expected: `84`. Then leave the REPL.
3. Create `hello.py` that prints `Hello, <your name>!` and run it from the terminal. Expected output, for the name Ada: `Hello, Ada!`
4. Create a virtual environment named `.venv`, activate it, check that your prompt starts with `(.venv)`, then deactivate it. Expected: the `(.venv)` mark appears and then disappears.

:::solution
```bash
# 1.
python3 --version

# 2.
python3
# then, at the prompt:
#   12 * 7        -> 84
#   exit()

# 4.
python3 -m venv .venv
source .venv/bin/activate     # Windows: .venv\Scripts\Activate.ps1
deactivate
```

```python
# 3. file: hello.py
print("Hello, Ada!")
```

Run it with `python3 hello.py`.
:::

## ⚠️ Common mistakes

- **Typing `python` and getting "command not found" on macOS or Linux.** Use `python3`. On Windows, if `python` is not found, try `py`, or reinstall and tick "Add python.exe to PATH".
- **Running Python code in the terminal prompt.** If you type `print("hi")` directly in the terminal, the shell says `command not found` or a syntax error. Start the REPL first with `python3`, or put the code in a file.
- **Typing the `>>>` prompt.** You'll see an error like this:

  ```text
  >>> >>> 2 + 3
    File "<stdin>", line 1
  SyntaxError: invalid syntax
  ```

  The `>>>` is printed by Python. Type only `2 + 3`.
- **Forgetting to activate the environment.** If your prompt has no `(.venv)`, you are using the system Python. Run the `activate` command again in every new terminal window.
- **Running a script from the wrong folder.** `python3: can't open file '.../hello.py': [Errno 2] No such file or directory` means the terminal is not in the folder with `hello.py`. Use `cd` to go there, or check with `ls` (Windows: `dir`).

## ❓ Quiz

```quiz
- question: What does the `>>>` at the start of a line mean in the REPL?
  options: ["You must type it before every command", "Python is waiting for your input", "The previous command failed"]
  answer: 1
  explanation: "`>>>` is the prompt that Python prints to show it is ready. You never type it yourself."
- question: Why do developers use a separate virtual environment for each project?
  options: ["To keep each project's tools and versions separate", "To make Python run faster", "To avoid saving files on disk"]
  answer: 0
  explanation: "Each project gets its own private copy of Python and its libraries, so projects can't break each other."
- question: Which command creates a virtual environment in a folder named `.venv`?
  options: ["python3 venv .venv", "python3 --new-env .venv", "python3 -m venv .venv"]
  answer: 2
  explanation: "`-m venv` runs the built-in `venv` module, and `.venv` is the folder name."
- question: You saved `hello.py` in your project folder. How do you run it?
  options: ["python3 hello.py", "hello.py python3", "open hello.py"]
  answer: 0
  explanation: "You give the `python3` program the name of the script to run."
- question: How do you know that a virtual environment is active?
  options: ["The file `hello.py` turns green", "The terminal prompt starts with `(.venv)`", "Python prints a message every time"]
  answer: 1
  explanation: "Activation adds the environment name to the start of your prompt."
```

## 🧾 Recap

- You need **Python 3.13 or newer**. Check it with `python3 --version`.
- The **REPL** (`python3`) runs one line at a time. Leave it with `exit()`.
- A **script** is a file that ends with `.py`. Run it with `python3 hello.py`.
- A **virtual environment** is a private Python for one project: `python3 -m venv .venv`, then activate it and `deactivate` when done.
- In **VS Code**, install the Python extension and choose the interpreter from `.venv`.
