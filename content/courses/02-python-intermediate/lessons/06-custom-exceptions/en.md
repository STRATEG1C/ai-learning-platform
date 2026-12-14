---
title: Custom exceptions
summary: Define your own exception classes and a small hierarchy, add data to them, chain them with raise from, and decide where to catch them.
---

## 🎯 Goal

`ValueError` and `KeyError` say what went wrong in Python's terms. Your program has its own problems: "this trip doesn't exist", "this expense is invalid". Custom exceptions give those problems names, so the code that handles them can be exact and clear.

In this lesson you will learn:

- define a custom exception and follow the `Error` naming convention
- build a small hierarchy with a base exception and specific subclasses
- add data to an exception, and chain exceptions with `raise ... from`
- decide where to raise and where to catch
- recognise when a built-in exception is enough

## 📖 Explanation

### Why your own exceptions?

Look at a function that finds a trip in a journal:

```python
trips = {"Lisbon": 4, "Porto": 2}


def find_nights(city):
    if city not in trips:
        raise ValueError(f"No trip to {city}")
    return trips[city]
```

A caller who wants to handle "no such trip" writes `except ValueError`. But `ValueError` is also raised by `int("abc")`, and by hundreds of other places. The `except` can't tell your problem from an unrelated one, and may hide a real bug (lesson 1.19: catch narrowly).

A custom exception solves this. It has its own name, so a caller can catch **exactly** your program's problem and nothing else.

### A minimal custom exception

An exception is a class. To make your own, inherit from `Exception` (lesson 2.02):

```python
class TripNotFoundError(Exception):
    pass


trips = {"Lisbon": 4, "Porto": 2}


def find_nights(city):
    if city not in trips:
        raise TripNotFoundError(f"No trip to {city}")
    return trips[city]


try:
    find_nights("Rome")
except TripNotFoundError as error:
    print(error)  # No trip to Rome
```

`pass` is enough: the class inherits everything it needs, including the message, from `Exception`. You `raise` and catch it like any built-in one.

Two rules of style. Inherit from `Exception`, not from `BaseException`, which is meant for things like `KeyboardInterrupt`. And end the name with `Error`, like `ValueError` and `KeyError`, so the name tells readers that it is an exception.

If nobody catches it, the traceback shows your name, which is much clearer than a generic one:

```text
TripNotFoundError: No trip to Rome
```

### A small hierarchy

A real program has several kinds of problems. Because exceptions are classes, you can organise them with inheritance. Create a **base exception** for the whole application, and make specific ones inherit from it:

```python
class JournalError(Exception):
    """Base class for all errors of the travel journal."""


class TripNotFoundError(JournalError):
    pass


class InvalidTripError(JournalError):
    pass
```

(A docstring is enough for a class body, so `pass` is not needed.) Now callers can choose how exact they want to be:

```python
class JournalError(Exception):
    pass


class TripNotFoundError(JournalError):
    pass


class InvalidTripError(JournalError):
    pass


def check(problem):
    try:
        raise problem
    except TripNotFoundError:
        print("no such trip")
    except JournalError:
        print("some other journal problem")


check(TripNotFoundError("Rome"))  # no such trip
check(InvalidTripError("0 nights"))  # some other journal problem
```

`except TripNotFoundError` catches only that kind. `except JournalError` catches **every** error of the journal, because a subclass object is also an instance of its parents (lesson 2.02). Use the specific one when you can do something specific, and the base class when you only need to know "the journal failed".

Order matters, because Python uses the first `except` that matches. Put the **specific** class first:

```python
class JournalError(Exception):
    pass


class TripNotFoundError(JournalError):
    pass


try:
    raise TripNotFoundError("Rome")
except JournalError:
    print("some other journal problem")
except TripNotFoundError:
    print("no such trip")
```

Output:

```text
some other journal problem
```

The second `except` can never run, because the base class already matched. Python doesn't warn you, so check the order yourself.

