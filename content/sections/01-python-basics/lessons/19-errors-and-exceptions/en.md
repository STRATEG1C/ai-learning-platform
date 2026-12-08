---
title: Errors & exceptions
summary: Read tracebacks, catch errors with try and except, clean up with else and finally, raise your own errors, and ask again until the input is valid.
---

## 🎯 Goal

Programs meet problems all the time: a user types a word instead of a number, a file is missing, a value is empty. Instead of crashing, a good program notices the problem and reacts to it.

In this lesson you will learn:

- tell a syntax error from an exception, and read a traceback from the bottom up
- catch errors with `try` and `except`, and use `else` and `finally`
- recognise the most common exception types and their causes
- raise your own error in a function that checks its argument
- ask for a number again until the user types a valid one

## 📖 Explanation

### Two kinds of errors

A **syntax error** means that Python can't understand your code. It is found before the program starts, so nothing runs at all:

```python
print("Lisbon"
```

You'll see an error like this:

```text
SyntaxError: '(' was never closed
```

An **exception** is an error that happens **while** the program runs. The code is correct Python, but something goes wrong with the values:

```python
nights = 0
print(340 / nights)
```

You'll see an error like this:

```text
ZeroDivisionError: division by zero
```

Syntax errors you fix in your code. Exceptions are different: the same code can work with one input and fail with another. That is why Python lets you **catch** them and decide what to do. This lesson is about exceptions.

### Reading a traceback

When an exception is not caught, Python stops and prints a **traceback**: the path the program took to the error. Here is a program with two functions:

```python
# file: budget.py
def per_night(total, nights):
    return total / nights


def report(city, total, nights):
    cost = per_night(total, nights)
    print(f"{city}: {cost:.2f} per night")


report("Lisbon", 340, 4)
report("Porto", 200, 0)
```

The first call works and prints `Lisbon: 85.00 per night`. The second call fails:

```text
Lisbon: 85.00 per night
Traceback (most recent call last):
  File "/Users/anna/trips/budget.py", line 12, in <module>
    report("Porto", 200, 0)
    ~~~~~~^^^^^^^^^^^^^^^^^
  File "/Users/anna/trips/budget.py", line 7, in report
    cost = per_night(total, nights)
  File "/Users/anna/trips/budget.py", line 3, in per_night
    return total / nights
           ~~~~~~^~~~~~~~
ZeroDivisionError: division by zero
```

Read it **from the bottom up**:

1. **The last line** tells you what happened: the exception type and a message. Start here.
2. **The lines above it** show where. The last `File` entry is the place where the error happened: line 3, in `per_night`.
3. **Each `File` entry above** is the function that called the next one. Line 7 is where `report` called `per_night`, and line 12 is where the program called `report`. Together, they are the chain of calls, with the oldest call at the top.

The `~~~^^^` marks under the code (Python 3.11 and newer) point to the exact part of the line that failed. The paths on your computer are different, but the structure is the same.

Often the bug is not in the last line, but in the call that gave it a bad value. Here the real question is: why did `report` get `0` nights? The chain tells you where to look.

### try and except

To handle an exception, put the risky code in a `try` block and the reaction in an `except` block:

```python
nights = 0

try:
    cost = 340 / nights
    print(f"{cost:.2f} per night")
except ZeroDivisionError:
    print("The trip needs at least one night.")

print("The program goes on.")
```

Output:

```text
The trip needs at least one night.
The program goes on.
```

Python runs the `try` block line by line. When an exception happens, it **stops that block at once**, skips the rest of it (the `print` with the cost never ran), and jumps to the matching `except`. After the `except` block the program continues normally. If no exception happens, the `except` block is skipped.

Always name the exception type after `except`. The block then handles only that kind of problem, and every other error still shows up.

### Several except clauses and the message

One `try` can have several `except` clauses, for different problems. Python uses the first one that matches:

```python
def per_night(total, nights):
    try:
        return total / int(nights)
    except ZeroDivisionError:
        print("The trip needs at least one night.")
    except ValueError as error:
        print(f"Not a whole number: {error}")


print(per_night(340, "4"))
print(per_night(340, "0"))
print(per_night(340, "four"))
```

Output:

```text
85.0
The trip needs at least one night.
None
Not a whole number: invalid literal for int() with base 10: 'four'
None
```

