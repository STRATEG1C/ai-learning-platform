---
title: Files
summary: Write and read text files with open() and with, understand the current working directory, and work with paths using pathlib.
---

## 🎯 Goal

Variables disappear when a program ends. A file keeps data on the disk, so a program can save its work and read it again the next time. Notes, settings, logs and exports are all files.

In this lesson you will learn:

- open a file with `with open()` and choose the right mode (`"r"`, `"w"`, `"a"`)
- write lines to a file and read them back in different ways
- explain the current working directory and why it causes "file not found" errors
- build and inspect paths with `pathlib.Path`
- handle a missing file with `try` and `except`

The examples in this lesson build on each other. Run them in order, in one new folder (for example `files-practice`), so that later examples can read the files that earlier ones wrote.

## 📖 Explanation

### Writing a file with open()

The built-in `open()` function opens a file and returns a **file object**, which you use to read or write. The standard way to use it is inside a `with` block:

```python
with open("notes.txt", "w", encoding="utf-8") as file:
    file.write("Lisbon: sunny, 24 degrees\n")
    file.write("Porto: rainy\n")
```

After you run this, a new file `notes.txt` is in the current folder. It contains:

```text
Lisbon: sunny, 24 degrees
Porto: rainy
```

Let's look at each part:

- `"notes.txt"` is the file name. Here the file will be created in the folder where you run the program.
- `"w"` is the **mode**: write.
- `encoding="utf-8"` says how letters are turned into bytes. UTF-8 handles every language, including letters like `ü` or `ł`. Without it, Python uses a default that depends on your computer, so the same file can look different on Windows. Always write it.
- `as file` is the name of the file object. The block under `with` is the time the file is open.
- When the block ends, the file is **closed automatically**, even if an error happens inside it. Closing matters: Python may keep the text in memory until then, so data can be missing from the file, and other programs may not be able to use it. Lesson 2.09 explains how `with` works inside.

`file.write()` writes exactly the text you give it. It does **not** add a new line, like `print()` does. You must write `\n` at the end of each line yourself.

### The modes: r, w and a

The second argument of `open()` is the mode:

| Mode | Meaning | If the file doesn't exist |
|---|---|---|
| `"r"` | read (the default) | error |
| `"w"` | write | created |
| `"a"` | append: write at the end | created |

The important difference is between `"w"` and `"a"`. **`"w"` empties the file** the moment it is opened, and everything that was in it is lost. `"a"` keeps the content and adds to the end:

```python
with open("notes.txt", "a", encoding="utf-8") as file:
    file.write("Kraków: pierogi, 18 degrees\n")
```

Now `notes.txt` has three lines. If we had used `"w"` here, only the Kraków line would be left. When your program saves a whole new state of the data, use `"w"`. When it only adds a record, use `"a"`.

### Reading a file

Opening without a mode means `"r"`. The simplest way to read is `.read()`, which returns the whole file as one string:

```python
with open("notes.txt", encoding="utf-8") as file:
    text = file.read()

print(repr(text))
```

Output:

```text
'Lisbon: sunny, 24 degrees\nPorto: rainy\nKraków: pierogi, 18 degrees\n'
```

`repr()` shows the string with its `\n` characters, so you can see that the file is one text with line breaks in it. The text is still available after the `with` block, because it is a normal string.

Usually you want line by line. A file object works in a `for` loop, and gives one line per step:

```python
with open("notes.txt", encoding="utf-8") as file:
    for line in file:
        print(line.strip())
```

Output:

```text
Lisbon: sunny, 24 degrees
Porto: rainy
Kraków: pierogi, 18 degrees
```

Each line still ends with `\n`. Without `.strip()`, `print` would add its own new line, and you would get an empty line after each note. `.strip()` (lesson 1.06) removes the `\n`, and also spaces at both ends. This loop reads one line at a time, so it works even for a very large file.

If you want all lines in a list, use `.readlines()`:

```python
with open("notes.txt", encoding="utf-8") as file:
    lines = file.readlines()

print(len(lines))  # 3
print(lines[1])  # Porto: rainy
```

The items keep their `\n`, so `lines[1]` is `'Porto: rainy\n'`, and `print` shows an empty line after it. A shorter way to get the lines without `\n` is `text.splitlines()` on the string from `.read()`.

### Where is the file? The current working directory

A name like `"notes.txt"` is a **relative path**: Python looks for it in the **current working directory**. This is the folder that your **terminal** is in when you start the program. It is **not** the folder of the script. This is the most common file problem for beginners.

You can see it with `Path.cwd()` (more about `Path` in a moment):

```python
from pathlib import Path

print(Path.cwd())  # for example: /Users/anna/files-practice
```

Suppose that `notes.py` is in the folder `files-practice`, and it opens `"notes.txt"`. It works when you run it from that folder, and fails from another folder:

```bash
cd ~/files-practice
python3 notes.py     # works: the terminal is in the right folder

cd ~
python3 files-practice/notes.py     # fails: the terminal is in your home folder
```

On Windows, use `py` instead of `python3`. The second command gives:

```text
FileNotFoundError: [Errno 2] No such file or directory: 'notes.txt'
```

