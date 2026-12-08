---
title: JSON & CSV
summary: Save and load lists and dictionaries as JSON files, handle missing and broken files, and read and write tables with CSV.
---

## 🎯 Goal

A text file can hold lines, but real programs have structured data: lists of trips, each with a city, nights and a price. JSON and CSV are two simple, popular formats for saving such data, and almost every language and tool can read them.

In this lesson you will learn:

- save and load lists and dictionaries with the `json` module
- know how Python types change in JSON, and how to format the file
- start with an empty list when the file is missing, and report a broken one
- write and read tables with `csv.writer`, `csv.reader`, `DictWriter` and `DictReader`
- choose between JSON and CSV

The examples build on each other. Run them in order, in one new folder, so that later examples can read the files that earlier ones wrote.

## 📖 Explanation

### What JSON is

**JSON** (JavaScript Object Notation) is a text format for data. It looks much like Python lists and dictionaries, which you saw in lesson 1.14:

```text
[
  {"city": "Lisbon", "nights": 4, "rain": false},
  {"city": "Porto", "nights": 2, "rain": true}
]
```

Programs use it to save data between runs, and to send data to each other, for example between a website and a server. Because it is plain text, you can open a JSON file in VS Code and read it yourself.

JSON has its own names for the types. The conversion between Python and JSON is automatic:

| Python | JSON |
|---|---|
| `dict` | object `{...}` |
| `list`, `tuple` | array `[...]` |
| `str` | string |
| `int`, `float` | number |
| `True`, `False` | `true`, `false` |
| `None` | `null` |

JSON is stricter than Python: strings use **double quotes only**, and a trailing comma is an error. Python's `json` module is part of the standard library (lesson 1.20), so you only need `import json`.

### Strings: dumps and loads

`json.dumps()` ("dump to string") turns Python data into JSON text. `json.loads()` ("load from string") turns JSON text back into Python data:

```python
import json

trip = {"city": "Lisbon", "nights": 4, "rain": False, "hotel": None}
text = json.dumps(trip)
print(text)  # {"city": "Lisbon", "nights": 4, "rain": false, "hotel": null}
print(type(text))  # <class 'str'>

back = json.loads(text)
print(back == trip)  # True
```

Notice `false` and `null` in the text, and that Python's `False` and `None` come back from `loads`. Two conversions do **not** make a perfect round trip:

```python
import json

data = {"stops": ("Sintra", "Cascais"), 1: "first"}
text = json.dumps(data)
print(text)  # {"stops": ["Sintra", "Cascais"], "1": "first"}
print(json.loads(text))  # {'stops': ['Sintra', 'Cascais'], '1': 'first'}
```

A tuple becomes a list, because JSON has only arrays. And keys are always strings, so the key `1` is `"1"` after the round trip. Remember this when you use numbers as keys.

### Formatting: indent and ensure_ascii

By default `dumps` writes everything on one line, and replaces non-English letters with escape codes. Two options make the result friendlier:

```python
import json

trip = {"city": "Kraków", "nights": 2}
print(json.dumps(trip))  # {"city": "Kraków", "nights": 2}
print(json.dumps(trip, ensure_ascii=False))  # {"city": "Kraków", "nights": 2}
print(json.dumps(trip, indent=2, ensure_ascii=False))
```

The last line prints:

```text
{
  "city": "Kraków",
  "nights": 2
}
```

`indent=2` adds line breaks and two spaces for each level, so a person can read the file. `ensure_ascii=False` keeps letters such as `ó` as they are, instead of `ó`. Both are only about looks: the data is the same. For files, use both, and write with `encoding="utf-8"`.

### Files: dump and load

`json.dump()` and `json.load()` (without the `s`) work with a file object. This is how you save data and get it back later:

```python
import json

journal = [
    {"city": "Lisbon", "nights": 4, "distance": 320},
    {"city": "Kraków", "nights": 2, "distance": 45},
]

with open("journal.json", "w", encoding="utf-8") as file:
    json.dump(journal, file, indent=2, ensure_ascii=False)

with open("journal.json", encoding="utf-8") as file:
    loaded = json.load(file)

print(loaded == journal)  # True
print(loaded[1]["city"])  # Kraków
```

The file `journal.json` now contains:

```text
[
  {
    "city": "Lisbon",
    "nights": 4,
    "distance": 320
  },
  {
    "city": "Kraków",
    "nights": 2,
    "distance": 45
  }
]
```

The pattern is: **load** at the start, work with normal Python lists and dictionaries, and **dump** after every change. Remember the "s": `dump`/`load` are for files, `dumps`/`loads` are for strings.

### A missing or broken file

Two things go wrong with a data file. The first time the program runs, **the file doesn't exist yet**. That is normal, and the answer is to start with empty data. The other is a **broken file**, for example when someone edited it by hand and made a mistake. Then `json.load` raises `json.JSONDecodeError`, a kind of `ValueError`. Both are handled with `try` (lesson 1.19):

```python
import json
from pathlib import Path

Path("broken.json").write_text('{"city": "Lisbon", ', encoding="utf-8")

for name in ["missing.json", "broken.json"]:
    try:
        with open(name, encoding="utf-8") as file:
            data = json.load(file)
    except FileNotFoundError:
        print(f"{name}: no file yet, starting empty")
    except json.JSONDecodeError as error:
        print(f"{name}: broken file ({error})")
```

Output:

```text
missing.json: no file yet, starting empty
broken.json: broken file (Expecting property name enclosed in double quotes: line 1 column 20 (char 19))
```

The message tells the line and column where the problem is. The wording can differ a little between Python versions. Don't ignore a broken file silently: tell the user, and don't overwrite the file until you have something new to save.

### CSV: tables

**CSV** (comma-separated values) is a text format for **tables**: one row per line, values separated by commas, and usually a header row with the column names. Spreadsheet programs such as Excel and Google Sheets open and save it.

```python
import csv

rows = [
    ["city", "nights", "price"],
    ["Lisbon", 4, 85.5],
    ["Porto", 2, 70.0],
]

with open("trips.csv", "w", newline="", encoding="utf-8") as file:
    writer = csv.writer(file)
    writer.writerows(rows)
```

The file `trips.csv`:

```text
city,nights,price
Lisbon,4,85.5
Porto,2,70.0
```

`csv.writer` turns each list into one line, and `writerow()` writes a single row. Always open CSV files with `newline=""`. The `csv` module handles the line endings itself, and without this argument you can get empty lines between rows on Windows. The module also adds quotes when a value contains a comma, so you don't have to.

Reading uses `csv.reader`, which gives each row as a list:

```python
import csv

with open("trips.csv", newline="", encoding="utf-8") as file:
    rows = list(csv.reader(file))

print(rows[0])  # ['city', 'nights', 'price']
print(rows[1])  # ['Lisbon', '4', '85.5']
```

Notice the quotes around `'4'` and `'85.5'`: **every value read from CSV is a string**. CSV doesn't know about numbers, so you must convert them with `int()` and `float()` yourself.

### DictWriter and DictReader

Working with positions (`row[1]`) is easy to get wrong. `DictReader` uses the header row, and gives each row as a dictionary, so you can use the column names:

```python
import csv

with open("trips.csv", newline="", encoding="utf-8") as file:
    reader = csv.DictReader(file)
    total = 0
    for row in reader:
        print(row)
        total += int(row["nights"]) * float(row["price"])

print(total)
```

Output:

```text
{'city': 'Lisbon', 'nights': '4', 'price': '85.5'}
{'city': 'Porto', 'nights': '2', 'price': '70.0'}
482.0
```

The values are still strings, so the calculation converts them. `DictWriter` is the opposite: it writes a list of dictionaries, which is exactly the shape of your journal. You give the column names in `fieldnames`, and `writeheader()` writes the header row:

```python
import csv

journal = [
    {"city": "Lisbon", "nights": 4, "distance": 320},
    {"city": "Kraków", "nights": 2, "distance": 45},
]

with open("journal.csv", "w", newline="", encoding="utf-8") as file:
    writer = csv.DictWriter(file, fieldnames=["city", "nights", "distance"])
    writer.writeheader()
    writer.writerows(journal)
```

The file `journal.csv`:

```text
city,nights,distance
Lisbon,4,320
Kraków,2,45
```

### JSON or CSV?

- **JSON** keeps the structure: nested dictionaries and lists, and the types `true`, `null` and numbers. Use it to save a program's data.
- **CSV** is a flat table, with only strings. Use it when the data is really a table, or when people want to open it in a spreadsheet.

