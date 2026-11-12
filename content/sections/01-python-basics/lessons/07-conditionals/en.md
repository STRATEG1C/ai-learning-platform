---
title: Conditionals
summary: Make your program choose between actions with if, elif, else and boolean logic.
---

## 🎯 Goal

So far every program ran the same lines from top to bottom. Real programs make decisions: "if the user is logged in, show the profile; otherwise, show the login page". In this lesson you teach your code to choose.

After this lesson you will be able to:

- write `if`, `elif` and `else` blocks;
- combine conditions with `and`, `or` and `not`;
- explain which values count as true or false;
- pick a value with a conditional expression and, optionally, `match`.

## 📖 Explanation

### if, elif and else

An `if` statement runs a block of code only when a condition is `True`. The code that belongs to the `if` is **indented** (moved to the right by 4 spaces), and the line before it ends with a colon `:`.

```python
temperature = 28

if temperature > 25:
    print("It's hot")
    print("Drink water")
print("Done")
```

Output:

```text
It's hot
Drink water
Done
```

The last `print` is not indented, so it is **not** part of the `if`. It runs every time. In Python, **indentation is the structure**: it shows which lines belong together.

Add `else` for "otherwise", and `elif` (short for "else if") for more choices. Python checks the conditions from top to bottom and runs the **first** block that matches:

```python
temperature = 18

if temperature > 25:
    print("Hot")
elif temperature > 15:
    print("Warm")
else:
    print("Cold")
```

Output:

```text
Warm
```

### Boolean operators

Combine conditions with `and`, `or` and `not`:

- `a and b` is `True` only when **both** are true;
- `a or b` is `True` when **at least one** is true;
- `not a` flips the value.

```python
age = 20
has_ticket = True

if age >= 18 and has_ticket:
    print("Welcome")

print(age < 13 or age > 65)  # False
print(not has_ticket)        # False
```

Always put each comparison on its own side of `and` / `or`. Writing `x == 1 or 2` does not mean "x is 1 or 2". Write `x == 1 or x == 2`, or better, `x in (1, 2)`.

### Chained comparisons

Python lets you chain comparisons, like in math:

```python
score = 75
print(0 <= score <= 100)  # True
print(60 <= score < 70)   # False

if 70 <= score < 90:
    print("Good")         # Good
```

This is shorter and clearer than `score >= 70 and score < 90`.

### Truthiness

An `if` doesn't need a `bool`. Every value in Python is either **truthy** (acts like `True`) or **falsy** (acts like `False`). The falsy values are:

- `False` and `None`;
- zero: `0` and `0.0`;
- empty collections and strings: `""`, `[]`, `{}`, `()`, `set()`.

Everything else is truthy. This lets you write short, readable checks:

```python
name = ""
stops = ["Lisbon"]

if not name:
    print("Name is empty")      # Name is empty

if stops:
    print("There are stops")    # There are stops
```

Be careful with a value like `"0"` (a non-empty string) or `[0]` (a non-empty list): both are truthy, because they are not empty.

:::warning
Truthiness is handy, but `0` is also falsy. If `0` is a valid value (for example, a score of zero), check `if score is not None` instead of `if score`.
:::

### The conditional expression

When you only need to **pick one of two values**, you can write it in one line: `value_if_true if condition else value_if_false`.

```python
age = 16
status = "adult" if age >= 18 else "minor"
print(status)  # minor

stops = 1
print(f"{stops} stop" if stops == 1 else f"{stops} stops")  # 1 stop
```

Use it for simple choices. If it becomes hard to read, use a normal `if` block.

### match (an option)

When you compare one value against many fixed options, `match` can be cleaner than a long `elif` chain. Each `case` is a pattern. The underscore `_` matches anything, like a final `else`:

```python
command = "stop"

match command:
    case "go":
        print("Starting")
    case "stop" | "halt":
        print("Stopping")
    case _:
        print("Unknown command")
```

Output:

```text
Stopping
```