The script is the same, but the current folder is different. VS Code's "Run" button also uses a folder (usually the one that you opened), which is another reason for surprises. Two ways to avoid this: always `cd` into the project folder first, or build the path from the script's own location, as shown below.

A relative path can also include folders, such as `"data/notes.txt"`. An **absolute path** starts at the root, such as `/Users/anna/notes.txt` or `C:\Users\anna\notes.txt`. Relative paths are better for your own projects, because they work on every computer.

### pathlib: paths as objects

Gluing paths together as strings is easy to get wrong, because Windows uses `\` and macOS and Linux use `/`. The `pathlib` module gives a `Path` object that handles it for you. Join parts with the `/` operator:

```python
from pathlib import Path

folder = Path("trips")
folder.mkdir(exist_ok=True)
lisbon = folder / "lisbon.txt"

print(lisbon)  # trips/lisbon.txt (on Windows: trips\lisbon.txt)
print(lisbon.exists())  # False
```

`mkdir(exist_ok=True)` creates the folder, and doesn't fail if it already exists. A `Path` can be used wherever `open()` expects a file name. It also has its own shortcuts for small files. `write_text()` works like `"w"`: it replaces the content.

```python
from pathlib import Path

lisbon = Path("trips") / "lisbon.txt"
lisbon.write_text("Lisbon: sunny\n", encoding="utf-8")

print(lisbon.exists())  # True
print(lisbon.read_text(encoding="utf-8").strip())  # Lisbon: sunny
```

Parts of a path are available as attributes: `.name` is the file name, `.stem` is the name without the extension, and `.suffix` is the extension with the dot.

```python
from pathlib import Path

lisbon = Path("trips") / "lisbon.txt"
print(lisbon.name)  # lisbon.txt
print(lisbon.stem)  # lisbon
print(lisbon.suffix)  # .txt
```

### Files next to the script

To make a program independent of the terminal's folder, find the folder of the script itself. The special variable `__file__` is the path of the running script, and `Path(__file__).parent` is the folder that contains it:

```python
# file: where.py
from pathlib import Path

BASE_DIR = Path(__file__).parent
NOTES_FILE = BASE_DIR / "notes.txt"

print(NOTES_FILE.exists())  # True, from every folder
```

Now `notes.txt` is searched next to `where.py`, whatever the terminal's folder is. The names written in capitals are constants (lesson 1.04): values that don't change while the program runs.

### A missing file

Reading a file that doesn't exist raises `FileNotFoundError`. Often a missing file is a normal situation, for example the first time a program runs. Use `try` and `except` (lesson 1.19), and keep the `try` block small:

```python
try:
    with open("missing.txt", encoding="utf-8") as file:
        text = file.read()
except FileNotFoundError:
    text = ""

print(repr(text))  # ''
```

Here a missing file means "no notes yet", so we continue with an empty text. Writing with `"w"` or `"a"` doesn't have this problem, because these modes create the file. But they fail if the **folder** doesn't exist.

### Putting it together: a travel notes file

A program that appends notes to a file, and reads all of them back. Because it uses `"a"`, the notes stay between runs:

```python
# file: travel_notes.py
from pathlib import Path

NOTES_FILE = Path(__file__).parent / "travel-notes.txt"


def add_note(city, text):
    with open(NOTES_FILE, "a", encoding="utf-8") as file:
        file.write(f"{city}: {text}\n")


def read_notes():
    try:
        with open(NOTES_FILE, encoding="utf-8") as file:
            return [line.strip() for line in file]
    except FileNotFoundError:
        return []


add_note("Lisbon", "tram 28 is crowded")
add_note("Porto", "try the francesinha")

notes = read_notes()
print(f"{len(notes)} notes:")
for number, note in enumerate(notes, start=1):
    print(f"{number}. {note}")
```

The first run gives:

```text
2 notes:
1. Lisbon: tram 28 is crowded
2. Porto: try the francesinha
```

Run it again, and the file now has four lines, because each run appends two more:

```text
4 notes:
1. Lisbon: tram 28 is crowded
2. Porto: try the francesinha
3. Lisbon: tram 28 is crowded
4. Porto: try the francesinha
```

`read_notes()` returns an empty list when the file doesn't exist yet. Each function has one job: one writes, one reads. This is a pattern that you will use for saving data in the next lesson too.

## 🛠 Try it

Do the exercises in one new folder, in order.

1. Write the lines `Lisbon`, `Porto` and `Faro` to the file `cities.txt` with mode `"w"`. Then open it again, read it with `.read()` and print it with `end=""`. Expected output: `Lisbon`, `Porto` and `Faro`, one per line
2. Append `Sintra` to `cities.txt` with mode `"a"`. Then read the file line by line and print each city with its number. Expected output: `1. Lisbon`, `2. Porto`, `3. Faro` and `4. Sintra`, one per line
3. Read `cities.txt` with `.readlines()` and print the number of lines and the last one without the `\n`. Expected output: `4 lines` and `Sintra`
4. Create `path = Path("cities.txt")`. Print its `.name`, `.stem`, `.suffix` and `.exists()`, one per line. Expected output: `cities.txt`, `cities`, `.txt` and `True`
5. Write a function `read_cities(path)` that returns the list of non-empty stripped lines, or an empty list if the file doesn't exist. Print the length of the result for `"cities.txt"` and for `"nothing.txt"`. Expected output: `4` and `0`

:::solution
```python
from pathlib import Path

