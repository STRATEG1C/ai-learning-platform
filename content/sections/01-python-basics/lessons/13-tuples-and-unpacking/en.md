---
title: Tuples & unpacking
summary: Group a few values into a fixed tuple, and unpack tuples and other sequences into separate variables.
---

## 🎯 Goal

Some values belong together and should not change: a coordinate, a date, a city with its country. A tuple keeps such a group in one fixed package, and unpacking lets you take the package apart again in one line.

In this lesson you will learn:

- create tuples and read them like lists
- explain what immutable means and when to choose a tuple
- convert between tuples and lists
- unpack values into several variables, swap two variables and unpack in a `for` loop
- collect the rest of the values with a starred name

## 📖 Explanation

### Creating a tuple

A **tuple** is an ordered collection of values, like a list, but it **cannot be changed** after you create it. It is usually written in round brackets:

```python
point = (38.72, -9.14)
print(point)  # (38.72, -9.14)
print(type(point))  # <class 'tuple'>
```

The brackets are not what makes a tuple. The commas are. You can write a tuple without brackets:

```python
trip = "Lisbon", 4, 320
print(trip)  # ('Lisbon', 4, 320)
```

You already used this in lesson 1.04, when you wrote `a, b = 1, 2`. The right side of that line is a tuple.

An empty tuple is `()`. A tuple with **one** item needs a comma after the item, because round brackets alone are only used to group an expression:

```python
single = (5,)
not_a_tuple = (5)
print(type(single))  # <class 'tuple'>
print(type(not_a_tuple))  # <class 'int'>
```

`(5)` is just the number 5 in brackets. The comma in `(5,)` is what makes it a tuple.

### Reading a tuple

Reading works like it does for lists: indexes start at 0, negative indexes count from the end, and slicing gives a new tuple.

```python
date = (2026, 6, 14)
print(date[0])  # 2026
print(date[-1])  # 14
print(date[1:])  # (6, 14)
print(len(date))  # 3
print(6 in date)  # True
```

A tuple has only two methods. `count()` tells you how many times a value appears, and `index()` gives the position of the first match:

```python
numbers = (1, 2, 2, 3)
print(numbers.count(2))  # 2
print(numbers.index(3))  # 3
```

`index()` raises a `ValueError` when the value is not in the tuple, just like for lists.

### Tuples are immutable

**Immutable** means that the object cannot be changed after it is created. Lists are mutable (lesson 1.11), tuples are immutable. If you try to change an item, Python stops you:

```python
date = (2026, 6, 14)
date[1] = 7
```

You'll see an error like this:

```text
TypeError: 'tuple' object does not support item assignment
```

A tuple also has no `append()`, `remove()` or `sort()`. If you need a different tuple, build a new one and use it instead:

```python
date = (2026, 6, 14)
date = (date[0], 7, date[2])
print(date)  # (2026, 7, 14)
```

This does not change the old tuple. It creates a new one and puts it in the name `date`.

### Tuple or list?

Why use something you can't change? Because that is useful information for the reader and a protection for your data. When you see a tuple, you know it will keep its size and its values.

- Use a **tuple** for a fixed record of a few values that belong together, where each position has its own meaning: a coordinate `(lat, lon)`, a date `(year, month, day)`, a place with its country.
- Use a **list** for a collection of similar items that can grow, shrink or be sorted: the cities of a trip, the lines of a file.

Tuples are also used where Python needs a value that never changes. You will see this in the next lesson, where a tuple can be the key of a dictionary and a list cannot.

### Converting: tuple() and list()

`tuple()` and `list()` convert one into the other. Both accept any collection, including a string:

```python
cities = ["Lisbon", "Porto"]
print(tuple(cities))  # ('Lisbon', 'Porto')
print(list((1, 2, 3)))  # [1, 2, 3]
print(tuple("abc"))  # ('a', 'b', 'c')
```

A common use: turn a tuple into a list, change it, and turn it back into a tuple.

```python
date = (2026, 6, 14)
parts = list(date)
parts[1] = 7
date = tuple(parts)
print(date)  # (2026, 7, 14)
```

### Unpacking

**Unpacking** means taking the items of a tuple (or a list) and putting them into separate variables in one line:

```python
date = (2026, 6, 14)
year, month, day = date
print(year)  # 2026
print(month)  # 6
print(day)  # 14
```

The first variable gets the first item, the second variable gets the second, and so on. This is more readable than `date[0]`, `date[1]` and `date[2]`, because every value gets a name.

