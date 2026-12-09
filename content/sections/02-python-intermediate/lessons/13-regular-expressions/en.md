---
title: Regular expressions
summary: Describe text patterns with the re module to search, check, extract and replace text that string methods can't handle.
---

## 🎯 Goal

Real text is messy: journal lines, log files, codes typed by users. When the text follows a pattern but the exact characters change, string methods are not enough. A regular expression describes the pattern, and the `re` module finds it.

In this lesson you will learn:

- decide when a regular expression is worth using
- search, match and check text, and read the match object
- write patterns with classes, quantifiers, anchors and groups
- find all matches, replace and split text
- parse journal lines and validate a booking code

## 📖 Explanation

### What a regular expression is, and when not to use one

A **regular expression** (or **regex**) is a small pattern language for text. The pattern `\d+` means "one or more digits", so it finds `320` in `"Lisbon 320km"` whatever the number is.

Try the simple tools first. If you look for a fixed piece of text, the string methods of lesson 1.06 are shorter and easier to read:

```python
line = "Booking: LIS-2026"

print(line.startswith("Booking"))  # True
print("2026" in line)  # True
print(line.split(": ")[1])  # LIS-2026
```

Use a regex when the text has a **shape** but not fixed characters: "three capital letters, a dash, four digits", or "a date somewhere in the line".

### Raw strings

Patterns are full of backslashes (`\d`, `\s`, `\b`). In a normal string, Python reads a backslash as the start of an escape, such as `\n` for a new line. A **raw string** has an `r` before the quote, and keeps backslashes as they are:

```python
print(len("\n"), len(r"\n"))  # 1 2
```

The normal string holds one new-line character, and the raw string holds two characters: a backslash and an `n`. **Write every pattern as a raw string:** `r"\d+"`.

### search, match and fullmatch

The `re` module has three main functions to look for a pattern in a text:

- `re.search(pattern, text)` looks **anywhere** in the text.
- `re.match(pattern, text)` looks only at the **start**.
- `re.fullmatch(pattern, text)` needs the **whole** text to fit.

```python
import re

text = "Booking LIS-2026 confirmed"

print(re.search(r"[A-Z]{3}-\d{4}", text))
print(re.match(r"[A-Z]{3}-\d{4}", text))
print(re.fullmatch(r"[A-Z]{3}-\d{4}", "LIS-2026"))
```

Output:

```text
<re.Match object; span=(8, 16), match='LIS-2026'>
None
<re.Match object; span=(0, 8), match='LIS-2026'>
```

If the pattern fits, you get a **match object**. It holds the matched text and its position. If nothing fits, you get `None`, so check it with `is None` (lesson 1.08) before you use the result. Call `.group()` to get the matched text:

```python
import re


def find_code(text: str) -> str | None:
    found = re.search(r"[A-Z]{3}-\d{4}", text)
    if found is None:
        return None
    return found.group()


print(find_code("Booking LIS-2026 confirmed"))  # LIS-2026
print(find_code("No code here"))  # None
```

The type of `found` is `re.Match[str] | None`, and the `is None` check makes the checker (lesson 2.11) sure that `.group()` is safe.

### Character classes, quantifiers and anchors

A pattern is built from small parts. A **character class** matches one character from a set:

| Pattern | Matches |
|---|---|
| `\d` | a digit |
| `\w` | a letter, digit or `_` |
| `\s` | a space, tab or new line |
| `[A-Z]` | one capital letter |
| `[^0-9]` | any character that is not a digit |
| `.` | any character except a new line |

A **quantifier** says how many times the part before it repeats: `*` is zero or more, `+` is one or more, `?` is zero or one (so, optional), and `{2,4}` is two to four times. An **anchor** matches a position, not a character: `^` is the start of the text, `$` is the end, and `\b` is the edge of a word.

```python
import re

print(re.findall(r"\d{2,4}", "5 nights, 12 days, 2026"))  # ['12', '2026']
print(re.findall(r"colou?r", "color colour"))  # ['color', 'colour']
print(re.findall(r"\bcat\b", "cat concat cat"))  # ['cat', 'cat']
print(re.search(r"^\d+$", "2026") is not None)  # True
print(re.search(r"^\d+$", "2026!") is not None)  # False
```

