---
title: Classes & objects
summary: Bundle data and behaviour in your own types with class, __init__, self, attributes and methods, and build a Journal that holds Trip objects.
---

## 🎯 Goal

A travel journal has trips, and a trip has a city, a number of nights and a price. A class lets you describe such a thing once, and keep its data and its actions together, instead of passing loose dictionaries around.

In this lesson you will learn:

- create a class and make objects from it
- set up an object with `__init__` and understand what `self` is
- add methods that work with an object's data
- tell instance attributes from class attributes, and avoid the shared-list trap
- check an object's type with `type()` and `isinstance()`

## 📖 Explanation

### Why classes?

In lesson 1.14 you stored a trip in a dictionary:

```python
trip = {"city": "Lisbon", "nights": 4, "price": 85}


def trip_cost(trip):
    return trip["nights"] * trip["price"]


print(trip_cost(trip))  # 340
```

This works, but nothing connects the function to the dictionary. A typo such as `trip["night"]` is only found when the code runs, and any dictionary can be passed to `trip_cost()`, even one that isn't a trip.

A **class** is a blueprint for a new kind of object. It keeps the data of a trip and the functions that work with it in one place. An **object** (also called an **instance**) is one real thing made from the blueprint: the Lisbon trip, the Porto trip. This style of programming is called **object-oriented programming**, or OOP.

You already use objects all the time. A string, a list and a dictionary are objects of the classes `str`, `list` and `dict`. Now you will make your own classes.

### Your first class

```python
class Trip:
    def __init__(self, city, nights, price):
        self.city = city
        self.nights = nights
        self.price = price


lisbon = Trip("Lisbon", 4, 85)
print(lisbon.city)  # Lisbon
print(lisbon.nights)  # 4
```

The keyword `class` starts a class definition. By convention, class names use `CapitalizedWords` (also called CapWords), unlike variables and functions, which use `snake_case`.

`Trip("Lisbon", 4, 85)` creates a new object. This is a **constructor call**: it looks like a function call, with the class name. Python makes an empty object, then runs the special method `__init__` to set it up. The values you pass go to the parameters after `self`.

`__init__` is the **initializer**. Its name has two underscores on each side, a pattern called "dunder" (lesson 2.04 explains them). You never call `__init__` yourself. Python calls it when you create an object.

Inside `__init__`, `self.city = city` stores a value in the object. A value stored on an object is called an **attribute**. You read it with a dot: `lisbon.city`.

### What is self?

`self` confuses most beginners, so here it is step by step. When Python runs `Trip("Lisbon", 4, 85)`, it:

1. creates a new, empty `Trip` object
2. calls `Trip.__init__(new_object, "Lisbon", 4, 85)`
3. gives you the new object, and you store it in `lisbon`

So `self` is the **object that the method is working on**. It is the first parameter, and Python fills it in for you. In `__init__`, `self` is the new object, and `self.city = city` means "store `city` in this object". Without `self.`, `city = city` would only set a local variable, and the value would be lost when the method ends.

The name `self` is a strong convention, not a keyword. Always use it, so every Python programmer can read your code.

### Methods

A function that is defined inside a class is called a **method**. It takes `self` first, so it can use the object's attributes:

```python
class Trip:
    def __init__(self, city, nights, price):
        self.city = city
        self.nights = nights
        self.price = price

    def cost(self):
        return self.nights * self.price

    def extend(self, extra_nights):
        self.nights += extra_nights


lisbon = Trip("Lisbon", 4, 85)
print(lisbon.cost())  # 340
lisbon.extend(2)
print(lisbon.nights)  # 6
print(lisbon.cost())  # 510
```

You call a method with a dot: `lisbon.cost()`. Python passes `lisbon` as `self` automatically, so you write only the other arguments: `lisbon.extend(2)`, not `lisbon.extend(lisbon, 2)`.

A method can read attributes (`cost`) and change them (`extend`). The change stays in the object, so the next call sees it. This is the big difference from the dictionary version: the data and the code that uses it belong together.

:::note
If you forget `self` in the definition (`def cost():`), the call `lisbon.cost()` fails with a `TypeError`, because Python still passes the object as the first argument.
:::

