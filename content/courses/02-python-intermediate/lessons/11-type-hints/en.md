---
title: Type hints
summary: Describe the types of parameters, return values and variables, and use mypy to find type bugs before the program runs.
---

## 🎯 Goal

In a small script you remember what each function expects. In a bigger program you don't, and a wrong value (a text where a number was needed) may travel far before it causes an error. Type hints write the expected types into the code, so your editor and a checking tool can find such bugs early.

In this lesson you will learn:

- annotate parameters, return values and variables
- describe collections, optional values and unions
- type iterators, functions, generic functions and duck typing
- name types with the `type` statement
- check a file with `mypy` and read its messages

## 📖 Explanation

### Why type hints?

A **type hint** (also called a type annotation) says which type a value should have. It does three things:

- It documents the code. `def total(nights: int) -> float` tells the reader more than `def total(nights)`.
- Your editor uses it to give better auto-completion and to underline mistakes.
- A **type checker** (a separate program, such as `mypy`) reads the hints and finds bugs **before** the program runs.

The important point: **Python does not check type hints when the code runs.** They are not rules for the interpreter. Look at this function:

```python
def double(number: int) -> int:
    return number * 2


print(double(4))  # 8
print(double("ab"))  # abab
```

The hint says `int`, but Python happily accepts the text `"ab"` and repeats it. No error appears. Only a type checker would warn you about the second call. That is why you run one (see the last subsections).

### Annotating parameters, return values and variables

A parameter gets a colon and a type: `nights: int`. The return type goes after `->`. A function that returns nothing is marked `-> None`:

```python
def total_cost(nights: int, price: float) -> float:
    return nights * price


def show(city: str, cost: float) -> None:
    print(f"{city}: {cost:.2f}")


show("Lisbon", total_cost(3, 80.0))  # Lisbon: 240.00
```

Variables can have a hint too: `name: type = value`. You need it only when the type is not clear from the value, for example an empty list:

```python
city = "Lisbon"  # the checker knows this is a str
visited: list[str] = []  # an empty list: say what it will hold
visited.append(city)
print(visited)  # ['Lisbon']
```

You have already seen this syntax in the fields of a dataclass (lesson 2.05): `city: str` is the same kind of annotation. A dataclass just uses it to create the fields.

### Collections, unions and optional values

Built-in collections take the type of their items in square brackets:

```python
prices: dict[str, float] = {"Lisbon": 80.0, "Porto": 65.5}
cities: list[str] = ["Lisbon", "Porto"]
visited: set[str] = {"Lisbon"}
stop: tuple[str, int] = ("Lisbon", 3)  # a city and the number of nights
```

`list[str]` is a list of texts, and `dict[str, float]` has text keys and decimal values. A tuple lists the type of **each position**: `tuple[str, int]` is exactly two items, a `str` and then an `int` (lesson 1.13).

The `|` sign means "or". It makes a **union**: a value of one type or another. `int | float` accepts both. (A `float` hint already accepts an `int`, so you rarely need that exact union.)

The most common union is `str | None`: a value that may be missing, like the result of a search. A checker forces you to deal with the missing case:

```python
def find_trip(trips: list[str], name: str) -> str | None:
    for trip in trips:
        if trip == name:
            return trip
    return None


city = find_trip(["Lisbon", "Porto"], "Rome")
if city is not None:  # without this check, city.upper() is a type error
    print(city.upper())
else:
    print("Not found")  # Not found
```

Inside the `if city is not None:` block, the checker knows that `city` is a `str`, and `.upper()` is safe. This is the type version of the `is None` check from lesson 1.08.

### Your own classes as types

Every class is also a type. Use its name in a hint, alone or inside a collection:

```python
from dataclasses import dataclass


@dataclass
class Trip:
    city: str
    nights: int


def longest(trips: list[Trip]) -> Trip:
    return max(trips, key=lambda trip: trip.nights)


trips = [Trip("Lisbon", 3), Trip("Rome", 5)]
print(longest(trips))  # Trip(city='Rome', nights=5)
```

