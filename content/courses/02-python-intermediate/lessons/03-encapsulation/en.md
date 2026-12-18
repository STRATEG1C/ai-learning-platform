---
title: Encapsulation
summary: Protect an object's data with _private names and @property, create objects with @classmethod, and write helpers with @staticmethod.
---

## 🎯 Goal

Anyone can write `trip.nights = -5`, and Python will not stop them. A good class protects its own data, so a trip can never end up in a state that makes no sense. This idea is called encapsulation.

In this lesson you will learn:

- mark attributes as internal with a leading underscore
- check values with `@property` getters and setters, and compute values with read-only properties
- create objects in another way with `@classmethod`
- write helper functions in a class with `@staticmethod`
- choose between a method, a property, a class method and a static method

## 📖 Explanation

### Why protect the data?

Here is a `Trip` like the one from lesson 2.01:

```python
class Trip:
    def __init__(self, city, nights, price_per_night):
        self.city = city
        self.nights = nights
        self.price_per_night = price_per_night

    def cost(self):
        return self.nights * self.price_per_night


trip = Trip("Lisbon", 4, 85)
trip.nights = -5
print(trip.cost())  # -425
```

A trip with negative nights costs negative money. The class has no way to refuse the change, and the bug may show up far away, in a total that is wrong.

**Encapsulation** means that a class controls access to its data: the outside code uses a small, safe set of methods, and the details stay inside. The class can then promise that its objects are always valid.

### The underscore convention

Python has no real "private" attributes. Instead, programmers agree on a convention: a name that starts with **one underscore** is internal. It means "this is for the class's own use, please don't touch it from outside":

```python
class Journal:
    def __init__(self, owner):
        self.owner = owner
        self._trips = []

    def add_trip(self, city):
        self._trips.append(city)

    def count(self):
        return len(self._trips)


journal = Journal("Anna")
journal.add_trip("Lisbon")
print(journal.count())  # 1
```

Python doesn't enforce it: `journal._trips` still works. But the underscore tells every reader (and every editor) that the list is an implementation detail. The author is free to change it later, for example to a dictionary, and outside code that follows the rule keeps working.

A name with **two underscores** at the start (and not at the end) is changed by Python. This is called **name mangling**:

```python
class Ticket:
    def __init__(self, code):
        self.__code = code


ticket = Ticket("X1")
print(hasattr(ticket, "__code"))  # False
print(ticket._Ticket__code)  # X1
```

The built-in `hasattr(obj, name)` asks whether an object has an attribute with that name. Python renamed `__code` to `_Ticket__code`. It was designed to avoid name clashes between a class and its subclasses, not to hide data: as you see, the data is still reachable. For protecting data, a single underscore is usually enough.

### Properties: a getter and a setter

How do you keep `trip.nights` as a simple attribute for the user, but check every new value? With a **property**. It looks like an attribute from outside, but runs a method:

```python
class Trip:
    def __init__(self, city, nights, price_per_night):
        self.city = city
        self.nights = nights
        self.price_per_night = price_per_night

    @property
    def nights(self):
        return self._nights

    @nights.setter
    def nights(self, value):
        if value < 1:
            raise ValueError("nights must be at least 1")
        self._nights = value


trip = Trip("Lisbon", 4, 85)
print(trip.nights)  # 4
trip.nights = 6
print(trip.nights)  # 6
```

The first `nights` method, with `@property`, is the **getter**: it runs when you read `trip.nights`. The second, with `@nights.setter`, is the **setter**: it runs when you assign `trip.nights = 6`. The real value lives in the internal attribute `_nights`. The names differ on purpose: if the setter wrote to `self.nights`, it would call itself forever.

The setter checks the value and raises `ValueError` (lesson 1.19) when it is bad:

```python
class Trip:
    def __init__(self, nights):
        self.nights = nights

    @property
    def nights(self):
        return self._nights

    @nights.setter
    def nights(self, value):
        if value < 1:
            raise ValueError("nights must be at least 1")
        self._nights = value


trip = Trip(4)
try:
    trip.nights = 0
except ValueError as error:
    print(error)  # nights must be at least 1
```

