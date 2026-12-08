---
title: Input and type conversion
summary: Ask the user for values with input(), convert text to numbers with int() and float(), and read the error when a conversion fails.
---

## 🎯 Goal

Until now your programs knew everything in advance. Real programs ask: a name, a number of nights, a price. In Python, `input()` reads what the user types, and it always gives it to you as text, so you often have to convert it.

In this lesson you will learn:

- ask the user a question with `input()`
- explain why `input()` always returns a string
- convert values with `int()`, `float()` and `str()`
- clean typed text with `strip()` before you use it
- read the `ValueError` that a failed conversion raises
- write a small program that asks for values and calculates with them

## 📖 Explanation

### Asking the user with input()

The function `input()` stops the program, waits for the user to type a line and press Enter, and then **returns** what was typed. You can give it a **prompt**: the text shown before the cursor.

```python
# file: greeting.py
city = input("Which city are you visiting? ")
print(f"Enjoy {city}!")
```

Example run (the user types `Lisbon`):

```text
Which city are you visiting? Lisbon
Enjoy Lisbon!
```

Run it in your terminal and answer the question. The text you type, `Lisbon`, ends up in the variable `city`.

Notice the space at the end of the prompt text. Without it, the user's text would touch the question mark. A prompt is optional (`input()` also works with nothing between the brackets), but without it the user sees only a blinking cursor and doesn't know what to do. Always write a clear prompt.

In the "Example run" blocks of this course, the first line shows the prompt and what the user typed, as you would see it in a terminal.

### input() always returns a string

Whatever the user types, `input()` gives you a **string** (`str`). Even when they type a number:

```python
# file: age.py
age = input("Your age: ")
print(age)
print(type(age))
```

Example run (the user types `25`):

```text
Your age: 25
25
<class 'str'>
```

It looks like a number, but it is the text `"25"`. This matters because strings and numbers behave differently. You saw in lesson 1.06 that `+` joins strings, and in lesson 1.05 that `+` adds numbers:

```python
print("5" + "3")  # 53
print(5 + 3)  # 8
print("5" * 3)  # 555
```

So a program that asks for two numbers and adds them gives a surprising result:

```python
# file: add.py
first = input("First number: ")
second = input("Second number: ")
print(first + second)
```

Example run (the user types `5` and `3`):

```text
First number: 5
Second number: 3
53
```

There is no error here, and that makes the bug hard to see: the program joined two texts. To calculate, you must first convert the text to a number.

### Converting with int(), float() and str()

A **type conversion** makes a new value of another type from an existing one. Each basic type has a function with its own name:

- `int(value)` makes a whole number
- `float(value)` makes a decimal number
- `str(value)` makes text

```python
print(int("42") + 1)  # 43
print(float("3.5") * 2)  # 7.0
print(str(42) + "!")  # 42!
print(type(int("42")))  # <class 'int'>
print(type(str(42)))  # <class 'str'>
```

The original value never changes. A conversion returns a **new** value, so you save it in a variable or use it straight away.

You can also convert between numbers:

```python
print(float(5))  # 5.0
print(int(3.9))  # 3
print(int(-3.9))  # -3
print(str(2.50))  # 2.5
```

`float(5)` adds a decimal part. `int(3.9)` goes the other way and **cuts off the fraction**. It does not round: `3.9` becomes `3`, not `4`. For negative numbers, the cut also goes toward zero, so `-3.9` becomes `-3`. If you want rounding, use `round()` from lesson 1.05.

Now the two-number program works:

```python
# file: add.py
first = int(input("First number: "))
second = int(input("Second number: "))
print(first + second)
```

Example run (the user types `5` and `3`):

```text
First number: 5
Second number: 3
8
```

`int(input("First number: "))` is a **nested call**. Python works from the inside out: `input()` runs first and returns the text, and `int()` converts that text. If a line is hard to read, split it into two steps:

```python
text = input("First number: ")
first = int(text)
```

:::tip
Keep the converted value in a variable with a clear name, such as `nights` or `price`. Then the rest of your program uses the number, and you convert only once.
:::

### Which conversion to use

