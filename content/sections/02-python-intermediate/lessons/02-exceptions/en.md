---
title: Exceptions
summary: Read tracebacks, handle errors with try and except, and raise your own exceptions.
---

## 🎯 Goal

Programs fail. A file is missing, a user types text instead of a number, a network is down. When that happens, Python raises an **exception**. If nothing handles it, the program stops. In this lesson you learn to read the error message and to handle problems in a controlled way.

After this lesson you will be able to:

- read a traceback and find the line that caused the error;
- recognise the most common exception types;
- handle errors with `try`, `except`, `else` and `finally`;
- raise your own exceptions with `raise`.

## 📖 Explanation

### Reading a traceback

When an exception is not handled, Python prints a **traceback**: the path the program took to the error. Read it from the **bottom**. The last line says what went wrong, and the lines above show where.

```python
def average(numbers):
    return sum(numbers) / len(numbers)

print(average([]))
```

You'll see an error like this:

```text
  File "main.py", line 2, in average
    return sum(numbers) / len(numbers)
ZeroDivisionError: division by zero
```

The last line has the **exception type** (`ZeroDivisionError`) and a message. The lines above show the file, the line number and the code. The first call in your own code is at the top, and the line that failed is at the bottom.

### Common exceptions

Most errors you meet are one of these:

| Exception | Typical cause |
|---|---|
| `ValueError` | the right type but a wrong value: `int("abc")` |
| `TypeError` | the wrong type: `"5" + 5` |
| `KeyError` | a missing dict key: `{}["a"]` |
| `IndexError` | a list index out of range: `[1][5]` |
| `FileNotFoundError` | opening a file that doesn't exist |
| `ZeroDivisionError` | dividing by zero: `1 / 0` |

You already saw several of them in earlier lessons. The type of the exception tells you what kind of problem it is.

### try and except

To handle an exception, put the risky code in a `try` block and the reaction in an `except` block:

```python
text = "abc"

try:
    number = int(text)
    print("Number:", number)
except ValueError:
    print("That is not a number")

print("The program continues")
```

Output:

```text
That is not a number
The program continues
```

When an error happens inside `try`, Python jumps to the matching `except` and the rest of the `try` block is skipped. After that, the program goes on.

**Catch specific exceptions.** Name the error you expect. You can handle several types, and you can get the error object with `as`:

```python
def read_days(text):
    try:
        return int(text)
    except ValueError as error:
        print("Problem:", error)
        return 0

print(read_days("5"))
print(read_days("five"))
```

Output:

```text
5
Problem: invalid literal for int() with base 10: 'five'
0
```

You can also catch two types together with a tuple: `except (KeyError, IndexError):`.

:::warning
Never write a bare `except:` (with no type), and avoid `except Exception:` unless you know why. It hides real bugs, including typos in your own code, and the program silently does the wrong thing.
:::

### else and finally

A `try` statement can have two more parts:

- `else` runs only when **no** exception happened;
- `finally` runs **always**, whether there was an error or not. It is the place for clean-up.

```python
def divide(a, b):
    try:
        result = a / b
    except ZeroDivisionError:
        print("Can't divide by zero")
        return None
    else:
        print("Division worked")
        return result
    finally:
        print("Done")

print(divide(10, 2))
print(divide(1, 0))
```

Output:

```text
Division worked
Done
5.0
Can't divide by zero
Done
None
```

Keep the `try` block as small as possible: only the line that can fail. Put the code that depends on its success in `else`.

### Raising exceptions

You can create an exception yourself with `raise`. Use it when your function receives bad input and can't continue:

```python
def set_age(age):
    if age < 0:
        raise ValueError("age can't be negative")
    return age

print(set_age(30))  # 30

try:
    set_age(-5)
except ValueError as error:
    print("Error:", error)  # Error: age can't be negative
```

Raising early with a clear message makes bugs easier to find than letting wrong data travel through the program.

### Custom exceptions

For errors that belong to your own program, you can define a new exception type. It takes just two lines:

```python
class TripError(Exception):
    pass

def book_trip(days):
    if days < 1:
        raise TripError("a trip needs at least one day")
    return f"Booked {days} days"

try:
    book_trip(0)
except TripError as error:
    print(error)  # a trip needs at least one day
```

