---
title: Variables & core types
summary: "Store values in variables and learn Python's core types: int, float, str, bool and None."
---

## 🎯 Goal

After this lesson you will be able to:

- create variables and choose clear names for them;
- tell the core types apart and check them with `type()`;
- convert values between types.

## 📖 Explanation

### Variables

A variable is a name that points to a value. You create it by assigning with `=`:

```python
age = 30
price = 19.99
name = "Ada"
is_student = True
nothing = None
```

Python figures out the type from the value, and you can reassign a name to a value of another type. Use `snake_case` for names: lowercase words joined with underscores.

### Core types

| Type | Example | Meaning |
|---|---|---|
| `int` | `42` | whole numbers |
| `float` | `3.14` | numbers with a fraction |
| `str` | `"hello"` | text |
| `bool` | `True`, `False` | yes or no |
| `NoneType` | `None` | "no value" |

Check a type with `type()`:

```python
print(type(42))        # <class 'int'>
print(type(3.14))      # <class 'float'>
print(type("hi"))      # <class 'str'>
print(type(None))      # <class 'NoneType'>
```

### Converting types

```python
int("42")        # 42
float("3.5")     # 3.5
str(100)         # "100"
bool(0)          # False
bool("text")     # True
```

Empty values (`0`, `""`, `None`) are *falsy*; most other values are *truthy*.

:::tip
Use `input()` to read text from the keyboard. It always returns a `str`, so convert it: `age = int(input("Age: "))`.
:::

### Multiple assignment

```python
x, y = 1, 2
x, y = y, x      # swap without a temporary variable
print(x, y)      # 2 1
```

## 🛠 Try it

1. Create variables `name`, `age` and `height` and print each one with its type.
2. Ask for two numbers with `input()` and print their sum.
3. Swap two variables in one line.

```python
# file: main.py
a = input("First number: ")
b = input("Second number: ")
print(a + b)
```

4. Run the program above with `3` and `4`. What do you get, and how do you fix it?

:::solution
The program prints `34`, because `input()` returns strings and `+` joins them. Convert first:

```python
# file: main.py
a = int(input("First number: "))
b = int(input("Second number: "))
print(a + b)    # 7
```
:::

## ⚠️ Common mistakes

- Using a name before assigning it gives `NameError`.
- Names cannot start with a digit or contain spaces: `2fast` and `my var` are invalid.
- Comparing with `=` instead of `==`. `=` assigns; `==` compares.
- Calling a variable `list` or `str` hides the built-in of the same name.

## ❓ Quiz

```quiz
- question: What does `type(3.0)` return?
  options: ["<class 'int'>", "<class 'float'>", "<class 'str'>"]
  answer: 1
  explanation: "A number with a decimal point is a `float`, even when the fraction is zero."
- question: What is the value of `bool("")`?
  options: ["True", "False", "None"]
  answer: 1
  explanation: "An empty string is falsy."
- question: Which variable name follows the Python style?
  options: ["UserAge", "user_age", "user-age"]
  answer: 1
```

## 🧾 Recap

- A variable is a name for a value; use `snake_case`.
- Core types: `int`, `float`, `str`, `bool`, `None`.
- Convert with `int()`, `float()`, `str()`, `bool()`.
- `input()` always returns a string.
