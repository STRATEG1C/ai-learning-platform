---
title: Strings & f-strings
summary: Create, slice and clean up text, and build messages with f-strings.
---

## 🎯 Goal

Most real programs work with text: names, messages, file paths, web pages. In Python, text is called a **string**. This lesson shows how to create strings, take them apart, change them and build new ones.

After this lesson you will be able to:

- write strings with quotes, escapes and multiple lines;
- pick characters and parts of a string with indexes and slices;
- clean and transform text with common string methods;
- build readable messages with f-strings and format specs.

## 📖 Explanation

### Creating strings

A string is text inside quotes. You can use double or single quotes. They mean the same thing, but this course uses double quotes, as PEP 8 (the Python style guide) suggests:

```python
city = "Lisbon"
note = 'Great food'
print(city, note)  # Lisbon Great food
```

If the text contains a quote, use the other kind of quote outside, or add a backslash `\` before it. The backslash is an **escape**: it gives the next character a special meaning.

```python
print("It's a sunny day")       # It's a sunny day
print('She said "hello"')       # She said "hello"
print("She said \"hello\"")     # She said "hello"
```

Some escapes make special characters. `\n` is a new line and `\t` is a tab:

```python
print("Day 1\nDay 2")
```

Output:

```text
Day 1
Day 2
```

To write text over several lines, use triple quotes:

```python
poem = """Roses are red,
the sea is blue."""
print(poem)
```

Output:

```text
Roses are red,
the sea is blue.
```

### Length and joining

`len()` returns the number of characters in a string, including spaces:

```python
print(len("Lisbon"))     # 6
print(len("good day"))   # 8
```

You can glue strings together with `+`, and repeat them with `*`:

```python
print("Port" + "o")  # Porto
print("ha" * 3)      # hahaha
```

### Indexes and slices

Every character has a position called an **index**. The first character has index `0`. Negative indexes count from the end, so `-1` is the last character:

```python
word = "Python"
print(word[0])    # P
print(word[1])    # y
print(word[-1])   # n
```

A **slice** takes a part of the string. The form is `[start:stop]`: it includes `start` and stops **before** `stop`.

```python
word = "Python"
print(word[1:4])   # yth
print(word[:2])    # Py
print(word[3:])    # hon
print(word[::-1])  # nohtyP
```

If you leave out `start`, the slice begins at the start. If you leave out `stop`, it goes to the end. The third number is the **step**: `[::-1]` goes through the string backwards.

### Strings are immutable

**Immutable** means "can't be changed after it is created". You can read a character, but you can't replace it:

```python
word = "cat"
word[0] = "b"
```

You'll see an error like this:

```text
TypeError: 'str' object does not support item assignment
```

To get a different text, build a new string and assign it:

```python
word = "cat"
word = "b" + word[1:]
print(word)  # bat
```

### String methods

A **method** is a function that belongs to a value. You call it with a dot: `text.upper()`. Strings have many useful methods. Each one returns a **new** string and leaves the original unchanged.

```python
text = "  Hello, World  "
print(text.strip())     # Hello, World
print(text.lower())     # "  hello, world  "
print(text.upper())     # "  HELLO, WORLD  "
print(text.replace("World", "Python"))
```

Output of the last line:

```text
  Hello, Python  
