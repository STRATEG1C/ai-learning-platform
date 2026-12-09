---
title: Context managers
summary: Understand how the with statement guarantees clean-up, and write your own context managers with a class or with contextlib.
---

## 🎯 Goal

Some actions come in pairs: open a file and close it, start a timer and stop it, change a setting and restore it. If an error happens between the two steps, the second step must still run. The `with` statement does this for you, and you can build your own versions of it.

In this lesson you will learn:

- explain what problem `with` solves, and compare it with `try` / `finally`
- write a context manager as a class with `__enter__` and `__exit__`
- write one as a generator with `contextlib.contextmanager`
- use `contextlib.suppress` and several managers in one `with` statement
- build practical managers: a timer, a temporary setting and a transaction

## 📖 Explanation

### The problem: clean-up that must always happen

In lesson 1.25 you used `with open(...)`. Here is what it does for you. Without `with`, you must close the file yourself, and you must make sure that this happens even if the code in between fails. That needs `try` and `finally` (lesson 1.19), because the `finally` block runs whether or not an error occurred:

```python
file = open("notes.txt", "w", encoding="utf-8")
try:
    file.write("Lisbon\n")
finally:
    file.close()

print(file.closed)  # True
```

The same code with `with`:

```python
with open("notes.txt", "w", encoding="utf-8") as file:
    file.write("Lisbon\n")

print(file.closed)  # True
```

The `with` version is shorter, and you can't forget the clean-up. The object after `with` is a **context manager**: an object that knows what to do when the block starts (set-up) and when it ends (clean-up). The `as` name receives what the set-up gives back, here the open file.

### The protocol: __enter__ and __exit__

A class becomes a context manager when it has two methods (dunder methods, lesson 2.04). `__enter__` runs when the block starts, and `__exit__` runs when it ends. This class only prints, so you can see the order:

```python
class Announce:
    def __enter__(self):
        print("enter")
        return "the resource"

    def __exit__(self, exc_type, exc_value, traceback):
        print("exit", exc_type)
        return False


with Announce() as thing:
    print("inside:", thing)
print("after")
```

Output:

```text
enter
inside: the resource
exit None
after
```

The steps: `__enter__` runs first, and its **return value** goes to the name after `as`. Then the block runs. Then `__exit__` runs. If you don't need the value, leave out `as`.

`__exit__` receives three arguments that describe an error that happened in the block: the exception class, the exception object and the traceback. When the block ended without an error, all three are `None`.

Now an error inside the block:

```python
class Announce:
    def __enter__(self):
        print("enter")
        return "the resource"

    def __exit__(self, exc_type, exc_value, traceback):
        print("exit", exc_type)
        return False


try:
    with Announce():
        print("inside")
        raise ValueError("boom")
except ValueError as error:
    print("caught:", error)
```

Output:

```text
enter
inside
exit <class 'ValueError'>
caught: boom
```

`__exit__` runs **even though the block failed**, and it sees the exception. Because it returns `False`, the exception continues and is caught outside, as usual.

### Swallowing an exception

If `__exit__` returns `True`, Python **swallows** the exception: it is treated as handled, and the program continues after the `with` block:

```python
class Swallow:
    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        return True


with Swallow():
    raise ValueError("this is lost")
print("the program goes on")  # the program goes on
```

You almost never want this. A manager that hides every error also hides real bugs, and nobody sees a message. Return `False` (or nothing, which means `None`), and let the error travel. If you want to ignore one specific error on purpose, use `suppress`, which comes later in this lesson.

### A timer as a class

A context manager is a good fit for "do something before and after a block". This timer uses `time.perf_counter()` (lesson 1.23). It returns `self`, so the code after the block can read the time:

```python
import time


class Timer:
    def __enter__(self):
        self.start = time.perf_counter()
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        self.elapsed = time.perf_counter() - self.start
        return False


with Timer() as timer:
    time.sleep(0.2)
print(f"Took {timer.elapsed:.2f} seconds")
```

For example, this prints (the time is different on every run):

```text
Took 0.21 seconds
```

The names in `__exit__`'s signature (`exc_type`, `exc_value`, `traceback`) are only names. The important thing is that there are three parameters after `self`.

### contextmanager: a generator instead of a class

A class with two methods is a lot of code for a small job. `contextlib.contextmanager` turns a **generator function** (lesson 2.07) with **one `yield`** into a context manager:

```python
from contextlib import contextmanager


@contextmanager
def announce(name):
    print(f"open {name}")
    try:
        yield name.upper()
    finally:
        print(f"close {name}")


with announce("trip") as value:
    print("inside:", value)
```

Output:

```text
open trip
inside: TRIP
close trip
```

The code before `yield` is the set-up (`__enter__`), the value after `yield` goes to `as`, and the code after `yield` is the clean-up (`__exit__`). The `with` block runs while the generator is paused at the `yield`.

If the block raises an error, Python raises it **inside the generator, at the `yield`**. This is why the `yield` stands in `try` / `finally`: the `finally` part runs after an error, too.