`except ValueError as error` stores the exception object in the variable `error` (you choose the name, `e` is common). `print(error)` or an f-string shows its message, the same text you see at the end of a traceback. The function prints a message and doesn't `return` anything in these two cases, so the call gives `None` (lesson 1.17).

To handle several types in the same way, put them in a tuple: `except (ValueError, TypeError):`.

### Common exception types

You already met many of these in earlier lessons. Here is the list with the usual cause:

| Exception | Typical cause |
|---|---|
| `ValueError` | The type is right, the value is not: `int("abc")` |
| `TypeError` | The wrong type for an operation: `"5" + 3` |
| `KeyError` | A dictionary key that doesn't exist: `trip["hotel"]` |
| `IndexError` | A list position that doesn't exist: `cities[10]` |
| `ZeroDivisionError` | Dividing by zero: `5 / 0` or `5 % 0` |
| `NameError` | A variable that doesn't exist, often a typo: `print(citty)` |
| `FileNotFoundError` | Opening a file that isn't there (files come in lesson 1.21) |

A useful fact: exceptions form a family. `KeyError` and `IndexError` are both kinds of `LookupError`, and `except Exception` catches almost all of them. It is better to name the **specific** type you expect, which the next part shows.

### else and finally

Two more parts can follow `try` and `except`:

- `else` runs only if the `try` block finished **without** an exception.
- `finally` runs **always**: after success, after a handled error, and even when the error is not handled.

```python
def parse_nights(text):
    try:
        nights = int(text)
    except ValueError:
        print(f"'{text}' is not a number.")
        return None
    else:
        print(f"Parsed {nights}.")
        return nights
    finally:
        print("Done.")


parse_nights("4")
parse_nights("abc")
```

Output:

```text
Parsed 4.
Done.
'abc' is not a number.
Done.
```

`else` is a good place for code that should run only after success. It keeps the `try` block short, and an error in that code is not caught by the `except` above it. `finally` is for cleanup that must happen in every case, such as closing something or printing a final line. Notice that `finally` runs even though the function already executed `return`. In practice, you will often write only `try` and `except`.

### Catch narrowly

It is tempting to write `except:` or `except Exception:` around a lot of code, so the program never crashes. Don't:

```python
cities = ["Lisbon", "Porto"]
try:
    print(citys[1])
except Exception:
    print("Something went wrong.")
```

Output:

```text
Something went wrong.
```

The typo `citys` is a real bug, but the program hides it. A message like `NameError: name 'citys' is not defined` is useful information, and a catch-all `except` throws it away. A bare `except:` (without a type) is even worse: it also catches the user pressing `Ctrl + C`.

Two rules help:

- **Catch the specific type** that you expect, such as `ValueError`.
- **Keep the `try` block small.** Put only the line that can fail inside it. Then you know exactly what the `except` handles.

```python
text = "4"

try:
    nights = int(text)
except ValueError:
    nights = 1

print(nights * 85)  # 340
```

Only `int(text)` is risky, so only that line is inside `try`.

### Raising your own error

Your own functions can also signal a problem. The `raise` statement creates an exception with a message that you choose:

```python
def per_night(total, nights):
    if nights <= 0:
        raise ValueError("nights must be at least 1")
    return total / nights


print(per_night(340, 4))  # 85.0
print(per_night(340, 0))
```

You'll see an error like this:

```text
ValueError: nights must be at least 1
```

This is better than returning a made-up value such as `0` or `None`, which the caller may use without noticing. An exception can't be ignored by accident. The caller can catch it with `try` and `except ValueError as error`, and `error` contains your message. Use `ValueError` when the argument has the right type but a wrong value, and `TypeError` when the type itself is wrong.

### Ask first or try and catch?

There are two styles. You can **ask before you do**, with an `if` (lessons 1.09 and 1.10), or you can **try and catch** the error:

```python
trip = {"city": "Lisbon"}

# Ask first
if "hotel" in trip:
    print(trip["hotel"])
else:
    print("No hotel yet.")

# Try and catch
try:
    print(trip["hotel"])
except KeyError:
    print("No hotel yet.")
```

Both work. The `if` is clearer when the check is simple, like a key in a dictionary. `try` is better when a check is hard or impossible to write in advance. Is a text a valid whole number? The check would need to handle spaces, minus signs and more, but `int()` already knows. So you just try it.

### The input loop from lesson 1.07