### Adding data to an exception

An error often needs to carry details: which city was missing? Store them as attributes, and pass the message to the parent with `super().__init__()` (lesson 2.02):

```python
class JournalError(Exception):
    pass


class TripNotFoundError(JournalError):
    def __init__(self, city):
        super().__init__(f"No trip to {city}")
        self.city = city


try:
    raise TripNotFoundError("Rome")
except TripNotFoundError as error:
    print(error)  # No trip to Rome
    print(error.city)  # Rome
```

The message given to `super().__init__()` is what `print(error)` and the traceback show. The attribute `city` lets the code that catches the error use the value, for example to suggest a similar trip. Now the message is written once, inside the class, and every `raise TripNotFoundError(city)` has the same text.

### Exception chaining: raise ... from

Sometimes one exception causes another. A function reads a record, `int()` fails with a `ValueError`, and you want to report an `InvalidTripError` instead, because that is the problem the caller understands. But you don't want to lose the original error. `raise ... from error` links them:

```python
# file: journal.py
class JournalError(Exception):
    pass


class InvalidTripError(JournalError):
    pass


def parse_trip(record):
    try:
        return record["city"], int(record["nights"])
    except (KeyError, ValueError) as error:
        raise InvalidTripError(f"Bad trip record: {record}") from error


parse_trip({"city": "Lisbon", "nights": "four"})
```

You'll see an error like this:

```text
Traceback (most recent call last):
  File "/Users/anna/trips/journal.py", line 12, in parse_trip
    return record["city"], int(record["nights"])
ValueError: invalid literal for int() with base 10: 'four'

The above exception was the direct cause of the following exception:

Traceback (most recent call last):
  File "/Users/anna/trips/journal.py", line 17, in <module>
    parse_trip({"city": "Lisbon", "nights": "four"})
  File "/Users/anna/trips/journal.py", line 14, in parse_trip
    raise InvalidTripError(f"Bad trip record: {record}") from error
InvalidTripError: Bad trip record: {'city': 'Lisbon', 'nights': 'four'}
```

(Python also prints `~~~` and `^^^` marks under some lines. They are left out here, and the path on your computer is different.) The traceback has two parts. The first is the **cause**: the original `ValueError`, with the line where it happened. The line "The above exception was the direct cause of the following exception" connects it to the second part: your `InvalidTripError`, the one the caller sees last. You read both: the last line says what your program reports, and the first part says why.

Python stores the original error in the `__cause__` attribute of the new one, so code can also look at it:

```python
class InvalidTripError(Exception):
    pass


def parse_nights(text):
    try:
        return int(text)
    except ValueError as error:
        raise InvalidTripError("Bad nights") from error


try:
    parse_nights("four")
except InvalidTripError as error:
    print(type(error.__cause__).__name__)  # ValueError
```

If you raise a new exception inside an `except` block **without** `from`, Python still links them, but the traceback says "During handling of the above exception, another exception occurred". That wording suggests a bug in the error handling. With `from`, you say that the first error is the reason, on purpose. Use it whenever you translate one exception into another.

### Where to catch

A good rule: **deep code raises, the outer layer catches**. Functions that do the work (find, parse, validate) don't know what the user wants to see, so they just raise a clear exception. The part of the program that talks to the user, often `main()`, catches it and prints a friendly message. This keeps `print()` calls out of the logic and each message in one place.

```python
class JournalError(Exception):
    pass


class TripNotFoundError(JournalError):
    def __init__(self, city):
        super().__init__(f"No trip to {city}")
        self.city = city


trips = {"Lisbon": 4, "Porto": 2}


def find_nights(city):
    if city not in trips:
        raise TripNotFoundError(city)
    return trips[city]


def main():
    for city in ["Lisbon", "Rome", "Porto"]:
        try:
            nights = find_nights(city)
        except JournalError as error:
            print(f"Sorry: {error}")
        else:
            print(f"{city}: {nights} nights")


main()
```