```python
from contextlib import contextmanager


@contextmanager
def announce(name):
    print(f"open {name}")
    try:
        yield name.upper()
    finally:
        print(f"close {name}")


try:
    with announce("trip"):
        raise ValueError("boom")
except ValueError as error:
    print("caught:", error)
```

Output:

```text
open trip
close trip
caught: boom
```

The clean-up ran first, and then the error went on to the outer `try`. Without `try` / `finally`, the lines after `yield` would be skipped when an error occurs.

### suppress: ignoring one error on purpose

Sometimes a certain error is not a problem, for example when you delete a key that may already be gone. `contextlib.suppress` ignores the exceptions that you name, and only those:

```python
from contextlib import suppress

trips = {"Lisbon": 4}

with suppress(KeyError):
    del trips["Rome"]
print(trips)  # {'Lisbon': 4}
```

It is shorter than `try` / `except KeyError: pass`, and it says clearly what you ignore. A `ValueError` in the same block would still stop the program.

### Several managers in one with

You can open several managers in one `with` statement. They are entered from left to right, and left in the **opposite** order:

```python
from contextlib import contextmanager


@contextmanager
def announce(name):
    print(f"open {name}")
    try:
        yield name.upper()
    finally:
        print(f"close {name}")


with announce("a"), announce("b"):
    print("inside")
```

Output:

```text
open a
open b
inside
close b
close a
```

When the line gets long, put the managers in brackets, one per line, with a comma after each one. This copies a file in upper case:

File `trips_in.txt`:

```text
Lisbon
Porto
```

```python
with (
    open("trips_in.txt", encoding="utf-8") as source,
    open("trips_out.txt", "w", encoding="utf-8") as target,
):
    for line in source:
        target.write(line.upper())

with open("trips_out.txt", encoding="utf-8") as file:
    print(file.read())
```

Output:

```text
LISBON
PORTO

```

The `print` adds one more line break after the text, which is why an empty line follows. If you need an unknown number of managers, `contextlib.ExitStack` collects them. This lesson doesn't go further.

### Putting it together: settings and transactions

**A temporary setting.** Change a value for one block, and always restore it:

```python
from contextlib import contextmanager

settings = {"currency": "EUR"}


@contextmanager
def temporary_setting(key, value):
    old = settings[key]
    settings[key] = value
    try:
        yield
    finally:
        settings[key] = old


with temporary_setting("currency", "USD"):
    print(settings["currency"])  # USD
print(settings["currency"])  # EUR
```

**A journal transaction.** A transaction is a group of changes that must succeed all together. If an error happens in the middle, the journal goes back to its old state:

```python
from contextlib import contextmanager


@contextmanager
def transaction(trips):
    backup = list(trips)
    try:
        yield trips
    except Exception:
        trips[:] = backup
        raise


trips = ["Lisbon", "Porto"]
try:
    with transaction(trips) as journal:
        journal.append("Faro")
        journal.remove("Rome")
except ValueError as error:
    print(error)
print(trips)
```

Output:

```text
list.remove(x): x not in list
['Lisbon', 'Porto']
```

The manager copies the list first. `Faro` was added, then `remove("Rome")` failed, and the `except` block restored the old items with `trips[:] = backup` (it changes the same list object instead of making a new one). The bare `raise` then lets the error continue, so the caller knows that something failed. Here the clean-up is needed only when there is an error, so we use `except` instead of `finally`.

## 🛠 Try it

1. Write a class `Banner` with `__enter__` that prints `start` and `__exit__` that prints `end` and returns `False`. Use it in a `with` block that prints `inside`. Expected output: `start`, `inside` and `end` (one per line)
2. With `contextmanager`, write `section(title)`: it prints `<title>: start` before the block and `<title>: end` after it, also after an error (use `try` / `finally`). Use `section("Trips")` with a block that raises `ValueError("bad")` inside an outer `try`, and print `caught` in the `except`. Expected output: `Trips: start`, `Trips: end` and `caught`
3. A dictionary `prices = {"Lisbon": 100}` has no key `"Rome"`. Use `suppress(KeyError)` to print `prices["Rome"]` without an error, and then print `done`. Expected output: `done`
4. With `contextmanager`, write `temporarily(settings, key, value)`, which sets a key in a dictionary for the block and restores the old value afterwards. For `settings = {"debug": False}`, print `settings["debug"]` inside a block that sets it to `True`, and again after the block. Expected output: `True` and `False`
5. Use your `section` manager twice in **one** `with` statement, `section("A")` and `section("B")`, with `print("inside")` as the block. Expected output: `A: start`, `B: start`, `inside`, `B: end` and `A: end` (one per line)