`\bcat\b` finds the word `cat` but not the `cat` inside `concat`. With `^` and `$`, the pattern must cover the whole text.

### Greedy and lazy

Quantifiers are **greedy**: they take as much text as they can. Add `?` after a quantifier to make it **lazy**, so it takes as little as possible:

```python
import re

notes = '"Great food", "Cheap wine"'

print(re.findall(r'".*"', notes))  # greedy
print(re.findall(r'".*?"', notes))  # lazy
```

Output:

```text
['"Great food", "Cheap wine"']
['"Great food"', '"Cheap wine"']
```

The greedy `.*` runs to the last quote in the text. The lazy `.*?` stops at the first quote after the start, so you get each note separately.

### Groups and alternation

Brackets make a **group**: they treat several characters as one part (for a quantifier), and they remember what matched inside. `.group(1)` is the first group, and `.groups()` gives all of them. A **named group** `(?P<name>...)` can be read by its name, which is clearer. The `|` sign is **alternation**: "this or that".

```python
import re

found = re.fullmatch(r"(\d{4})-(\d{2})-(\d{2})", "2026-05-01")
if found is not None:
    print(found.group(1), found.groups())  # 2026 ('2026', '05', '01')

leg = re.search(r"(?P<city>[A-Z]\w+) by (?P<how>train|bus)", "Porto by bus")
if leg is not None:
    print(leg["city"], leg["how"])  # Porto bus
    print(leg.groupdict())  # {'city': 'Porto', 'how': 'bus'}
```

A match object works like a dictionary for named groups: `leg["city"]`. `groupdict()` returns all named groups as a dictionary. All the values are **texts**, even digits, so convert them with `int()` when you need a number.

### findall, finditer, sub and split

To work with **all** matches, not just the first:

```python
import re

text = "Lisbon 320km, Porto 55km, Faro 280km"

print(re.findall(r"\d+", text))
print(re.findall(r"(\w+) (\d+)km", text))
for m in re.finditer(r"(?P<city>\w+) (?P<km>\d+)km", text):
    print(m["city"], m.start())

print(re.sub(r"\d+km", "?km", text))
print(re.sub(r"(\w+) (\d+)km", r"\2km to \1", text))
print(re.sub(r"\d+", lambda m: str(int(m.group()) * 2), text))
print(re.split(r",\s*", text))
```

Output:

```text
['320', '55', '280']
[('Lisbon', '320'), ('Porto', '55'), ('Faro', '280')]
Lisbon 0
Porto 14
Faro 26
Lisbon ?km, Porto ?km, Faro ?km
320km to Lisbon, 55km to Porto, 280km to Faro
Lisbon 640km, Porto 110km, Faro 560km
['Lisbon 320km', 'Porto 55km', 'Faro 280km']
```

- `findall` returns a list of texts. With groups in the pattern, it returns a list of tuples with the groups.
- `finditer` gives one match object at a time, so you can use `.start()` and named groups. Use it for long texts or when you need positions.
- `sub(pattern, replacement, text)` replaces every match. In the replacement, `\1` and `\2` refer to the groups. If you pass a **function** instead, it gets each match object and returns the new text.
- `split` cuts the text at every match, like `str.split` but with a pattern.

### Flags and re.compile

A **flag** changes how a pattern works. `re.IGNORECASE` ignores the difference between capital and small letters. `re.VERBOSE` lets you spread a long pattern over several lines and add comments: spaces and everything after `#` are ignored. If you use a pattern many times, `re.compile` turns it into a pattern object once, and you call `.fullmatch()`, `.findall()` and the other functions on that object:

```python
import re

LINE = re.compile(
    r"""
    (?P<date>\d{4}-\d{2}-\d{2})  \s+  # the date
    (?P<city>[A-Za-z ]+?)        \s+  # the city: letters and spaces
    (?P<km>\d+)km                \s+  # the distance
    "(?P<note>[^"]*)"                 # the note, inside quotes
    """,
    re.VERBOSE,
)

print(LINE.fullmatch('2026-05-01 Lisbon 320km "Great food"') is not None)
print(re.findall("lisbon", "Lisbon LISBON", re.IGNORECASE))
```