Now you can keep a promise from lesson 1.07: ask again until the user types a valid number. Combine `while True` (lesson 1.10) with `try`, and use `break` when the conversion works:

```python
def ask_nights():
    while True:
        text = input("How many nights? ")
        try:
            nights = int(text)
        except ValueError:
            print("Please type a whole number, such as 3.")
            continue
        if nights < 1:
            print("The trip needs at least one night.")
            continue
        return nights


nights = ask_nights()
print(f"You booked {nights} nights.")
```

Example run (the user types `abc`, `-2` and `4`):

```text
How many nights? abc
Please type a whole number, such as 3.
How many nights? -2
The trip needs at least one night.
How many nights? 4
You booked 4 nights.
```

The loop repeats forever until `return` leaves the function. `int()` raises `ValueError` for `abc`, the `except` prints a hint, and `continue` goes back to the question. A number that converts but is not valid (`-2`) is a different problem. The `try` can't see it, so a normal `if` checks it. Because the function returns only valid values, the rest of the program never has to check again.

### Putting it together

A small helper that finds the price of a trip in a price list, and a loop that handles the problems of each request:

```python
prices = {"Lisbon": 85, "Porto": 70, "Faro": 60}


def trip_cost(city, nights):
    """Return the cost of a trip. Raise ValueError for a bad request."""
    if nights < 1:
        raise ValueError("nights must be at least 1")
    return prices[city] * nights


requests = [("Lisbon", 3), ("Madrid", 2), ("Porto", 0), ("Faro", "two")]

for city, nights in requests:
    try:
        cost = trip_cost(city, nights)
    except KeyError:
        print(f"{city}: no price for this city")
    except ValueError as error:
        print(f"{city}: {error}")
    except TypeError:
        print(f"{city}: nights must be a number")
    else:
        print(f"{city}: {cost}")
    finally:
        print("-")
```

Output:

```text
Lisbon: 255
-
Madrid: no price for this city
-
Porto: nights must be at least 1
-
Faro: nights must be a number
-
```

The function raises `ValueError` itself, and Python raises `KeyError` (unknown city) and `TypeError` (`"two" < 1`) by itself. Each request gets its own answer, and one bad request doesn't stop the others.

## 🛠 Try it

1. Write `to_number(text)` that returns `int(text)`, or `None` if the text is not a whole number. Print `to_number("12")` and `to_number("12.5")`. Expected output: `12` and `None`
2. Given `trip = {"city": "Lisbon"}` and `distances = [320, 45]`, use one `try` with two `except` clauses (`KeyError` and `IndexError`) in a function `safe_get(source, key)` that returns `source[key]` or the text `missing`. Print `safe_get(trip, "hotel")`, `safe_get(distances, 5)` and `safe_get(distances, 0)`. Expected output: `missing`, `missing` and `320`
3. Write `average(numbers)` that raises `ValueError("no numbers")` when the list is empty, and otherwise returns the sum divided by the length. Call it with `[320, 45, 280]` and print the result rounded to 1 decimal. Then call it with `[]` inside `try`, and print the error message. Expected output: `215.0` and `no numbers`
4. Write a function that uses `try`, `except ValueError`, `else` and `finally`: it converts `"7"` to a number, prints `ok 7` in `else`, and prints `done` in `finally`. Then call it with `"x"` (print `bad` in `except`). Expected output: `ok 7`, `done`, `bad` and `done`
5. Write `ask_distance()` that asks `Distance in km: ` until the user types a positive whole number, and returns it as an int. Print `f"{distance} km"`. For the input `ten`, `0` and `25`, the expected output is `Please type a positive whole number.` twice, and then `25 km`.

:::solution
```python
# 1.
def to_number(text):
    try:
        return int(text)
    except ValueError:
        return None


print(to_number("12"))
print(to_number("12.5"))


# 2.
trip = {"city": "Lisbon"}
distances = [320, 45]


def safe_get(source, key):
    try:
        return source[key]
    except KeyError:
        return "missing"
    except IndexError:
        return "missing"


print(safe_get(trip, "hotel"))
print(safe_get(distances, 5))
print(safe_get(distances, 0))


# 3.
def average(numbers):
    if len(numbers) == 0:
        raise ValueError("no numbers")
    return sum(numbers) / len(numbers)


print(round(average([320, 45, 280]), 1))
try:
    average([])
except ValueError as error:
    print(error)


# 4.
def convert(text):
    try:
        number = int(text)
    except ValueError:
        print("bad")
    else:
        print(f"ok {number}")
    finally:
        print("done")


convert("7")
convert("x")


# 5.
def ask_distance():
    while True:
        text = input("Distance in km: ")
        try:
            distance = int(text)
        except ValueError:
            print("Please type a positive whole number.")
            continue
        if distance <= 0:
            print("Please type a positive whole number.")
            continue
        return distance


distance = ask_distance()
print(f"{distance} km")
```
:::

