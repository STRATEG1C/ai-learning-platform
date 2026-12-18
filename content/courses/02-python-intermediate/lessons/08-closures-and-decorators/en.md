---
title: Closures & decorators
summary: Treat functions as values, write functions that remember data (closures), and wrap functions with decorators to add timing, logging and checks.
---

## 🎯 Goal

You have used `@property`, `@classmethod` and `@dataclass` without knowing how they work. They are **decorators**: functions that change other functions or classes. In this lesson you build them yourself, and you learn the idea they stand on: in Python, a function is a value.

In this lesson you will learn:

- store functions in variables, lists and dictionaries, and pass and return them
- write closures, and change their data with `nonlocal`
- write a decorator, with and without `@`, and keep it correct with `functools.wraps`
- write a decorator that takes arguments, and stack several decorators
- explain how `@property`, `@classmethod`, `@staticmethod` and `@dataclass` work

## 📖 Explanation

### Functions are objects

A `def` statement creates a function **object** and gives it a name. Like every other object, it can be assigned, stored and passed around. Writing the name without brackets uses the function itself. Writing brackets calls it:

```python
def shout(text):
    return text.upper() + "!"


yell = shout
print(yell("hello"))  # HELLO!

actions = {"loud": shout, "plain": str}
print(actions["loud"]("hello"))  # HELLO!
print(actions["plain"]("hello"))  # hello
```

`yell` is a second name for the same function. The dictionary stores two functions, and `actions["loud"]("hello")` takes one out and calls it.

You already **pass** functions to other functions: `sorted(trips, key=len)` (lesson 1.18) gets the function `len` and calls it for each item. You can write such a function yourself:

```python
def shout(text):
    return text.upper() + "!"


def apply_all(func, values):
    return [func(value) for value in values]


print(apply_all(shout, ["a", "b"]))  # ['A!', 'B!']
```

### Inner functions, and returning functions

A function can be defined **inside** another function. It exists only while the outer one runs, unless the outer function returns it:

```python
def make_greeter(greeting):
    def greet(name):
        return f"{greeting}, {name}!"

    return greet


say_hello = make_greeter("Hello")
say_hi = make_greeter("Hi")
print(say_hello("Ana"))  # Hello, Ana!
print(say_hi("Ana"))  # Hi, Ana!
```

`make_greeter("Hello")` returns the inner function `greet`. Look at what is strange here: when `say_hello("Ana")` runs, `make_greeter` has long finished, and yet `greet` still knows that `greeting` is `"Hello"`.

### Closures

A **closure** is an inner function that remembers the variables of the outer function, even after the outer function has finished. In the example above, `greet` is a closure, and each call of `make_greeter` creates a separate one with its own `greeting`.

A useful example is a price calculator with a tax rate that you set once:

```python
def make_price_calculator(tax_rate):
    def calculate(price):
        return round(price * (1 + tax_rate), 2)

    return calculate


with_vat = make_price_calculator(0.2)
print(with_vat(100))  # 120.0
print(with_vat(19.99))  # 23.99
```

A closure is a light alternative to a class with one method: the data (`tax_rate`) and the behaviour (`calculate`) go together.

An inner function can **read** the outer variables freely. To **assign** a new value to one, you must say `nonlocal` (lesson 1.18 explained `global`, and this is the same idea for an outer function). Without it, Python would create a new local variable instead:

```python
def make_counter():
    count = 0

    def increment():
        nonlocal count
        count += 1
        return count

    return increment


visits = make_counter()
print(visits())  # 1
print(visits())  # 2
print(visits())  # 3

other = make_counter()
print(other())  # 1
```

Each counter has its own `count`, so `other` starts again at 1.

### Writing a decorator by hand

A **decorator** is a function that takes a function and returns a new function, which usually calls the original and adds something around it. Here is a decorator that measures time (lesson 1.23):

```python
import time


def timer(func):
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        elapsed = time.perf_counter() - start
        print(f"{func.__name__} took {elapsed:.2f} seconds")
        return result

    return wrapper


def plan_trip(city, nights=1):
    time.sleep(0.2)
    return f"{nights} nights in {city}"


timed = timer(plan_trip)
print(timed("Lisbon", nights=4))
```

