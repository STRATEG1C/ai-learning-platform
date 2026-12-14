---
title: Scope & flexible arguments
summary: Learn which variables a function can see, avoid the mutable default trap, accept any number of arguments with *args and **kwargs, and use lambda.
---

## 🎯 Goal

Functions are small worlds of their own, and some bugs come from not knowing what a function can see and change. This lesson shows the rules, the traps that surprise beginners, and the tools for functions that accept a flexible set of arguments.

In this lesson you will learn:

- tell local and global variables apart, and know why `global` is rarely a good idea
- predict what happens when a function changes a list it receives
- avoid the mutable default argument trap
- accept any number of arguments with `*args` and `**kwargs`, and unpack collections into a call
- write a `lambda` and use it as `key=` for sorting

## 📖 Explanation

### Local variables

A variable that you create inside a function is **local**: it exists only while the function runs, and only the function can see it. The parameters are local too.

```python
def hotel_cost(nights):
    nightly_fee = 85
    return nights * nightly_fee


print(hotel_cost(3))  # 255
print(nightly_fee)
```

You'll see an error like this:

```text
NameError: name 'nightly_fee' is not defined
```

After the function ends, `nightly_fee` is gone. This is good: functions can't break each other's variables by accident. Two functions can both use a variable named `total` without any conflict.

The place where a name is visible is called its **scope**. Names that you create outside every function, at the top of the file, are **global**: they are visible everywhere in the file.

### Reading a global variable

A function can **read** a global variable:

```python
price_per_night = 85


def hotel_cost(nights):
    return nights * price_per_night


print(hotel_cost(3))  # 255
```

Python looks for `price_per_night` first inside the function, and then outside it. It finds the global one.

This works, but it hides a connection: the result of `hotel_cost(3)` depends on something that is not in its parameters. It is easier to understand, and to test, when the price is passed in as an argument.

### Assigning creates a new local variable

When you **assign** to a name inside a function, Python makes a new local variable, even if a global variable with the same name exists:

```python
counter = 0


def reset():
    counter = 10
    print(counter)  # 10


reset()
print(counter)  # 0
```

The function changed its own `counter`, and the global one is still 0. Sometimes this causes a confusing error. If a function **reads and then assigns** the same name, Python treats the name as local in the whole function, so the read has nothing to read:

```python
trips_count = 0


def add_trip():
    trips_count = trips_count + 1


add_trip()
```

You'll see an error like this:

```text
UnboundLocalError: cannot access local variable 'trips_count' where it is not associated with a value
```

### The global statement, and why to avoid it

The statement `global name` tells Python that the name inside the function means the global variable:

```python
trips_count = 0


def add_trip():
    global trips_count
    trips_count = trips_count + 1


add_trip()
add_trip()
print(trips_count)  # 2
```

It works, but `global` makes programs hard to follow: any function can change the variable at any time, and when the value is wrong, you must search the whole program for the cause.

The better way is to **pass values in** as arguments and **return results out**:

```python
def add_trip(trips_count):
    return trips_count + 1


trips_count = 0
trips_count = add_trip(trips_count)
trips_count = add_trip(trips_count)
print(trips_count)  # 2
```

Now everything the function uses and produces is visible in the call.

### Mutable arguments

Lesson 1.11 showed that two names can point to the same list. The same happens with an argument: the parameter and the caller's variable point to the **same** list, not to a copy. If the function changes the list, the caller's list changes too:

```python
def add_stop(stops):
    stops.append("Faro")


route = ["Lisbon", "Porto"]
add_stop(route)
print(route)  # ['Lisbon', 'Porto', 'Faro']
```

Sometimes that is exactly what you want. But it can surprise a reader, so make it clear in the name or in the docstring. If you don't want to change the caller's list, work on a copy, or build a new list and return it:

```python
def with_stop(stops, stop):
    return stops + [stop]


route = ["Lisbon", "Porto"]
longer = with_stop(route, "Faro")
print(route)  # ['Lisbon', 'Porto']
print(longer)  # ['Lisbon', 'Porto', 'Faro']
```

