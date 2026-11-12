---
title: Strings & f-strings
summary: Create, slice and format text, and build strings with f-strings.
---

## 🎯 Goal

After this lesson you will be able to:

- create strings and combine them;
- pick parts of a string with indexes and slices;
- format text with f-strings and common string methods.

## 📖 Explanation

### Creating strings

```python
single = 'Python'
double = "It's easy"
multi = """First line
second line"""
```

Single and double quotes are equivalent; pick the one that avoids escaping.

### Indexes and slices

Indexes start at `0`; negative indexes count from the end.

```python
word = "Python"
print(word[0])      # P
print(word[-1])     # n
print(word[1:4])    # yth
print(word[:2])     # Py
print(word[::-1])   # nohtyP
```

### Useful methods

```python
text = "  Hello, World  "
print(text.strip())            # "Hello, World"
print(text.lower())            # "  hello, world  "
print("a,b,c".split(","))      # ['a', 'b', 'c']
print("-".join(["a", "b"]))    # a-b
print("world" in text.lower()) # True
```

:::warning
Strings are **immutable**. `word[0] = "J"` raises a `TypeError`. Methods return a new string; they never change the original.
:::

### f-strings

Put an `f` before the quotes and write expressions in braces:

```python
name = "Ada"
price = 19.5
print(f"Hello, {name}!")
print(f"Total: {price * 3:.2f} USD")
print(f"{name=}")
```

The part after `:` is a format spec: `.2f` means two decimals, `>10` right-aligns in 10 characters, `,` adds thousands separators.

## 🛠 Try it

1. Print the last three characters of `"programming"`.
2. Turn `"  Alice  "` into `"ALICE"` in one line.
3. Print `The total is 1,234.50` from the number `1234.5`, using an f-string.

```python
# file: main.py
name = "alice"
print(f"Hello, {name.title()}!")
```

Expected output: `Hello, Alice!`

:::solution
```python
word = "programming"
print(word[-3:])                       # ing
print("  Alice  ".strip().upper())     # ALICE
print(f"The total is {1234.5:,.2f}")   # The total is 1,234.50
```
:::

## ⚠️ Common mistakes

- Joining text and numbers with `+`: `"Age: " + 30` is a `TypeError`. Use an f-string.
- Expecting `text.strip()` to change `text`. Assign the result.
- Forgetting the `f` prefix, so `{name}` is printed literally.

## ❓ Quiz

```quiz
- question: What does `"Python"[1:4]` return?
  options: ["yth", "Pyt", "ytho"]
  answer: 0
  explanation: "The slice includes index 1 and stops before index 4."
- question: Which line is a correct f-string?
  options: ['"Hi {name}"', 'f"Hi {name}"', 'format("Hi", name)']
  answer: 1
- question: What happens with `s = "cat"; s[0] = "b"`?
  options: ["s becomes bat", "Nothing happens", "A TypeError is raised"]
  answer: 2
  explanation: "Strings are immutable."
```

## 🧾 Recap

- Slice with `[start:stop:step]`.
- String methods return new strings.
- f-strings build text from expressions, with `:` format specs.