:::solution
```python
from contextlib import contextmanager, suppress


# 1.
class Banner:
    def __enter__(self):
        print("start")

    def __exit__(self, exc_type, exc_value, traceback):
        print("end")
        return False


with Banner():
    print("inside")


# 2.
@contextmanager
def section(title):
    print(f"{title}: start")
    try:
        yield
    finally:
        print(f"{title}: end")


try:
    with section("Trips"):
        raise ValueError("bad")
except ValueError:
    print("caught")

# 3.
prices = {"Lisbon": 100}
with suppress(KeyError):
    print(prices["Rome"])
print("done")


# 4.
@contextmanager
def temporarily(settings, key, value):
    old = settings[key]
    settings[key] = value
    try:
        yield
    finally:
        settings[key] = old


settings = {"debug": False}
with temporarily(settings, "debug", True):
    print(settings["debug"])
print(settings["debug"])

# 5.
with section("A"), section("B"):
    print("inside")
```
:::

## 🧾 Recap

- `with` guarantees the clean-up, like `try` / `finally`, but shorter. The `as` name receives the return value of `__enter__`.
- A class manager has `__enter__` (set-up) and `__exit__(exc_type, exc_value, traceback)` (clean-up). `__exit__` runs after an error, too.
- If `__exit__` returns `True`, the exception is swallowed. You almost never want that.
- `@contextmanager` turns a generator with one `yield` into a manager. Put the `yield` in `try` / `finally` so the clean-up runs after an error.
- `suppress(SomeError)` ignores exactly that error. Several managers in one `with` are entered left to right and left in reverse order.
- Practical managers: a timer, a temporary setting and a transaction that restores the old data when an error happens.

## ⚠️ Common mistakes

**Putting the clean-up after `yield` without `try` / `finally`.**

```python
from contextlib import contextmanager


@contextmanager
def announce(name):
    print(f"open {name}")
    yield
    print(f"close {name}")


try:
    with announce("trip"):
        raise ValueError("boom")
except ValueError:
    print("caught")
```

Output:

```text
open trip
caught
```

`close trip` is missing, because the error is raised at the `yield` and the function stops there. Wrap the `yield` in `try` / `finally`.

**Forgetting to return the object from `__enter__`.**

```python
import time


class Timer:
    def __enter__(self):
        self.start = time.perf_counter()

    def __exit__(self, exc_type, exc_value, traceback):
        self.elapsed = time.perf_counter() - self.start


with Timer() as timer:
    pass
print(timer.elapsed)
```

You'll see an error like this:

```text
AttributeError: 'NoneType' object has no attribute 'elapsed'
```

`as timer` receives what `__enter__` returns, and here it returns nothing, so `timer` is `None`. Add `return self` to `__enter__`.

**Forgetting `@contextmanager`.**

```python
def announce(name):
    print(f"open {name}")
    yield
    print(f"close {name}")


with announce("trip"):
    print("inside")
```

You'll see an error like this (the end of the message depends on your Python version):

```text
TypeError: 'generator' object does not support the context manager protocol
```

Without the decorator, `announce("trip")` is only a generator, which has no `__enter__` and `__exit__`.

**Using the resource after the block.**

```python
with open("notes.txt", "w", encoding="utf-8") as file:
    file.write("Lisbon\n")

file.write("Porto\n")
```

You'll see an error like this:

```text
ValueError: I/O operation on closed file.
```

The clean-up already ran when the block ended, so the file is closed. Do all the work with the file inside the block.

## ❓ Quiz

```quiz
- question: "Which `with` line gives the value that `__enter__` returns to the name `item`?"
  options: ["`with manager as item:`", "`with item = manager:`", "`with manager(item):`", "`with item in manager:`"]
  answer: 0
  explanation: "The name after `as` receives the return value of `__enter__`."
- question: "A block inside `with` raises an error. When does `__exit__` run?"
  options: ["Never, because the block failed", "After the error, and it receives the exception details", "Only if the error was a `ValueError`", "Before the block starts"]
  answer: 1
  explanation: "`__exit__` always runs when the block ends, and it gets the exception class, the exception object and the traceback."
- question: "What happens if `__exit__` returns `True` after the block raised an error?"
  options: ["The error is raised again", "The program stops at once", "The exception is swallowed and the program continues after the block", "Python prints a warning"]
  answer: 2
  explanation: "Returning `True` tells Python that the exception was handled, so it is hidden. This is rarely a good idea."
- question: "Why must the `yield` of a `@contextmanager` function stand in `try` / `finally`?"
  options: ["`yield` is not allowed outside `try`", "`finally` makes the function lazy", "Otherwise `as` receives `None`", "An error in the block is raised at the `yield`, so without `finally` the clean-up is skipped"]
  answer: 3
  explanation: "The exception from the block is raised inside the generator at the `yield`. A `finally` block makes the clean-up run anyway."
- question: "In `with announce(\"a\"), announce(\"b\"):`, which clean-up runs first?"
  options: ["The one for `\"a\"`", "The one for `\"b\"`", "Both at the same time", "It depends on the names"]
  answer: 1
  explanation: "Managers are left in the opposite order from how they were entered, so the last one opened is closed first."
```