### Every object has its own attributes

Each object keeps its own copy of the attributes:

```python
class Trip:
    def __init__(self, city, nights, price):
        self.city = city
        self.nights = nights
        self.price = price

    def cost(self):
        return self.nights * self.price

    def extend(self, extra_nights):
        self.nights += extra_nights


lisbon = Trip("Lisbon", 4, 85)
porto = Trip("Porto", 2, 70)

lisbon.extend(1)
print(lisbon.nights)  # 5
print(porto.nights)  # 2
print(porto.cost())  # 140
```

The same method works on different data, because `self` is a different object each time. You can also add or change an attribute from outside (`porto.price = 75`), but it is cleaner to change data through methods. Lesson 2.03 shows how to protect it.

### Class attributes and instance attributes

So far, the attributes were set with `self.` inside `__init__`. These are **instance attributes**: every object has its own. You can also write a variable directly in the class body. This is a **class attribute**: it belongs to the class, and all objects share it:

```python
class Trip:
    currency = "EUR"

    def __init__(self, city, price):
        self.city = city
        self.price = price


a = Trip("Lisbon", 85)
b = Trip("Porto", 70)
print(a.currency)  # EUR
print(Trip.currency)  # EUR

Trip.currency = "USD"
print(b.currency)  # USD
```

A class attribute is good for a value that is the same for all objects, such as a currency or a default. Changing it on the class changes it for everyone. If you assign to it through an object (`a.currency = "GBP"`), Python creates a new instance attribute on `a` only, and the class attribute stays.

There is a trap. A **mutable** class attribute, such as a list, is shared by all objects:

```python
class Trip:
    stops = []

    def __init__(self, city):
        self.city = city

    def add_stop(self, stop):
        self.stops.append(stop)


a = Trip("Lisbon")
b = Trip("Porto")
a.add_stop("Belem")
print(b.stops)  # ['Belem']
```

`b` never got a stop, but its list has one. `self.stops` finds the class attribute, and there is only one list. This is the aliasing from lesson 1.11: many names, one list. The fix is to create the list in `__init__`, so each object gets its own:

```python
class Trip:
    def __init__(self, city):
        self.city = city
        self.stops = []

    def add_stop(self, stop):
        self.stops.append(stop)


a = Trip("Lisbon")
b = Trip("Porto")
a.add_stop("Belem")
print(a.stops)  # ['Belem']
print(b.stops)  # []
```

:::warning
Put lists, dictionaries and sets in `__init__` (as `self.items = []`), never in the class body, unless you really want to share them.
:::

### Printing an object, type() and isinstance()

What happens if you print an object?

```python
class Trip:
    def __init__(self, city):
        self.city = city


lisbon = Trip("Lisbon")
print(lisbon)
```

Output (the address is different on every run and every computer, so yours will not match this one):

```text
<__main__.Trip object at 0x10a3c2d50>
```

Python only knows the class name and where the object lives in memory. That isn't useful, but you can improve it: lesson 2.04 shows how to make `print` show something readable. For now, print the attributes you need.

Two built-in functions tell you what an object is:

```python
class Trip:
    def __init__(self, city):
        self.city = city


lisbon = Trip("Lisbon")

print(type(lisbon))  # <class '__main__.Trip'>
print(type(lisbon).__name__)  # Trip
print(isinstance(lisbon, Trip))  # True
print(isinstance(lisbon, str))  # False
print(isinstance("Lisbon", str))  # True
```

`type(obj)` gives the class of the object. `isinstance(obj, SomeClass)` answers `True` or `False`. Prefer `isinstance()` for checks. Lesson 2.02 shows why: it also understands subclasses.

:::note
When you run a file, `__main__` is the name of the module (lesson 1.20), so the class shows as `__main__.Trip`. In an imported module it would show the module's name instead.
:::

### Putting it together: a Journal

A class can hold other objects. A `Journal` keeps a list of `Trip` objects and has methods to add a trip and to compute totals:

```python
class Trip:
    def __init__(self, city, nights, price):
        self.city = city
        self.nights = nights
        self.price = price

    def cost(self):
        return self.nights * self.price


class Journal:
    def __init__(self, owner):
        self.owner = owner
        self.trips = []

    def add_trip(self, trip):
        self.trips.append(trip)

    def total_cost(self):
        total = 0
        for trip in self.trips:
            total += trip.cost()
        return total

    def total_nights(self):
        return sum([trip.nights for trip in self.trips])

    def cities(self):
        return [trip.city for trip in self.trips]


journal = Journal("Anna")
journal.add_trip(Trip("Lisbon", 4, 85))
journal.add_trip(Trip("Porto", 2, 70))
journal.add_trip(Trip("Faro", 3, 60))

print(journal.cities())  # ['Lisbon', 'Porto', 'Faro']
print(journal.total_nights())  # 9
print(journal.total_cost())  # 660
```

Read `total_cost` as a story: the journal asks each trip for its own cost, and adds the results. The journal doesn't need to know how a trip calculates its cost. If the rule changes (say, a discount after 5 nights), you change `Trip.cost()` in one place.

Notice `self.trips = []` in `__init__`: each journal has its own list, as the previous section recommended. Splitting a program into small classes, each with one clear job, is the main idea of OOP, and the next lessons build on it.

## 🛠 Try it

1. Create a class `Place` with `__init__(self, name, country)`. Create `Place("Lisbon", "Portugal")` and print `place.name` and `place.country` on one line, using an f-string. Expected output: `Lisbon, Portugal`
2. Add a method `label()` to `Place` that returns `"Lisbon (Portugal)"`, built from the object's attributes. Create two places, `Place("Lisbon", "Portugal")` and `Place("Porto", "Portugal")`, and print `label()` for both. Expected output: `Lisbon (Portugal)` and `Porto (Portugal)`
3. Create a class `Trip` with `city`, `nights` and `price`, and a method `extend(extra_nights)` that adds nights. Make `Trip("Faro", 3, 60)`, call `extend(2)`, and print `trip.nights`. Then make a second trip `Trip("Porto", 2, 70)` and print its `nights`. Expected output: `5` and `2`
4. Write a class `Journal` with an `owner` and its own list `trips` (it starts empty), a method `add_trip(city)` that appends a city name, and a method `count()` that returns the number of trips. Make two journals, add two cities to the first and none to the second, and print both counts. Expected output: `2` and `0`
5. Make a `Place("Faro", "Portugal")` and print `isinstance(place, Place)`, `isinstance(place, str)` and `type(place).__name__`. Expected output: `True`, `False` and `Place`

:::solution
```python
# 1.
class Place:
    def __init__(self, name, country):
        self.name = name
        self.country = country


place = Place("Lisbon", "Portugal")
print(f"{place.name}, {place.country}")


# 2.
class Place:
    def __init__(self, name, country):
        self.name = name
        self.country = country

    def label(self):
        return f"{self.name} ({self.country})"


print(Place("Lisbon", "Portugal").label())
print(Place("Porto", "Portugal").label())


# 3.
class Trip:
    def __init__(self, city, nights, price):
        self.city = city
        self.nights = nights
        self.price = price

    def extend(self, extra_nights):
        self.nights += extra_nights


trip = Trip("Faro", 3, 60)
trip.extend(2)
print(trip.nights)
print(Trip("Porto", 2, 70).nights)


# 4.
class Journal:
    def __init__(self, owner):
        self.owner = owner
        self.trips = []

    def add_trip(self, city):
        self.trips.append(city)

    def count(self):
        return len(self.trips)


first = Journal("Anna")
second = Journal("Ben")
first.add_trip("Lisbon")
first.add_trip("Porto")
print(first.count())
print(second.count())


# 5.
place = Place("Faro", "Portugal")
print(isinstance(place, Place))
print(isinstance(place, str))
print(type(place).__name__)
```
:::

## 🧾 Recap