Look at `__init__`: the line `self.nights = nights` also goes through the setter. So `Trip("Lisbon", -2, 85)` fails at once, and a bad trip can't even be created.

`@property` is a **decorator**: a line that starts with `@` and changes the function under it. Lesson 2.08 explains how decorators work. For now, use the pattern as shown.

:::tip
Start with plain attributes. Add a property later, only when you need a check or a calculation. The code that uses `trip.nights` doesn't change, because a property looks the same from outside. This is why Python programmers don't write `get_nights()` and `set_nights()` methods.
:::

### A read-only, computed property

A property without a setter can't be assigned. It is good for a value that is **calculated** from other attributes, so it can never be out of date:

```python
class Trip:
    def __init__(self, city, nights, price_per_night):
        self.city = city
        self.nights = nights
        self.price_per_night = price_per_night

    @property
    def total_cost(self):
        return self.nights * self.price_per_night


trip = Trip("Lisbon", 4, 85)
print(trip.total_cost)  # 340
trip.nights = 5
print(trip.total_cost)  # 425
```

You read `trip.total_cost` without parentheses, like an attribute, and it is always right, because it is calculated each time. If someone tries to assign it, Python refuses:

```python
class Trip:
    def __init__(self, nights, price_per_night):
        self.nights = nights
        self.price_per_night = price_per_night

    @property
    def total_cost(self):
        return self.nights * self.price_per_night


trip = Trip(4, 85)
trip.total_cost = 100
```

You'll see an error like this:

```text
AttributeError: property 'total_cost' of 'Trip' object has no setter
```

### A class method: another way to create objects

An ordinary method works on one object (`self`). A **class method** works on the class itself. It gets the class as its first parameter, named `cls` by convention, and you mark it with `@classmethod`.

The most common use is an **alternative constructor**: another way to create an object. Your data often comes as a dictionary, for example from a JSON file (lesson 1.26):

```python
class Trip:
    def __init__(self, city, nights, price_per_night):
        self.city = city
        self.nights = nights
        self.price_per_night = price_per_night

    @classmethod
    def from_dict(cls, data):
        return cls(data["city"], data["nights"], data["price_per_night"])


data = {"city": "Porto", "nights": 2, "price_per_night": 70}
trip = Trip.from_dict(data)
print(trip.city)  # Porto
print(trip.nights)  # 2
```

You call it on the class: `Trip.from_dict(data)`. Inside, `cls` is `Trip`, so `cls(...)` is the same as `Trip(...)`. Why `cls` and not `Trip`? Because a subclass that inherits `from_dict` would then create objects of its own class (lesson 2.02). Python names such constructors `from_something` by convention, and you will see this in the standard library too, for example `date.fromisoformat()`.

### A static method: a helper in the class

A **static method** gets neither `self` nor `cls`. It is an ordinary function that lives inside the class, because it belongs to the topic:

```python
class Trip:
    def __init__(self, city, nights):
        self.city = city
        self.nights = nights

    @staticmethod
    def nights_text(count):
        if count == 1:
            return "1 night"
        return f"{count} nights"

    def summary(self):
        return f"{self.city}, {Trip.nights_text(self.nights)}"


print(Trip.nights_text(1))  # 1 night
print(Trip("Faro", 3).summary())  # Faro, 3 nights
```

`nights_text` needs no object data, so it needs no `self`. You can call it on the class (`Trip.nights_text(1)`), or from inside a method, as `summary` does. A static method is only a way to keep a related helper next to the class. If you find a static method that has nothing to do with the class, make it a normal function in the module instead.

### Which one should I use?

| Kind | First parameter | Use it for |
|---|---|---|
| Method | `self` | an action that uses or changes one object's data: `trip.extend(2)` |
| Property | `self` | a value that looks like an attribute, with a check or a calculation: `trip.total_cost` |
| Class method | `cls` | another way to create an object: `Trip.from_dict(data)` |
| Static method | none | a helper that needs neither the object nor the class: `Trip.nights_text(1)` |

A good question to start with: does the code need an object's data? If yes, it is a method or a property (a property when it reads like a value, a method when it does something). If it creates objects, it is a class method. If it needs neither, a static method or a plain function is enough.

