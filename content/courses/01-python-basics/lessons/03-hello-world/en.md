---
title: "Hello World: your first script"
summary: Write and run your first Python file, print text and numbers, add comments, and read your first error messages.
---

## 🎯 Goal

The REPL is great for experiments, but real programs live in files you can save, run again and share. In this lesson you write your first script and learn to read the messages Python gives you when something goes wrong.

In this lesson you will learn:

- create a `.py` file in VS Code and run it two ways
- show text and numbers with `print()`
- control the separator and the line ending with `sep` and `end`
- write comments that explain your code
- read a `SyntaxError` and a `NameError` and find the line to fix

## 📖 Explanation

### Setting up the project

Start in the project you made in the last lesson. Open a terminal, go to your `travel-journal` folder, and activate the environment:

```bash
cd travel-journal
source .venv/bin/activate
```

On Windows PowerShell, the second line is `.venv\Scripts\Activate.ps1` (in cmd: `.venv\Scripts\activate.bat`). Check that the prompt starts with `(.venv)`.

Now open the same folder in VS Code (`File > Open Folder`). Make sure the `.venv` interpreter is selected, as you did in lesson 1.02. If you skipped it: `Ctrl + Shift + P` (macOS: `Cmd + Shift + P`), then `Python: Select Interpreter`.

### Your first script

A **script** is a text file with Python code. Python files end with `.py`. In VS Code, click the "New File" icon next to the folder name in the Explorer (left panel), name the file `hello.py`, and type:

```python
# file: hello.py
print("Hello, world!")
```

Save the file with `Ctrl + S` (macOS: `Cmd + S`). The first line starts with `#`, which makes it a comment; the examples in this course use it to show the file name, so you don't need to type that line.

`print()` is a **function**: a named piece of code that does a job. You use ("call") it by writing its name and parentheses. The job of `print()` is to show what you put inside the parentheses. The text `"Hello, world!"` is a **string**: text in quotes.

### Running the script

There are two ways to run `hello.py`.

**In the terminal.** Open VS Code's terminal with `Terminal > New Terminal`. It starts in your project folder, with the environment active. Type:

```bash
python hello.py
```

Output:

```text
Hello, world!
```

This is the same command you will use for every script in the course. It works on every system, because the environment is active (see the note in lesson 1.02: inside an environment, `python` always works).

**With the Run button.** Click the small triangle at the top right of the editor, or choose `Run Python File` from its menu. VS Code opens a terminal at the bottom and runs the same command for you.

If you see `Hello, world!` in the terminal, your first program works.

### Printing text and numbers

Text goes in quotes, and either single or double quotes work. We use double quotes, as is common in Python code:

```python
print("Lisbon")  # Lisbon
print('Lisbon')  # Lisbon
```

Numbers don't need quotes:

```python
print(2025)  # 2025
print(3.5)  # 3.5
print(120 + 80)  # 200
```

Python calculates `120 + 80` first and prints the result. The difference matters: `print("120 + 80")` prints the text itself, and `print(120 + 80)` prints `200`.

```python
print("120 + 80")  # 120 + 80
print(120 + 80)  # 200
```

You can call `print()` as many times as you like. Each call prints on a new line:

```python
# file: hello.py
print("Travel journal")
print("Trip to Lisbon")
print("Distance (km):")
print(2800)
```

Output:

```text
Travel journal
Trip to Lisbon
Distance (km):
2800
```

### Printing several values at once

Give `print()` several values, separated by commas, and it prints them all on one line with a space between them:

```python
print("Distance:", 2800, "km")  # Distance: 2800 km
print("Trip", "to", "Lisbon")  # Trip to Lisbon
```

Numbers and text can be mixed freely. With no values at all, `print()` prints an empty line, which is handy for spacing:

```python
print("Day 1")
print()
print("Day 2")
```

Output:

```text
Day 1

Day 2
```

### Changing the separator and the ending

`print()` has two optional settings, written as `name=value` after the values. They are called **keyword arguments**.

`sep` is what goes between values. The default is one space:

```python
print("2025", "06", "14", sep="-")  # 2025-06-14
print("Lisbon", "Porto", "Faro", sep=", ")  # Lisbon, Porto, Faro
```

`end` is what goes at the end of the output. The default is a new line, which is why each `print()` starts on a new line. Change it to keep the next print on the same line:

```python
print("Packing", end="...")
print("done")
```

Output:

```text
Packing...done
```

The first `print()` ends with `...` instead of a new line, so `done` follows directly. You can use `sep` and `end` together, in any order.

### Comments

A **comment** is a note for humans. Python ignores everything from a `#` to the end of the line:

```python
# Show a welcome message
print("Welcome to my travel journal")  # a comment can follow code
```

Output:

```text
Welcome to my travel journal
```

Good comments explain **why** you did something, or what a tricky part is for. They don't repeat the code. A comment like `# print Lisbon` above `print("Lisbon")` adds nothing. You can also put a `#` in front of a line to switch it off for a moment, which is called "commenting out".

:::tip
In VS Code, select one or more lines and press `Ctrl + /` (macOS: `Cmd + /`) to comment or uncomment them.
:::

### Programs run top to bottom

Python runs your file from the first line to the last, one line after another:

```python
print("1. Pack the bag")
print("2. Go to the airport")
print("3. Fly to Lisbon")
```

Output:

```text
1. Pack the bag
2. Go to the airport
3. Fly to Lisbon
```

The order of the lines is the order of the output. If you swap two lines, the output swaps too. This simple rule will help you a lot when you search for mistakes.

### Your first error: SyntaxError