The `|` in a `case` means "or". Everything you can do with `match` here can also be done with `if` / `elif`, so treat it as an optional tool. `match` can do much more (it can take apart lists and objects), but simple literal patterns are all you need for now.

## 🛠 Try it

1. Set `temperature = 5`. Print `Freezing` if it is below 0, `Cold` if it is below 15, and `Warm` otherwise. Expected output: `Cold`.
2. Set `age = 25` and `has_id = False`. Print `Entry allowed` only when the person is at least 18 **and** has an ID, otherwise `Entry denied`. Expected output: `Entry denied`.
3. Set `items = []`. Print `Your cart is empty` if the list is empty, otherwise `You have items`. Use truthiness. Expected output: `Your cart is empty`.
4. Set `n = 7` and print `odd` or `even` with a conditional expression. Expected output: `odd`.

:::solution
```python
# 1.
temperature = 5
if temperature < 0:
    print("Freezing")
elif temperature < 15:
    print("Cold")
else:
    print("Warm")

# 2.
age = 25
has_id = False
if age >= 18 and has_id:
    print("Entry allowed")
else:
    print("Entry denied")

# 3.
items = []
if not items:
    print("Your cart is empty")
else:
    print("You have items")

# 4.
n = 7
print("even" if n % 2 == 0 else "odd")
```
:::

## ⚠️ Common mistakes

- **Using `=` instead of `==` in a condition.** `if age = 18:` is a `SyntaxError`. Use `==` to compare.
- **Forgetting the colon.** `if age > 18` without `:` gives `SyntaxError: expected ':'`.
- **Wrong indentation.** If the body is not indented, you'll see an error like this:

  ```text
  IndentationError: expected an indented block after 'if' statement on line 2
  ```

  Indent the body by 4 spaces, and use the same amount for every line in the block.
- **`if x == 1 or 2:`** is always true, because `2` alone is truthy. Write `if x == 1 or x == 2:`.
- **Using `if` where `elif` is needed.** Two separate `if` blocks both run when both conditions are true. Use `elif` when only one branch should run.

## ❓ Quiz

```quiz
- question: "What does this code print? `x = 10`, then `if x > 5: print(\"A\")`, `elif x > 8: print(\"B\")`, `else: print(\"C\")`."
  options: ["B", "A", "A and B"]
  answer: 1
  explanation: "Python runs only the first matching block. `x > 5` is true, so it prints A and skips the `elif`."
- question: Which of these values is falsy?
  options: ["`\"0\"`", "`[0]`", "`[]`"]
  answer: 2
  explanation: "An empty list is falsy. A string `\"0\"` and a list `[0]` are not empty, so they are truthy."
- question: "What is the value of `0 < 5 < 3`?"
  options: ["`True`", "`False`", "A `SyntaxError`"]
  answer: 1
  explanation: "A chained comparison means `0 < 5 and 5 < 3`. The second part is false."
- question: Why is `if x == 1 or 2:` a mistake?
  options: ["`or` can't be used in an `if`", "It checks only if `x` is `2`", "`2` is truthy, so the condition is always true"]
  answer: 2
  explanation: "It is read as `(x == 1) or 2`. Since `2` is truthy, the whole condition is always true."
- question: "What does `\"yes\" if 3 > 5 else \"no\"` evaluate to?"
  options: ["`\"no\"`", "`\"yes\"`", "`False`"]
  answer: 0
  explanation: "The condition `3 > 5` is false, so the value after `else` is chosen."
```

## 🧾 Recap

- `if`, `elif` and `else` choose which block runs. Python runs the first block whose condition is true.
- **Indentation** shows which lines belong to a block, and each header line ends with `:`.
- Combine conditions with `and`, `or` and `not`. Chain comparisons like `0 <= x <= 100`.
- **Falsy** values are `False`, `None`, `0`, and empty strings and collections. Everything else is truthy.
- `a if condition else b` picks one of two values in one line.
- `match` is an optional alternative to long `elif` chains.
