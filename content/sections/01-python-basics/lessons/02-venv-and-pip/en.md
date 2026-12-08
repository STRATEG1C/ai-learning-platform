---
title: Virtual environments and pip
summary: Give each project its own isolated Python environment, and install packages with pip.
---

## 🎯 Goal

Real projects use packages written by other people: tools for web servers, databases, dates and much more. If every project shared one pile of packages, they would soon clash. A virtual environment gives each project its own clean space.

In this lesson you will learn:

- explain why each project needs its own environment
- create, activate and deactivate a virtual environment
- install, list, inspect and remove packages with `pip`
- save and restore a project's packages with `requirements.txt`
- choose the environment's Python in VS Code

## 📖 Explanation

### Why projects need their own environment

A **package** is code written by someone else that you can install and use. Packages are published on the Python Package Index (PyPI), and **pip** is the tool that downloads and installs them.

Imagine two projects. Your travel journal needs version 1 of a package, and an older project needs version 2 of the same package. If you install packages system-wide, only one version can exist at a time, so one project breaks.

A **virtual environment** solves this. It is a folder that holds its own copy of Python's tools and its own installed packages. Each project gets its own environment, so projects never disturb each other, and your system's Python stays clean.

### Creating a project folder

Every project lives in its own folder. Create one called `travel-journal` and go into it. These commands work in macOS/Linux terminals, Windows PowerShell and Windows cmd:

```bash
mkdir travel-journal
cd travel-journal
```

`mkdir` makes a folder, and `cd` ("change directory") moves into it. From now on, every command in this lesson runs inside `travel-journal`.

### Creating a virtual environment

Use Python's built-in `venv` module. By convention, the environment folder is called `.venv`:

```bash
python3 -m venv .venv
```

On Windows:

```bash
py -m venv .venv
```

`-m venv` means "run the module named `venv`", and `.venv` is the name of the folder to create. The command prints nothing when it works. Afterwards your project folder has a new hidden folder `.venv`.

:::note
Why `python3` here but `python` later? Before an environment is active, macOS and Linux only reliably have `python3`, and Windows has `py`. Once an environment is active, `python` always means the environment's Python, on every system. So from the next lesson on, we use `python`.
:::

### Activating the environment

Creating the environment isn't enough: you also have to **activate** it, so the shell uses its Python and pip.

On macOS and Linux:

```bash
source .venv/bin/activate
```

On Windows PowerShell:

```bash
.venv\Scripts\Activate.ps1
```

On Windows cmd:

```bash
.venv\Scripts\activate.bat
```

If you don't know whether you use PowerShell or cmd, look at the prompt: PowerShell starts with `PS`, and cmd shows just the path followed by `>`.

When activation works, the prompt starts with the environment's name in brackets:

```text
(.venv) ~/travel-journal %
```

That `(.venv)` is your signal: the environment is active. Every `python` and `pip` command now uses this environment only.

### Checking which Python runs

To be sure, ask the shell where `python` lives. On macOS and Linux:

```bash
which python
python --version
```

On Windows cmd:

```bash
where python
```

On Windows PowerShell:

```bash
Get-Command python
```

The first line of the answer must point inside your `.venv` folder:

```text
/Users/anna/travel-journal/.venv/bin/python
Python 3.13.1
```

The environment uses the same Python version that created it. If the version is wrong, delete `.venv` and create it again with the right Python.

### Deactivating

When you finish working, leave the environment:

```bash
deactivate
```

The `(.venv)` mark disappears from the prompt, and `python` means your system's Python again. Activation only affects the one terminal window where you ran it. Next time you open a terminal, go to the project folder and activate again.

### Installing packages with pip

With the environment active, install a package with `pip install`. A good first package to try is `cowsay`, which installs a command that prints your message in a speech bubble. You don't need to write any Python code to use it.

```bash
pip install cowsay
```

Output:

```text
Collecting cowsay
  Downloading cowsay-6.1-py3-none-any.whl.metadata (5.6 kB)
Downloading cowsay-6.1-py3-none-any.whl (25 kB)
Installing collected packages: cowsay
Successfully installed cowsay-6.1
```

The version number you see may be different. You may also see a notice that a new version of pip is available. You can ignore it for now.

The package installed a command named `cowsay`. Run it:

```bash
cowsay -t "Hello, traveler"
```

Output:

```text
  _______________
| Hello, traveler |
  ===============
               \
                \
                  ^__^
                  (oo)\_______
                  (__)\       )\/\
                      ||----w |
                      ||     ||
```

The package is installed only inside `.venv`. If you deactivate, the `cowsay` command is gone, and it was never added to your system.

### Looking at your packages

Two commands help you see what's installed:

```bash
pip list
pip show cowsay
```

`pip list` shows every package in the environment with its version:

```text
Package Version
------- -------
cowsay  6.1
pip     25.2
```

A new environment contains only `pip` itself. `pip show cowsay` prints details about one package: its version, a summary, its author, where it is installed, and which packages it needs or is needed by.

### Removing a package

To remove a package, use `pip uninstall`:

```bash
pip uninstall cowsay
```

pip asks `Proceed (Y/n)?`. Type `y` and press `Enter`. You can skip the question with `pip uninstall -y cowsay`.

### Saving and restoring packages

How does a friend (or you, on another computer) get the same packages? You list them in a file. By convention, it is called `requirements.txt`. First install the package again, then **freeze** the list:

```bash
pip install cowsay
pip freeze > requirements.txt
```

`pip freeze` prints every installed package with its exact version, in the form `name==version`. The `>` sends that output into the file instead of the screen. The file now contains:

```text
cowsay==6.1
```

To restore the packages in a fresh environment, install from the file:

```bash
pip install -r requirements.txt
```

`-r` means "read the requirements from this file". It installs everything on the list, in the exact versions.

:::warning
Never copy or share the `.venv` folder. It contains files specific to your computer and your Python, so it breaks on another machine, and it is large. Share only `requirements.txt` (and your own code). The other person creates their own `.venv` and runs `pip install -r requirements.txt`.
:::

Because `.venv` is disposable, you can always delete it and rebuild it:

```bash
deactivate
rm -rf .venv
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

On Windows, delete the folder with `rmdir /s /q .venv` in cmd, or `Remove-Item -Recurse -Force .venv` in PowerShell.

### Using the environment in VS Code

VS Code needs to know which Python to use for your project. Open the `travel-journal` folder (`File > Open Folder`). Then press `Ctrl + Shift + P` (macOS: `Cmd + Shift + P`), type `Python: Select Interpreter`, and choose the one marked `.venv`.

VS Code remembers the choice for this folder. Often it also detects `.venv` on its own and asks if you want to use it: say yes. When you open a terminal inside VS Code (`Terminal > New Terminal`), it activates the environment for you.

## 🛠 Try it

1. Create a folder `travel-journal`, go into it, and create a virtual environment named `.venv`. Expected result: the folder contains `.venv` (the command itself prints nothing).
2. Activate the environment and check which Python runs. Expected result: the prompt starts with `(.venv)`, and `which python` (Windows: `where python`) points into `.venv`.
3. Install `cowsay` and run `cowsay -t "Hello, traveler"`. Expected result: a speech bubble with your text.
4. Run `pip freeze > requirements.txt`, then show the file's content with `cat requirements.txt` (Windows: `type requirements.txt`). Expected output: `cowsay==6.1`, or the version you installed.
5. Deactivate the environment, delete `.venv`, create it again, activate it, and restore the package from `requirements.txt`. Expected result: `pip list` shows `cowsay` again.

:::solution
```bash
# 1. (Windows: py -m venv .venv)
mkdir travel-journal
cd travel-journal
python3 -m venv .venv