Output:

```text
True
['Lisbon', 'LISBON']
```

`[^"]*` means "any characters except a quote, any number of times", which is a safe way to read text up to the closing quote. In `re.VERBOSE` mode a space inside `[...]` still counts, so `[A-Za-z ]` allows spaces in city names.

### Putting it together: journal lines and booking codes

Now parse journal lines like `2026-05-01 Lisbon 320km "Great food"` into dictionaries, and validate a booking code:

```python
# file: journal.py
import re

LINE = re.compile(
    r"""
    (?P<date>\d{4}-\d{2}-\d{2})  \s+  # the date
    (?P<city>[A-Za-z ]+?)        \s+  # the city: letters and spaces
    (?P<km>\d+)km                \s+  # the distance
    "(?P<note>[^"]*)"                 # the note, inside quotes
    """,
    re.VERBOSE,
)
CODE = re.compile(r"[A-Z]{3}-\d{4}")


def parse_line(line: str) -> dict[str, str | int] | None:
    found = LINE.fullmatch(line)
    if found is None:
        return None
    return {
        "date": found["date"],
        "city": found["city"],
        "km": int(found["km"]),
        "note": found["note"],
    }


def is_booking_code(text: str) -> bool:
    return CODE.fullmatch(text) is not None


lines = [
    '2026-05-01 Lisbon 320km "Great food"',
    '2026-05-03 Porto 55km "Rainy"',
    "not a journal line",
]
for line in lines:
    print(parse_line(line))

print(is_booking_code("LIS-2026"))  # True
print(is_booking_code("lis-2026"))  # False
```

Output:

```text
{'date': '2026-05-01', 'city': 'Lisbon', 'km': 320, 'note': 'Great food'}
{'date': '2026-05-03', 'city': 'Porto', 'km': 55, 'note': 'Rainy'}
None
True
False
```

`parse_line` returns `None` for a line that doesn't fit, and the caller decides what to do. `is_booking_code` uses `fullmatch`, so extra characters before or after the code make it fail.

:::warning
Regular expressions are not the right tool for every format. Real HTML, and the full rules for valid e-mail addresses, are too complex for a regex. Use an HTML parser, and send a confirmation e-mail instead of validating the address by pattern. Also keep patterns simple: some nested patterns can become very slow on bad input.
:::

The `re` module has more: **lookahead** and **lookbehind** (`(?=...)` and `(?<=...)`) check what comes next to a position without taking it. You can read about them in the official documentation when you need them.

## 🛠 Try it

1. Write `is_booking_code(text: str) -> bool` that is true only when the whole text is three capital letters, a dash and four digits. Print the result for `"LIS-2026"` and `"lis-2026"`. Expected output: `True` and `False`
2. Use `re.findall` to get all the numbers from `"Day 3: 250km, day 4: 80km"`. Print the list. Expected output: `['3', '250', '4', '80']`
3. Match `"Lisbon 320km"` with `fullmatch` and the named groups `city` and `km`. Print the result of `groupdict()`. Expected output: `{'city': 'Lisbon', 'km': '320'}`
4. Use `re.sub` with group references to change the date `"2026-05-01"` from year-month-day to day/month/year. Print the result. Expected output: `01/05/2026`
5. Use a lazy pattern to get each note in quotes from `'"Great food", "Cheap wine"'`. Print the list. Expected output: `['"Great food"', '"Cheap wine"']`

:::solution
```python
import re


# 1.
def is_booking_code(text: str) -> bool:
    return re.fullmatch(r"[A-Z]{3}-\d{4}", text) is not None


print(is_booking_code("LIS-2026"))
print(is_booking_code("lis-2026"))

# 2.
print(re.findall(r"\d+", "Day 3: 250km, day 4: 80km"))

# 3.
leg = re.fullmatch(r"(?P<city>[A-Za-z]+) (?P<km>\d+)km", "Lisbon 320km")
if leg is not None:
    print(leg.groupdict())

# 4.
print(re.sub(r"(\d{4})-(\d{2})-(\d{2})", r"\3/\2/\1", "2026-05-01"))

# 5.
notes = '"Great food", "Cheap wine"'
print(re.findall(r'".*?"', notes))
```
:::