### Putting it together

Here is a `Trip` that uses all four tools:

```python
class Trip:
    def __init__(self, city, nights, price_per_night):
        self.city = city
        self.nights = nights
        self.price_per_night = price_per_night

    @property
    def nights(self):
        return self._nights

    @nights.setter
    def nights(self, value):
        if value < 1:
            raise ValueError("nights must be at least 1")
        self._nights = value

    @property
    def total_cost(self):
        return self.nights * self.price_per_night

    @classmethod
    def from_dict(cls, data):
        return cls(data["city"], data["nights"], data["price_per_night"])

    @staticmethod
    def nights_text(count):
        return "1 night" if count == 1 else f"{count} nights"


records = [
    {"city": "Lisbon", "nights": 4, "price_per_night": 85},
    {"city": "Porto", "nights": 0, "price_per_night": 70},
    {"city": "Faro", "nights": 1, "price_per_night": 60},
]

for record in records:
    try:
        trip = Trip.from_dict(record)
    except ValueError as error:
        print(f"{record['city']}: {error}")
    else:
        nights = Trip.nights_text(trip.nights)
        print(f"{trip.city}: {nights}, {trip.total_cost}")
```

Output:

```text
Lisbon: 4 nights, 340
Porto: nights must be at least 1
Faro: 1 night, 60
```

The bad record is rejected when the object is created, with a clear message, and the loop goes on with the next one. No invalid `Trip` exists anywhere in the program.

## 🛠 Try it

Build on one `Trip` class (`city`, `nights`, `price_per_night`) in exercises 1 to 4.

1. Make `nights` a property with a getter and a setter. The setter raises `ValueError("nights must be at least 1")` for a value below 1. Create `Trip("Lisbon", 4, 85)`, set `trip.nights = 5` and print it. Then try `trip.nights = 0` inside `try` and print the error message. Expected output: `5` and `nights must be at least 1`
2. Add a read-only property `total_cost` (`nights * price_per_night`). Create `Trip("Faro", 3, 60)` and print `trip.total_cost`. Then try `trip.total_cost = 1`, catch `AttributeError` and print `read-only`. Expected output: `180` and `read-only`
3. Add a class method `from_dict(cls, data)`. Create a trip from `{"city": "Porto", "nights": 2, "price_per_night": 70}` and print the city and the total cost on one line. Expected output: `Porto 140`
4. Add a static method `nights_text(count)` that returns `"1 night"` for 1 and `"3 nights"` for 3. Print `Trip.nights_text(1)` and `Trip.nights_text(3)`. Expected output: `1 night` and `3 nights`
5. Write a class `Ticket` that stores its code in `self.__code`. Create `Ticket("X1")`, print `hasattr(ticket, "__code")`, and then print the code through its mangled name. Expected output: `False` and `X1`

:::solution
```python
# 1. - 4.
class Trip:
    def __init__(self, city, nights, price_per_night):
        self.city = city
        self.nights = nights
        self.price_per_night = price_per_night

    @property
    def nights(self):
        return self._nights

    @nights.setter
    def nights(self, value):
        if value < 1:
            raise ValueError("nights must be at least 1")
        self._nights = value

    @property
    def total_cost(self):
        return self.nights * self.price_per_night

    @classmethod
    def from_dict(cls, data):
        return cls(data["city"], data["nights"], data["price_per_night"])

    @staticmethod
    def nights_text(count):
        if count == 1:
            return "1 night"
        return f"{count} nights"


# 1.
trip = Trip("Lisbon", 4, 85)
trip.nights = 5
print(trip.nights)
try:
    trip.nights = 0
except ValueError as error:
    print(error)

# 2.
trip = Trip("Faro", 3, 60)
print(trip.total_cost)
try:
    trip.total_cost = 1
except AttributeError:
    print("read-only")

# 3.
data = {"city": "Porto", "nights": 2, "price_per_night": 70}
trip = Trip.from_dict(data)
print(trip.city, trip.total_cost)

# 4.
print(Trip.nights_text(1))
print(Trip.nights_text(3))


# 5.
class Ticket:
    def __init__(self, code):
        self.__code = code


ticket = Ticket("X1")
print(hasattr(ticket, "__code"))
print(ticket._Ticket__code)
```
:::