Use `int()` for whole numbers (nights, people, counts) and `float()` for amounts that can have decimals (prices, distances). `float()` also accepts whole numbers, so `float("3")` is `3.0`.

Python does not guess for you. The text `"3.5"` is a decimal number, and `int()` refuses it, as you will see below. Decide which type your data needs, and convert with that function.

### Cleaning input with strip()

Users type extra spaces by accident. The `strip()` method from lesson 1.06 removes spaces at the start and the end of a string, so use it on text input before you work with it:

```python
name = "  Anna "
print(len(name))  # 7
print(len(name.strip()))  # 4
```

You can call it directly on the result of `input()`:

```python
city = input("City: ").strip()
```

This is a **method chain**: `input()` returns a string, and `.strip()` is called on that string.

For numbers, you are lucky: `int()` and `float()` already ignore spaces around a number, so `int(" 42 ")` is `42`. They do not ignore anything inside. If a user types a number with a thousands separator, such as `1,200`, the conversion fails. You can remove the comma first with `replace()`:

```python
print(int("1,200".replace(",", "")))  # 1200
```

### When a conversion fails

`int()` and `float()` can only convert text that really looks like a number. Otherwise Python stops with a `ValueError`: the value has the right type (a string), but the wrong content.

```python
text = "abc"
number = int(text)
```

You'll see an error like this:

```text
Traceback (most recent call last):
  File "convert.py", line 2, in <module>
    number = int(text)
ValueError: invalid literal for int() with base 10: 'abc'
```

Read the error from the bottom. The last line names the error type, `ValueError`, and the message says what went wrong: Python could not read `'abc'` as an integer. The line above shows where it happened: line 2, the call `int(text)`. The bad value is shown in quotes at the end of the message, which is very useful when the text comes from a user.

Three cases beginners meet all the time:

```python
int("abc")  # ValueError: invalid literal for int() with base 10: 'abc'
int("3.5")  # ValueError: invalid literal for int() with base 10: '3.5'
int("")  # ValueError: invalid literal for int() with base 10: ''
```

- `"abc"` is not a number at all.
- `"3.5"` is a number, but not a **whole** number, so `int()` refuses it. Convert it with `float()` first. If you need a whole number from it, use `int(float("3.5"))`, which gives `3`.
- `""` is an empty string. This is what you get when the user presses Enter without typing anything.

`float()` fails in a similar way. The message is different, but it is also a `ValueError`:

```text
ValueError: could not convert string to float: 'abc'
```

At this point your program stops when the user types something unexpected. That is fine for now. In lesson 1.19 you will learn to catch such errors with `try` and `except`, and in lessons 1.09 and 1.10 you will learn to check the input before you convert it.

:::warning
Do not convert with `int()` when the text may contain a decimal point. `int("2.5")` fails, but `int(2.5)` works, because the first is a string and the second is already a number. The same-looking value behaves differently depending on its type.
:::

### Putting it together

A small budget program for the travel journal. It asks for a city, a number of nights and a price, and calculates the cost:

```python
# file: budget.py
city = input("City: ").strip()
nights = int(input("Nights: "))
price = float(input("Price per night in euros: "))

total = nights * price
print(f"{city}: {nights} nights x {price:.2f} = {total:.2f} euros")
```

Example run (the user types `Porto`, `4` and `85.5`):

```text
City: Porto
Nights: 4
Price per night in euros: 85.5
Porto: 4 nights x 85.50 = 342.00 euros
```

The city stays text, but we clean it with `strip()`. The nights are converted with `int()`, and the price with `float()`, because it can have decimals. Only then can the program multiply. The f-string from lesson 1.06 formats the money with two decimals.

Try the program with a wrong value, such as `three` for the nights. Read the `ValueError` you get, and find the line it points to.

## 🛠 Try it

1. Create `a = "12"` and `b = "30"`. Print `a + b`, then print the sum of the two as numbers. Expected output: `1230` and `42`
2. Create `price_text = "19.99"`. Print the price multiplied by 2 as a number, then print `int(7.9)`. Expected output: `39.98` and `7`
3. Read a distance with `input()` (without a prompt text), remove the spaces around it with `strip()`, convert it to a float, and print it converted to a whole number with `int()`. Input: `2800.5` (typed with a space before and after it). Expected output: `2800`
4. Read the number of nights and the price per night with two `input()` calls (without prompt texts), and print the total. Input: `3` and `85.5`. Expected output: `256.5`
5. The text `"3.5"` can't be converted by `int()` directly. Print the whole number you get from it by converting it in two steps. Expected output: `3`

