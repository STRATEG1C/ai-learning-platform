---
title: Iterators, generators, decorators, context managers
summary: Understand how for loops work, produce values lazily with yield, and wrap functions and blocks of code.
---

## 🎯 Goal

This lesson explains four tools that make Python code powerful and elegant. They look advanced, but each one builds on something you already know: loops, functions and the `with` statement.

After this lesson you will be able to:

- explain what an iterator is and how `for` uses it;
- write generator functions with `yield` and generator expressions;
- write a decorator that adds behaviour to a function;
- write a simple context manager with `contextlib`.

## 📖 Explanation

### Iterables and iterators

Many things work in a `for` loop: lists, strings, dicts, ranges, files. They are **iterables**: objects you can go through one item at a time. Behind the scenes, `for` asks the iterable for an **iterator**, an object that remembers where it is, and keeps asking it for the next item.

You can do this by hand with `iter()` and `next()`:

```python
stops = ["Lisbon", "Porto"]
it = iter(stops)

print(next(it))  # Lisbon
print(next(it))  # Porto
print(next(it))
```

You'll see an error like this:

```text
StopIteration
```

When there are no more items, the iterator raises `StopIteration`. A `for` loop catches it and quietly ends. An iterator can be used only once: after it is exhausted, it stays empty.

### Generator functions

Normally a function runs, returns one value, and ends. A **generator function** uses `yield` instead of `return`. It produces a value, **pauses**, and continues from the same place when the next value is requested.

```python
def countdown(n):
    while n > 0:
        yield n
        n -= 1

for number in countdown(3):
    print(number)
```

Output:

```text
3
2
1
```

Calling `countdown(3)` doesn't run the body. It returns a **generator**, which is a kind of iterator. Each time the loop asks for a value, the function runs until the next `yield`.

You can also step through it manually:

```python
def countdown(n):
    while n > 0:
        yield n
        n -= 1

gen = countdown(2)
print(next(gen))  # 2
print(next(gen))  # 1
print(list(countdown(4)))  # [4, 3, 2, 1]
```

### Why generators save memory

A list holds all its items in memory at once. A generator produces one value at a time, so it can work with huge or even endless sequences:

```python
def numbers():
    n = 1
    while True:
        yield n
        n += 1

for n in numbers():
    if n > 3:
        break
    print(n)
```

Output:

```text
1
2
3
```

This generator never ends, but it uses almost no memory, because each number exists only until the next one is created. Generators are ideal for reading large files line by line, or processing data streams.

### Generator expressions

A **generator expression** looks like a list comprehension (lesson 1.10), but with round brackets. It creates values on demand instead of building a list:

```python
squares = (n * n for n in range(1, 6))
print(next(squares))   # 1
print(sum(squares))    # 54
```

Here `sum` takes the remaining four values (4 + 9 + 16 + 25). When you pass a generator expression as the only argument, you can drop the extra brackets: `sum(n * n for n in range(1, 6))`.

### Decorators

In Python, functions are values. You can store them in variables and pass them to other functions:

```python
def shout(text):
    return text.upper()

action = shout
print(action("hello"))  # HELLO
```

A **decorator** is a function that takes a function and returns a new function with extra behaviour. Here is one that measures how long a function takes:

```python
import time
from functools import wraps

def timed(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        elapsed = time.perf_counter() - start
        print(f"{func.__name__} took {elapsed:.1f} s")
        return result
    return wrapper

@timed
def slow_add(a, b):
    time.sleep(0.1)
    return a + b

print(slow_add(2, 3))
```

Output:

```text
slow_add took 0.1 s
5
```

The line `@timed` above `def slow_add` is a shortcut for `slow_add = timed(slow_add)`. The inner function `wrapper` accepts any arguments (`*args, **kwargs`, lesson 1.09), calls the original function, and adds the timing around it. It must also `return` the result.

`@wraps(func)` copies the original function's name and docstring to the wrapper. Without it, `slow_add.__name__` would be `"wrapper"`, which confuses debuggers and tools. Always add it.

:::tip
You have already seen `@dataclass` in lesson 2.04. Decorators are everywhere in web frameworks, for example to say "this function handles the URL `/trips`".
:::

### Context managers

In lesson 2.01 you used `with open(...)`. The `with` statement runs **set-up** code before its block, and **clean-up** code after it, even when an error happens. An object that supports this is a **context manager**.

You can write your own with a generator and the `contextlib.contextmanager` decorator. Code before `yield` is the set-up, and code after it is the clean-up:

```python
from contextlib import contextmanager

@contextmanager
def section(title):
    print(f"--- {title} ---")
    try:
        yield
    finally:
        print("--- end ---")

with section("Packing"):
    print("Passport")
    print("Tickets")
```

Output:

```text
--- Packing ---
Passport
Tickets
--- end ---
```

The `try` / `finally` makes sure the clean-up runs even if the block raises an exception. If your set-up produces something the block needs, `yield` it, and receive it with `as`: `with something() as value:`.

:::note
You can also write a context manager as a class with `__enter__` and `__exit__` methods. The generator style above is shorter, so it's the one to use first.
:::

## 🛠 Try it

1. Write a generator `evens(limit)` that yields the even numbers from 0 up to (not including) `limit`. Print `list(evens(10))`. Expected output: `[0, 2, 4, 6, 8]`.
2. Use a generator expression and `sum` to add up the squares of the numbers 1 to 4. Expected output: `30`.
3. Write a decorator `logged` that prints `Calling <function name>` before each call of the decorated function. Decorate `def hello(): print("hi")` and call it. Expected output: `Calling hello` then `hi`.
4. Write a context manager `announce(name)` that prints `Start <name>` before the block and `End <name>` after it. Use it with a block that prints `working`. Expected output: `Start job`, `working`, `End job`.

:::solution
```python
# 1.
def evens(limit):
    for n in range(0, limit, 2):
        yield n

print(list(evens(10)))  # [0, 2, 4, 6, 8]

# 2.
print(sum(n * n for n in range(1, 5)))  # 30

# 3.
from functools import wraps

def logged(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        print(f"Calling {func.__name__}")
        return func(*args, **kwargs)
    return wrapper

@logged
def hello():
    print("hi")

hello()

# 4.
from contextlib import contextmanager

@contextmanager
def announce(name):
    print(f"Start {name}")
    try:
        yield
    finally:
        print(f"End {name}")

with announce("job"):
    print("working")
```
:::

## ⚠️ Common mistakes

- **Reusing an exhausted generator.** After one pass, `list(gen)` gives `[]` the second time. Create a new generator when you need the values again.
- **Using `return` instead of `yield`.** `return n` ends the function after the first value. Use `yield n` to produce a sequence.
- **Forgetting to return the result in a decorator.** If `wrapper` calls `func(...)` but doesn't `return` it, the decorated function always gives `None`.
- **Forgetting `@wraps`.** The decorated function loses its name and docstring: `slow_add.__name__` becomes `wrapper`.
- **Calling the decorator wrongly.** `@timed()` (with parentheses) fails with `TypeError: timed() missing 1 required positional argument: 'func'`. Write `@timed`.

## ❓ Quiz

```quiz
- question: What does a `for` loop do when an iterator raises `StopIteration`?
  options: ["The loop ends quietly", "The program crashes", "The loop starts again"]
  answer: 0
  explanation: "`StopIteration` is the signal that there are no more items. `for` catches it and finishes."
- question: What is the main difference between `return` and `yield` in a function?
  options: ["`yield` ends the function immediately", "`yield` produces a value and pauses, so the function can continue later", "They are the same, `yield` is just older"]
  answer: 1
  explanation: "A generator function pauses at each `yield` and resumes from there on the next request."
- question: "What is the type of `(n * n for n in range(3))`?"
  options: ["A tuple", "A list", "A generator"]
  answer: 2
  explanation: "Round brackets around a comprehension make a generator expression, not a tuple."
- question: Why use `@wraps(func)` inside a decorator?
  options: ["To make the function run faster", "To keep the original function's name and docstring", "To allow `*args` and `**kwargs`"]
  answer: 1
  explanation: "`wraps` copies the metadata of the original function onto the wrapper."
- question: "In a `@contextmanager` function, where does the clean-up code go?"
  options: ["After the `yield`, usually in a `finally` block", "Before the `yield`", "In a separate function"]
  answer: 0
  explanation: "Code before `yield` is the set-up. Code after it runs when the `with` block ends."
```

## 🧾 Recap

- An **iterable** can be looped over. An **iterator** gives the next item with `next()` and raises `StopIteration` at the end.
- A **generator function** uses `yield` to produce values one at a time, so it saves memory.
- A **generator expression** `(x for x in items)` is a lazy version of a list comprehension.
- A **decorator** takes a function and returns a new one. Use `@wraps` and return the result of the original call.
- A **context manager** wraps a block with set-up and clean-up. `@contextmanager` with `yield` is the simple way to write one.
