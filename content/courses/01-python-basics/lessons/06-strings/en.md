---
title: Strings
summary: Create text, pick out characters and slices, clean and search it with methods, and format it with f-strings.
---

## 🎯 Goal

Names, messages, addresses, notes: text is everywhere in real programs, and a web application handles it all the time. In Python, text is a string, and it comes with many tools to cut, clean, search and format it.

In this lesson you will learn:

- write strings with different quotes and escape characters
- find the length of a string and pick out characters by index
- take parts of a string with slicing
- clean, search and change text with string methods
- build formatted text with f-strings

## 📖 Explanation

### Creating strings

A **string** (type `str`) is a sequence of characters in quotes. You can use single or double quotes. Double quotes are the usual style in this course:

```python
city = "Lisbon"
country = 'Portugal'
print(city, country)  # Lisbon Portugal
```

Both forms are identical. Having two kinds is useful when the text itself contains a quote:

```python
print("It's a sunny day")  # It's a sunny day
print('She said "hello"')  # She said "hello"
```

For text over several lines, use **triple quotes**. The line breaks stay in the string:

```python
note = """Day 1: arrived in Lisbon.
Day 2: tram 28 and pastel de nata.
Day 3: day trip to Sintra."""
print(note)
```

Output:

```text
Day 1: arrived in Lisbon.
Day 2: tram 28 and pastel de nata.
Day 3: day trip to Sintra.
```

An empty string is just `""`.

### Escape characters

Some characters are hard to type inside quotes. Python uses a backslash `\` followed by a letter, called an **escape sequence**:

| Escape | Meaning |
|---|---|
| `\n` | new line |
| `\t` | tab (a wide space) |
| `\\` | a backslash |
| `\"` | a double quote |
| `\'` | a single quote |

```python
print("Day 1\nDay 2")
print("Name:\tAnna")
print("Folder: C:\\travel")
print("She said \"hello\"")
```

Output:

```text
Day 1
Day 2
Name:	Anna
Folder: C:\travel
She said "hello"
```

The `\n` becomes a line break, `\t` a tab. To print a backslash itself, write it twice. This matters on Windows, where file paths contain backslashes.

### Length

`len()` returns the number of characters, including spaces and punctuation:

```python
print(len("Lisbon"))  # 6
print(len("Hi there!"))  # 9
print(len(""))  # 0
```

### Indexing

Each character in a string has a position, called an **index**. Counting starts at **0**:

```text
 L  i  s  b  o  n
 0  1  2  3  4  5
-6 -5 -4 -3 -2 -1
```

Put the index in square brackets to read one character:

```python
city = "Lisbon"
print(city[0])  # L
print(city[3])  # b
```

Negative indexes count from the end. `-1` is the last character, which is useful because you don't need to know the length:

```python
city = "Lisbon"
print(city[-1])  # n
print(city[-2])  # o
```

Asking for an index that doesn't exist is an error (see "Common mistakes"). The valid indexes of a string of length `n` are `0` to `n - 1`, and `-1` to `-n`.

### Slicing

A **slice** takes a part of a string. Write `[start:stop]`. It includes `start` and stops **before** `stop`:

```python
city = "Lisbon"
print(city[0:3])  # Lis
print(city[2:5])  # sbo
```

Both numbers are optional. A missing `start` means "from the beginning", and a missing `stop` means "to the end":

```python
city = "Lisbon"
print(city[:3])  # Lis
print(city[3:])  # bon
print(city[:])  # Lisbon
print(city[-3:])  # bon
```

A good way to remember the rule: `city[:3] + city[3:]` is always the whole string.

A third number is the **step**: `[start:stop:step]`. A step of `2` takes every second character. A step of `-1` goes backwards, so `[::-1]` reverses a string:

```python
alphabet = "abcdefgh"
print(alphabet[::2])  # aceg
print(alphabet[1::2])  # bdfh
print(alphabet[::-1])  # hgfedcba
```

A slice never fails when the numbers are too large; it just gives what exists:

```python
print("Lisbon"[2:100])  # sbon
```

### Strings are immutable

You can read characters, but you can't change them. A string is **immutable**: once it exists, it never changes.

```python
city = "Lisbon"
city[0] = "l"
```

You'll see an error like this:

```text
TypeError: 'str' object does not support item assignment
```

To get a different text, make a new string and assign it. Combine slices to do it:

```python
city = "Lisbon"
city = "l" + city[1:]
print(city)  # lisbon
```

### Joining and repeating

The operator `+` joins two strings (**concatenation**), and `*` repeats a string:

```python
first = "Lis"
second = "bon"
print(first + second)  # Lisbon
print("Hi " + "there")  # Hi there
print("-" * 10)  # ----------
print("ab" * 3)  # ababab
```

