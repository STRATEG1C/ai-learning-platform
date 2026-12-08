---
title: Dataclasses & enums
summary: Write data classes with almost no code using @dataclass, validate and freeze them, and replace loose strings with named constants using Enum.
---

## 🎯 Goal

Many classes only hold data: an expense has a date, a category, an amount and a note. Writing `__init__`, `__repr__` and `__eq__` for each of them is the same work again and again. A dataclass writes them for you, and an enum gives fixed choices (such as categories) a name.

In this lesson you will learn:

- create a class with `@dataclass` and read its field annotations
- set defaults safely, including lists, with `field(default_factory=...)`
- validate data with `__post_init__`, and use `frozen=True`, `order=True` and `asdict()`
- define an `Enum` and use its members, names and values
- combine both in an `Expense` with a `Category`

## 📖 Explanation

### Less code with @dataclass

Here is an expense as a normal class, with the methods from lessons 2.01 and 2.04:

```python
class Expense:
    def __init__(self, category, amount):
        self.category = category
        self.amount = amount

    def __repr__(self):
        return f"Expense(category={self.category!r}, amount={self.amount!r})"

    def __eq__(self, other):
        if not isinstance(other, Expense):
            return NotImplemented
        return (self.category, self.amount) == (other.category, other.amount)
```

The same class as a **dataclass**:

```python
from dataclasses import dataclass


@dataclass
class Expense:
    category: str
    amount: float


food = Expense("food", 12.5)
print(food)  # Expense(category='food', amount=12.5)
print(food == Expense("food", 12.5))  # True
print(food.amount)  # 12.5
```

`@dataclass` is a decorator (lesson 2.08 explains how they work). It reads the **fields** you list in the class body and writes `__init__`, `__repr__` and `__eq__` for you. The objects are normal objects: you read `food.amount` and call methods as before.

### Field annotations

The syntax `category: str` is an **annotation**: a name, a colon and a type. A dataclass needs it to find its fields, because a line without an annotation is not a field. The order of the fields is the order of the parameters in `__init__`.

For now, use simple types: `str`, `int`, `float`, `bool`, and `list[str]` for a list of strings. Python doesn't check these types when your program runs:

```python
from dataclasses import dataclass


@dataclass
class Expense:
    category: str
    amount: float


food = Expense("food", "twelve")
print(food.amount)  # twelve
```

Annotations are information for people and for tools, such as editors. Lesson 2.11 covers type hints fully, including how to check them. In this lesson you only need them to declare fields.

### Defaults, and the order of fields

A field can have a default value. Fields with defaults must come **after** fields without them, as with function parameters (lesson 1.18):

```python
from dataclasses import dataclass


@dataclass
class Trip:
    city: str
    nights: int = 1
    price: float = 0.0


print(Trip("Lisbon"))  # Trip(city='Lisbon', nights=1, price=0.0)
print(Trip("Porto", 3, 70.0))  # Trip(city='Porto', nights=3, price=70.0)
```

A default for a list is a trap, as in lesson 1.18, where all calls shared one list. The dataclass protects you by refusing it:

```python
from dataclasses import dataclass


@dataclass
class Trip:
    city: str
    stops: list[str] = []
```

You'll see an error like this:

```text
ValueError: mutable default <class 'list'> for field stops is not allowed: use default_factory
```

The fix is `field(default_factory=list)`. The factory is a function that Python calls for **each new object**, so each trip gets its own list:

```python
from dataclasses import dataclass, field


@dataclass
class Trip:
    city: str
    stops: list[str] = field(default_factory=list)


a = Trip("Lisbon")
b = Trip("Porto")
a.stops.append("Belem")
print(a.stops)  # ['Belem']
print(b.stops)  # []
```

### Validation with __post_init__

The generated `__init__` stores the values and does nothing else. To check them, define `__post_init__`. The dataclass calls it right after `__init__`:

```python
from dataclasses import dataclass


@dataclass
class Expense:
    category: str
    amount: float

    def __post_init__(self):
        if self.amount <= 0:
            raise ValueError("amount must be positive")


print(Expense("food", 12.5))  # Expense(category='food', amount=12.5)
try:
    Expense("food", -3)
except ValueError as error:
    print(error)  # amount must be positive
```

It is the place for the checks that you wrote in `__init__` in lesson 2.03. You can also change a value there, for example `self.category = self.category.lower()`.

### frozen, order and asdict

`@dataclass` has options. Write them in brackets: `@dataclass(frozen=True)`.

`frozen=True` makes objects **immutable**: after creation, assigning to a field is an error. This is useful for data that must not change, and a frozen dataclass is also hashable, so it can be a dictionary key or a set member (lesson 2.04):

```python
from dataclasses import dataclass


@dataclass(frozen=True)
class Place:
    name: str
    country: str


place = Place("Lisbon", "Portugal")
try:
    place.name = "Porto"
except AttributeError as error:
    print(error)  # cannot assign to field 'name'
```

The real exception is `dataclasses.FrozenInstanceError`, which is a kind of `AttributeError`.

`order=True` adds `<`, `>`, `<=` and `>=`. Objects are compared field by field, in the order of the fields, like tuples (lesson 1.13). So `sorted()` works without `__lt__`:

```python
from dataclasses import dataclass


@dataclass(order=True)
class Trip:
    nights: int
    city: str


trips = [Trip(4, "Lisbon"), Trip(2, "Porto"), Trip(2, "Faro")]
print([trip.city for trip in sorted(trips)])  # ['Faro', 'Porto', 'Lisbon']
```

Fields are compared in order, so `nights` decides first, and `city` breaks the tie. This is why `nights` is listed first.

`dataclasses.asdict()` turns an object into a dictionary, ready for `json.dump()` (lesson 1.26):

```python
from dataclasses import asdict, dataclass


@dataclass
class Trip:
    city: str
    nights: int


print(asdict(Trip("Lisbon", 4)))  # {'city': 'Lisbon', 'nights': 4}
```

### Enums: named choices

An expense category can only be `"food"`, `"stay"` or `"transport"`. With plain strings, a typo such as `"fod"` is a valid string, and nothing warns you. An **enum** (short for enumeration) is a class with a fixed set of named constants, called **members**:

```python
from enum import Enum


class Category(Enum):
    FOOD = "food"
    STAY = "stay"
    TRANSPORT = "transport"


category = Category.FOOD
print(category)  # Category.FOOD
print(category.name)  # FOOD
print(category.value)  # food
print(repr(category))  # <Category.FOOD: 'food'>
```

Member names are written in `UPPER_CASE`, like constants. Each member has a `name` (the identifier) and a `value` (what you assigned). A misspelled name, such as `Category.FOD`, raises an `AttributeError` at once.

You can look up a member **by its value**, which is how you turn saved data back into an enum. A value that doesn't exist raises `ValueError` (lesson 1.19):

```python
from enum import Enum


class Category(Enum):
    FOOD = "food"
    STAY = "stay"
    TRANSPORT = "transport"


print(Category("stay"))  # Category.STAY
try:
    Category("drinks")
except ValueError as error:
    print(error)  # 'drinks' is not a valid Category
```

You can loop over an enum and compare members:

```python
from enum import Enum


class Category(Enum):
    FOOD = "food"
    STAY = "stay"
    TRANSPORT = "transport"


for category in Category:
    print(category.name, category.value)

print(Category.FOOD == Category.FOOD)
print(Category.FOOD == "food")
print(Category.FOOD is Category.STAY)
```

Output:

```text
FOOD food
STAY stay
TRANSPORT transport
True
False
False
```

A member is **not** equal to its value: `Category.FOOD == "food"` is `False`. Compare members with members, and use `.value` when you need the text. Members are single objects, so `is` also works.

When you don't care about the values, `auto()` numbers the members for you, starting at 1:

```python
from enum import Enum, auto


class Status(Enum):
    PLANNED = auto()
    BOOKED = auto()
    DONE = auto()


print(Status.BOOKED.value)  # 2
```

:::note
Python also has `StrEnum`, an enum whose members are real strings, so `Category.FOOD == "food"` is `True`. This lesson uses the plain `Enum`, because it shows the idea most clearly.
:::

### Putting it together: Expense and Category

This is the data of the Section 1 expense tracker, as a dataclass with an enum. It will be useful in the boss level of this section:

```python
import json
from dataclasses import asdict, dataclass
from enum import Enum


class Category(Enum):
    FOOD = "food"
    STAY = "stay"
    TRANSPORT = "transport"


@dataclass
class Expense:
    date: str
    category: Category
    amount: float
    note: str = ""

    def __post_init__(self):
        if self.amount <= 0:
            raise ValueError("amount must be positive")


expense = Expense("2026-05-01", Category.FOOD, 12.5, "Cake")

data = asdict(expense)
data["category"] = expense.category.value
text = json.dumps(data)
print(text)

loaded = json.loads(text)
loaded["category"] = Category(loaded["category"])
print(Expense(**loaded) == expense)
```

Output:

```text
{"date": "2026-05-01", "category": "food", "amount": 12.5, "note": "Cake"}
True
```

`asdict()` gives a dictionary, but JSON doesn't know about enums, so you save `category.value`, a plain string. When you load the data, `Category(...)` turns the string back into a member, and `Expense(**loaded)` (lesson 1.18) builds the object. If the file contains an unknown category, `Category(...)` raises `ValueError`, so bad data is found when it is loaded, not later.

## 🛠 Try it

1. Write a dataclass `Place` with two fields, `name` and `country` (both `str`). Create `Place("Lisbon", "Portugal")` and print it. Expected output: `Place(name='Lisbon', country='Portugal')`
2. Write a dataclass `Trip` with `city: str`, `nights: int = 1` and `stops: list[str]` that uses `field(default_factory=list)`. Create `Trip("Lisbon")` and `Trip("Porto")`, add `"Belem"` to the stops of the first, and print the stops of both. Expected output: `['Belem']` and `[]`
3. Write a dataclass `Expense` with `category: str` and `amount: float`. In `__post_init__`, raise `ValueError("amount must be positive")` for an amount of 0 or less. Create `Expense("food", -5)` inside `try` and print the error message. Expected output: `amount must be positive`
4. Write a frozen dataclass `Point` with `city: str` and `nights: int`. Create `Point("Lisbon", 4)` and print `asdict(point)`. Then try to set `point.nights = 5`, catch `AttributeError` and print `frozen`. Expected output: `{'city': 'Lisbon', 'nights': 4}` and `frozen`
5. Write an enum `Category` with `FOOD`, `STAY` and `TRANSPORT` (values `"food"`, `"stay"`, `"transport"`). Print `Category("food")`, then the list of all values, and then try `Category("drinks")` inside `try` and print the error message. Expected output: `Category.FOOD`, `['food', 'stay', 'transport']` and `'drinks' is not a valid Category`

:::solution
```python
from dataclasses import asdict, dataclass, field
from enum import Enum


# 1.
@dataclass
class Place:
    name: str
    country: str


print(Place("Lisbon", "Portugal"))


# 2.
@dataclass
class Trip:
    city: str
    nights: int = 1
    stops: list[str] = field(default_factory=list)


first = Trip("Lisbon")
second = Trip("Porto")
first.stops.append("Belem")
print(first.stops)
print(second.stops)


# 3.
@dataclass
class Expense:
    category: str
    amount: float

    def __post_init__(self):
        if self.amount <= 0:
            raise ValueError("amount must be positive")


try:
    Expense("food", -5)
except ValueError as error:
    print(error)


# 4.
@dataclass(frozen=True)
class Point:
    city: str
    nights: int


point = Point("Lisbon", 4)
print(asdict(point))
try:
    point.nights = 5
except AttributeError:
    print("frozen")


# 5.
class Category(Enum):
    FOOD = "food"
    STAY = "stay"
    TRANSPORT = "transport"


print(Category("food"))
print([category.value for category in Category])
try:
    Category("drinks")
except ValueError as error:
    print(error)
```
:::