## 🧾 Recap

- A regex describes the shape of text. Use string methods for fixed text, and write every pattern as a raw string: `r"\d+"`.
- `search` looks anywhere, `match` only at the start, and `fullmatch` needs the whole text. They return a match object (read it with `.group()`) or `None`.
- Classes (`\d`, `\w`, `\s`, `[A-Z]`, `[^...]`), quantifiers (`*`, `+`, `?`, `{2,4}`) and anchors (`^`, `$`, `\b`) build patterns. A `?` after a quantifier makes it lazy instead of greedy.
- Groups `(...)` remember parts of the match, named groups `(?P<city>...)` give them names, and `|` means "or".
- `findall` and `finditer` find all matches, `sub` replaces them (with `\1` or a function), and `split` cuts the text at matches.
- `re.IGNORECASE` and `re.VERBOSE` are flags, and `re.compile` prepares a pattern that you use often. Some formats, such as HTML and e-mail addresses, are too complex for a regex.

## ⚠️ Common mistakes

**Writing a pattern as a normal string.**

```python
import re

print(re.search("\bcat\b", "a cat sat"))
```

Output:

```text
None
```

In a normal string, `\b` is a backspace character, not a word edge, so nothing matches, and there is no error message. Write `r"\bcat\b"`.

**Calling `.group()` when nothing matched.**

```python
import re

print(re.search(r"\d+", "no digits here").group())
```

You'll see an error like this:

```text
AttributeError: 'NoneType' object has no attribute 'group'
```

`re.search` returned `None`. Store the result, check `is None`, and only then call `.group()`.

**Validating with `search` and no anchors.**

```python
import re

print(re.search(r"\d{4}", "ab12345cd") is not None)
```

Output:

```text
True
```

`search` finds four digits inside the text, so a wrong value passes. Use `re.fullmatch(r"\d{4}", text)` to check the whole text.

**Forgetting that the dot means "any character".**

```python
import re

print(re.search(r"3.5", "3x5") is not None)
```

Output:

```text
True
```

The `.` matched `x`. To match a real dot, escape it with a backslash: `r"3\.5"`.

## ❓ Quiz

```quiz
- question: "Why do we write patterns as raw strings, such as `r\"\\d+\"`?"
  options: ["Raw strings run faster", "Raw strings are the only way to use `re`", "Python keeps the backslashes, so `re` sees `\\d`", "Raw strings make the pattern ignore case"]
  answer: 2
  explanation: "In a normal string a backslash starts an escape. A raw string leaves it as it is, so the pattern reaches `re` unchanged."
- question: "What does `re.match(r\"\\d+\", \"d5\")` return?"
  options: ["`None`, because `match` checks only the start", "A match object for `5`", "A list `['5']`", "`True`"]
  answer: 0
  explanation: "`match` looks only at the start of the text, and `d5` doesn't start with a digit."
- question: "What is the difference between `.*` and `.*?`?"
  options: ["`.*` needs at least one character", "`.*?` also matches new lines", "They always give the same result", "`.*` takes as much text as possible, `.*?` as little as possible"]
  answer: 3
  explanation: "A quantifier is greedy by default. A `?` after it makes it lazy."
- question: "In the replacement text of `re.sub`, what does `\\2` mean?"
  options: ["The second match in the text", "The text of the second group", "Two copies of the match", "The number 2"]
  answer: 1
  explanation: "`\\1`, `\\2` and so on refer to the groups of the pattern, so `\\2` is replaced by what the second group matched."
- question: "Which call checks that the **whole** text is a booking code?"
  options: ["`re.search` with the code pattern", "`re.findall` with the code pattern", "`re.fullmatch` with the code pattern", "`re.split` with the code pattern"]
  answer: 2
  explanation: "`fullmatch` succeeds only when the pattern covers the whole text. `search` also accepts extra characters around the code."
```
