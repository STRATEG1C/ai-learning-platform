---
title: Inheritance & polymorphism
summary: Reuse a class with subclasses and super(), override methods, treat different objects the same way, and choose between inheritance and composition.
---

## 🎯 Goal

A journal has flights, train rides and car trips. They share a lot (an origin, a destination, a distance) but each one calculates its cost in its own way. Inheritance lets you write the shared part once, and polymorphism lets one piece of code work with all of them.

In this lesson you will learn:

- create a subclass that inherits attributes and methods from another class
- call the parent with `super()`, and override or extend its methods
- check relationships with `isinstance()` and `issubclass()`
- write code that works with different kinds of objects through the same method
- choose between inheritance ("is a") and composition ("has a")

## 📖 Explanation

### A subclass: the "is a" relationship

Here is a class for any journey. It has what all journeys share:

```python
class Journey:
    def __init__(self, origin, destination, km):
        self.origin = origin
        self.destination = destination
        self.km = km

    def describe(self):
        return f"{self.origin} to {self.destination}, {self.km} km"

    def cost(self):
        return 0


class TrainRide(Journey):
    pass


ride = TrainRide("Lisbon", "Porto", 313)
print(ride.describe())  # Lisbon to Porto, 313 km
print(ride.km)  # 313
```

`class TrainRide(Journey)` creates a **subclass**. `Journey` is its **parent class** (also called the base class or superclass). The subclass **inherits** everything from the parent: the `__init__` that sets the attributes, and the methods `describe()` and `cost()`. With `pass` (lesson 1.09), the subclass adds nothing, and it already works.

Inheritance means **"is a"**: a train ride *is a* journey. Before you use inheritance, say the sentence aloud. If it sounds right, inheritance can fit.

### Adding to the subclass, and super()

A subclass can have its own attributes and methods. A flight also has an airline. It needs its own `__init__`, but the parent's `__init__` already knows how to set the origin, destination and distance. Call it with `super()`:

```python
class Journey:
    def __init__(self, origin, destination, km):
        self.origin = origin
        self.destination = destination
        self.km = km


class Flight(Journey):
    def __init__(self, origin, destination, km, airline):
        super().__init__(origin, destination, km)
        self.airline = airline


flight = Flight("Lisbon", "Madrid", 502, "Iberia")
print(flight.airline)  # Iberia
print(flight.destination)  # Madrid
```

`super()` means "the parent class, for this object". `super().__init__(origin, destination, km)` runs the parent's setup, and then the next line adds what is new. Note that you don't pass `self`: `super()` does that.

:::warning
If you write your own `__init__` in a subclass and forget `super().__init__(...)`, the parent's setup never runs, and the object has no `origin`, `destination` or `km`. Call it first, as a rule.
:::

### Overriding a method

A subclass can **override** a method: it defines a method with the same name, and Python uses the subclass version for its objects.

```python
class Journey:
    def __init__(self, origin, destination, km):
        self.origin = origin
        self.destination = destination
        self.km = km

    def cost(self):
        return 0


class TrainRide(Journey):
    def cost(self):
        return self.km * 0.2


class CarTrip(Journey):
    def cost(self):
        return self.km * 0.12


print(TrainRide("Lisbon", "Porto", 300).cost())  # 60.0
print(CarTrip("Lisbon", "Porto", 300).cost())  # 36.0
print(Journey("Lisbon", "Porto", 300).cost())  # 0
```

Python looks for a method on the object's own class first, then in the parent, and so on up. The first match wins.

Sometimes you want to **extend** a method instead of replacing it: do what the parent does, then add something. Use `super().method()`:

```python
class Journey:
    def __init__(self, origin, destination, km):
        self.origin = origin
        self.destination = destination
        self.km = km

    def describe(self):
        return f"{self.origin} to {self.destination}, {self.km} km"


class Flight(Journey):
    def __init__(self, origin, destination, km, airline):
        super().__init__(origin, destination, km)
        self.airline = airline

    def describe(self):
        base = super().describe()
        return f"{base} by {self.airline}"


flight = Flight("Lisbon", "Madrid", 502, "Iberia")
print(flight.describe())  # Lisbon to Madrid, 502 km by Iberia
```

The flight reuses the parent's text and adds the airline. If the parent's format changes later, the flight follows automatically.

### isinstance(), issubclass() and object

With subclasses, `isinstance()` (lesson 2.01) shows its strength. An object counts as an instance of its own class **and** of every parent:

```python
class Journey:
    pass


class TrainRide(Journey):
    pass


ride = TrainRide()
print(isinstance(ride, TrainRide))  # True
print(isinstance(ride, Journey))  # True
print(type(ride) == Journey)  # False
print(issubclass(TrainRide, Journey))  # True
print(issubclass(Journey, TrainRide))  # False
```

`issubclass(A, B)` checks two classes, not an object. This is why `isinstance()` is better than comparing `type()`: a check for `Journey` also accepts every kind of journey.

Every class in Python inherits, directly or not, from the built-in class `object`. That is where `__init__` and the default `print` output (lesson 2.01) come from:

```python
class Journey:
    pass


print(issubclass(Journey, object))  # True
print(Journey.__bases__)  # (<class 'object'>,)
```

:::note
A class can have more than one parent (multiple inheritance), and Python has a fixed order for searching them (the MRO, method resolution order). It exists, but it is rarely needed, and this course doesn't use it.
:::

### Polymorphism

The word **polymorphism** means "many forms". In code: different kinds of objects answer the same method call, each in its own way. The caller doesn't need to know which kind it has:

```python
class Journey:
    def __init__(self, origin, destination, km):
        self.origin = origin
        self.destination = destination
        self.km = km

    def cost(self):
        return 0


class Flight(Journey):
    def cost(self):
        return 40 + self.km * 0.1


class TrainRide(Journey):
    def cost(self):
        return self.km * 0.2


class CarTrip(Journey):
    def cost(self):
        return self.km * 0.12


journeys = [
    Flight("Lisbon", "Madrid", 500),
    TrainRide("Madrid", "Barcelona", 620),
    CarTrip("Barcelona", "Nice", 600),
]

total = 0
for journey in journeys:
    print(f"{journey.destination}: {journey.cost():.2f}")
    total += journey.cost()
print(f"Total: {total:.2f}")
```

Output:

```text
Madrid: 90.00
Barcelona: 124.00
Nice: 72.00
Total: 286.00
```

One loop, one call `journey.cost()`, three different calculations. If you add a `Ferry` class next month, this loop works without any change. This is the main reason to use classes in bigger programs: new kinds plug in, and old code stays as it is.

### Duck typing

Python doesn't require the objects to share a parent. If an object has the method you call, the call works. This is called **duck typing**, from "if it walks like a duck and quacks like a duck, it is a duck". A class `Hike` with its own `cost()` method would work in the loop above even without `Journey`. Inheritance is one way to get polymorphism in Python, but not the only one. The shared parent is still useful, because it gives the classes shared code and a clear family.

### Composition: "has a"

Inheritance is not for every relationship. A trip is not a flight, but a trip **has** a flight. When the sentence is "has a", store an object inside another object. This is **composition**:

```python
class Flight:
    def __init__(self, origin, destination, price):
        self.origin = origin
        self.destination = destination
        self.price = price


class Trip:
    def __init__(self, city, nights, price_per_night, flight):
        self.city = city
        self.nights = nights
        self.price_per_night = price_per_night
        self.flight = flight

    def cost(self):
        return self.nights * self.price_per_night + self.flight.price


trip = Trip("Madrid", 3, 90, Flight("Lisbon", "Madrid", 120))
print(trip.cost())  # 390
print(trip.flight.destination)  # Madrid
```

If `Trip` inherited from `Flight`, every trip would pretend to have an origin and a price of its own, and the two would be tied together in confusing ways. With composition, each class has one job, and `Trip` uses a `Flight` the way it uses a number or a list. You already did this in lesson 2.01: a `Journal` has a list of `Trip` objects.

A rule of thumb: use inheritance only when the "is a" sentence is true and the subclass can be used anywhere the parent is. When in doubt, prefer composition. It is easier to change later.

## 🛠 Try it

1. Write a class `Journey` with `origin`, `destination` and `km`, and a method `describe()` that returns `"Lisbon to Porto, 313 km"`. Add a subclass `Ferry(Journey)` with only `pass`. Create `Ferry("Lisbon", "Cacilhas", 3)` and print its `describe()`. Expected output: `Lisbon to Cacilhas, 3 km`
2. Add a subclass `Flight(Journey)` with an extra attribute `airline`. Its `__init__` must call `super().__init__()`. Create `Flight("Lisbon", "Madrid", 502, "Iberia")` and print `flight.airline` and `flight.km`. Expected output: `Iberia` and `502`
3. Give `Journey` a method `cost()` that returns `0`. Override it in `TrainRide` (`km * 0.2`) and `CarTrip` (`km * 0.12`). Put `TrainRide("Lisbon", "Porto", 300)` and `CarTrip("Lisbon", "Porto", 300)` in a list and print the total cost in a loop. Expected output: `96.0`
4. Override `describe()` in `Flight` so it returns the parent's text plus `" by Iberia"` (use `super().describe()`). Print it for `Flight("Lisbon", "Madrid", 502, "Iberia")`. Expected output: `Lisbon to Madrid, 502 km by Iberia`
5. With your classes, print `isinstance(flight, Journey)`, `issubclass(Flight, Journey)` and `issubclass(Journey, Flight)`. Expected output: `True`, `True` and `False`