`+` joins exactly what you give it, so add spaces yourself. Both operands of `+` must be strings. You can't add a number to text with `+`: use an f-string instead (see below).

### String methods

A **method** is a function that belongs to a value. You call it with a dot: `value.method()`. Strings have many methods. They all **return a new string** (or a value), and leave the original unchanged.

**Changing case**

```python
text = "lisbon in JUNE"
print(text.upper())  # LISBON IN JUNE
print(text.lower())  # lisbon in june
print(text.title())  # Lisbon In June
```

**Removing spaces from the ends.** `strip()` removes spaces and line breaks at the start and the end, which is very useful for cleaning data:

```python
raw = "   Lisbon \n"
print(raw.strip() + "!")  # Lisbon!
```

**Replacing text**

```python
note = "Rainy day in Porto"
print(note.replace("Rainy", "Sunny"))  # Sunny day in Porto
print(note.replace("a", "A"))  # RAiny dAy in Porto
```

`replace()` replaces **every** match, and the original `note` stays as it was.

**Searching.** `find()` returns the index of the first match, or `-1` when there is none. `count()` says how many times the text appears:

```python
text = "Lisbon, Porto, Faro"
print(text.find("Porto"))  # 8
print(text.find("Rome"))  # -1
print(text.count("o"))  # 4
```

**Checking the start and the end.** These return `True` or `False`:

```python
file_name = "trip_2025.txt"
print(file_name.startswith("trip"))  # True
print(file_name.endswith(".csv"))  # False
```

:::warning
Methods don't change the string they are called on. `city.upper()` on its own line does nothing useful, because the result is thrown away. Save it: `city = city.upper()`.
:::

### Checking with in

The `in` operator tells you whether one string appears inside another:

```python
note = "Great food in Porto"
print("Porto" in note)  # True
print("Rome" in note)  # False
print("Rome" not in note)  # True
```

The check is case-sensitive: `"porto" in note` is `False`. To ignore the case, change both to lowercase first.

### f-strings

An **f-string** puts values straight into text. Write an `f` before the opening quote, and put names or expressions inside `{}`:

```python
city = "Lisbon"
days = 5
print(f"Trip to {city} for {days} days")  # Trip to Lisbon for 5 days
```

Inside the braces you can write any expression, not only a name:

```python
price = 85
nights = 3
city = "Lisbon"
print(f"Hotel: {price * nights} euros")  # Hotel: 255 euros
print(f"City: {city.upper()}")  # City: LISBON
print(f"Next year: {2025 + 1}")  # Next year: 2026
```

Unlike `+`, an f-string converts numbers to text for you, which makes it the best way to combine text and values. Use `{{` and `}}` if you need real braces.

### Format specifications

After a colon inside the braces, you can describe how to show the value. This is a **format specification**:

```python
price = 85.5
print(f"{price:.2f}")  # 85.50
print(f"{1234567:,}")  # 1,234,567
print(f"{1234567.891:,.2f}")  # 1,234,567.89
```

- `.2f` shows a float with exactly 2 decimals. It also rounds.
- `,` adds a thousands separator.

You can also set a width, and the alignment inside it. `>` aligns right, `<` aligns left, and `^` centres:

```python
city = "Lisbon"
print(f"[{city:>10}]")  # [    Lisbon]
print(f"[{city:<10}]")  # [Lisbon    ]
print(f"[{city:^10}]")  # [  Lisbon  ]
```

The number is the total width of the field. This makes neat columns of text:

```python
city_a = "Lisbon"
city_b = "Porto"
print(f"{city_a:<8}{2800:>6}")
print(f"{city_b:<8}{320:>6}")
```

Output:

```text
Lisbon    2800
Porto      320
```

Finally, a handy trick for checking your code: add `=` after a name and the f-string prints the name and its value.

```python
distance_km = 2800
city = "Lisbon"
print(f"{distance_km=}")  # distance_km=2800
print(f"{city=}")  # city='Lisbon'
```

### Putting it together

A small trip summary, using what you learned:

```python
# file: summary.py
title = "  lisbon in june  "
city = "Lisbon"
days = 5
hotel_per_night = 85.5
distance_km = 2800

clean_title = title.strip().title()
total = hotel_per_night * (days - 1)  # 5 days = 4 nights

print(clean_title)
print("=" * len(clean_title))
print(f"{'Destination:':<14}{city:>12}")
print(f"{'Days:':<14}{days:>12}")
print(f"{'Hotel total:':<14}{total:>12.2f}")
print(f"{'Distance (km):':<14}{distance_km:>12,}")
```

Output:

```text
Lisbon In June
==============
Destination:        Lisbon
Days:                    5
Hotel total:        342.00
Distance (km):       2,800
```