A journal with a list of notes inside each trip fits JSON, and doesn't fit a CSV row. A list of expenses that you want to open in Excel fits CSV. Many programs save in JSON and offer an **export** to CSV.

### Putting it together

A journal that saves itself in JSON, starts empty when the file is missing or broken, and can export a CSV. Run it twice to see that the data stays:

```python
# file: journal.py
import csv
import json
from pathlib import Path

BASE_DIR = Path(__file__).parent
JSON_FILE = BASE_DIR / "journal-data.json"
CSV_FILE = BASE_DIR / "journal-data.csv"


def load_journal():
    try:
        with open(JSON_FILE, encoding="utf-8") as file:
            return json.load(file)
    except FileNotFoundError:
        return []
    except json.JSONDecodeError:
        print("journal-data.json is broken, starting empty.")
        return []


def save_journal(journal):
    with open(JSON_FILE, "w", encoding="utf-8") as file:
        json.dump(journal, file, indent=2, ensure_ascii=False)


def export_csv(journal):
    fields = ["city", "nights", "distance"]
    with open(CSV_FILE, "w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=fields)
        writer.writeheader()
        writer.writerows(journal)


journal = load_journal()
journal.append({"city": "Lisbon", "nights": 4, "distance": 320})
save_journal(journal)
export_csv(journal)
print(f"Trips in the journal: {len(journal)}")
```

The first run prints `Trips in the journal: 1`, and the second run prints `Trips in the journal: 2`. After the second run `journal-data.csv` contains:

```text
city,nights,distance
Lisbon,4,320
Lisbon,4,320
```

Each function has one job: `load_journal()` always returns a list, so the rest of the program doesn't need to care about missing files. This pattern, load at the start and save after every change, is the base of the course's final project in this section.

## 🛠 Try it

Do the exercises in one new folder, in order.

1. Use `json.dumps()` on `{"city": "Faro", "open": True, "hotel": None, "stops": ("A", "B")}` and print the result. Expected output: `{"city": "Faro", "open": true, "hotel": null, "stops": ["A", "B"]}`
2. Save the list `[{"city": "Lisbon", "km": 320}, {"city": "Porto", "km": 45}, {"city": "Faro", "km": 280}]` to `places.json` with `indent=2`. Load it again and print the number of items, and the city of the last item. Expected output: `3` and `Faro`
3. Write a function `load_list(path)` that returns the list from a JSON file, or `[]` if the file is missing or contains broken JSON. Print `len(load_list("places.json"))`, `load_list("nothing.json")` and, after writing the text `[1, 2,` to `bad.json`, `load_list("bad.json")`. Expected output: `3`, `[]` and `[]`
4. Write `distances.csv` with the header `city,km` and the rows from exercise 2, using `csv.writer`. Then read it with `csv.DictReader` and print the total distance as a number. Expected output: `645`
5. Using `DictReader` on `distances.csv`, print the city with the largest distance. Convert `km` to `int` in the `key=`. Expected output: `Lisbon`

:::solution
```python
import csv
import json
from pathlib import Path

# 1.
trip = {"city": "Faro", "open": True, "hotel": None, "stops": ("A", "B")}
print(json.dumps(trip))

# 2.
places = [
    {"city": "Lisbon", "km": 320},
    {"city": "Porto", "km": 45},
    {"city": "Faro", "km": 280},
]
with open("places.json", "w", encoding="utf-8") as file:
    json.dump(places, file, indent=2)

with open("places.json", encoding="utf-8") as file:
    loaded = json.load(file)

print(len(loaded))
print(loaded[-1]["city"])


# 3.
def load_list(path):
    try:
        with open(path, encoding="utf-8") as file:
            return json.load(file)
    except FileNotFoundError:
        return []
    except json.JSONDecodeError:
        return []


print(len(load_list("places.json")))
print(load_list("nothing.json"))
Path("bad.json").write_text("[1, 2,", encoding="utf-8")
print(load_list("bad.json"))

# 4.
with open("distances.csv", "w", newline="", encoding="utf-8") as file:
    writer = csv.writer(file)
    writer.writerow(["city", "km"])
    for place in places:
        writer.writerow([place["city"], place["km"]])

with open("distances.csv", newline="", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

print(sum([int(row["km"]) for row in rows]))

# 5.
farthest = max(rows, key=lambda row: int(row["km"]))
print(farthest["city"])
```
:::