For example, this prints (the time is different on every run):

```text
plan_trip took 0.21 seconds
4 nights in Lisbon
```

`timer(plan_trip)` returns `wrapper`, a new function, which we call `timed`. When you call `timed(...)`, the wrapper does its work:

1. It reads the clock.
2. It calls the original function with `func(*args, **kwargs)`. The `*args` and `**kwargs` (lesson 1.18) accept **any** arguments and pass them on, so the decorator works for every function.
3. It prints the time.
4. It **returns the result** of the original function. If you forget this, the decorated function would always give `None`.

### The @ syntax

Usually you want the new function to replace the old name. You could write `plan_trip = timer(plan_trip)` after the function. The `@` line is a shorter way to write exactly this:

```python
import time


def timer(func):
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        elapsed = time.perf_counter() - start
        print(f"{func.__name__} took {elapsed:.2f} seconds")
        return result

    return wrapper


@timer
def plan_trip(city, nights=1):
    time.sleep(0.2)
    return f"{nights} nights in {city}"


print(plan_trip("Lisbon", nights=4))
```

For example, this prints:

```text
plan_trip took 0.21 seconds
4 nights in Lisbon
```

Both forms give the same result, and the output is the same as before: `plan_trip` is now the wrapper. Every call `plan_trip("Lisbon", 4)` goes through the timer.

### functools.wraps

A decorator has a side effect: the name `plan_trip` now points to `wrapper`, so the function loses its identity:

```python
def plan_trip(city, nights=1):
    """Plan a trip and return a text."""
    return f"{nights} nights in {city}"


def timer(func):
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs)

    return wrapper


plan_trip = timer(plan_trip)
print(plan_trip.__name__)  # wrapper
print(plan_trip.__doc__)  # None
```

The name and the docstring (lesson 1.18) are those of `wrapper`. The same is true for `help(plan_trip)`, which describes `wrapper(*args, **kwargs)`, and error messages and debugging tools name the wrong function. The fix is the decorator `functools.wraps`, which copies the name and the docstring from the original onto the wrapper:

```python
from functools import wraps


def timer(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs)

    return wrapper


@timer
def plan_trip(city, nights=1):
    """Plan a trip and return a text."""
    return f"{nights} nights in {city}"


print(plan_trip.__name__)  # plan_trip
print(plan_trip.__doc__)  # Plan a trip and return a text.
```

Write `@wraps(func)` on the wrapper in **every** decorator you make.

### Decorators with arguments

Sometimes the decorator needs a setting, such as `@retry(times=3)`: try again up to three times when the function raises a `ConnectionError` (a built-in exception for network problems). Now there are three levels of functions, one inside the other:

```python
from functools import wraps


def retry(times):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except ConnectionError as error:
                    print(f"Attempt {attempt} failed: {error}")
                    if attempt == times:
                        raise

        return wrapper

    return decorator


calls = {"count": 0}


@retry(times=3)
def load_prices():
    calls["count"] += 1
    if calls["count"] < 3:
        raise ConnectionError("no network")
    return [10, 20]


print(load_prices())
```

Output:

```text
Attempt 1 failed: no network
Attempt 2 failed: no network
[10, 20]
```

Read the three levels from the outside:

1. `retry(times)` receives the **setting** and returns `decorator`.
2. `decorator(func)` receives the **function** and returns `wrapper`.
3. `wrapper(*args, **kwargs)` runs on **every call**, and does the work.

So `@retry(times=3)` first calls `retry(times=3)`, and then applies the result as an ordinary decorator. The two inner levels are closures: they remember `times` and `func`. The bare `raise` re-raises the last error, so the caller still sees it when all attempts have failed.

### Useful decorators, and stacking them

A decorator is the right place for code that many functions need, so you don't copy it into each of them: timing, logging, checking arguments. Here are two more:

```python
from functools import wraps


def log_calls(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        print(f"calling {func.__name__}{args}")
        return func(*args, **kwargs)

    return wrapper


def positive_args(func):
    @wraps(func)
    def wrapper(*args):
        for value in args:
            if value <= 0:
                raise ValueError(f"{func.__name__}: use positive numbers")
        return func(*args)

    return wrapper


@log_calls
@positive_args
def total_cost(nights, price):
    return nights * price


print(total_cost(3, 70))
try:
    total_cost(0, 70)
except ValueError as error:
    print(error)
```

Output:

```text
calling total_cost(3, 70)
210
calling total_cost(0, 70)
total_cost: use positive numbers
```

You can put several decorators on one function. They are applied **from the bottom up**: the line above means `total_cost = log_calls(positive_args(total_cost))`. So the top decorator is the **outermost** wrapper, and it runs first when you call the function. Here `log_calls` prints before `positive_args` checks the numbers, which is why `calling total_cost(0, 70)` appears even for the bad call. If you swap the two lines, a bad call would be rejected before it is logged.

### The decorators you already know

Now you can see what the decorators from earlier lessons do. `@property` is only a short way to write a call:

```python
class Trip:
    def __init__(self, nights):
        self.nights = nights

    def label(self):
        return f"{self.nights} nights"

    label = property(label)  # the same as putting @property above def


print(Trip(3).label)  # 3 nights
```

`property` is a function (a class, in fact) that takes the method and returns a special object, so `trip.label` runs the method without brackets. In the same way, `@classmethod` and `@staticmethod` take a function and return a version that doesn't receive `self` in the usual way (lesson 2.03). `@dataclass` (lesson 2.05) takes a **class** and returns the same class with `__init__`, `__repr__` and `__eq__` added. A decorator can take any object, not only functions.

:::tip
The module `functools` has more decorators you will meet later. For example, `functools.cache` remembers results of a function, and lesson 2.12 shows it.
:::

## 🛠 Try it

1. Write two functions, `double(x)` and `square(x)`, and store them in a dictionary `operations` with the keys `"double"` and `"square"`. Loop over the dictionary and print the key and the result for the number 5. Expected output: `double 10` and `square 25` (on two lines)
2. Write `make_multiplier(factor)`, which returns a function that multiplies its argument by `factor`. Create `triple = make_multiplier(3)` and print `triple(5)` and `triple(10)`. Expected output: `15` and `30`
3. Write `make_counter()` with an inner function that uses `nonlocal` and returns the new count. Call a counter three times and print each result. Expected output: `1`, `2` and `3`
4. Write a decorator `shout` that makes the **returned text** upper case. Use `@wraps`. Decorate `greet(name)`, which returns `f"hello {name}"`. Print `greet("Ana")` and `greet.__name__`. Expected output: `HELLO ANA` and `greet`
5. Write a decorator with an argument, `repeat(times)`, that calls the decorated function `times` times. Decorate `say_hi()`, which prints `hi`, with `@repeat(3)`, and call it once. Expected output: `hi` three times, one per line

:::solution
```python
from functools import wraps


# 1.
def double(x):
    return x * 2


def square(x):
    return x * x


operations = {"double": double, "square": square}
for name, func in operations.items():
    print(name, func(5))


# 2.
def make_multiplier(factor):
    def multiply(number):
        return number * factor

    return multiply


triple = make_multiplier(3)
print(triple(5))
print(triple(10))


# 3.
def make_counter():
    count = 0

    def increment():
        nonlocal count
        count += 1
        return count

    return increment


counter = make_counter()
print(counter())
print(counter())
print(counter())


# 4.
def shout(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs).upper()

    return wrapper


@shout
def greet(name):
    return f"hello {name}"


print(greet("Ana"))
print(greet.__name__)


# 5.
def repeat(times):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            for _ in range(times):
                func(*args, **kwargs)

        return wrapper

    return decorator


@repeat(3)
def say_hi():
    print("hi")


say_hi()
```
:::

## 🧾 Recap

