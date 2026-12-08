---
title: Classes & OOP
summary: Model things with classes, attributes and methods, and reuse code with inheritance.
---

## 🎯 Goal

So far you stored a trip as a dict, or as two loose variables. A **class** lets you bundle data and the functions that work on it into one new type. This is the core idea of object-oriented programming (OOP). Many web frameworks and libraries are built from classes, so you will meet them often.

After this lesson you will be able to:

- define a class with `__init__`, attributes and methods;
- create objects and explain what `self` means;
- make objects print nicely with `__repr__` and `__str__`;
- use inheritance and `super()`, and tell it apart from composition.

## 📖 Explanation

### Why classes?

Imagine a travel journal with many trips. Each trip has a city, a number of days and a price per day, and you want to calculate its cost. With dicts, the data and the code that uses it live in different places. A class keeps them together, and makes sure every trip has the same shape.

A class is a **blueprint**. An **object** (also called an **instance**) is one thing made from the blueprint.

### Your first class

```python
class Trip:
    def __init__(self, city, days, price_per_day):
        self.city = city
        self.days = days
        self.price_per_day = price_per_day

    def total_cost(self):
        return self.days * self.price_per_day

lisbon = Trip("Lisbon", 3, 90)
print(lisbon.city)          # Lisbon
print(lisbon.total_cost())  # 270
```

Let's break this down:

- `class Trip:` defines the blueprint. Class names use `CamelCase`.
- `__init__` is a special method called the **constructor**. Python runs it automatically when you create an object with `Trip(...)`.
- `self` is the object itself. Python passes it as the first argument of every method, so you write it in the definition but not in the call.
- `self.city = city` creates an **attribute**: a variable that belongs to the object.
- `total_cost` is a **method**: a function defined inside a class. It uses `self` to reach the object's attributes.

Each object has its own attributes:

```python
class Trip:
    def __init__(self, city, days, price_per_day):
        self.city = city
        self.days = days
        self.price_per_day = price_per_day

    def total_cost(self):
        return self.days * self.price_per_day

a = Trip("Lisbon", 3, 90)
b = Trip("Porto", 2, 70)
print(a.total_cost(), b.total_cost())  # 270 140

b.days = 5
print(b.total_cost())  # 350
```

You can read and change attributes with a dot.

### Printing objects: __repr__ and __str__

By default, printing an object shows something unhelpful like `<__main__.Trip object at 0x...>`. Two special methods fix that:

- `__str__` returns a friendly text, used by `print()` and f-strings;
- `__repr__` returns a precise text for developers, shown in lists and in the debugger.

```python
class Trip:
    def __init__(self, city, days):
        self.city = city
        self.days = days

    def __repr__(self):
        return f"Trip({self.city!r}, {self.days!r})"

    def __str__(self):
        return f"{self.city} for {self.days} days"

trip = Trip("Faro", 4)
print(trip)         # Faro for 4 days
print([trip])       # [Trip('Faro', 4)]
print(repr(trip))   # Trip('Faro', 4)
```

The `!r` inside an f-string means "use `repr()` of this value", which adds the quotes around strings. If you write only `__repr__`, `print()` uses it too. A good habit is to always write `__repr__` first.

### Inheritance

**Inheritance** lets a new class reuse another class. The new class (the **child**, or subclass) gets all attributes and methods of the **parent** class, and can add or replace some.

```python
class Place:
    def __init__(self, name, country):
        self.name = name
        self.country = country

    def describe(self):
        return f"{self.name}, {self.country}"

class Hotel(Place):
    def __init__(self, name, country, stars):
        super().__init__(name, country)
        self.stars = stars

    def describe(self):
        base = super().describe()
        return f"{base} ({self.stars} stars)"

place = Place("Lisbon", "Portugal")
hotel = Hotel("Casa Azul", "Portugal", 4)
print(place.describe())  # Lisbon, Portugal
print(hotel.describe())  # Casa Azul, Portugal (4 stars)

print(isinstance(hotel, Hotel))  # True
print(isinstance(hotel, Place))  # True
print(isinstance(place, Hotel))  # False
```

`class Hotel(Place):` means "a Hotel is a kind of Place". `super()` gives access to the parent class. `super().__init__(name, country)` runs the parent's constructor, so you don't repeat its code. Here `Hotel` **overrides** `describe`: it replaces the parent's version, but uses `super().describe()` to build on it.

The last three lines use `isinstance(object, Class)`, which checks relations: a `Hotel` object is also a `Place`, but a plain `Place` is not a `Hotel`.

### Composition