## 🧾 Recap

- JSON is a text format for lists, dictionaries, strings, numbers, `true`, `false` and `null`. Python maps `dict`, `list`, `True` and `None` to them.
- Tuples become lists and keys become strings. `indent=2` and `ensure_ascii=False` make the file readable.
- `json.dump(data, file)` and `json.load(file)` work with files, `dumps` and `loads` with strings.
- A missing file raises `FileNotFoundError` (start with `[]`), and a broken file raises `json.JSONDecodeError`.
- `csv.writer` and `csv.reader` work with lists, `DictWriter` and `DictReader` with dictionaries. Open with `newline=""`.
- Every value read from CSV is a string, so convert numbers yourself. Use JSON for structured data and CSV for flat tables.

## ⚠️ Common mistakes

**Mixing up `load` and `loads`.**

```python
import json

with open("journal.json", encoding="utf-8") as file:
    data = json.loads(file)
```

You'll see an error like this:

```text
TypeError: the JSON object must be str, bytes or bytearray, not TextIOWrapper
```

`loads` expects a string. For a file object, use `json.load(file)`.

**Writing JSON by hand with Python's habits.**

```python
import json

print(json.loads("{'city': 'Lisbon'}"))
```

You'll see an error like this:

```text
json.decoder.JSONDecodeError: Expecting property name enclosed in double quotes: line 1 column 2 (char 1)
```

JSON allows only double quotes, no trailing commas and no comments. `true`, `false` and `null` are written in lowercase.

**Forgetting to convert numbers read from CSV.**

```python
import csv

with open("trips.csv", newline="", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        print(row["nights"] * 2)
```

Instead of an error, you get a wrong result: the text `4` repeated twice is `44`, and `22` for the second row. Convert first: `int(row["nights"]) * 2`.

**Forgetting `newline=""` for CSV files.**

```python
import csv

with open("trips.csv", "w", encoding="utf-8") as file:
    writer = csv.writer(file)
```

On Windows this can add an empty line after every row. Always write `newline=""` when you open a file for the `csv` module.

**Expecting integer keys to survive a round trip.**

```python
import json

data = json.loads(json.dumps({1: "first"}))
print(data[1])
```

You'll see an error like this:

```text
KeyError: 1
```

The key became the string `"1"`, so use `data["1"]`. Use string keys from the start when you plan to save a dictionary as JSON.

## ❓ Quiz

```quiz
- question: "What does `json.dumps({\"ok\": True, \"x\": None})` return?"
  options: ["`{\"ok\": true, \"x\": null}` as a string", "`{'ok': True, 'x': None}` as a dictionary", "`{\"ok\": True, \"x\": None}` as a string", "A file named `ok`"]
  answer: 0
  explanation: "`dumps` returns a string, and JSON writes `true` and `null` in lowercase."
- question: "Which pair works with a file object?"
  options: ["`json.dumps` and `json.loads`", "`json.dump` and `json.load`", "`json.write` and `json.read`", "`json.save` and `json.open`"]
  answer: 1
  explanation: "The functions without `s` read from and write to files. The ones with `s` work with strings."
- question: "A program loads `journal.json` at the start. The file doesn't exist yet because it is the first run. What is the best reaction?"
  options: ["Stop with the error", "Create the file with `\"r\"` mode", "Catch `FileNotFoundError` and start with an empty list", "Catch `ValueError` and ignore it"]
  answer: 2
  explanation: "A missing file is normal on the first run. Catch `FileNotFoundError` and start with `[]`, then save after the first change."
- question: "A CSV file has `4` in the column `nights`. What does `row[\"nights\"]` give when you read it with `DictReader`?"
  options: ["The number `4`", "The string `\"4\"`", "The float `4.0`", "`None`"]
  answer: 1
  explanation: "CSV has no types, so every value is read as a string. Convert it with `int()`."
- question: "Which data is the better fit for CSV and not for JSON?"
  options: ["A trip with a list of notes inside it", "A dictionary of settings with nested sections", "A value that can be `null`", "A flat table of expenses to open in a spreadsheet"]
  answer: 3
  explanation: "CSV is a flat table that spreadsheets open directly. Nested data and special values fit JSON better."
```
