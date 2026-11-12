---
title: Type hints & dataclasses
summary: Describe the types in your code with hints, and write data classes with almost no boilerplate.
---

## 🎯 Goal

Python is dynamically typed, so it doesn't force you to say what type a variable has. But code is much easier to read, and editors can find bugs for you, when the types are written down. In this lesson you add **type hints** to your code, and you meet `@dataclass`, which removes most of the repetitive code from classes like the ones in lesson 1.14.

After this lesson you will be able to:

- annotate variables, parameters and return values;
- write hints for lists, dicts and optional values;
- explain that hints are not checked when the program runs;
- create classes with `@dataclass`, including defaults and `frozen=True`.

## 📖 Explanation

### Type hints

A **type hint** (or annotation) says which type a value should have. You write it after a colon. For a function result, use `->`:

```python
def total_cost(days: int, price_per_day: float) -> float:
    return days * price_per_day

city: str = "Lisbon"
count: int = 3
print(city, count)             # Lisbon 3
print(total_cost(3, 89.5))     # 268.5
```

Read the signature as: "`total_cost` takes an `int` called `days` and a `float` called `price_per_day`, and returns a `float`". A function that returns nothing is written `-> None`.

From now on, this course uses hints in function signatures.

### Hints for collections and optional values

For collections, put the type of the items in square brackets:

```python
stops: list[str] = ["Lisbon", "Porto"]
ratings: dict[str, int] = {"Lisbon": 5, "Porto": 4}
point: tuple[float, float] = (41.15, -8.61)
unique: set[str] = {"a", "b"}
print(stops, ratings, point, unique)
```

Sometimes a value can be a type or `None`. Write it with `|`, which reads "or":

```python
def find_city(name: str, cities: list[str]) -> str | None:
    for city in cities:
        if city.lower() == name.lower():
            return city
    return None

print(find_city("porto", ["Lisbon", "Porto"]))  # Porto
print(find_city("rome", ["Lisbon", "Porto"]))   # None
```

`str | None` says: "this function returns a string, or `None` when nothing is found". It is the honest description of the function.

### Hints are not enforced

This is the most important thing to understand: **Python ignores type hints when the program runs.** They are documentation for people and tools.

```python
def double(n: int) -> int:
    return n * 2

print(double("ab"))  # abab
```

The code runs without an error, although `"ab"` is not an `int`. Hints don't stop you from passing the wrong type.

### Hints in VS Code

The real benefit comes from tools. VS Code (with the Python extension from lesson 1.01) uses hints to show the parameter types when you hover over a function, to suggest the right methods when you type a dot, and to underline mistakes. For stricter checks, a separate tool called a **type checker** (such as mypy or Pyright) reads your hints and reports mismatches **before** you run the code. Many teams run one in their automated checks. You don't have to install one now.

:::tip
Start by adding hints to function parameters and return values. That is where they help the most.
:::

### Dataclasses

Look at the `Trip` class from lesson 1.14. Most of it is boilerplate: an `__init__` that copies each argument into an attribute, and a `__repr__` that lists them again. A **dataclass** generates these methods for you.

```python
from dataclasses import dataclass

@dataclass
class Trip:
    city: str
    days: int
    price_per_day: float

    def total_cost(self) -> float:
        return self.days * self.price_per_day

trip = Trip("Lisbon", 3, 90.0)
print(trip)                 # Trip(city='Lisbon', days=3, price_per_day=90.0)
print(trip.total_cost())    # 270.0
print(trip == Trip("Lisbon", 3, 90.0))  # True
```

The `@dataclass` line above the class is a **decorator**. For now, read it as "add the standard methods to this class" (you will learn how decorators work in lesson 1.16). You list the **fields** with their type hints, and Python writes `__init__`, `__repr__` and `==` for you. You can still add your own methods, like `total_cost`.

Here the hints are required. They define the field names, but still aren't enforced.

### Defaults and field(default_factory=...)

Fields can have default values. Fields with defaults must come after fields without:

```python
from dataclasses import dataclass

@dataclass
class Trip:
    city: str
    days: int = 1
    visited: bool = False

print(Trip("Faro"))  # Trip(city='Faro', days=1, visited=False)
```

For a mutable default, such as a list, a plain default is not allowed (remember the trap from lesson 1.09). Use `field(default_factory=list)`, which creates a new list for every object:

```python
from dataclasses import dataclass, field

@dataclass
class Trip:
    city: str
    notes: list[str] = field(default_factory=list)

a = Trip("Faro")
b = Trip("Porto")
a.notes.append("Great fish")
print(a.notes)  # ['Great fish']
print(b.notes)  # []
```

### Frozen dataclasses

Add `frozen=True` to make objects **immutable**: after creation, you can't change their fields. This is useful for values that should stay constant, such as a coordinate.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Point:
    lat: float
    lon: float

