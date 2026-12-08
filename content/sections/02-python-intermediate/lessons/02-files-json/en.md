---
title: Files & JSON
summary: Read and write text files with open() and pathlib, and save structured data as JSON.
---

## 🎯 Goal

Variables disappear when a program ends. To keep data, such as your travel notes, you save it in a file. In this lesson you read and write text files, and store lists and dictionaries in the JSON format, which web apps use everywhere.

After this lesson you will be able to:

- read and write text files with `open()` and `with`;
- choose the right file mode and the `utf-8` encoding;
- use `pathlib.Path` to work with paths and short file operations;
- save and load a list of dictionaries as JSON.

## 📖 Explanation

### Writing a file

The built-in `open()` function opens a file. The second argument is the **mode**. With `"w"` (write) Python creates the file, or **replaces** it if it already exists:

```python
with open("journal.txt", "w", encoding="utf-8") as file:
    file.write("Day 1: Lisbon\n")
    file.write("Day 2: Sintra\n")
```

Three things to notice:

- `with ... as file:` is a **context manager**. It opens the file, runs the indented block, and **closes the file automatically**, even if an error happens. Always use it.
- `file.write()` writes exactly the text you give it. It doesn't add a new line, so add `\n` yourself.
- `encoding="utf-8"` says how characters are stored as bytes. UTF-8 is the standard that handles all languages and emoji. Always set it, because the default depends on the operating system.

### Reading a file

Open with `"r"` (read, the default mode). `read()` gives the whole content as one string:

```python
with open("journal.txt", "r", encoding="utf-8") as file:
    text = file.read()

print(text)
```

Output:

```text
Day 1: Lisbon
Day 2: Sintra

```

(There is an empty line after the text, because the file ends with `\n` and `print` adds another.)

To process a file line by line, loop over the file object. Each line includes its `\n`, so use `strip()`:

```python
with open("journal.txt", encoding="utf-8") as file:
    for line in file:
        print(line.strip())
```

Output:

```text
Day 1: Lisbon
Day 2: Sintra
```

### File modes

| Mode | Meaning |
|---|---|
| `"r"` | read (the default). The file must exist. |
| `"w"` | write. Creates the file or **erases** the old content. |
| `"a"` | append. Adds to the end, and keeps the old content. |

Use `"a"` to add a line without losing what is already there:

```python
with open("journal.txt", "a", encoding="utf-8") as file:
    file.write("Day 3: Porto\n")

with open("journal.txt", encoding="utf-8") as file:
    print(len(file.readlines()))  # 3
```

`readlines()` returns a list with one string for each line.

### Paths with pathlib

A **path** says where a file is. The `pathlib` module (lesson 1.19) gives you a `Path` object that works on every operating system. It also has short methods for simple reading and writing:

```python
from pathlib import Path

notes = Path("notes.txt")
notes.write_text("Buy tickets\n", encoding="utf-8")

print(notes.exists())                         # True
print(notes.read_text(encoding="utf-8"))      # Buy tickets
```

Use the `/` operator to join path parts, and `mkdir` to create folders:

```python
from pathlib import Path

folder = Path("data")
folder.mkdir(exist_ok=True)

file_path = folder / "trips.txt"
file_path.write_text("Faro\n", encoding="utf-8")
print(file_path)             # data/trips.txt
print(file_path.exists())    # True
```

`exist_ok=True` means "don't fail if the folder is already there". Use `read_text` and `write_text` for short files that you read or write at once. Use `open()` with `with` for line-by-line work or very large files.

### JSON

**JSON** (JavaScript Object Notation) is a text format for structured data. Almost every programming language and every web API understands it. It looks very much like Python dicts and lists:

```json
{
  "city": "Lisbon",
  "days": 3,
  "visited": true,
  "tags": ["food", "views"],
  "rating": null
}
```

Python's `json` module converts between Python objects and JSON text. The differences are small: JSON uses `true`, `false` and `null` where Python uses `True`, `False` and `None`, and JSON keys must be strings.

`json.dumps()` turns a Python object into a JSON **string**, and `json.loads()` turns a JSON string back into Python objects (the `s` stands for "string"):

```python
import json

trip = {"city": "Lisbon", "days": 3, "visited": True, "rating": None}

text = json.dumps(trip)
print(text)  # {"city": "Lisbon", "days": 3, "visited": true, "rating": null}

back = json.loads(text)
print(back["days"])  # 3
print(back == trip)  # True
```

For readable output, pass `indent`:

```python
import json

print(json.dumps({"city": "Lisbon", "tags": ["food", "views"]}, indent=2))
```

Output:

```text
{
  "city": "Lisbon",
  "tags": [
    "food",
    "views"
  ]
}
```

### Saving and loading JSON files

`json.dump()` writes to a file and `json.load()` reads from one (no `s`). Here is a list of dictionaries, a very common shape for app data:

```python
import json

trips = [
    {"city": "Lisbon", "days": 3},
    {"city": "Porto", "days": 2},
]

with open("trips.json", "w", encoding="utf-8") as file:
    json.dump(trips, file, indent=2)

with open("trips.json", encoding="utf-8") as file:
    loaded = json.load(file)

print(len(loaded))        # 2
print(loaded[1]["city"])  # Porto
```

You can also combine `pathlib` and `json` with `dumps` and `loads`:

```python
import json
from pathlib import Path

path = Path("trips.json")
data = json.loads(path.read_text(encoding="utf-8"))
data.append({"city": "Faro", "days": 4})
path.write_text(json.dumps(data, indent=2), encoding="utf-8")
print(len(data))  # 3
```

This pattern is "load, change, save". You will use it again in the boss level.

:::note
Another common file format is CSV (comma-separated values) for tables. Python has a `csv` module for it. We don't cover it in this course, but now you know where to look.
:::

## 🛠 Try it

1. Write the lines `Lisbon` and `Porto` (one per line) to `places.txt`. Then read the file and print the content. Expected output: `Lisbon`, then `Porto`.
2. Append the line `Faro` to `places.txt`, then print how many lines the file has. Expected output: `3`.
3. With `pathlib`, write the text `hello` to `hello.txt` and print whether the file exists. Expected output: `True`.
4. Save `[{"name": "Ada", "age": 36}, {"name": "Bob", "age": 41}]` to `people.json` with `indent=2`, load it again and print the name of the second person. Expected output: `Bob`.

:::solution
```python
# 1.
with open("places.txt", "w", encoding="utf-8") as file:
    file.write("Lisbon\nPorto\n")
with open("places.txt", encoding="utf-8") as file:
    print(file.read())

# 2.
with open("places.txt", "a", encoding="utf-8") as file:
    file.write("Faro\n")
with open("places.txt", encoding="utf-8") as file:
    print(len(file.readlines()))  # 3

# 3.
from pathlib import Path

hello = Path("hello.txt")
hello.write_text("hello", encoding="utf-8")
print(hello.exists())  # True

# 4.
import json

people = [{"name": "Ada", "age": 36}, {"name": "Bob", "age": 41}]
with open("people.json", "w", encoding="utf-8") as file:
    json.dump(people, file, indent=2)
with open("people.json", encoding="utf-8") as file:
    loaded = json.load(file)
print(loaded[1]["name"])  # Bob
```
:::

## ⚠️ Common mistakes

- **Using `"w"` when you meant to add.** `"w"` erases the old content. To keep it and add more, use `"a"`.
- **Opening a file that doesn't exist for reading.** You'll see an error like this:

  ```text
  FileNotFoundError: [Errno 2] No such file or directory: 'missing.txt'
  ```

  Check the file name and the folder where the program runs. `Path("missing.txt").exists()` tells you if it is there.
- **Forgetting `\n` in `write()`.** `write("a")` and `write("b")` give `ab` on one line.
- **Not closing a file.** If you call `open()` without `with`, you must call `close()` yourself. Use `with`, and Python closes the file for you.
- **Mixing up `dump`/`load` and `dumps`/`loads`.** The versions with `s` work with strings. The versions without `s` work with file objects.

## ❓ Quiz

```quiz
- question: What happens to the old content when you open a file with mode `"w"`?
  options: ["It is erased", "It is kept and new text is added", "Python raises an error"]
  answer: 0
  explanation: "Write mode creates a new empty file or replaces the existing one. Use `\"a\"` to add to the end."
- question: Why do we use `with open(...) as file:`?
  options: ["It makes reading faster", "It is required to read text", "It closes the file automatically, even after an error"]
  answer: 2
  explanation: "The `with` block is a context manager: when it ends, the file is closed for you."
- question: "What does `json.dumps({\"ok\": True})` return?"
  options: ["`'{\"ok\": true}'`, a string", "`{\"ok\": True}`, a dict", "`'{\"ok\": True}'`, a string"]
  answer: 0
  explanation: "`dumps` returns a JSON string. JSON writes booleans in lowercase: `true`."
- question: Which call reads a JSON file that you opened as `file`?
  options: ["`json.loads(file)`", "`json.load(file)`", "`json.dump(file)`"]
  answer: 1
  explanation: "`load` (without `s`) reads from a file object. `loads` expects a string."
- question: "What does `Path(\"data\") / \"trips.json\"` produce?"
  options: ["A division error", "A string `\"data/trips.json\"` that can't be reused", "A `Path` for `data/trips.json`"]
  answer: 2
  explanation: "`pathlib` overloads `/` to join path parts into a new `Path`."
```

## 🧾 Recap

- Use `with open(name, mode, encoding="utf-8") as file:` so the file is always closed.
- Modes: `"r"` read, `"w"` write (erases), `"a"` append. Add `\n` to separate lines.
- `file.read()` gives all text, `for line in file` goes line by line.
- `Path` from `pathlib` joins paths with `/` and offers `read_text`, `write_text`, `exists` and `mkdir`.
- **JSON** is a text format that looks like dicts and lists. `json.dumps` and `json.loads` work with strings, `json.dump` and `json.load` with files, and `indent=2` makes it readable.