It works with any collection, not only tuples. If you don't need some value, the usual name for it is `_`:

```python
city, _, distance = ["Porto", "Portugal", 45]
print(city, distance)  # Porto 45
```

The number of variables must match the number of items. If it doesn't, you get a `ValueError`:

```python
a, b = (1, 2, 3)
```

```text
ValueError: too many values to unpack (expected 2, got 3)
```

Some Python versions leave out the `, got 3` part. The meaning is the same.

```python
a, b, c = (1, 2)
```

```text
ValueError: not enough values to unpack (expected 3, got 2)
```

### Swapping two variables

Unpacking gives a short way to swap two variables. Python first builds the tuple on the right side, and only then puts the values into the names on the left:

```python
start = "Lisbon"
end = "Porto"
start, end = end, start
print(start, end)  # Porto Lisbon
```

In many other languages you need a third, temporary variable for this. In Python you don't.

### Unpacking in a for loop

The loop variable of a `for` loop can be unpacked too. You have already seen this with `enumerate()` and `zip()` in lesson 1.12. Now you know what happens: each round gives one tuple, and Python unpacks it into the names:

```python
places = ["Lisbon", "Porto", "Faro"]
for index, place in enumerate(places, start=1):
    print(index, place)
```

Output:

```text
1 Lisbon
2 Porto
3 Faro
```

The same works for a list of tuples that you wrote yourself:

```python
trips = [("Lisbon", 4), ("Porto", 2), ("Faro", 3)]
for city, nights in trips:
    print(f"{city}: {nights} nights")
```

Output:

```text
Lisbon: 4 nights
Porto: 2 nights
Faro: 3 nights
```

And `zip()` gives tuples, so `for city, nights in zip(cities, nights_list):` is unpacking too.

### Starred unpacking

What if you want the first item and "everything else"? Put a `*` before one name. That name collects all the items that are left, **as a list**:

```python
places = ["Lisbon", "Porto", "Faro", "Sintra"]
first, *rest = places
print(first)  # Lisbon
print(rest)  # ['Porto', 'Faro', 'Sintra']
```

The starred name can be in the middle or at the end as well:

```python
places = ["Lisbon", "Porto", "Faro", "Sintra"]
*start, last = places
print(start)  # ['Lisbon', 'Porto', 'Faro']
print(last)  # Sintra

first, *middle, last = places
print(middle)  # ['Porto', 'Faro']
```

The starred name can be empty: `first, *middle, last = ["a", "b"]` gives `middle` as `[]`. Only one name in a line can have a star.

:::note
Returning several values from a function is also a tuple, and you unpack the result in the same way. You will see that in lesson 1.17.
:::

### Putting it together

A small trip summary. Each trip is a tuple of a city, the number of nights and the price per night. The program unpacks every trip in the loop, adds up the cost, and picks the first and the last city with a starred name:

```python
trips = [
    ("Lisbon", 4, 85.5),
    ("Porto", 2, 70.0),
    ("Faro", 3, 60.0),
]

total = 0
for city, nights, price in trips:
    cost = nights * price
    total += cost
    print(f"{city}: {cost:.2f}")

print(f"Total: {total:.2f}")

first_trip, *other_trips = trips
print("Start:", first_trip[0])
print("Other stops:", len(other_trips))
```

Output:

```text
Lisbon: 342.00
Porto: 140.00
Faro: 180.00
Total: 662.00
Start: Lisbon
Other stops: 2
```

Each trip has the same three positions, so a tuple fits well, and unpacking gives each value a clear name.

## 🛠 Try it

1. Create a tuple `date = (2026, 9, 1)`. Unpack it into `year`, `month` and `day`, and print `1.9.2026` (the day, month and year separated by dots). Expected output: `1.9.2026`
2. Create `a = "Faro"` and `b = "Sintra"`. Swap them in one line and print `a` and `b` on one line. Expected output: `Sintra Faro`
3. Create `trips = [("Lisbon", 320), ("Porto", 45), ("Faro", 280)]`. Loop over it with unpacking and print each trip in the form `Lisbon: 320 km`. Expected output: `Lisbon: 320 km`, `Porto: 45 km` and `Faro: 280 km`
4. Create `stops = ["Lisbon", "Porto", "Faro", "Sintra"]`. With starred unpacking, take the first stop, the last stop and the stops between them, and print the three results on three lines. Expected output: `Lisbon`, `Sintra` and `['Porto', 'Faro']`
5. Create the tuple `coords = (38.72, -9.14)`. Changing the first item with `coords[0] = 40.0` would fail, so write that line as a comment. Then create a new tuple `coords` with `40.0` and the old second item, and print it. Expected output: `(40.0, -9.14)`