`class TripError(Exception):` creates a new kind of error based on the built-in `Exception`. The word `class` is explained fully in lesson 2.03. For now, remember this pattern. Custom names make `except` blocks precise: you catch your own `TripError` and nothing else.

## 🛠 Try it

1. Write code that tries `int("12x")` and prints `Invalid number` when a `ValueError` happens. Expected output: `Invalid number`.
2. Write `get_city(data)` that returns `data["city"]`, or `"unknown"` if the key is missing. Use `try` / `except KeyError`. Print `get_city({})`. Expected output: `unknown`.
3. Write `safe_divide(a, b)` that returns `a / b`, but returns `None` when `b` is `0`. Print `safe_divide(9, 3)` and `safe_divide(1, 0)`. Expected output: `3.0` and `None`.
4. Write `set_rating(value)` that raises `ValueError("rating must be 1-5")` when the value isn't between 1 and 5. Call it with `9` inside `try` and print the message. Expected output: `rating must be 1-5`.

:::solution
```python
# 1.
try:
    int("12x")
except ValueError:
    print("Invalid number")

# 2.
def get_city(data):
    try:
        return data["city"]
    except KeyError:
        return "unknown"

print(get_city({}))  # unknown

# 3.
def safe_divide(a, b):
    try:
        return a / b
    except ZeroDivisionError:
        return None

print(safe_divide(9, 3))  # 3.0
print(safe_divide(1, 0))  # None

# 4.
def set_rating(value):
    if not 1 <= value <= 5:
        raise ValueError("rating must be 1-5")
    return value

try:
    set_rating(9)
except ValueError as error:
    print(error)  # rating must be 1-5
```
:::

## ⚠️ Common mistakes

- **A bare `except:`.** It catches everything, even your typos, and hides the real problem. Name the exception: `except ValueError:`.
- **Putting too much code in `try`.** A long block makes it unclear which line failed. Wrap only the risky line.
- **Wrong exception type.** `int("abc")` raises `ValueError`, not `TypeError`. If the type in `except` doesn't match, the error is not caught. Read the last line of the traceback to find the right name.
- **Silencing errors with `pass`.** `except ValueError: pass` throws the problem away. At least print a message, or return a clear result.
- **Calling `raise` with a class that isn't an exception.** `raise "bad value"` fails with `TypeError: exceptions must derive from BaseException`. Raise an exception: `raise ValueError("bad value")`.

## ❓ Quiz

```quiz
- question: Which part of a traceback tells you the type of the error?
  options: ["The first line", "The line with the file name", "The last line"]
  answer: 2
  explanation: "The last line holds the exception type and its message. The lines above show where it happened."
- question: "What does this code print? `try: x = int(\"7\")`, `except ValueError: print(\"bad\")`, `else: print(\"good\")`."
  options: ["bad", "good", "bad and good"]
  answer: 1
  explanation: "`int(\"7\")` works, so no exception happens. The `except` is skipped and the `else` block runs."
- question: What is the problem with a bare `except:`?
  options: ["It catches every error, including bugs you want to see", "It is slower than a named exception", "It only works inside functions"]
  answer: 0
  explanation: "Catching everything hides real bugs. A named exception handles only the problem you expect."
- question: When does a `finally` block run?
  options: ["Only when an exception happens", "Only when no exception happens", "Always, with or without an exception"]
  answer: 2
  explanation: "`finally` runs in every case, so it is the right place for clean-up."
- question: "`{\"a\": 1}[\"b\"]` raises which exception?"
  options: ["`KeyError`", "`ValueError`", "`IndexError`"]
  answer: 0
  explanation: "A missing dictionary key raises `KeyError`. `IndexError` is for lists."
```

## 🧾 Recap

- Read a traceback from the bottom: the last line is the error type and message.
- Common errors: `ValueError`, `TypeError`, `KeyError`, `IndexError`, `FileNotFoundError`, `ZeroDivisionError`.
- `try` / `except SomeError` handles an error. Always catch **specific** exceptions, never a bare `except:`.
- `else` runs when nothing went wrong, and `finally` runs always.
- `raise ValueError("message")` signals a problem. A custom exception is `class MyError(Exception): pass`.