:::solution
```python
# 1.
a = "12"
b = "30"
print(a + b)
print(int(a) + int(b))

# 2.
price_text = "19.99"
print(float(price_text) * 2)
print(int(7.9))

# 3.
distance = float(input().strip())
print(int(distance))

# 4.
nights = int(input())
price = float(input())
print(nights * price)

# 5.
print(int(float("3.5")))
```
:::

## 🧾 Recap

- `input("prompt ")` waits for the user, and **always returns a string**.
- Strings and numbers behave differently: `"5" + "3"` is `"53"`, but `5 + 3` is `8`.
- `int()`, `float()` and `str()` convert values. `int(3.9)` cuts off the fraction and gives `3`.
- `strip()` removes spaces around typed text. `int()` and `float()` also ignore spaces around a number.
- A failed conversion, such as `int("abc")`, `int("3.5")` or `int("")`, raises a `ValueError`. The last line of the error shows the bad value.
- To calculate with typed values, convert them first: `int(input("Nights: "))`.

## ⚠️ Common mistakes

**Forgetting to convert the input.**

```python
nights = input("Nights: ")
total = nights * 85
print(total)
```

If the user types `3`, there is no error, but the result is wrong: the text `3` is repeated 85 times. The fix is to convert: `nights = int(input("Nights: "))`.

**Converting a decimal text with `int()`.**

```python
nights = int(input("Nights: "))
```

If the user types `2.5`, you'll see an error like this:

```text
ValueError: invalid literal for int() with base 10: '2.5'
```

`int()` only accepts whole-number text. Use `float(...)` when decimals are possible.

**Converting an empty input.**

```python
age = int(input("Age: "))
```

If the user only presses Enter, you'll see an error like this:

```text
ValueError: invalid literal for int() with base 10: ''
```

An empty string is not a number. Look at the end of the message: the empty quotes `''` show what was converted.

**Thinking that a conversion changes the variable.**

```python
text = "42"
int(text)
print(text + "1")  # 421
```

`int(text)` returns a new number, and here the result is thrown away. Save it: `number = int(text)`.

**Adding a number to text.**

```python
price = 85
print("Price: " + price)
```

```text
TypeError: can only concatenate str (not "int") to str
```

`+` needs two strings here. Convert the number with `str(price)`, or use an f-string: `f"Price: {price}"`.

## ❓ Quiz

```quiz
- question: "The user types `42` when `input()` runs. What does `input()` return?"
  options: ["The integer `42`", "The string `\"42\"`", "The float `42.0`"]
  answer: 1
  explanation: "`input()` always returns a string, even when the text looks like a number."
- question: 'With `a = input()` and the user typing `7`, what does `print(a * 3)` print?'
  options: ["21", "An error", "777", "7 7 7"]
  answer: 2
  explanation: "`a` is the string `\"7\"`, and `*` repeats a string. The result is `777`."
- question: "Which line raises a `ValueError`?"
  options: ['`int("12")`', '`int("3.5")`', '`float("3.5")`', '`int(3.5)`']
  answer: 1
  explanation: "`int()` can't convert the text `\"3.5\"`, because it is not a whole number. `int(3.5)` works on a float and returns `3`."
- question: "What does `print(int(-2.9))` print?"
  options: ["-3", "-2.9", "-2", "2"]
  answer: 2
  explanation: "`int()` cuts off the fraction and does not round. Going toward zero, `-2.9` becomes `-2`."
- question: "Which line reads a price that may have decimals, as a number?"
  options: ['`price = float(input("Price: "))`', '`price = input(float("Price: "))`', '`price = int(input("Price: "))`', '`price = input("Price: ") + 0.0`']
  answer: 0
  explanation: "`input()` runs first and returns text, and `float()` converts it. `int()` would fail for a text like `85.5`."
```