## 🧾 Recap

- Encapsulation: a class controls its data, so its objects stay valid.
- A leading underscore (`_trips`) means "internal". `__code` is renamed to `_Ticket__code`, which avoids clashes but doesn't hide data.
- `@property` makes a method read like an attribute. `@nights.setter` runs on assignment and can raise `ValueError`. Assign through the property in `__init__` so the check always runs.
- A property without a setter, such as `total_cost`, is read-only and always up to date.
- `@classmethod` gets `cls` and is used for alternative constructors such as `Trip.from_dict(data)`.
- `@staticmethod` gets neither `self` nor `cls`: a helper that sits in the class.

## ⚠️ Common mistakes

**Using the same name for the property and the stored value.**

```python
class Trip:
    def __init__(self, nights):
        self.nights = nights

    @property
    def nights(self):
        return self.nights

    @nights.setter
    def nights(self, value):
        self.nights = value


Trip(3)
```

You'll see an error like this:

```text
RecursionError: maximum recursion depth exceeded
```

`self.nights = value` calls the setter again, which assigns again, and so on. Store the value in `self._nights`.

**Assigning to a read-only property.**

```python
class Trip:
    def __init__(self, nights):
        self.nights = nights

    @property
    def label(self):
        return f"{self.nights} nights"


trip = Trip(3)
trip.label = "long trip"
```

You'll see an error like this:

```text
AttributeError: property 'label' of 'Trip' object has no setter
```

A property without a setter is read-only. Change the data it is calculated from (`trip.nights`), or add a setter on purpose.

**Calling a property like a method.**

```python
class Trip:
    def __init__(self, nights):
        self.nights = nights

    @property
    def label(self):
        return f"{self.nights} nights"


print(Trip(3).label())
```

You'll see an error like this:

```text
TypeError: 'str' object is not callable
```

`Trip(3).label` already gives the text `"3 nights"`, and `()` tries to call that text. Write `Trip(3).label`.

**Forgetting `cls` or `self` in a class method or method.** A class method needs `cls` as its first parameter: `def from_dict(cls, data)`. Without it, `Trip.from_dict(data)` gives a `TypeError` about too many arguments.

## ❓ Quiz

```quiz
- question: "What does a single leading underscore, as in `self._trips`, tell other programmers?"
  options: ["Python will refuse any access from outside", "The name is internal and should not be used from outside the class", "The attribute is read-only", "The attribute belongs to the class, not to the object"]
  answer: 1
  explanation: "It is a convention. Python doesn't block access, but it marks the name as an implementation detail."
- question: "In `__init__`, why is it useful to write `self.nights = nights` when `nights` is a property with a setter?"
  options: ["It copies the attribute to the class", "It makes the attribute read-only", "It skips the getter", "The setter runs, so a bad value is rejected when the object is created"]
  answer: 3
  explanation: "Assigning to `self.nights` calls the setter, so the same check works at creation and later."
- question: "`trip.total_cost` is a property without a setter. What happens on `trip.total_cost = 100`?"
  options: ["`AttributeError`", "The value is stored and used from then on", "`ValueError`", "Nothing happens, and the assignment is ignored"]
  answer: 0
  explanation: "A property without a setter can't be assigned. Python raises an `AttributeError`."
- question: "What is `cls` in `@classmethod def from_dict(cls, data)` when you call `Trip.from_dict(data)`?"
  options: ["The `data` dictionary", "A new empty `Trip` object", "The `Trip` class itself", "The module that contains `Trip`"]
  answer: 2
  explanation: "A class method gets the class as its first argument, so `cls(...)` creates an object of that class."
- question: "A helper `nights_text(count)` uses no data from the object or the class. Which kind of method fits best?"
  options: ["A normal method with `self`", "A static method", "A property", "A class method"]
  answer: 1
  explanation: "A static method needs neither `self` nor `cls`. It is a plain helper that lives in the class."
```