- A class is a blueprint, and an object (instance) is one thing made from it: `trip = Trip("Lisbon", 4, 85)`.
- Python calls `__init__` when an object is created. `self` is the object being set up, and `self.city = city` stores an attribute.
- A method is a function in a class with `self` first. You call it as `trip.cost()`, and Python passes `self` for you.
- Each object has its own instance attributes. A class attribute is shared by all objects, so create lists in `__init__`, not in the class body.
- `print(obj)` shows a memory address by default. `type(obj)` gives the class, and `isinstance(obj, Trip)` checks it.
- A class can hold other objects, such as a `Journal` with a list of `Trip` objects.

## ⚠️ Common mistakes

**Forgetting `self.` when storing or reading an attribute.**

```python
class Trip:
    def __init__(self, city, nights):
        self.city = city
        nights = nights

    def describe(self):
        return f"{self.city}: {self.nights} nights"


print(Trip("Lisbon", 4).describe())
```

You'll see an error like this:

```text
AttributeError: 'Trip' object has no attribute 'nights'
```

`nights = nights` only changes a local variable, so nothing is stored in the object. Write `self.nights = nights`.

**Forgetting `self` in a method definition.**

```python
class Trip:
    def __init__(self, nights):
        self.nights = nights

    def extend(extra):
        self.nights += extra


Trip(3).extend(2)
```

You'll see an error like this:

```text
TypeError: Trip.extend() takes 1 positional argument but 2 were given
```

Python passes the object as the first argument, so the method needs a parameter for it. Write `def extend(self, extra):`.

**Calling a method without parentheses.**

```python
class Trip:
    def __init__(self, city, nights, price):
        self.city = city
        self.nights = nights
        self.price = price

    def cost(self):
        return self.nights * self.price


trip = Trip("Lisbon", 4, 85)
print(trip.cost)
```

This prints something like `<bound method Trip.cost of <__main__.Trip object at 0x10a3c2d50>>`. Without `()`, you get the method itself and nothing is calculated. Write `trip.cost()`.

**Using the class when you need an object.**

```python
class Trip:
    def __init__(self, nights, price):
        self.nights = nights
        self.price = price

    def cost(self):
        return self.nights * self.price


print(Trip.cost())
```

You'll see an error like this:

```text
TypeError: Trip.cost() missing 1 required positional argument: 'self'
```

`Trip` is the blueprint. Methods work on an object, so create one first (`Trip("Lisbon", 4, 85)`) and call the method on it.

## ❓ Quiz

```quiz
- question: "In `Trip(\"Lisbon\", 4, 85)`, what happens first?"
  options: ["Python creates an empty `Trip` object, then calls `__init__` with it as `self`", "Python calls `cost()` on the class", "Python copies an existing `Trip` object", "Python stores the three values in the class itself"]
  answer: 0
  explanation: "A constructor call creates the object and then runs `__init__`. The new object is passed as `self`, followed by your arguments."
- question: "What does `self.city = city` do inside `__init__`?"
  options: ["Creates a local variable that is lost after the method", "Changes the class for all objects", "Stores the value as an attribute of the new object", "Compares `self.city` and `city`"]
  answer: 2
  explanation: "The `self.` prefix means the value is saved in the object, so other methods can read it later."
- question: "After `a = Trip(\"Lisbon\", 4, 85)`, `b = Trip(\"Porto\", 2, 70)` and `a.extend(3)`, what is `b.nights`?"
  options: ["`5`", "`2`", "`7`", "`3`"]
  answer: 1
  explanation: "Instance attributes belong to each object. `a.extend(3)` changed only `a.nights`."
- question: "A class has `stops = []` in its body, and a method does `self.stops.append(x)`. What is the problem?"
  options: ["`append` doesn't work on class attributes", "All objects share one list, so a stop added to one object shows in all", "The list is cleared every time a new object is created", "Python raises an `AttributeError`"]
  answer: 1
  explanation: "A class attribute exists once. Create the list in `__init__` with `self.stops = []` to give every object its own."
- question: "What does `isinstance(trip, Trip)` return when `trip` was made with `Trip(...)`?"
  options: ["The class name as a string", "The number of attributes", "`None`", "`True`"]
  answer: 3
  explanation: "`isinstance()` answers `True` or `False`. Here the object was made from `Trip`, so it is `True`."
```