- A function is an object: you can assign it, store it in lists and dictionaries, pass it to functions and return it. `func` is the function, `func()` is a call.
- A closure is an inner function that remembers the variables of the outer function. Use `nonlocal` to assign to them.
- A decorator takes a function and returns a new one. `@timer` above a `def` means `plan_trip = timer(plan_trip)`.
- The wrapper takes `*args, **kwargs`, calls the original and returns its result. Add `@wraps(func)` to keep the name and docstring.
- A decorator with arguments has three levels: `retry(times)` returns `decorator(func)`, which returns `wrapper(...)`.
- Stacked decorators apply from the bottom up, and the top one runs first. `@property`, `@classmethod`, `@staticmethod` and `@dataclass` are decorators too.

## ⚠️ Common mistakes

**Forgetting to return the result in the wrapper.**

```python
def log_calls(func):
    def wrapper(*args, **kwargs):
        print("calling")
        func(*args, **kwargs)

    return wrapper


@log_calls
def add(a, b):
    return a + b


print(add(2, 3))
```

Output:

```text
calling
None
```

The wrapper calls `add` but throws the answer away, so the caller gets `None`. Write `return func(*args, **kwargs)`.

**Assigning to an outer variable without `nonlocal`.**

```python
def make_counter():
    count = 0

    def increment():
        count += 1
        return count

    return increment


make_counter()()
```

You'll see an error like this:

```text
UnboundLocalError: cannot access local variable 'count' where it is not associated with a value
```

`count += 1` assigns to `count`, so Python treats it as a local variable of `increment`, which has no value yet. Add `nonlocal count` as the first line of `increment`.

**Using a decorator with arguments without brackets.** Here `retry` is a short version of the decorator from the section above.

```python
def retry(times):  # shortened: only the three levels matter here
    def decorator(func):
        return func

    return decorator


@retry
def load_prices():
    return [10, 20]


load_prices()
```

You'll see an error like this:

```text
TypeError: retry.<locals>.decorator() missing 1 required positional argument: 'func'
```

`@retry` passes the function as `times`, and `retry` returns `decorator`, which is then called without a function. Write the brackets, `@retry(times=3)`, even if the argument has a default. (The text `retry.<locals>.decorator` in the message is Python's way to show that `decorator` is defined inside `retry`.)

## ❓ Quiz

```quiz
- question: "What is the difference between `shout` and `shout(\"a\")`?"
  options: ["There is none", "`shout` is the function object, and `shout(\"a\")` calls it and gives its result", "`shout` is a string, and `shout(\"a\")` is a function", "`shout` calls the function, and `shout(\"a\")` stores it"]
  answer: 1
  explanation: "A name without brackets is the function itself, which you can pass or store. Brackets call it."
- question: "In `visits = make_counter()`, why does `visits()` remember the count between calls?"
  options: ["The inner function is a closure over the variable `count`", "Python keeps all local variables forever", "`count` is a global variable", "`visits` is a class instance"]
  answer: 0
  explanation: "The inner function keeps a reference to the outer variable `count`, even after `make_counter` has finished."
- question: "What does `@timer` above `def plan_trip(): ...` do?"
  options: ["It runs `plan_trip` immediately, once", "It does `timer = plan_trip(timer)`", "It does `plan_trip = timer(plan_trip)`", "It copies `plan_trip` into `timer`"]
  answer: 2
  explanation: "The `@` line is a shorter way to replace the function with the result of calling the decorator on it."
- question: "What goes wrong if a decorator's wrapper has no `@wraps(func)`?"
  options: ["The decorated function can't be called", "The return value is lost", "Python raises a `TypeError` at once", "The function's `__name__` and docstring become those of `wrapper`"]
  answer: 3
  explanation: "The name now points to `wrapper`, so it shows its own name and docstring. `wraps` copies the originals."
- question: "A function has `@log_calls` above `@positive_args`. Which runs first when you call it?"
  options: ["`positive_args`, because it is closer to the function", "`log_calls`, because it is the outermost wrapper", "Both at the same time", "The order is random"]
  answer: 1
  explanation: "The decorators apply from the bottom up, so `log_calls` wraps the wrapper of `positive_args` and runs first."
```