## 🧾 Recap

- A syntax error stops the program before it starts. An exception happens while it runs, and you can catch it.
- Read a traceback from the bottom: the last line is the type and message, the `File` lines above show the chain of calls.
- `try` runs risky code, and `except SomeError:` handles that type. `except SomeError as error:` gives you the message.
- `else` runs when there was no exception, and `finally` runs always.
- Catch specific types and keep the `try` block small. A bare `except:` hides bugs.
- `raise ValueError("message")` signals a problem from your own function.
- For input, `while True` with `try`, `except` and `continue` asks again until the value is valid.

## ⚠️ Common mistakes

**Catching everything with a bare `except`.**

```python
try:
    nights = int(inupt("Nights: "))
except:
    print("Please type a number.")
```

The typo `inupt` raises `NameError`, but the program only says "Please type a number", whatever you type. Catch the type you expect (`except ValueError:`), and the real bug will show up.

**Using a variable that the `try` block didn't create.**

```python
try:
    nights = int("abc")
except ValueError:
    print("Not a number.")

print(nights)
```

You'll see an error like this:

```text
NameError: name 'nights' is not defined
```

The conversion failed, so `nights` was never assigned. Give it a value in the `except` block (`nights = 1`), or leave the function there with `return`, or use `continue` in a loop.

**Writing the wrong exception type.**

```python
try:
    nights = int("abc")
except TypeError:
    print("Not a number.")
```

You'll see an error like this:

```text
ValueError: invalid literal for int() with base 10: 'abc'
```

`int("abc")` raises `ValueError`, not `TypeError`, so this `except` doesn't match. When you aren't sure, run the failing code once and read the last line of the traceback.

**Returning an error value instead of raising.**

```python
def per_night(total, nights):
    if nights == 0:
        return 0
    return total / nights


print(per_night(340, 0))  # 0
```

The caller gets `0` and may think the trip is free. Raise an exception (`raise ValueError(...)`) so that the problem can't pass unnoticed.

## ❓ Quiz

```quiz
- question: "In a traceback, which line do you read first?"
  options: ["The first line, `Traceback (most recent call last):`", "The last line, with the exception type and message", "The first `File` line at the top", "The line with the `~~~^^^` marks"]
  answer: 1
  explanation: "The last line says what went wrong. The `File` lines above show where, with the oldest call at the top."
- question: "A `try` block runs `print(\"A\")`, then `int(\"x\")`, then `print(\"B\")`, with `except ValueError: print(\"C\")`. What is printed?"
  options: ["`A` and `C`", "`A`, `B` and `C`", "`C`", "`A` and `B`"]
  answer: 0
  explanation: "`A` is printed before the error. `int(\"x\")` raises `ValueError`, so the rest of the `try` block (`B`) is skipped and the `except` block prints `C`."
- question: "When does the `else` block of a `try` statement run?"
  options: ["Always, after the `try` block", "Only when an exception was raised", "Only when the `try` block finished without an exception", "Only when `finally` is also present"]
  answer: 2
  explanation: "`else` is for code that should run only after success. `finally` is the part that runs in every case."
- question: "Why is `except Exception:` around a large block of code a bad idea?"
  options: ["It is a syntax error", "It hides which problem happened, including your own typos", "It makes the program slower", "It only works in functions"]
  answer: 1
  explanation: "Every error is handled in the same way, so real bugs look like normal problems and are hard to find."
- question: "What is the best way to ask for a number until the input is valid?"
  options: ["`while True` with `try`, `except ValueError` and `continue` (or `break`)", "One `input()` and one `try` without a loop", "A `for` loop that asks exactly three times", "`finally` with `input()` inside"]
  answer: 0
  explanation: "The loop repeats the question, `int()` raises `ValueError` for bad text, and `except` prints a hint and goes back to the question."
```