# 1.
with open("cities.txt", "w", encoding="utf-8") as file:
    file.write("Lisbon\n")
    file.write("Porto\n")
    file.write("Faro\n")

with open("cities.txt", encoding="utf-8") as file:
    print(file.read(), end="")

# 2.
with open("cities.txt", "a", encoding="utf-8") as file:
    file.write("Sintra\n")

with open("cities.txt", encoding="utf-8") as file:
    for number, line in enumerate(file, start=1):
        print(f"{number}. {line.strip()}")

# 3.
with open("cities.txt", encoding="utf-8") as file:
    lines = file.readlines()

print(f"{len(lines)} lines")
print(lines[-1].strip())

# 4.
path = Path("cities.txt")
print(path.name)
print(path.stem)
print(path.suffix)
print(path.exists())


# 5.
def read_cities(path):
    try:
        with open(path, encoding="utf-8") as file:
            return [line.strip() for line in file if line.strip()]
    except FileNotFoundError:
        return []


print(len(read_cities("cities.txt")))
print(len(read_cities("nothing.txt")))
```
:::

## 🧾 Recap

- `with open(name, mode, encoding="utf-8") as file:` opens a file and closes it for you at the end of the block.
- `"r"` reads, `"w"` writes and **empties** the file, `"a"` appends. `write()` doesn't add `\n`.
- Read with `.read()` (one string), a `for` loop (one line at a time, use `.strip()`) or `.readlines()` (a list).
- A relative path is searched from the **current working directory**, the terminal's folder, not the script's folder.
- `Path` joins parts with `/`, and has `.exists()`, `.name`, `.stem`, `.suffix`, `.read_text()`, `.write_text()` and `.mkdir(exist_ok=True)`. `Path(__file__).parent` is the script's folder.
- A missing file raises `FileNotFoundError`, which you can handle with `try` and `except`.

## ⚠️ Common mistakes

**Using `"w"` when you meant to append.**

```python
with open("notes.txt", "w", encoding="utf-8") as file:
    file.write("Faro: beach day\n")
```

Every run replaces the whole file, so only the last note is left. Use `"a"` to add to the end.

**Forgetting `\n` between lines.**

```python
with open("notes.txt", "w", encoding="utf-8") as file:
    file.write("Lisbon")
    file.write("Porto")
```

The file contains one line, `LisbonPorto`. Write `"Lisbon\n"` and `"Porto\n"`.

**Using the file after the `with` block.**

```python
with open("notes.txt", encoding="utf-8") as file:
    pass

print(file.read())
```

You'll see an error like this:

```text
ValueError: I/O operation on closed file.
```

The file closes at the end of the block. Read what you need inside the block, store it in a variable, and use the variable afterwards.

**Writing a number instead of text.**

```python
with open("notes.txt", "w", encoding="utf-8") as file:
    file.write(24)
```

You'll see an error like this:

```text
TypeError: write() argument must be str, not int
```

`write()` accepts only strings. Convert the value first: `file.write(str(24))`, or use an f-string.

## ❓ Quiz

```quiz
- question: "What happens to the existing content of a file that you open with mode `\"w\"`?"
  options: ["It is kept, and new text is added at the end", "It is deleted as soon as the file is opened", "Python raises an error", "It is moved to a backup file"]
  answer: 1
  explanation: "`\"w\"` starts with an empty file. Use `\"a\"` to keep the content and add to the end."
- question: "Why do we use `with open(...) as file:`?"
  options: ["It makes reading faster", "It lets us open binary files", "It closes the file automatically when the block ends", "It creates the folder if it is missing"]
  answer: 2
  explanation: "The file is closed at the end of the block, even if an error happens. This makes sure the data is written."
- question: "A script `app.py` in `~/trips` opens `\"data.txt\"`. You run `python3 trips/app.py` from your home folder `~`. Where does Python look for `data.txt`?"
  options: ["In `~/trips`, the folder of the script", "In `~`, the current working directory", "In the folder of the Python installation", "In every folder, until it finds the file"]
  answer: 1
  explanation: "A relative path is relative to the folder where the terminal is, not where the script is."
- question: "What are `.stem` and `.suffix` of `Path(\"trips/lisbon.txt\")`?"
  options: ["`trips` and `.txt`", "`lisbon.txt` and `txt`", "`lisbon` and `.txt`", "`lisbon` and `txt`"]
  answer: 2
  explanation: "`.stem` is the file name without the extension, and `.suffix` is the extension including the dot."
- question: "Why does this loop print an empty line after each note? `for line in file: print(line)`"
  options: ["Each line ends with `\\n`, and `print` adds another new line", "The file has empty lines between the notes", "`for` adds a new line to each item", "`print` always prints a blank line after text"]
  answer: 0
  explanation: "Lines keep their `\\n`. Use `line.strip()` to remove it before printing."
```