:::solution
```python
# 1.
class Journey:
    def __init__(self, origin, destination, km):
        self.origin = origin
        self.destination = destination
        self.km = km

    def describe(self):
        return f"{self.origin} to {self.destination}, {self.km} km"

    def cost(self):
        return 0


class Ferry(Journey):
    pass


print(Ferry("Lisbon", "Cacilhas", 3).describe())


# 2.
class Flight(Journey):
    def __init__(self, origin, destination, km, airline):
        super().__init__(origin, destination, km)
        self.airline = airline

    # 4. Extend the parent's describe()
    def describe(self):
        return f"{super().describe()} by {self.airline}"


flight = Flight("Lisbon", "Madrid", 502, "Iberia")
print(flight.airline)
print(flight.km)


# 3.
class TrainRide(Journey):
    def cost(self):
        return self.km * 0.2


class CarTrip(Journey):
    def cost(self):
        return self.km * 0.12


journeys = [
    TrainRide("Lisbon", "Porto", 300),
    CarTrip("Lisbon", "Porto", 300),
]
total = 0
for journey in journeys:
    total += journey.cost()
print(total)


# 4.
print(flight.describe())


# 5.
print(isinstance(flight, Journey))
print(issubclass(Flight, Journey))
print(issubclass(Journey, Flight))
```
:::

## 🧾 Recap

- `class Sub(Parent):` makes a subclass that inherits the parent's attributes and methods. Use it for an "is a" relationship.
- `super().__init__(...)` runs the parent's setup, so the subclass only adds what is new.
- A method with the same name overrides the parent's one. `super().method()` lets you extend it instead of replacing it.
- `isinstance(obj, Parent)` is `True` for subclass objects too, and `issubclass(A, B)` compares two classes. Every class inherits from `object`.
- Polymorphism: one loop can call the same method on different kinds of objects. Duck typing needs only that the method exists.
- Composition ("has a") stores an object in an attribute. Prefer it when "is a" doesn't fit.

## ⚠️ Common mistakes

**Forgetting `super().__init__()` in a subclass.**

```python
class Journey:
    def __init__(self, origin, km):
        self.origin = origin
        self.km = km


class Flight(Journey):
    def __init__(self, origin, km, airline):
        self.airline = airline


flight = Flight("Lisbon", 502, "Iberia")
print(flight.km)
```

You'll see an error like this:

```text
AttributeError: 'Flight' object has no attribute 'km'
```

The subclass's `__init__` replaced the parent's, so `km` was never set. Add `super().__init__(origin, km)` at the top.

**Passing `self` to `super().__init__()`.**

```python
class Journey:
    def __init__(self, origin, km):
        self.origin = origin
        self.km = km


class Flight(Journey):
    def __init__(self, origin, km, airline):
        super().__init__(self, origin, km)


Flight("Lisbon", 502, "Iberia")
```

You'll see an error like this:

```text
TypeError: Journey.__init__() takes 3 positional arguments but 4 were given
```

`super()` already knows the object. Write `super().__init__(origin, km)`.

**Using inheritance for a "has a" relationship.**

```python
class Flight:
    def __init__(self, airline):
        self.airline = airline


class Trip(Flight):
    pass
```

A trip is not a kind of flight, so `Trip` would get an `airline` and a flight's behaviour that it doesn't need. Make the flight an attribute (`self.flight = flight`) instead.

**Changing the parent's behaviour by accident.** A method that you override must keep the meaning of the original. If `Journey.cost()` returns a number, `Flight.cost()` should return a number too, not a text. Then code that works with any `Journey` keeps working.

## ❓ Quiz

```quiz
- question: "Which sentence suggests that inheritance is the right choice?"
  options: ["A `Trip` has a `Flight`", "A `Journal` has a list of trips", "A `TrainRide` is a `Journey`", "A `Trip` uses a `Flight` price"]
  answer: 2
  explanation: "Inheritance models an \"is a\" relationship. The other sentences are \"has a\", which fits composition."
- question: "What does `super().__init__(origin, km)` do inside a subclass's `__init__`?"
  options: ["Creates a second object of the parent class", "Runs the parent's setup for the current object", "Deletes the parent's attributes", "Calls `__init__` of the subclass again"]
  answer: 1
  explanation: "`super()` gives access to the parent class for the same object, so its `__init__` sets the shared attributes."
- question: "`ride = TrainRide(...)`, where `TrainRide` is a subclass of `Journey`. What does `isinstance(ride, Journey)` return?"
  options: ["`False`, because `ride` was made from `TrainRide`", "`True`, because an object is an instance of its parents too", "An error, because `isinstance` only accepts one class", "`None`"]
  answer: 1
  explanation: "An object of a subclass counts as an instance of the parent class as well."
- question: "A list holds a `Flight`, a `TrainRide` and a `CarTrip`, each with its own `cost()`. What does `for j in journeys: total += j.cost()` do?"
  options: ["Fails, because the objects have different classes", "Calls `Journey.cost()` for every object", "Calls each object's own version of `cost()`", "Calls only the first object's `cost()`"]
  answer: 2
  explanation: "This is polymorphism: Python picks the method from each object's own class."
- question: "A subclass overrides `describe()` and wants to reuse the parent's text. What does it write?"
  options: ["`return describe()`", "`return super().describe()` and then add to it", "`return self.describe()`", "`return Journey(self)`"]
  answer: 1
  explanation: "`super().describe()` calls the parent's version. `self.describe()` would call the subclass method itself and repeat forever."
```