`list[Trip]` is a list where every item is a `Trip`, and the function returns one `Trip`. A subclass (lesson 2.02) counts as its parent type, so a function that takes `Trip` also accepts any subclass of it.

### Iterators and functions as types

A generator function (lesson 2.07) returns an iterator, and the hint for it is `Iterator[int]`, written after `->`. The type comes from `collections.abc`:

```python
from collections.abc import Iterator


def countdown(start: int) -> Iterator[int]:
    while start > 0:
        yield start
        start -= 1


print(list(countdown(3)))  # [3, 2, 1]
```

A function can be passed as an argument (lesson 2.08). Its type is `Callable`, and it lists the parameter types in square brackets, then the return type: `Callable[[float], float]` means "a function that takes a `float` and returns a `float`":

```python
from collections.abc import Callable


def apply_rule(price: float, rule: Callable[[float], float]) -> float:
    return rule(price)


def with_tax(price: float) -> float:
    return price * 1.2


print(apply_rule(100.0, with_tax))  # 120.0
```

### Type aliases and generic functions

A **type alias** gives a type a new name. Use the `type` statement:

```python
type Money = float
type Prices = dict[str, Money]


def cheapest(prices: Prices) -> Money:
    return min(prices.values())


print(cheapest({"Lisbon": 80.0, "Porto": 65.5}))  # 65.5
```

`Money` is only another name for `float`: the checker treats them as the same. The alias makes the code easier to read, and you can change it in one place.

Sometimes a function works with **any** item type and returns the same type. A **generic** function uses a **type parameter** in square brackets after its name. By convention it is called `T`:

```python
def first[T](items: list[T]) -> T:
    return items[0]


print(first(["Lisbon", "Porto"]))  # Lisbon
print(first([3, 1, 2]))  # 3
```

`T` stands for "some type". For a list of texts, the checker sees that the result is a `str`, and for a list of numbers it is an `int`. The function is written once and stays fully typed. (Older code declares `T = TypeVar("T")` instead. You will meet it in older tutorials, but the new syntax is simpler.)

### Duck typing with Protocol

Lesson 2.02 explained duck typing: a function can work with any object that has the right methods, whatever its class. A `Protocol` writes this down as a type. It lists the methods an object must have, and any class that has them fits, with no inheritance:

```python
from typing import Protocol


class HasTotal(Protocol):
    def total(self) -> float: ...


class Trip:
    def __init__(self, nights: int, price: float) -> None:
        self.nights = nights
        self.price = price

    def total(self) -> float:
        return self.nights * self.price


class Meal:
    def total(self) -> float:
        return 12.5


def print_total(item: HasTotal) -> None:
    print(f"{item.total():.2f}")


print_total(Trip(3, 80.0))  # 240.00
print_total(Meal())  # 12.50
```

`Trip` and `Meal` don't mention `HasTotal`, but both have a `total()` method that returns a `float`, so both are accepted. The `...` is the body of a method that only describes the shape.

:::note
When a type is too hard to describe, `Any` turns the checking off for that value. It is an escape hatch: the checker accepts anything. Use it rarely, because it hides the bugs you wanted to find.
:::

### Checking types with mypy

`mypy` is a type checker. It is not part of Python, so install it with pip inside a virtual environment (lesson 1.02):

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install mypy
```

On Windows, activate with `.venv\Scripts\activate` instead.

Save this program as `report.py`. It contains two bugs, and it still runs without an error:

```python
# file: report.py
from dataclasses import dataclass

type Money = float


@dataclass
class Expense:
    category: str
    amount: Money


def find_expense(expenses: list[Expense], category: str) -> Expense | None:
    for expense in expenses:
        if expense.category == category:
            return expense
    return None