Inheritance is not always the right tool. Use it for "is a" relations (a hotel **is a** place). When one thing **has** another, use **composition**: store the other object as an attribute. A `Journal` **has** trips, so it keeps a list of `Trip` objects, and it does not inherit from `Trip`.

```python
class Journal:
    def __init__(self):
        self.trips = []

    def add(self, trip):
        self.trips.append(trip)

    def total_days(self):
        total = 0
        for trip in self.trips:
            total += trip.days
        return total
```

A good rule: prefer composition, and use inheritance only for a clear "is a" relation.

:::note
You don't need classes for everything. A function, a dict or a list is often enough. Use a class when data and behaviour naturally belong together, or when you need many similar objects.
:::

## 🛠 Try it

1. Create a class `Book` with attributes `title` and `pages`. Create one with `"Dune"` and `412` and print its `title`. Expected output: `Dune`.
2. Add a method `is_long()` that returns `True` when `pages > 300`. Print `Book("Dune", 412).is_long()`. Expected output: `True`.
3. Add `__repr__` so that `print(Book("Dune", 412))` shows `Book('Dune', 412)`.
4. Create `Ebook(Book)` with an extra attribute `size_mb`, using `super().__init__`. Create `Ebook("Dune", 412, 2.5)` and print its `size_mb` and `is_long()`. Expected output: `2.5 True`.

:::solution
```python
# 1-3.
class Book:
    def __init__(self, title, pages):
        self.title = title
        self.pages = pages

    def is_long(self):
        return self.pages > 300

    def __repr__(self):
        return f"Book({self.title!r}, {self.pages!r})"

book = Book("Dune", 412)
print(book.title)      # Dune
print(book.is_long())  # True
print(book)            # Book('Dune', 412)

# 4.
class Ebook(Book):
    def __init__(self, title, pages, size_mb):
        super().__init__(title, pages)
        self.size_mb = size_mb

ebook = Ebook("Dune", 412, 2.5)
print(ebook.size_mb, ebook.is_long())  # 2.5 True
```
:::

## ⚠️ Common mistakes

- **Forgetting `self` in a method definition.** `def total_cost():` inside a class fails with `TypeError: Trip.total_cost() takes 0 positional arguments but 1 was given`. Add `self` as the first parameter.
- **Forgetting `self.` when using an attribute.** Inside a method, `days` is a local name. Write `self.days`. Otherwise you get `NameError: name 'days' is not defined`.
- **Using a wrong special-method name.** `__init__` has two underscores on each side. `_init_` or `__int__` will not work as the constructor.
- **Forgetting `super().__init__(...)` in a child class.** The parent's attributes are not set, and you get `AttributeError: 'Hotel' object has no attribute 'name'`.
- **Using inheritance for "has a" relations.** A `Journal` is not a kind of `Trip`. Keep trips in a list attribute instead.

## ❓ Quiz

```quiz
- question: What is `self` inside a method?
  options: ["The class itself", "The object that the method was called on", "A reserved word that can be left out"]
  answer: 1
  explanation: "When you call `trip.total_cost()`, Python passes `trip` as `self`, so the method can reach that object's attributes."
- question: When does Python run `__init__`?
  options: ["When the object is created, e.g. `Trip(\"Faro\", 4)`", "When the object is printed", "When the program ends"]
  answer: 0
  explanation: "`__init__` is the constructor. It runs automatically each time you create a new object."
- question: "What does `print(obj)` use to get the text, if the class defines `__str__`?"
  options: ["`__repr__`", "`__str__`", "`__init__`"]
  answer: 1
  explanation: "`print()` and f-strings call `__str__` first. `__repr__` is the fallback."
- question: "`class Hotel(Place):` means..."
  options: ["`Place` inherits from `Hotel`", "A `Hotel` object contains a `Place` object", "`Hotel` inherits from `Place`"]
  answer: 2
  explanation: "The class in parentheses is the parent. `Hotel` gets everything `Place` has."
- question: A `Journal` keeps a list of `Trip` objects. This is an example of...
  options: ["Composition", "Inheritance", "Overriding"]
  answer: 0
  explanation: "A journal **has** trips. Storing other objects as attributes is composition."
```

## 🧾 Recap

- A **class** is a blueprint, and an **object** is one thing made from it. Class names use `CamelCase`.
- `__init__(self, ...)` sets up the object. Attributes are created with `self.name = value`.
- **Methods** are functions in a class. They receive the object as `self`.
- `__repr__` and `__str__` control how objects are shown. Write `__repr__` first.
- **Inheritance** (`class Child(Parent):`) reuses a parent class. `super()` calls the parent's code.
- Use **composition** (an object stored in an attribute) for "has a" relations.