Everyone makes mistakes, and Python tells you what went wrong. Try forgetting the closing quote:

```python
print("Hello, world!)
```

You'll see an error like this:

```text
  File "hello.py", line 1
    print("Hello, world!)
          ^
SyntaxError: unterminated string literal (detected at line 1)
```

A `SyntaxError` means the code is not written according to Python's rules, so Python can't even start running it. The message says the string was never closed. Python shows the **line number** (`line 1`), prints that line, and points at the problem with `^`.

A missing bracket gives a similar error:

```python
print("Hello, world!"
```

```text
SyntaxError: '(' was never closed
```

The fix: close the quote or the bracket, so the line is `print("Hello, world!")`.

### Your second error: NameError

A typo in a name gives a different error. Python is **case-sensitive**: `Print` and `print` are different names.

```python
Print("Hello, world!")
```

You'll see an error like this:

```text
Traceback (most recent call last):
  File "hello.py", line 1, in <module>
NameError: name 'Print' is not defined. Did you mean: 'print'?
```

A `NameError` means Python doesn't know the name you used. Python even suggests the likely fix: `print`.

### How to read an error message

The full message is called a **traceback**. When it is long, read it from the **bottom up**:

1. The **last line** names the error type and explains it: `NameError: name 'Print' is not defined`.
2. The lines above it show **where**: the file and the line number (`line 1`).
3. Open that line in your editor and look at it, and at the line before it.

Don't be afraid of red text. An error message is Python telling you exactly where it got stuck. With some practice, you will fix most errors in seconds.

## 🛠 Try it

1. Create `hello.py` that prints `Hello, Engineer Journey!`. Run it with `python hello.py`. Expected output: `Hello, Engineer Journey!`
2. Print the text `Trip to` and the number `3` in one `print()`, so that the output is one line. Expected output: `Trip to 3`
3. Print the three words `Lisbon`, `Porto` and `Faro` on one line, separated by ` | ` (a space, a bar, a space). Expected output: `Lisbon | Porto | Faro`
4. Print `Loading` followed by `...` and then `done` on the same line, using two `print()` calls. Add a comment above them that explains why. Expected output: `Loading...done`
5. This code has a mistake. Run it, read the error, and fix it: `print("Bon voyage!)`. Expected output after the fix: `Bon voyage!`

:::solution
```python
# 1.
print("Hello, Engineer Journey!")

# 2.
print("Trip to", 3)

# 3.
print("Lisbon", "Porto", "Faro", sep=" | ")

# 4.
# end="..." replaces the new line, so "done" follows directly
print("Loading", end="...")
print("done")

# 5. The closing quote was missing.
print("Bon voyage!")
```
:::

## 🧾 Recap

- A script is a `.py` file. Run it with `python hello.py` in the terminal, or with VS Code's Run button.
- `print()` shows text (in quotes) and numbers. Several values are separated by commas and printed with spaces between them.
- `sep` changes what goes between the values, and `end` changes what ends the output.
- A comment starts with `#`. Python ignores it. Explain **why**, not what.
- Python runs the lines from top to bottom.
- Read errors from the bottom: the last line says what, the lines above say where. A `SyntaxError` is a broken rule, and a `NameError` is an unknown name.

## ⚠️ Common mistakes

**Forgetting a closing quote or bracket.**

```python
print("Hello)
```

You'll see an error like this:

```text
SyntaxError: unterminated string literal (detected at line 1)
```

Every opening quote and bracket needs a closing partner: `print("Hello")`. VS Code underlines the problem and adds the closing quote when you type the opening one.

**Writing `Print` or `PRINT` instead of `print`.**

```python
Print("Hello")
```

```text
NameError: name 'Print' is not defined. Did you mean: 'print'?
```

Python is case-sensitive, so use the exact lowercase `print`.

**Leaving out the quotes around text.**

```python
print(Lisbon)
```

```text
NameError: name 'Lisbon' is not defined
```

Without quotes, Python reads `Lisbon` as a name, not as text. Write `print("Lisbon")`.

**Running the file from the wrong folder.**

```text
python: can't open file '/Users/anna/hello.py': [Errno 2] No such file or directory
```

The terminal is in a different folder than your file. Use `cd travel-journal` to move into the project folder, or open VS Code's terminal, which starts there.

## ❓ Quiz

```quiz
- question: 'What does `print("2 + 3")` show?'
  options: ["5", "2 + 3", "An error", "2 3"]
  answer: 1
  explanation: "Text in quotes is printed as it is. Python does not calculate it."
- question: 'What does `print("a", "b", "c", sep="-")` show?'
  options: ["a b c", "abc", "a-b-c", "a, b, c"]
  answer: 2
  explanation: "`sep` replaces the space that normally goes between the values."
- question: 'The code is `print("Hello", end="!")` followed by `print("Bye")`. What is the output?'
  options: ["Hello!Bye", "Hello! and Bye on two lines", "Hello Bye!", "Hello!"]
  answer: 0
  explanation: "`end=\"!\"` replaces the new line, so `Bye` follows on the same line."
- question: "The last line of an error is `NameError: name 'Print' is not defined`. What is the most likely cause?"
  options: ["A missing closing bracket", "The file has no comments", "`Print` was written with a capital letter instead of `print`", "Python is not installed"]
  answer: 2
  explanation: "Python is case-sensitive. `Print` is a different, unknown name."
- question: "What does Python do with a line that starts with `#`?"
  options: ["Runs it as code", "Prints it", "Stops the program", "Ignores it"]
  answer: 3
  explanation: "A comment is a note for people. Python skips everything after `#` on that line."
```
