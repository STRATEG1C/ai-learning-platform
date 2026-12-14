---
title: Installing Python
summary: Install Python 3.13 or newer, open a terminal, try the interactive REPL, and set up VS Code.
---

## 🎯 Goal

Before you can write a program, your computer needs Python and a place to write code. Every developer sets this up once, and you will come back to these tools in every lesson of this course.

In this lesson you will learn:

- open a terminal and run a command
- check whether Python is already installed, and which version
- install Python 3.13 or newer on your system
- try Python in the interactive REPL
- install VS Code with its Python extension

## 📖 Explanation

### What Python is

Python is a programming language: a way to give a computer clear, written instructions. It is known for code that is easy to read, and it is used for websites, data analysis, automation, and much more.

You write Python as text. A program called the **interpreter** reads your text and carries out the instructions. When people say "install Python", they mean installing this interpreter, together with Python's standard library (a large set of ready-made tools).

In this course you will build full-stack web applications, and Python will run the "back" part of them.

### Why the version matters

Python has a major version and a minor version: in `3.13.1`, the major version is `3` and the minor version is `13`. The last number is a small bug-fix release.

This course uses **Python 3.13 or newer**. Older versions miss some features and error messages that the lessons rely on. Never install Python 2: it is very old and no longer supported.

### Opening a terminal

The **terminal** is a window where you type commands as text instead of clicking. A program that runs inside it is called a **shell**. You will use the terminal to install tools, create projects and run Python.

Open it like this:

- **macOS:** press `Cmd + Space`, type `Terminal`, press `Enter`.
- **Windows:** press the `Windows` key, type `Terminal` (or `PowerShell`), press `Enter`.
- **Linux:** press `Ctrl + Alt + T`, or search for "Terminal" in your applications.

You will see a line that ends with a symbol such as `%`, `$` or `>`. This is the **prompt**: the shell is waiting for a command. Type a command, then press `Enter` to run it. Try this one:

```bash
echo Hello from the terminal
```

Output:

```text
Hello from the terminal
```

`echo` prints the words you give it. In this course, a line in a `bash` block is a command to type in the terminal. Don't type the prompt symbol (`$`, `%` or `>`), only the command itself.

:::note
When this course shows a command for macOS/Linux and another for Windows, the macOS/Linux version comes first, and the Windows version is labelled.
:::

### Checking for an existing Python

Your computer may already have Python. Type this and press `Enter`:

```bash
python3 --version
```

On Windows, use the `py` launcher instead:

```bash
py --version
```

If Python is installed, you will see a version:

```text
Python 3.13.1
```

If the number is `3.13` or higher, you are ready, and you can skip to "The REPL". If it's lower, or you see a message like `command not found` (macOS/Linux) or `Python was not found` (Windows), install Python as described below.

:::tip
On macOS and Linux, the command is `python3`, not `python`. Many systems keep an old `python` command or don't have it at all, while `python3` always means Python 3.
:::

### Installing Python on Windows and macOS

The simplest way on both systems is the official installer.

1. Go to `python.org/downloads`. The page offers the latest version for your system.
2. Download the installer and run it.
3. **On Windows:** on the first screen, tick **"Add python.exe to PATH"** before you click "Install Now". The PATH is the list of places where the shell looks for programs. Without this tick, the shell can't find Python.

On macOS you can also use Homebrew, a popular package manager (a tool that installs programs from the terminal). If you already have it:

```bash
brew install python
```

Homebrew installs the latest stable Python. This is handy because `brew upgrade python` updates it later.

### Installing Python on Linux

Most Linux systems come with Python 3, but the version can be old. Use your package manager to install a newer one. On Ubuntu or Debian:

```bash
sudo apt update
sudo apt install python3 python3-venv python3-pip
```

On Fedora:

```bash
sudo dnf install python3
```

Run `python3 --version` afterwards. If your system's package is older than 3.13, look in your distribution's documentation for a newer package, or use `pyenv` (see below).

:::note
On Debian and Ubuntu, `python3-venv` is a separate package. You need it in the next lesson.
:::

### Managing several versions with pyenv

Sometimes you need more than one Python on the same computer, for example when an old project needs an older version. **pyenv** is a tool for macOS and Linux that installs and switches between Python versions. (Windows has a similar tool called `pyenv-win`.)

You don't need it for this course. If you want it, follow the installation steps in its documentation. After it is set up, it works like this:

```bash
pyenv install 3.13
pyenv global 3.13
```

The first command downloads and builds Python 3.13. The second makes it the default version.

### Checking the installation

Close your terminal and open a new one. A terminal that was open during the installation may not know about the new Python yet. Then check the version again:

```bash
python3 --version
```

On Windows:

```bash
py --version
```

If you still see an old version or an error, look at "Common mistakes" at the end of this lesson.

### The REPL: Python as a calculator

Python can run in an **interactive mode** called the REPL. REPL stands for Read, Evaluate, Print, Loop: Python reads what you type, evaluates it, prints the result, and waits for more. It is perfect for trying small ideas quickly.

Start it by typing `python3` (Windows: `py`) with no other words:

```bash
python3
```

You will see something like this:

```text
Python 3.13.1 (main, Dec  3 2024, 17:59:52) [Clang 16.0.0] on darwin
Type "help", "copyright", "credits" or "license" for more information.
>>>
```

The `>>>` is the **Python prompt**. Now you are talking to Python itself, not to the shell. Type these lines one by one, and press `Enter` after each:

```text
>>> 2 + 3
5
>>> 10 / 4
2.5
>>> "travel" + "journal"
'traveljournal'
>>> print("Hello")
Hello
```

Python evaluates each expression and shows the result straight away. The `print("Hello")` line shows a message on the screen. You will learn `print()` properly in lesson 1.03.

To leave the REPL, type `exit()` and press `Enter` (or press `Ctrl + D` on macOS/Linux, `Ctrl + Z` then `Enter` on Windows). The prompt changes back to your shell's prompt.

:::warning
Type shell commands like `python3 --version` at the shell prompt, and Python code like `2 + 3` at the `>>>` prompt. If you type a shell command after `>>>`, you get a `SyntaxError`. Type `exit()` first.
:::

### Installing VS Code

You can write Python in any text editor, but a code editor makes it much easier: it colours the code, points out mistakes, and runs your programs. This course uses **Visual Studio Code** (VS Code), which is free and works on all systems.

1. Download it from `code.visualstudio.com` and install it.
2. Open VS Code and click the **Extensions** icon in the left bar (four small squares), or press `Ctrl + Shift + X` (macOS: `Cmd + Shift + X`).
3. Search for **Python**, and install the one published by **Microsoft**.

The extension adds Python support: colours, hints, error checks and a Run button. You will use it from lesson 1.03 on.

## 🛠 Try it

1. Open a terminal and run `echo Hello from the terminal`. Expected output: `Hello from the terminal`.
2. Check your Python version with `python3 --version` (Windows: `py --version`). Expected output: a line like `Python 3.13.1`, with a version of 3.13 or newer.
3. Start the REPL and calculate how many minutes are in a week: `7 * 24 * 60`. Expected output: `10080`.
4. In the REPL, type `"Engineer" + " Journey"`. Expected output: `'Engineer Journey'`. Then leave the REPL with `exit()`.
5. Open VS Code, and check in the Extensions panel that the Microsoft Python extension is installed. Expected result: the extension has an "Installed" label (or a gear icon) instead of an "Install" button.

:::solution
```bash
# 1.
echo Hello from the terminal

# 2.
python3 --version
```

```text
# 3. and 4., typed in the REPL
>>> 7 * 24 * 60
10080
>>> "Engineer" + " Journey"
'Engineer Journey'
>>> exit()
```

For exercise 5 there is no code: open the Extensions panel and search for `Python`.
:::

## 🧾 Recap

- Python is a language; the interpreter runs your code. This course needs Python 3.13 or newer.
- The terminal runs text commands. You type the command, not the prompt symbol.
- `python3 --version` (Windows: `py --version`) shows which Python you have.
- Install Python from python.org (Windows: tick "Add python.exe to PATH"), with Homebrew on macOS, or with your package manager on Linux. `pyenv` manages several versions.
- Type `python3` (Windows: `py`) to start the REPL. `>>>` is its prompt, and `exit()` leaves it.
- VS Code with the Microsoft Python extension is your editor.

## ⚠️ Common mistakes

**Forgetting to tick "Add python.exe to PATH" on Windows.**

```text
'python' is not recognized as an internal or external command
```

Without the tick, the shell does not know where Python is. Run the installer again, choose "Modify" or reinstall, and make sure the box is ticked. The `py` command often works even without it.

**Typing `python` instead of `python3` on macOS or Linux.**

```text
zsh: command not found: python
```

On many systems only `python3` exists. Use `python3` here. In the next lesson you will create a virtual environment, where `python` works everywhere.

**Seeing an old version after installing a new one.**

```text
Python 3.9.6
```

The terminal may still be using the old Python. Close and reopen the terminal, then try again. If it's still old, another Python comes first on your PATH. Run `python3.13 --version`, or use `pyenv` to choose the version.

**Typing a shell command in the REPL.**

```text
>>> python3 --version
  File "<stdin>", line 1
    python3 --version
                   ^
SyntaxError: invalid syntax
```

The `>>>` prompt only understands Python code. Type `exit()` to go back to the shell, and run the command there.

## ❓ Quiz

```quiz
- question: "Which Python version does this course need?"
  options: ["Python 2.7 or newer", "Exactly Python 3.9", "Python 3.13 or newer"]
  answer: 2
  explanation: "The lessons rely on features and error messages from Python 3.13 and later."
- question: "On macOS you type `python --version` and get `command not found`. What is the best next step?"
  options: ["Try `python3 --version`", "Reinstall your operating system", "Install Python 2", "Type the command again with capital letters"]
  answer: 0
  explanation: "On macOS and Linux the command for Python 3 is `python3`; a plain `python` often does not exist."
- question: "What does the `>>>` prompt tell you?"
  options: ["The shell is waiting for a command", "The Python REPL is waiting for Python code", "The installation has finished"]
  answer: 1
  explanation: "`>>>` is the Python prompt. At that point you type Python code, not shell commands."
- question: "Why do you tick \"Add python.exe to PATH\" in the Windows installer?"
  options: ["So the shell can find the `python` command", "So Python starts when Windows starts", "So VS Code is installed too", "So Python can use the internet"]
  answer: 0
  explanation: "The PATH is the list of places the shell searches for programs. Adding Python there lets you run it from any folder."
- question: "You installed a new Python, but `python3 --version` still shows an old version. What should you try first?"
  options: ["Delete VS Code", "Type `exit()`", "Install Python a second time", "Close the terminal, open a new one, and check again"]
  answer: 3
  explanation: "An open terminal can keep using old settings. A fresh terminal sees the newly installed Python."
```