# 2. (Windows PowerShell: .venv\Scripts\Activate.ps1)
source .venv/bin/activate
which python

# 3.
pip install cowsay
cowsay -t "Hello, traveler"

# 4.
pip freeze > requirements.txt
cat requirements.txt

# 5. (Windows: rmdir /s /q .venv, then py -m venv .venv)
deactivate
rm -rf .venv
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pip list
```
:::

## 🧾 Recap

- A virtual environment is a project's own folder of Python tools and packages, so projects don't clash.
- Create it with `python3 -m venv .venv` (Windows: `py -m venv .venv`), and activate it each time you open a new terminal.
- The `(.venv)` mark in the prompt shows it is active. Inside it, `python` and `pip` use the environment.
- `pip install`, `pip list`, `pip show` and `pip uninstall` manage packages.
- `pip freeze > requirements.txt` saves the packages, and `pip install -r requirements.txt` restores them.
- Never copy `.venv`: recreate it from `requirements.txt`. In VS Code, choose the `.venv` interpreter.

## ⚠️ Common mistakes

**Installing packages without activating the environment.**

```text
~/travel-journal % pip install cowsay
```

The prompt has no `(.venv)` at the start, so the environment is not active. Without the mark, `pip install` puts the package into your system's Python, not the project's environment. Activate first, and look for `(.venv)` in the prompt before you install anything.

**PowerShell refuses to run the activate script.**

```text
.venv\Scripts\Activate.ps1 cannot be loaded because running scripts is disabled on this system.
```

PowerShell blocks scripts by default. Run this once to allow your own scripts, then activate again:

```bash
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

Alternatively, use cmd and `.venv\Scripts\activate.bat`.

**Typing the activate command without `source` on macOS or Linux.**

```text
zsh: permission denied: .venv/bin/activate
```

The script must run inside your current shell, so you need `source` before it: `source .venv/bin/activate`.

**Running `python3 -m venv` and getting `ensurepip is not available` on Debian or Ubuntu.**

```text
The virtual environment was not created successfully because ensurepip is not available.
```

On these systems the `venv` module is a separate package. Install it with `sudo apt install python3-venv`, delete the half-created `.venv` folder, and try again.

## ❓ Quiz

```quiz
- question: "Why does each project get its own virtual environment?"
  options: ["So the project's packages and versions can't clash with other projects", "So Python code runs faster", "So you can write Python without installing it", "So packages don't need to be downloaded"]
  answer: 0
  explanation: "Each environment has its own packages, so two projects can use different versions of the same package."
- question: "How do you know a virtual environment is active?"
  options: ["The terminal turns green", "Its name, such as `(.venv)`, appears at the start of the prompt", "The folder `.venv` disappears", "`pip` stops working"]
  answer: 1
  explanation: "Activation adds the environment's name in brackets to the prompt."
- question: "What does `pip freeze > requirements.txt` do?"
  options: ["Stops pip from installing new packages", "Installs every package listed in the file", "Writes the installed packages and their exact versions into the file", "Deletes the old requirements"]
  answer: 2
  explanation: "`pip freeze` lists installed packages as `name==version`, and `>` writes that list into the file."
- question: "A teammate sends you their project. What is the right way to get their packages?"
  options: ["Copy their `.venv` folder into your project", "Create your own `.venv`, activate it, and run `pip install -r requirements.txt`", "Run `pip freeze` in the empty folder", "Install every package by hand without a list"]
  answer: 1
  explanation: "`.venv` is specific to one computer. The `requirements.txt` file lets you rebuild the same packages in your own environment."
- question: "You installed `cowsay` inside an active environment, then ran `deactivate`. What happens when you type `cowsay -t Hi`?"
  options: ["It works exactly as before", "It installs the package again automatically", "It runs, but prints in a different language", "The command is not found, because the package lives only in the environment"]
  answer: 3
  explanation: "The package was installed into `.venv` only. After `deactivate`, the shell no longer sees that environment's commands."
```
