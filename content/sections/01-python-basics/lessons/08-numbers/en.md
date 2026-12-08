---
title: Numbers & operators
summary: Do arithmetic, understand float precision, convert between types and compare values.
---

## 🎯 Goal

Prices, distances, ages and counters are all numbers. In this lesson you learn how Python calculates, why some results look surprising, and how to turn text into numbers and back.

After this lesson you will be able to:

- use arithmetic operators, including `//`, `%` and `**`;
- explain why `0.1 + 0.2` is not exactly `0.3` and use `round()`;
- convert values with `int()`, `float()` and `str()`;
- compare values and get a `bool` result.

## 📖 Explanation

### Arithmetic operators

An **operator** is a symbol that does an operation. Python has the usual ones, and a few extra:

```python
print(7 + 3)   # 10
print(7 - 3)   # 4
print(7 * 3)   # 21
print(7 / 2)   # 3.5
print(7 // 2)  # 3
print(7 % 2)   # 1
print(2 ** 10) # 1024
```

Three of them need a closer look:

- `/` is **true division**. It always returns a `float`, even when the result is whole: `6 / 3` is `2.0`.
- `//` is **floor division**. It divides and drops the fractional part, so `7 // 2` is `3`.
- `%` is the **remainder** (modulo): what is left after the division. `7 % 2` is `1`.

`**` raises a number to a power: `2 ** 10` means 2 to the power of 10.

A practical example: convert 135 minutes into hours and minutes.

```python
total_minutes = 135
hours = total_minutes // 60
minutes = total_minutes % 60
print(f"{hours} h {minutes} min")  # 2 h 15 min
```

### Order of operations

Python follows the same **precedence** as math: `**` first, then `*`, `/`, `//`, `%`, and then `+`, `-`. Use parentheses to be clear:

```python
print(2 + 3 * 4)    # 14
print((2 + 3) * 4)  # 20
print(-2 ** 2)      # -4
print((-2) ** 2)    # 4
```

When an expression is hard to read, add parentheses even if you don't need them. Readable code is better than clever code.

### int and float

`int` is for whole numbers and `float` is for numbers with a decimal point. When you mix them in one operation, the result is a `float`:

```python
print(type(5 + 2))    # <class 'int'>
print(type(5 + 2.0))  # <class 'float'>
print(type(6 / 3))    # <class 'float'>
```

Python integers can be as big as your memory allows. You can use underscores to make long numbers easier to read:

```python
population = 10_000_000
print(population)  # 10000000
```

### Float precision

Computers store a `float` in binary, and some decimal numbers can't be stored exactly. That gives small errors:

```python
print(0.1 + 0.2)         # 0.30000000000000004
print(0.1 + 0.2 == 0.3)  # False
```

This is not a Python bug. Every programming language that uses standard floats behaves this way. For everyday work, you **round** the result for display with `round(number, digits)`:

```python
total = 0.1 + 0.2
print(round(total, 2))  # 0.3
print(round(2.675, 2))  # 2.67
print(round(7.5))       # 8
print(round(8.5))       # 8
```

Notice the last two lines: `round()` rounds exact halves to the nearest **even** number. So don't be surprised that `round(8.5)` is `8`.

:::note
For money, where every cent must be exact, Python has a `decimal` module. You don't need it yet. A common beginner approach is to store money as whole cents in an `int`.
:::

### Augmented assignment

When you update a variable using its own value, use the short form:

```python
steps = 100
steps += 50   # same as steps = steps + 50
steps -= 20   # same as steps = steps - 20
steps *= 2    # same as steps = steps * 2
print(steps)  # 260
```

The same works for `/=`, `//=`, `%=` and `**=`.

### Converting types

The functions `int()`, `float()` and `str()` convert a value to another type:

```python
print(int("42") + 1)    # 43
print(float("3.5"))     # 3.5
print(int(3.9))         # 3
print(str(100) + " km") # 100 km
```

Note that `int(3.9)` **cuts off** the decimals: it gives `3`, not `4`. If the text can't be converted, Python raises a `ValueError`:

```python
print(int("hello"))
```

You'll see an error like this:

```text
ValueError: invalid literal for int() with base 10: 'hello'
```