First `strip()` and `title()` clean up the text. `len()` makes the line under it exactly as long. Then the f-strings align the labels to the left and the values to the right.

## 🛠 Try it

1. Create `city = "Barcelona"`. Print its length, its first character and its last character on three lines. Expected output: `9`, `B`, `a`
2. Print the first 4 letters of `city`, and then the text reversed. Expected output: `Barc` and `anolecraB`
3. The text `raw = "  trip to rome  "` needs cleaning. Print it without the outer spaces, in title case. Expected output: `Trip To Rome`
4. For `note = "Rain in Rome, rain in Paris"`, print how many times `"in"` appears, and whether `"Paris"` is in the note. Expected output: `4` and `True` (`Rain` and `rain` contain `in` too)
5. Create `name = "Anna"` and `price = 1234.5`. With an f-string, print `Anna pays 1,234.50 euros`, then `Anna` aligned to the right in a field of 10 characters, between square brackets. Expected output: `Anna pays 1,234.50 euros` and `[      Anna]`

:::solution
```python
# 1.
city = "Barcelona"
print(len(city))
print(city[0])
print(city[-1])

# 2.
print(city[:4])
print(city[::-1])

# 3.
raw = "  trip to rome  "
print(raw.strip().title())

# 4.
note = "Rain in Rome, rain in Paris"
print(note.count("in"))
print("Paris" in note)

# 5.
name = "Anna"
price = 1234.5
print(f"{name} pays {price:,.2f} euros")
print(f"[{name:>10}]")
```
:::

## 🧾 Recap

- A string is text in single, double or triple quotes. Escapes such as `\n`, `\t`, `\\` and `\"` write special characters.
- `len()` counts characters. Indexes start at `0`, and negative indexes count from the end.
- Slices `text[start:stop:step]` take parts of a string. The stop is excluded, and `[::-1]` reverses.
- Strings are immutable. Methods like `upper`, `strip`, `replace`, `find`, `count`, `startswith` and `endswith` return new values.
- `+` joins strings, `*` repeats them, and `in` checks whether text is contained.
- f-strings insert values with `{}`. Specs such as `:.2f`, `:,`, `:>10`, `:<10`, `:^10` format them, and `{name=}` shows the name and value.

## ⚠️ Common mistakes

**Using an index that doesn't exist.**

```python
city = "Lisbon"
print(city[6])
```

You'll see an error like this:

```text
IndexError: string index out of range
```

`"Lisbon"` has 6 characters, so the indexes are `0` to `5`. Use `city[-1]` for the last character.

**Trying to change a character.**

```python
city = "Lisbon"
city[0] = "l"
```

```text
TypeError: 'str' object does not support item assignment
```

Strings are immutable. Build a new string instead: `city = "l" + city[1:]`.

**Calling a method and ignoring the result.**

```python
city = "Lisbon"
city.upper()
print(city)  # Lisbon
```

`upper()` returns a new string and leaves `city` as it was. Save the result: `city = city.upper()`.

**Mixing up the quotes.**

```python
print('It's sunny')
```

```text
SyntaxError: unterminated string literal (detected at line 1)
```

The quote in `It's` ends the string too early. Use double quotes around the text: `print("It's sunny")`.

**Joining text and a number with `+`.**

```python
days = 5
print("Days: " + days)
```

```text
TypeError: can only concatenate str (not "int") to str
```

`+` needs two strings. Use an f-string: `print(f"Days: {days}")`.

## ❓ Quiz

```quiz
- question: 'What does `print("Lisbon"[-3:])` print?'
  options: ["Lis", "bon", "sbo", "Lisbon"]
  answer: 1
  explanation: "`-3` is the third character from the end, `b`, and a missing stop means \"to the end\". The slice is `bon`."
- question: 'What is the value of `"abcdef"[::-2]`?'
  options: ["fdb", "ace", "fedcba", "bdf"]
  answer: 0
  explanation: "A negative step goes backwards from the end, taking every second character: `f`, `d`, `b`."
- question: 'After `title = "rome"` and `title.upper()`, what does `print(title)` show?'
  options: ["ROME", "Rome", "rome", "An error"]
  answer: 2
  explanation: "Strings are immutable. `upper()` returns a new string, and the result was not saved, so `title` is unchanged."
- question: 'What does `print("Rome, Paris".find("Madrid"))` print?'
  options: ["0", "-1", "None", "An error"]
  answer: 1
  explanation: "`find()` returns `-1` when the text is not found. It doesn't raise an error."
- question: 'With `price = 1234.5`, what does `print(f"{price:,.2f}")` print?'
  options: ["1234.50", "1,234.5", "1,234.50", "1.234,50"]
  answer: 2
  explanation: "`,` adds the thousands separator, and `.2f` shows exactly two decimals."
```