## 🧾 Recap

- `@dataclass` writes `__init__`, `__repr__` and `__eq__` from the fields you list as `name: type`. Python doesn't check the types at run time.
- Fields with defaults come last. For a list, use `field(default_factory=list)`, because a plain `[]` is refused.
- `__post_init__` runs after `__init__`, and is the place to validate or clean the values.
- `frozen=True` makes objects immutable and hashable, `order=True` adds comparisons by field order, and `asdict()` gives a dictionary.
- An `Enum` is a fixed set of named members with `.name` and `.value`. `Category("food")` looks up by value and raises `ValueError` for an unknown one. `auto()` numbers members.
- A member is not equal to its value: use `Category.FOOD`, and `.value` when you need the text, for example for JSON.

## ⚠️ Common mistakes

**Forgetting the annotation, so the name is not a field.**

```python
from dataclasses import dataclass


@dataclass
class Expense:
    category = "food"
    amount: float


print(Expense(12.5))
```

You'll see this output:

```text
Expense(amount=12.5)
```

`category` has no annotation, so it is only a class attribute, not a field. Write `category: str = "food"`, and remember to put it after the fields without defaults.

**A field without a default after a field with a default.**

```python
from dataclasses import dataclass


@dataclass
class Trip:
    nights: int = 1
    city: str
```

You'll see an error like this:

```text
TypeError: non-default argument 'city' follows default argument 'nights'
```

Put `city` first, or give it a default too.

**Comparing an enum member with its value.**

```python
from enum import Enum


class Category(Enum):
    FOOD = "food"


print(Category.FOOD == "food")  # False
```

A member and a string are different objects, so the result is `False`, and no error warns you. Compare `Category.FOOD == category`, or use `category.value == "food"`.

**Writing an enum member in JSON or in a file.** `json.dumps({"category": Category.FOOD})` fails with `TypeError: Object of type Category is not JSON serializable`. Save `Category.FOOD.value` and rebuild the member with `Category(value)` when you load.

## ❓ Quiz

```quiz
- question: "What does `@dataclass` write for you in `class Expense` with the fields `category: str` and `amount: float`?"
  options: ["Only `__init__`", "Only `__repr__` and `__eq__`", "`__init__`, `__repr__` and `__eq__`", "`__str__` and `__lt__`"]
  answer: 2
  explanation: "By default, a dataclass generates the initializer, a readable `repr` and an equality check based on the fields."
- question: "Why does `stops: list[str] = []` in a dataclass raise an error?"
  options: ["Lists can't be annotated", "All objects would share one list, so you must use `field(default_factory=list)`", "Fields with defaults must be strings", "`[]` is not valid Python"]
  answer: 1
  explanation: "A mutable default would be shared by all objects, as in the function trap of lesson 1.18. A factory creates a new list for each object."
- question: "Where is the best place in a dataclass to reject `amount <= 0`?"
  options: ["In the `@dataclass` line", "In a method named `validate` that nobody calls", "In `__repr__`", "In `__post_init__`"]
  answer: 3
  explanation: "`__post_init__` runs right after the generated `__init__`, so a bad object can't be created."
- question: "Given `class Category(Enum): FOOD = \"food\"`, what is `Category(\"fod\")`?"
  options: ["`Category.FOOD`", "A `ValueError`", "`None`", "A new member called `FOD`"]
  answer: 1
  explanation: "Looking up by value raises `ValueError` when no member has that value."
- question: "What does `Category.FOOD == \"food\"` give for a plain `Enum`?"
  options: ["`False`, because a member is not its value", "`True`, because the values match", "`TypeError`", "`\"food\"`"]
  answer: 0
  explanation: "A member and its value are different objects. Use `Category.FOOD.value == \"food\"` to compare the text."
```