expenses = [Expense("food", "12.5"), Expense("stay", 80.0)]
food = find_expense(expenses, "food")
print(food.amount)
```

Run mypy on the file:

```bash
mypy report.py
```

Output:

```text
report.py:20: error: Argument 2 to "Expense" has incompatible type "str"; expected "float"  [arg-type]
report.py:22: error: Item "None" of "Expense | None" has no attribute "amount"  [union-attr]
Found 2 errors in 1 file (checked 1 source file)
```

Each message starts with the file and the line number, then says what is wrong, and ends with a code in square brackets. Line 20: the amount `"12.5"` is a text, but `amount` should be a number. Line 22: `find_expense` may return `None`, so `food.amount` is not safe.

Fix both lines: use the number `12.5`, and check for `None` before using `food`. Here is the whole fixed file:

```python
# file: report.py
from dataclasses import dataclass

type Money = float


@dataclass
class Expense:
    category: str
    amount: Money


def find_expense(expenses: list[Expense], category: str) -> Expense | None:
    for expense in expenses:
        if expense.category == category:
            return expense
    return None


expenses = [Expense("food", 12.5), Expense("stay", 80.0)]
food = find_expense(expenses, "food")
if food is not None:
    print(food.amount)  # 12.5
```

Run `mypy report.py` again:

```text
Success: no issues found in 1 source file
```

This message means that the checker found no type problems in the files it checked. It does not prove that the program is correct, only that the types agree with the hints. The messages in this lesson come from mypy 2.4; other versions may word them a little differently.

Add `--strict` (`mypy --strict report.py`) to also require hints on every function. The course examples from now on pass `--strict`, so every function has hints for its parameters and return value.

## 🛠 Try it

1. Write `average(numbers: list[float]) -> float` that returns the sum of the numbers divided by their count. Print `average([2.0, 3.0, 4.0])`. Expected output: `3.0`
2. Write `find_price(prices: dict[str, float], city: str) -> float | None` that returns the price of a city, or `None` if it is missing. For `{"Lisbon": 80.0}`, print the price of `"Lisbon"` and then of `"Rome"`, and if the result is `None` print `Not found` instead. Expected output: `80.0` and `Not found`
3. Define `type Money = float`. Write `apply_rule(price: Money, rule: Callable[[Money], Money]) -> Money` that calls `rule` with the price and returns the result. Print `apply_rule(50.0, lambda price: price / 2)`. Expected output: `25.0`
4. Write a protocol `Named` with a method `name(self) -> str`. Write two classes without inheritance, `City` and `Person`, whose `name()` returns `"Lisbon"` and `"Ana"`. Write `greet(item: Named) -> None` that prints `Hello, ` and the name, and call it with both. Expected output: `Hello, Lisbon` and `Hello, Ana`
5. Save this program as `check.py`:

   ```python
   # file: check.py
   def add_tax(price: float, rate: float) -> float:
       return price * (1 + rate)


   total: int = add_tax(100.0, 0.2)
   print(total)
   ```

   Run `mypy check.py`. Expected output: `check.py:6: error: Incompatible types in assignment (expression has type "float", variable has type "int")  [assignment]`, then `Found 1 error in 1 file (checked 1 source file)`. Fix the hint of `total`, and run mypy again. Expected output: `Success: no issues found in 1 source file`

:::solution
```python
from collections.abc import Callable
from typing import Protocol


# 1.
def average(numbers: list[float]) -> float:
    return sum(numbers) / len(numbers)


print(average([2.0, 3.0, 4.0]))


# 2.
def find_price(prices: dict[str, float], city: str) -> float | None:
    return prices.get(city)


for name in ["Lisbon", "Rome"]:
    price = find_price({"Lisbon": 80.0}, name)
    if price is None:
        print("Not found")
    else:
        print(price)


# 3.
type Money = float


def apply_rule(price: Money, rule: Callable[[Money], Money]) -> Money:
    return rule(price)


print(apply_rule(50.0, lambda price: price / 2))


# 4.
class Named(Protocol):
    def name(self) -> str: ...


class City:
    def name(self) -> str:
        return "Lisbon"


class Person:
    def name(self) -> str:
        return "Ana"


def greet(item: Named) -> None:
    print(f"Hello, {item.name()}")


greet(City())
greet(Person())