Output:

```text
Lisbon: 4 nights
Sorry: No trip to Rome
Porto: 2 nights
```

`find_nights` doesn't print anything. `main` catches the base class `JournalError`, so it also handles any journal error that you add in the future, with no change.

### When not to create one

A custom exception is a tool, not a rule. Use a **built-in** exception when it already says what you mean. If a function gets a negative number of nights, `ValueError("nights must be at least 1")` is correct and every Python programmer understands it (lesson 1.19). The same goes for `TypeError`, `KeyError` and the others.

Create your own when:

- callers need to **catch this problem alone**, without catching unrelated ones
- you want to **carry extra data**, such as the missing city
- you are building a library or a larger app, and a base exception lets users catch "any error from this package"

Don't create one class for every message, and don't build a deep tree for a ten-line script. Two or three classes, with a clear base, are usually enough.

## 🛠 Try it

1. Define `class TripError(Exception)`. Inside `try`, raise `TripError("bad trip")`, catch it with `except TripError as error`, and print the message. Expected output: `bad trip`
2. Define a base class `JournalError(Exception)` and two subclasses, `TripNotFoundError` and `InvalidTripError`. Write `find_trip(trips, city)` that raises `TripNotFoundError(f"No trip to {city}")` if the city is not in the list `trips`. Call it with `["Lisbon"]` and `"Rome"` inside `try`, catch the **base class**, and print the message. Then print `issubclass(TripNotFoundError, JournalError)`. Expected output: `No trip to Rome` and `True`
3. Change `TripNotFoundError` so it takes the city, builds the message with `super().__init__()` and stores `self.city`. Raise `TripNotFoundError("Rome")`, catch it, and print `error.city` and `str(error)`. Expected output: `Rome` and `No trip to Rome`
4. Write `parse_nights(text)` that returns `int(text)`, but on a `ValueError` raises `InvalidTripError("nights must be a number")` `from` the original error. Call it with `"four"`, catch the error, and print its message and the class name of its `__cause__`. Expected output: `nights must be a number` and `ValueError`
5. Write `main()` that goes through `["Lisbon", "Rome"]`, calls a function `get_nights(city)` (it raises `TripNotFoundError` for any city except `"Lisbon"`, which gives `4`), and prints `Lisbon: 4 nights` or `Rome: not found`. The function must not print, and `main()` must do the catching. Expected output: `Lisbon: 4 nights` and `Rome: not found`

:::solution
```python
class JournalError(Exception):
    pass


class InvalidTripError(JournalError):
    pass


# 1.
class TripError(Exception):
    pass


try:
    raise TripError("bad trip")
except TripError as error:
    print(error)


# 2. (the final TripNotFoundError is the one from exercise 3)
class TripNotFoundError(JournalError):
    def __init__(self, city):
        super().__init__(f"No trip to {city}")
        self.city = city


def find_trip(trips, city):
    if city not in trips:
        raise TripNotFoundError(city)
    return city


try:
    find_trip(["Lisbon"], "Rome")
except JournalError as error:
    print(error)
print(issubclass(TripNotFoundError, JournalError))

# 3.
try:
    raise TripNotFoundError("Rome")
except TripNotFoundError as error:
    print(error.city)
    print(str(error))


# 4.
def parse_nights(text):
    try:
        return int(text)
    except ValueError as error:
        raise InvalidTripError("nights must be a number") from error


try:
    parse_nights("four")
except InvalidTripError as error:
    print(error)
    print(type(error.__cause__).__name__)


# 5.
def get_nights(city):
    if city != "Lisbon":
        raise TripNotFoundError(city)
    return 4


def main():
    for city in ["Lisbon", "Rome"]:
        try:
            nights = get_nights(city)
        except TripNotFoundError:
            print(f"{city}: not found")
        else:
            print(f"{city}: {nights} nights")


main()
```
:::