`stops + [stop]` creates a new list, so `route` is not touched. Note the difference: **changing** the object (`append`) is visible to the caller, but **assigning a new object** to the parameter (`stops = stops + [stop]`) only changes the local name.

This applies to every mutable value: lists, dictionaries and sets. Numbers, strings and tuples can't be changed, so they are safe.

### The mutable default argument trap

Default values (lesson 1.17) are created **once**, when the function is defined, and not at each call. If the default is a list, all calls share the same list:

```python
def add_stop(stop, stops=[]):
    stops.append(stop)
    return stops


print(add_stop("Lisbon"))  # ['Lisbon']
print(add_stop("Porto"))  # ['Lisbon', 'Porto']
```

The second call was expected to give `['Porto']`, but the list from the first call is still there. The fix is to use `None` as the default and create the list inside the function:

```python
def add_stop(stop, stops=None):
    if stops is None:
        stops = []
    stops.append(stop)
    return stops


print(add_stop("Lisbon"))  # ['Lisbon']
print(add_stop("Porto"))  # ['Porto']
```

Now each call without a list starts with a new empty list. Use the same fix for `{}` and for any other mutable default.

### *args: any number of positional arguments

A parameter with a `*` before its name collects all the extra positional arguments into a **tuple**:

```python
def total_nights(*nights):
    print(nights)
    return sum(nights)


print(total_nights(4, 2, 3))
```

Output:

```text
(4, 2, 3)
9
```

You can call `total_nights()` with no arguments, or with a hundred. By convention the name is `args`, but a name that tells the content (`nights`) is better. The starred parameter must come after the normal ones: `def trip(city, *stops):`.

### **kwargs: any number of keyword arguments

A parameter with `**` collects the extra keyword arguments into a **dictionary**:

```python
def trip_info(city, **details):
    print(city, details)


trip_info("Lisbon", nights=4, price=85.5)
```

Output:

```text
Lisbon {'nights': 4, 'price': 85.5}
```

The usual name is `kwargs` (keyword arguments). It is useful for options that may or may not be given. In a definition, the order is: normal parameters, then `*args`, then `**kwargs`.

### Unpacking into a call

The `*` and `**` signs work in the opposite direction too, in a **call**: `*` spreads a list or tuple into positional arguments, and `**` spreads a dictionary into keyword arguments:

```python
def trip_summary(city, nights, price):
    return f"{city}: {nights} nights at {price}"


parts = ["Lisbon", 4, 85.5]
print(trip_summary(*parts))  # Lisbon: 4 nights at 85.5

options = {"city": "Porto", "nights": 2, "price": 70}
print(trip_summary(**options))  # Porto: 2 nights at 70
```

`trip_summary(*parts)` is the same as `trip_summary("Lisbon", 4, 85.5)`. The keys of the dictionary must match the parameter names. You can also use it with built-in functions: `print(*["a", "b", "c"])` prints `a b c`.

### lambda: a small nameless function

A **lambda** is a function written in one line, without a name and without `return`. After `lambda` come the parameters, a colon, and one expression, which is the result:

```python
double = lambda x: x * 2
print(double(5))  # 10
```

This is the same as `def double(x): return x * 2`. Don't store a lambda in a name like this. If a function needs a name, use `def`. A lambda is for a small function that you need in one place, as an argument of another function.

The most common use is the `key=` argument of `sorted()`, `min()` and `max()`. In lesson 1.11 you sorted numbers and strings. But how do you sort trips, which are dictionaries? With `key=`, you give a function, and Python calls it for every item and sorts by the result. Give the function itself, without brackets:

```python
journal = [
    {"city": "Lisbon", "distance": 320},
    {"city": "Porto", "distance": 45},
    {"city": "Faro", "distance": 280},
]

by_distance = sorted(journal, key=lambda trip: trip["distance"])
print([trip["city"] for trip in by_distance])  # ['Porto', 'Faro', 'Lisbon']

farthest = max(journal, key=lambda trip: trip["distance"])
print(farthest["city"])  # Lisbon

nearest = min(journal, key=lambda trip: trip["distance"])
print(nearest["city"])  # Porto
```