p = Point(41.15, -8.61)
print(p)         # Point(lat=41.15, lon=-8.61)
p.lat = 0.0
```

You'll see an error like this:

```text
dataclasses.FrozenInstanceError: cannot assign to field 'lat'
```

## 🛠 Try it

1. Write `def greet(name: str, times: int = 1) -> str` that returns `"Hi, <name>! "` repeated `times` times, with the trailing space removed. Print `greet("Ada", 2)`. Expected output: `Hi, Ada! Hi, Ada!`.
2. Write `first_or_none(items: list[int]) -> int | None` that returns the first item, or `None` for an empty list. Print the result for `[]`. Expected output: `None`.
3. Create a dataclass `Book` with `title: str`, `pages: int` and `tags: list[str]` (default: a new empty list). Print `Book("Dune", 412)`. Expected output: `Book(title='Dune', pages=412, tags=[])`.
4. Create a frozen dataclass `Money` with `amount: int` and `currency: str`. Create `Money(5, "EUR")`, try to change `amount` inside `try` / `except`, and print `Can't change` when it fails. (Import `FrozenInstanceError` from `dataclasses` to catch it.)

:::solution
```python
# 1.
def greet(name: str, times: int = 1) -> str:
    return (f"Hi, {name}! " * times).strip()

print(greet("Ada", 2))  # Hi, Ada! Hi, Ada!

# 2.
def first_or_none(items: list[int]) -> int | None:
    if items:
        return items[0]
    return None

print(first_or_none([]))  # None

# 3.
from dataclasses import dataclass, field

@dataclass
class Book:
    title: str
    pages: int
    tags: list[str] = field(default_factory=list)

print(Book("Dune", 412))  # Book(title='Dune', pages=412, tags=[])

# 4.
from dataclasses import FrozenInstanceError

@dataclass(frozen=True)
class Money:
    amount: int
    currency: str

price = Money(5, "EUR")
try:
    price.amount = 10
except FrozenInstanceError:
    print("Can't change")
```
:::

## ⚠️ Common mistakes

- **Thinking hints are checked at runtime.** `double("ab")` runs fine even with `n: int`. Use an editor or a type checker to catch the mismatch.
- **Using a mutable default in a dataclass.** `tags: list[str] = []` fails with `ValueError: mutable default <class 'list'> for field tags is not allowed: use default_factory`. Use `field(default_factory=list)`.
- **A field without a default after one with a default.** You'll see an error like this:

  ```text
  TypeError: non-default argument 'pages' follows default argument 'title'
  ```

  Put fields without defaults first.
- **Forgetting the decorator.** A class with annotations but without `@dataclass` has no generated `__init__`, so `Trip("Faro")` fails with `TypeError: Trip() takes no arguments`.
- **Forgetting that `|` is "or" for types.** `str | None` means "a string or `None`". It does not mean the value can be missing: you still have to pass something.

## ❓ Quiz

```quiz
- question: "What happens when you run `def f(n: int) -> int: return n * 2` and then `print(f(\"ab\"))`?"
  options: ["A `TypeError` because `\"ab\"` is not an `int`", "It prints `abab`, because hints are not enforced at runtime", "It prints `None`"]
  answer: 1
  explanation: "Python ignores type hints when it runs your code. Only tools like editors and type checkers use them."
- question: "What does the return hint `-> str | None` mean?"
  options: ["The function returns either a string or `None`", "The function returns both a string and `None`", "The function never returns"]
  answer: 0
  explanation: "`|` means \"or\". The caller must be ready for both a string and `None`."
- question: What does `@dataclass` generate for a class?
  options: ["Only a `__str__` method", "A database table", "`__init__`, `__repr__` and `==` based on the fields"]
  answer: 2
  explanation: "The decorator writes the repetitive methods using the annotated fields."
- question: How do you give a dataclass field a default empty list?
  options: ["`tags: list[str] = []`", "`tags: list[str] = field(default_factory=list)`", "`tags: list[str] = None`"]
  answer: 1
  explanation: "A mutable default would be shared. `default_factory` creates a new list for each object."
- question: What does `@dataclass(frozen=True)` do?
  options: ["Objects can't be changed after creation", "Objects can't be printed", "The class can't be inherited"]
  answer: 0
  explanation: "A frozen dataclass is immutable: assigning to a field raises `FrozenInstanceError`."
```

## 🧾 Recap

- Write hints with `name: type` and `-> type`. Use `list[str]`, `dict[str, int]` and `str | None`.
- Hints are **not enforced** at runtime. They help readers, editors like VS Code, and type checkers.
- `@dataclass` generates `__init__`, `__repr__` and `==` from annotated fields.
- Use defaults for optional fields and `field(default_factory=list)` for mutable defaults.
- `@dataclass(frozen=True)` makes objects immutable.