## 🧾 Recap

- A custom exception is a class that inherits from `Exception`, with a name that ends in `Error`. `class TripError(Exception): pass` is enough.
- A base exception for your app (`JournalError`) plus specific subclasses lets callers catch one problem or all of them. Put the specific `except` first.
- Add data with attributes, and pass the message to `super().__init__()`.
- `raise NewError(...) from error` keeps the original error as `__cause__`, and the traceback shows both.
- Deep code raises, and the outer layer (for example `main()`) catches and prints a friendly message.
- When a built-in exception such as `ValueError` already fits, use it.

## ⚠️ Common mistakes

**Putting the base class before the specific one.**

```python
class JournalError(Exception):
    pass


class TripNotFoundError(JournalError):
    pass


try:
    raise TripNotFoundError("Rome")
except JournalError:
    print("journal problem")
except TripNotFoundError:
    print("no such trip")
```

The output is `journal problem`: the first matching `except` wins, and the specific one is never reached. Write the specific classes first, and the base class last.

**Inheriting from the wrong class.**

```python
class TripError(BaseException):
    pass
```

`except Exception` does not catch a `BaseException`, so your error would pass through the usual handlers and could even stop the program like `Ctrl + C`. Inherit from `Exception`, or from your own base class.

**Forgetting to call `super().__init__()` when you add data.**

```python
class JournalError(Exception):
    pass


class TripNotFoundError(JournalError):
    def __init__(self, city):
        self.city = city


raise TripNotFoundError("Rome")
```

You'll see an error like this:

```text
TripNotFoundError: Rome
```

The message is only `Rome`, the raw argument, and not the sentence that you planned. The class needs `super().__init__(f"No trip to {city}")` to build the real message.

**Catching an exception and hiding it.** An `except JournalError: pass` throws the error away and the program goes on with wrong data. Catch it only where you can do something useful, such as printing a message, asking again or using a default value.

## ❓ Quiz

```quiz
- question: "Why is `raise TripNotFoundError(...)` better than `raise ValueError(...)` for a missing trip?"
  options: ["It runs faster", "Callers can catch exactly this problem without catching unrelated `ValueError`s", "`ValueError` can't have a message", "Python requires custom exceptions for dictionaries"]
  answer: 1
  explanation: "A specific name lets `except TripNotFoundError` handle only your problem, while `except ValueError` also catches many others."
- question: "`class TripNotFoundError(JournalError)` and `class InvalidTripError(JournalError)`. What does `except JournalError` catch?"
  options: ["Only `JournalError` objects", "Only `TripNotFoundError`", "Any of the three, because the subclasses are also `JournalError`", "Nothing, because the classes are empty"]
  answer: 2
  explanation: "An object of a subclass is an instance of its parents, so the base class catches the whole family."
- question: "A `try` has `except JournalError:` first and `except TripNotFoundError:` second. A `TripNotFoundError` is raised. What happens?"
  options: ["The second `except` runs", "Both run", "Python raises a `SyntaxError`", "The first `except` runs, and the second never does"]
  answer: 3
  explanation: "Python uses the first matching clause, and the base class matches. Put the specific class first."
- question: "What does `raise InvalidTripError(\"bad\") from error` add?"
  options: ["The original `error` is kept as `__cause__` and shown in the traceback", "The program doesn't stop", "The original error is deleted", "`InvalidTripError` becomes a subclass of `error`"]
  answer: 0
  explanation: "`from` links the two exceptions, so the traceback shows the cause and the new error together."
- question: "Where should a program usually catch a custom exception and print a message for the user?"
  options: ["Inside every small function that can raise it", "Never, because the traceback is enough", "In the outer layer, such as `main()`", "Inside `__init__` of the exception"]
  answer: 2
  explanation: "Deep functions raise, and the outer layer decides how to report the problem, so messages stay in one place."
```