`lambda trip: trip["distance"]` means "given a trip, return its distance". `sorted()` calls it for every trip and puts the trips in the order of these numbers. `reverse=True` works here too. An existing function can be a key as well, for example `sorted(cities, key=len)` sorts the cities by length.

### Putting it together

A journal with functions that use these ideas. The first function accepts any number of extra details. The second accepts any number of distances, and the last part sorts the trips:

```python
def make_trip(city, distance, **extras):
    """Return a trip as a dictionary, with optional extra details."""
    trip = {"city": city, "distance": distance}
    trip.update(extras)
    return trip


def total_distance(*distances):
    """Return the sum of any number of distances."""
    return sum(distances)


def add_trip(journal, trip):
    """Return a new journal with the trip added."""
    return journal + [trip]


journal = []
journal = add_trip(journal, make_trip("Lisbon", 320, nights=4))
journal = add_trip(journal, make_trip("Porto", 45))
journal = add_trip(journal, make_trip("Faro", 280, nights=3, rain=True))

print(journal[2])
print(total_distance(*[trip["distance"] for trip in journal]))

by_distance = sorted(journal, key=lambda trip: trip["distance"])
for trip in by_distance:
    print(f"{trip['city']}: {trip['distance']} km")
```

Output:

```text
{'city': 'Faro', 'distance': 280, 'nights': 3, 'rain': True}
645
Porto: 45 km
Faro: 280 km
Lisbon: 320 km
```

`add_trip()` returns a new journal and doesn't change the old one, so it is clear what it does. The `*` in the call spreads the list of distances into separate arguments.

## 🛠 Try it

1. Write a function `describe()` that creates a variable `message = "inside"` and prints it. Call it, and then try to print `message` after the call. Write the line that prints it after the call as a comment, with the error name. Expected output: `inside`
2. Write a function `add_city(city, cities=None)` that returns a list with the city added, using the `None` fix for the default. Print `add_city("Lisbon")` and `add_city("Porto")`. Expected output: `['Lisbon']` and `['Porto']`
3. Write a function `shout_all(*words)` that returns the words in uppercase as a list. Print `shout_all("faro", "porto")`. Then call it with the list `["lisbon", "sintra"]`, using `*`, and print the result. Expected output: `['FARO', 'PORTO']` and `['LISBON', 'SINTRA']`
4. Write a function `show(city, **details)` that prints the city and then each detail in the form `key=value`. Call `show("Lisbon", nights=4, price=85)`. Expected output: `Lisbon`, `nights=4` and `price=85`
5. Create `trips = [("Lisbon", 320), ("Porto", 45), ("Faro", 280)]`. With `sorted()` and a `lambda`, sort by distance from the largest to the smallest, and print the list of city names. Then print the name of the nearest city with `min()`. Expected output: `['Lisbon', 'Faro', 'Porto']` and `Porto`

:::solution
```python
# 1.
def describe():
    message = "inside"
    print(message)


describe()
# print(message)  # NameError: name 'message' is not defined


# 2.
def add_city(city, cities=None):
    if cities is None:
        cities = []
    cities.append(city)
    return cities


print(add_city("Lisbon"))
print(add_city("Porto"))


# 3.
def shout_all(*words):
    return [word.upper() for word in words]


print(shout_all("faro", "porto"))
print(shout_all(*["lisbon", "sintra"]))


# 4.
def show(city, **details):
    print(city)
    for key, value in details.items():
        print(f"{key}={value}")


show("Lisbon", nights=4, price=85)

# 5.
trips = [("Lisbon", 320), ("Porto", 45), ("Faro", 280)]
by_distance = sorted(trips, key=lambda trip: trip[1], reverse=True)
print([city for city, distance in by_distance])
print(min(trips, key=lambda trip: trip[1])[0])
```
:::

## 🧾 Recap