:::solution
```python
# 1.
date = (2026, 9, 1)
year, month, day = date
print(f"{day}.{month}.{year}")

# 2.
a = "Faro"
b = "Sintra"
a, b = b, a
print(a, b)

# 3.
trips = [("Lisbon", 320), ("Porto", 45), ("Faro", 280)]
for city, distance in trips:
    print(f"{city}: {distance} km")

# 4.
stops = ["Lisbon", "Porto", "Faro", "Sintra"]
first, *middle, last = stops
print(first)
print(last)
print(middle)

# 5.
coords = (38.72, -9.14)
# coords[0] = 40.0  # TypeError: tuples can't be changed
coords = (40.0, coords[1])
print(coords)
```
:::

## 🧾 Recap

- A tuple is an ordered collection written with commas, usually in round brackets. A tuple with one item needs a comma: `(5,)`.
- You read a tuple like a list: indexes, slices, `len()`, `in`, `count()` and `index()`.
- Tuples are immutable. Changing an item raises a `TypeError`, so you create a new tuple instead.
- Choose a tuple for a fixed record of a few values, and a list for a collection that can change. `tuple()` and `list()` convert one into the other.
- Unpacking `year, month, day = date` gives each item a name. The number of names must match, or you get a `ValueError`. `a, b = b, a` swaps two variables.
- `for a, b in pairs:` unpacks each item of a loop, and `first, *rest = items` collects the remaining items into a list.

## ⚠️ Common mistakes

**Forgetting the comma in a one-item tuple.**

```python
single = ("Lisbon")
print(single[0])  # L
```

`("Lisbon")` is only a string in brackets, so `single[0]` is its first character. Write `("Lisbon",)` to get a tuple with one item.

**Trying to change a tuple.**

```python
date = (2026, 6, 14)
date.append(15)
```

You'll see an error like this:

```text
AttributeError: 'tuple' object has no attribute 'append'
```

A tuple has no methods that change it. If you need to add or change items, use a list, or create a new tuple.

**Using the wrong number of variables.**

```python
city, country = ("Porto", "Portugal", 45)
```

You'll see an error like this:

```text
ValueError: too many values to unpack (expected 2, got 3)
```

Give one name to every item. If you don't need some of them, use `_` for them, or collect them with a starred name: `city, country, *_ = ...`.

**Expecting a starred name to be a tuple.**

```python
first, *rest = ("Lisbon", "Porto", "Faro")
print(rest)  # ['Porto', 'Faro']
```

The starred name is always a list, even when you unpack a tuple. Use `tuple(rest)` if you need a tuple.

## ❓ Quiz

```quiz
- question: "What is the type of `x = (7)`?"
  options: ["`tuple`", "`list`", "`int`"]
  answer: 2
  explanation: "Round brackets alone only group an expression. The comma makes a tuple, so a one-item tuple is `(7,)`."
- question: "What happens when you run `point = (1, 2)` and then `point[0] = 5`?"
  options: ["`point` becomes `(5, 2)`", "A `TypeError` is raised, because a tuple cannot be changed", "`point` becomes `(5,)`", "A `ValueError` is raised, because the tuple has two items"]
  answer: 1
  explanation: "Tuples are immutable, so item assignment raises a `TypeError`."
- question: "After `a, b = 1, 2` and then `a, b = b, a`, what does `print(a, b)` print?"
  options: ["`1 2`", "`2 1`", "`2 2`", "`1 1`"]
  answer: 1
  explanation: "Python builds the tuple `(b, a)` = `(2, 1)` first, and then puts the values into `a` and `b`. The two variables are swapped."
- question: "What is `middle` after `first, *middle, last = [1, 2, 3, 4]`?"
  options: ["`(2, 3)`", "`[2, 3]`", "`2`", "`[1, 2, 3]`"]
  answer: 1
  explanation: "A starred name collects the items between the other names, and it is always a list."
- question: "Which data fits a tuple better than a list?"
  options: ["The cities of a trip, which you add to during planning", "The lines of a file, which you read one by one", "A date as year, month and day, where each position has its own meaning", "The users who sign in, which changes all the time"]
  answer: 2
  explanation: "A date is a fixed record of a few values, where each position has a meaning. The other examples are collections that grow or change."
```