### Reading numbers with input()

`input()` asks the user to type something and returns what they typed. It **always returns a string**, even if the user types digits. Convert it before doing math:

```python
# file: age.py
text = input("How many days? ")
days = int(text)
print(f"In two weeks: {days + 14} days")
```

If the user types `5`, the program prints `In two weeks: 19 days`. Without `int()`, `text + 14` would fail, because you can't add a string and an integer.

### Comparison operators

Comparison operators compare two values and return a `bool` (`True` or `False`):

```python
print(5 > 3)     # True
print(5 < 3)     # False
print(5 >= 5)    # True
print(5 <= 4)    # False
print(5 == 5)    # True
print(5 != 5)    # False
```

Be careful: `=` **assigns** a value, but `==` **compares** two values. They are not the same.

```python
age = 18
print(age == 18)  # True
```

## 🛠 Try it

1. A trip is 1000 minutes long. Print how many full hours and leftover minutes that is, in the form `16 h 40 min`.
2. Compute `0.1 + 0.2` and print it rounded to 2 decimals. Expected output: `0.3`.
3. Ask for a price with `input()`, convert it to a `float`, add 20% tax and print the result with 2 decimals. If the user types `50`, the output is `Total: 60.00`.
4. Print the result of comparing `10 // 3` with `3`. Expected output: `True`.

:::solution
```python
# 1.
total = 1000
print(f"{total // 60} h {total % 60} min")  # 16 h 40 min

# 2.
print(round(0.1 + 0.2, 2))  # 0.3

# 3.
price = float(input("Price: "))
total = price * 1.2
print(f"Total: {total:.2f}")  # Total: 60.00

# 4.
print(10 // 3 == 3)  # True
```
:::

## ⚠️ Common mistakes

- **Adding text and a number from `input()`.** `input("Days: ") + 14` raises `TypeError: can only concatenate str (not "int") to str`. Convert first: `int(input("Days: ")) + 14`.
- **Using `=` instead of `==` to compare.** `age = 18` stores a value and prints nothing. To ask a question, write `age == 18`.
- **Comparing floats with `==`.** `0.1 + 0.2 == 0.3` is `False`. Round first, or compare with a tolerance.
- **Expecting `int()` to round.** `int(3.9)` is `3`. Use `round(3.9)` if you want `4`.
- **Dividing and expecting an `int`.** `10 / 2` is `5.0`, not `5`. Use `//` when you want a whole number.

## ❓ Quiz

```quiz
- question: What does `17 // 5` return?
  options: ["3", "3.4", "2"]
  answer: 0
  explanation: "`//` divides and drops the fractional part. 17 divided by 5 is 3.4, so the result is 3."
- question: What does `17 % 5` return?
  options: ["0.4", "3", "2"]
  answer: 2
  explanation: "`%` gives the remainder. 5 fits into 17 three times (15), and 2 is left."
- question: Why is `0.1 + 0.2 == 0.3` false in Python?
  options: ["Python can't add decimals", "Floats are stored in binary and can have tiny errors", "`==` only works with integers"]
  answer: 1
  explanation: "Many decimal numbers can't be stored exactly as floats, so the sum is `0.30000000000000004`."
- question: "The user types `7`. What is `type(input())` and the value that `input()` returned?"
  options: ["`int` and `7`", "`float` and `7.0`", "`str` and `\"7\"`"]
  answer: 2
  explanation: "`input()` always returns a string. Use `int()` or `float()` to convert it."
- question: What does `int(3.9)` return?
  options: ["3", "4", "3.0"]
  answer: 0
  explanation: "`int()` cuts off the decimal part instead of rounding."
```

## 🧾 Recap

- `/` always returns a `float`, `//` drops the fraction, `%` is the remainder and `**` is the power.
- Precedence works like in math. Use parentheses to make your intent clear.
- Floats can have tiny errors (`0.1 + 0.2`). Use `round(x, digits)` for display.
- `+=`, `-=`, `*=` are short forms for updating a variable.
- `int()`, `float()` and `str()` convert types. `input()` always returns a string.
- `==`, `!=`, `<`, `>`, `<=`, `>=` return `True` or `False`. `=` assigns, `==` compares.