- Variables created in a function are local. Global variables can be read inside a function, but assigning to a name makes a new local variable.
- `global` lets a function change a global variable, but it is better to pass values in as arguments and return results.
- A function that changes a list, dictionary or set it receives changes the caller's object. Work on a copy or return a new one if you don't want that.
- Never use a mutable default such as `items=[]`. Use `items=None` and create the list inside the function.
- `*args` collects extra positional arguments in a tuple, and `**kwargs` collects extra keyword arguments in a dictionary. In a call, `*` and `**` spread a list and a dictionary.
- `lambda x: expression` is a small nameless function. Its main use is `key=` for `sorted()`, `min()` and `max()`.

## ⚠️ Common mistakes

**Changing a global variable without `global`.**

```python
total = 0


def add(n):
    total += n


add(5)
```

You'll see an error like this:

```text
UnboundLocalError: cannot access local variable 'total' where it is not associated with a value
```

The assignment makes `total` local, and it has no value yet. Pass `total` in and return the new value: `total = add(total, 5)`.

**Using a list as a default value.**

```python
def add_stop(stop, stops=[]):
    stops.append(stop)
    return stops


add_stop("Lisbon")
print(add_stop("Porto"))  # ['Lisbon', 'Porto']
```

All calls share one list. Use `stops=None` and write `stops = []` inside the function when it is `None`.

**Forgetting that a function changed your list.**

```python
distances = [320, 45, 280]


def sort_distances(numbers):
    numbers.sort()


sort_distances(distances)
print(distances)  # [45, 280, 320]
```

`sort()` changed the caller's list, because the function got the same list and not a copy. Use `sorted(numbers)` and `return` if you need to keep the original.

**Passing the list instead of spreading it into `*args`.**

```python
def total_nights(*nights):
    return sum(nights)


print(total_nights([4, 2, 3]))
```

You'll see an error like this:

```text
TypeError: unsupported operand type(s) for +: 'int' and 'list'
```

The function got one argument, the whole list, so `nights` is `([4, 2, 3],)`. Spread the list with `*`: `total_nights(*[4, 2, 3])`.

**Calling the function in `key=`.**

```python
distances = [320, 45, 280]
print(sorted(distances, key=abs()))
```

You'll see an error like this:

```text
TypeError: abs() takes exactly one argument (0 given)
```

`key` needs the function itself, without brackets: `key=abs`. Python calls it for each item.

## ❓ Quiz

```quiz
- question: "A global `x = 1` exists. A function `f()` contains only the line `x = 2`. What does `print(x)` show after you call `f()`?"
  options: ["`2`", "`1`", "`None`", "An error"]
  answer: 1
  explanation: "Assigning inside `f()` creates a new local `x`. The global `x` is not changed, so it is still `1`."
- question: "Why does `def add(item, items=[])` cause bugs?"
  options: ["`items` can't be a list", "A default value must be a number", "The default list is created once and shared by all calls", "The list is deleted after the first call"]
  answer: 2
  explanation: "A default is created when the function is defined. A mutable default keeps its changes between calls."
- question: "What is the type of `args` in `def f(*args):` when you call `f(1, 2)`?"
  options: ["`list`", "`dict`", "`set`", "`tuple`"]
  answer: 3
  explanation: "`*args` collects the extra positional arguments into a tuple."
- question: "A function runs `items.append(1)` on the list that it received as a parameter. What happens to the caller's list?"
  options: ["It is also changed, because both names point to the same list", "It is not changed, because the function got a copy", "It is replaced by `None`", "Python raises an error"]
  answer: 0
  explanation: "Arguments are not copied. The parameter and the caller's variable point to the same list, so `append()` is visible to the caller."
- question: "Which call returns the trip with the smallest distance, if `trips` is a list of dictionaries with a `\"distance\"` key?"
  options: ["`min(trips, key=\"distance\")`", "`min(trips, lambda t: t[\"distance\"])`", "`min(trips, key=lambda t: t[\"distance\"])`"]
  answer: 2
  explanation: "`key=` needs a function that gives the value to compare. The lambda gets a trip and returns its distance."
```