# 5.
# The fix: total is a float, not an int
def add_tax(price: float, rate: float) -> float:
    return price * (1 + rate)


total: float = add_tax(100.0, 0.2)
print(total)
```
:::

## 🧾 Recap

- Type hints describe the expected types: `nights: int`, `-> float`, `-> None`, and `visited: list[str] = []`. Python does not check them when the code runs.
- Collections: `list[str]`, `dict[str, float]`, `set[str]`, `tuple[str, int]`. `|` makes a union, and `str | None` marks a value that may be missing, so check `is not None` before using it.
- Your own classes are types: `Trip`, `list[Trip]`. `Iterator[int]` types a generator, and `Callable[[float], float]` types a function argument.
- `type Money = float` names a type. `def first[T](items: list[T]) -> T` works with any item type.
- A `Protocol` lists the methods an object needs, which types duck typing without inheritance. `Any` switches checking off for one value.
- `mypy file.py` reports each problem as `file:line: error: message  [code]`. `Success: no issues found` means the types agree with the hints.

## ⚠️ Common mistakes

**Leaving out the item type of a collection.**

```python
# file: tips.py
def count(prices: list) -> int:
    return len(prices)
```

With `mypy --strict`, you'll see an error like this:

```text
tips.py:2: error: Missing type arguments for generic type "list"  [type-arg]
```

A bare `list` doesn't say what is inside. Write `list[float]`.

**Forgetting a return in a function that returns `str | None`.**

```python
# file: tips.py
def find_trip(trips: list[str], name: str) -> str | None:
    for trip in trips:
        if trip == name:
            return trip
```

mypy reports:

```text
tips.py:2: error: Missing return statement  [return]
```

The function ends without returning when nothing matches. Python returns `None` then, but it is clearer (and the checker agrees) to write `return None` at the end.

**Using a list as the return type of a generator.**

```python
# file: tips.py
def countdown(start: int) -> list[int]:
    while start > 0:
        yield start
        start -= 1
```

mypy reports:

```text
tips.py:2: error: The return type of a generator function should be "Generator" or one of its supertypes  [misc]
```

A generator returns an iterator, not a list. Use `Iterator[int]`.

**Expecting Python to enforce the hints.** Hints do not stop a wrong call, so a program with type errors can still run, and give wrong results. Run `mypy` yourself, or let your editor run it, and fix the errors before you trust the code.

## ❓ Quiz

```quiz
- question: "A function has the hint `n: int`. What happens if you call it with `\"ab\"`?"
  options: ["Python raises a `TypeError` because of the hint", "The function runs, because Python ignores hints at run time", "Python converts `\"ab\"` to `0`", "The hint turns into a comment"]
  answer: 1
  explanation: "Hints are for editors and checkers like mypy. Python itself does not check them."
- question: "What does the type `str | None` mean?"
  options: ["A text that must not be empty", "A list of texts and `None` values", "Only a `str`, with `None` as a default", "Either a `str` or `None`"]
  answer: 3
  explanation: "The `|` sign makes a union. This type is common for a result that may be missing."
- question: "`find_trip` returns `str | None`. Which code is safe for a type checker?"
  options: ["Check `city is not None`, then use it", "Call `city.upper()` straight away", "Call `city.upper() or None`", "Call `city.upper` without brackets"]
  answer: 0
  explanation: "The check narrows the type to `str` inside the `if` block, so the method call is safe."
- question: "What does `Callable[[int, int], bool]` describe?"
  options: ["A list of two integers and a boolean", "A function with two `int` parameters that returns a `bool`", "A function with one parameter that returns a tuple", "A class with two integer attributes"]
  answer: 1
  explanation: "The inner list holds the parameter types, and the last item is the return type."
- question: "What is the purpose of `T` in the generic function `first[T]`?"
  options: ["It is a variable that stores the first item", "It limits the function to `list[str]`", "It stands for any type, and the result has the same type as the items", "It marks the function as a test"]
  answer: 2
  explanation: "`T` is a type parameter. For a list of numbers the result is a number, and for a list of texts it is a text."
```