```

`split()` cuts a string into a list of pieces. `join()` does the opposite: it glues pieces together with a separator.

```python
parts = "Lisbon,Porto,Faro".split(",")
print(parts)               # ['Lisbon', 'Porto', 'Faro']
print(" -> ".join(parts))  # Lisbon -> Porto -> Faro
```

A **list** is an ordered collection of values in square brackets. You will study lists in lesson 1.10.

To check what a string contains, use `in` and the methods `startswith` and `endswith`. They give `True` or `False`:

```python
email = "ada@example.com"
print("@" in email)                  # True
print(email.startswith("ada"))       # True
print(email.endswith(".org"))        # False
```

:::warning
Methods don't change the original string. `text.strip()` on its own line does nothing useful. Assign the result: `text = text.strip()`.
:::

### f-strings

An **f-string** is the best way to put values into text. Write an `f` before the opening quote and put expressions in braces `{}`:

```python
name = "Ada"
days = 3
print(f"Hello, {name}!")                # Hello, Ada!
print(f"{name} stays {days} days")      # Ada stays 3 days
print(f"Next week: {days + 7} days")    # Next week: 10 days
```

Whatever is inside the braces is calculated, converted to text, and inserted. After a colon you can add a **format spec** that controls how the value looks:

```python
price = 1234.5
print(f"{price:.2f}")    # 1234.50
print(f"{price:,}")      # 1,234.5
print(f"{price:,.2f}")   # 1,234.50
print(f"[{'Ada':>10}]")  # [       Ada]
print(f"[{'Ada':<10}]")  # [Ada       ]
```

Here `.2f` means "two digits after the decimal point", `,` adds thousands separators, and `>10` means "right-align in a space 10 characters wide" (`<` aligns left).

Add an equals sign to print both the expression and its value. This is great for debugging:

```python
distance = 320
print(f"{distance=}")  # distance=320
```

## 🛠 Try it

1. Print the last three characters of `"programming"`. Expected output: `ing`.
2. Turn `"  Alice  "` into `ALICE` in one line, and print it.
3. Print `The total is 1,234.50` from the number `1234.5`, using an f-string.
4. Split `"2026-11-12"` on `-`, then join the parts back with `/`. Expected output: `2026/11/12`.

:::solution
```python
# 1.
word = "programming"
print(word[-3:])  # ing

# 2.
print("  Alice  ".strip().upper())  # ALICE

# 3.
total = 1234.5
print(f"The total is {total:,.2f}")  # The total is 1,234.50

# 4.
parts = "2026-11-12".split("-")
print("/".join(parts))  # 2026/11/12
```
:::

## ⚠️ Common mistakes

- **Joining text and numbers with `+`.** `"Age: " + 30` raises `TypeError: can only concatenate str (not "int") to str`. Use an f-string: `f"Age: {30}"`.
- **Expecting a method to change the string.** `name.upper()` alone leaves `name` as it was. Write `name = name.upper()`.
- **Forgetting the `f` prefix.** `"Hello, {name}"` prints the braces literally: `Hello, {name}`. Add the `f` in front of the quote.
- **Slicing one character too far (or too little).** `"Python"[1:4]` is `yth`, not `ytho`, because the stop index is not included.
- **Mixing quotes by accident.** `'It's'` ends the string too early and gives a `SyntaxError`. Use `"It's"` or `'It\'s'`.

## ❓ Quiz

```quiz
- question: What does `"Python"[1:4]` return?
  options: ["yth", "Pyt", "ytho"]
  answer: 0
  explanation: "The slice includes index 1 and stops before index 4, so it takes the characters at 1, 2 and 3."
- question: Which line is a correct f-string?
  options: ['"Hi {name}"', 'f"Hi {name}"', 'format("Hi", name)']
  answer: 1
  explanation: "An f-string starts with an `f` before the quote and puts expressions in braces."
- question: What happens when you run `s = "cat"` and then `s[0] = "b"`?
  options: ["s becomes bat", "Nothing happens", "A TypeError is raised"]
  answer: 2
  explanation: "Strings are immutable, so you can't assign to one of their characters."
- question: "What does `print(f\"{1234.5:,.2f}\")` show?"
  options: ["1234.50", "1,234.50", "1,234.5"]
  answer: 1
  explanation: "`,` adds the thousands separator and `.2f` gives two decimal places."
- question: "After `text = \"  hi  \"` and the line `text.strip()`, what is `text`?"
  options: ["The text hi, with two spaces on each side", "The text hi, without spaces", "None"]
  answer: 0
  explanation: "`strip()` returns a new string. Without assigning it, `text` stays unchanged."
```

## 🧾 Recap

- A string is text in quotes. Use `\n` for a new line, triple quotes for many lines, and `len()` for the length.
- Indexes start at `0`; negative indexes count from the end. Slices use `[start:stop:step]` and stop before `stop`.
- Strings are **immutable**. Methods like `strip`, `lower`, `upper` and `replace` return new strings.
- `split` makes a list from a string, and `join` builds a string from a list. `in` and `startswith` check content.
- **f-strings** (`f"{value}"`) build text, with format specs like `:.2f`, `:>10` and `:,`, and `{name=}` for debugging.
