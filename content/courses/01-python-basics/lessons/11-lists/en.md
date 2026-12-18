---
title: Lists
summary: Store several values in order in one variable, then read, slice, add, change, remove, sort and copy them.
---

## 🎯 Goal

Almost every program works with groups of things: the cities of a trip, the lines of a file, the users of a website. A list keeps such a group together in one variable, in order, and lets you change it as the program runs.

In this lesson you will learn:

- create lists and read items by index and by slice
- check whether a list contains a value with `in`
- change a list: add, replace, remove and sort items
- find the length, the smallest, the largest and the sum
- turn a string into a list with `split()` and back with `join()`
- understand why two names can point to the same list, and how to copy it

## 📖 Explanation

### Creating a list

A **list** is an ordered collection of values, written in square brackets with commas between the items:

```python
cities = ["Lisbon", "Porto", "Faro"]
distances = [320, 45, 280]
print(cities)  # ['Lisbon', 'Porto', 'Faro']
print(type(cities))  # <class 'list'>
```

A list can hold values of different types, and it can be empty. An empty list is `[]`:

```python
mixed = ["Lisbon", 4, 85.5, True]
nothing = []
print(mixed)  # ['Lisbon', 4, 85.5, True]
print(nothing)  # []
```

Python shows strings inside a list with quotes, so you can see which values are text. The order of the items is kept: they stay where you put them, and the same value can appear more than once.

`len()` gives the number of items:

```python
cities = ["Lisbon", "Porto", "Faro"]
print(len(cities))  # 3
print(len([]))  # 0
```

### Reading items: indexing

Items are numbered from **0**, just like the characters of a string in lesson 1.06. Use the index in square brackets. Negative indexes count from the end:

```text
 "Lisbon"  "Porto"  "Faro"
    0         1        2
   -3        -2       -1
```

```python
cities = ["Lisbon", "Porto", "Faro"]
print(cities[0])  # Lisbon
print(cities[2])  # Faro
print(cities[-1])  # Faro
```

If the index does not exist, Python raises an `IndexError` (see "Common mistakes"). For a list of `n` items, the valid indexes are `0` to `n - 1`, and `-1` to `-n`.

### Slicing

A **slice** takes a part of a list. It works exactly as it does for strings: `[start:stop]` includes `start` and stops before `stop`. The result is always a **new list**:

```python
cities = ["Lisbon", "Porto", "Faro", "Sintra", "Braga"]
print(cities[1:3])  # ['Porto', 'Faro']
print(cities[:2])  # ['Lisbon', 'Porto']
print(cities[3:])  # ['Sintra', 'Braga']
print(cities[-2:])  # ['Sintra', 'Braga']
print(cities[::2])  # ['Lisbon', 'Faro', 'Braga']
print(cities[::-1])  # ['Braga', 'Sintra', 'Faro', 'Porto', 'Lisbon']
```

A start, a stop and a step are all optional. As with strings, a slice never fails when the numbers are too large: `cities[3:100]` gives what exists.

### Checking with in

The `in` operator tells you whether a value is in a list. `not in` is the opposite:

```python
cities = ["Lisbon", "Porto", "Faro"]
print("Porto" in cities)  # True
print("Rome" in cities)  # False
print("Rome" not in cities)  # True
```

Matching is exact, so `"porto" in cities` is `False`. For a string, `in` looks for a part of the text. For a list, it looks for a whole item.

### Lists are mutable

A string is immutable, but a list is **mutable**: you can change it after you create it. Assign to an index to replace an item:

```python
cities = ["Lisbon", "Porto", "Faro"]
cities[1] = "Braga"
print(cities)  # ['Lisbon', 'Braga', 'Faro']
```

This is the big difference from strings. The list is changed **in place**: it is the same list, with a different item. Most of the methods below also change the list itself.

### Adding items

`append(item)` adds one item at the end. `insert(index, item)` puts an item at a position, and moves the others to the right. `extend(other_list)` adds all items of another list:

```python
cities = ["Lisbon", "Porto"]
cities.append("Faro")
print(cities)  # ['Lisbon', 'Porto', 'Faro']

cities.insert(1, "Braga")
print(cities)  # ['Lisbon', 'Braga', 'Porto', 'Faro']

cities.extend(["Sintra", "Evora"])
print(cities)  # ['Lisbon', 'Braga', 'Porto', 'Faro', 'Sintra', 'Evora']
```

Be careful with `append` and `extend`. `append` always adds **one** item, even when it is a list:

```python
numbers = [1, 2]
numbers.append([3, 4])
print(numbers)  # [1, 2, [3, 4]]

numbers = [1, 2]
numbers.extend([3, 4])
print(numbers)  # [1, 2, 3, 4]
```

You can also join two lists into a new one with `+`: `[1, 2] + [3, 4]` is `[1, 2, 3, 4]`.

These methods change the list and return `None`. So don't write `cities = cities.append("Faro")`: that would replace your list with `None`.

### Removing items

There are three ways, depending on what you know about the item:

- `remove(value)` deletes the **first item equal to** the value.
- `pop(index)` deletes the item at an index **and returns it**. Without an index, it takes the last item.
- `del list[index]` deletes the item at an index, and returns nothing.

```python
cities = ["Lisbon", "Porto", "Faro", "Sintra", "Braga"]

cities.remove("Faro")
print(cities)  # ['Lisbon', 'Porto', 'Sintra', 'Braga']

last = cities.pop()
print(last)  # Braga
print(cities)  # ['Lisbon', 'Porto', 'Sintra']

first = cities.pop(0)
print(first)  # Lisbon

del cities[0]
print(cities)  # ['Sintra']
```

`pop()` is useful when you also need the removed item. If you try to `remove` a value that is not in the list, you get a `ValueError`, so check with `in` first when you are not sure.

### Finding things

`index(value)` returns the position of the first match, and `count(value)` says how many times a value appears:

```python
stops = ["Lisbon", "Porto", "Lisbon", "Faro"]
print(stops.index("Porto"))  # 1
print(stops.index("Lisbon"))  # 0
print(stops.count("Lisbon"))  # 2
print(stops.count("Rome"))  # 0
```

Like `remove`, `index` raises a `ValueError` when the value is missing. `count` returns `0` instead.

### Sorting

A list has two ways to sort. `sort()` sorts the list **in place** and returns `None`. `sorted()` is a function that returns a **new sorted list** and leaves the original as it was:

```python
distances = [320, 45, 280, 120]

print(sorted(distances))  # [45, 120, 280, 320]
print(distances)  # [320, 45, 280, 120]

distances.sort()
print(distances)  # [45, 120, 280, 320]
```

Both accept `reverse=True` to sort from the largest to the smallest:

```python
distances = [320, 45, 280, 120]
print(sorted(distances, reverse=True))  # [320, 280, 120, 45]
```

Strings are sorted alphabetically, in the order you saw in lesson 1.08, so uppercase letters come first:

```python
print(sorted(["porto", "Faro", "lisbon"]))  # ['Faro', 'lisbon', 'porto']
```

`reverse()` is something else. It doesn't sort. It only turns the list around, in place:

```python
stops = ["Lisbon", "Porto", "Faro"]
stops.reverse()
print(stops)  # ['Faro', 'Porto', 'Lisbon']
```

:::warning
`sort()` returns `None`. If you write `distances = distances.sort()`, you lose your list. Use `distances.sort()` on its own line, or `sorted_list = sorted(distances)`.
:::

:::tip
Use `sorted()` when you still need the original order, and `sort()` when you only need the sorted list. When you are not sure, `sorted()` is the safer choice, because it never changes your data.
:::

### min, max and sum

Three built-in functions work on lists of numbers:

```python
distances = [320, 45, 280, 120]
print(min(distances))  # 45
print(max(distances))  # 320
print(sum(distances))  # 765
print(sum(distances) / len(distances))  # 191.25
```

`min` and `max` also work on a list of strings, using alphabetical order. They fail for an empty list, and `sum` fails when the list contains text.

### split() and join()

Real data often comes as text, for example a line of a file or something a user typed. `split()` is a string method that cuts the string into a list of strings. Without an argument, it splits on any spaces. With an argument, it splits on that text:

```python
print("Lisbon Porto Faro".split())  # ['Lisbon', 'Porto', 'Faro']

line = "Lisbon,Porto,Faro"
print(line.split(","))  # ['Lisbon', 'Porto', 'Faro']
```

`join()` does the opposite. It is a string method too, and you call it on the **separator**. It joins the items of a list into one string:

```python
cities = ["Lisbon", "Porto", "Faro"]
print(", ".join(cities))  # Lisbon, Porto, Faro
print(" -> ".join(cities))  # Lisbon -> Porto -> Faro
print("".join(["a", "b", "c"]))  # abc
```

All items must be strings. The result of `split` always has strings, so to calculate with the parts you must convert them with `int()` or `float()`:

```python
parts = "320,45,280".split(",")
print(parts)  # ['320', '45', '280']
print(int(parts[0]) + int(parts[1]))  # 365
```

### Two names, one list

Because a list can be changed, assignment needs care. This does **not** make a copy:

```python
trip = ["Lisbon", "Porto"]
backup = trip
trip.append("Faro")
print(backup)  # ['Lisbon', 'Porto', 'Faro']
```

A variable doesn't hold the list itself. It holds a reference to it, like a name tag stuck on the list. `backup = trip` puts a second name tag on the **same list**, so a change made through one name is visible through the other. This is called **aliasing**.

To get an independent copy, use `.copy()`, or a full slice `[:]`:

```python
trip = ["Lisbon", "Porto"]
backup = trip.copy()
also_backup = trip[:]
trip.append("Faro")
print(trip)  # ['Lisbon', 'Porto', 'Faro']
print(backup)  # ['Lisbon', 'Porto']
print(also_backup)  # ['Lisbon', 'Porto']
```

Now `backup` is a separate list, and later changes to `trip` don't reach it. You can check whether two names point to the same list with `is`: `trip is backup` is `False` for a copy, and `True` for an alias.

### Nested lists

An item of a list can be another list. For example, a list of trips, each trip being a list of a city and the number of days:

```python
trips = [["Lisbon", 4], ["Porto", 2], ["Faro", 3]]
print(trips[0])  # ['Lisbon', 4]
print(trips[0][0])  # Lisbon
print(trips[2][1])  # 3
print(len(trips))  # 3
```

`trips[0]` is the first inner list, and `trips[0][0]` is the first item of that inner list. You read it from left to right: first item of `trips`, then first item of that.

### Putting it together

A small packing-list manager for the travel journal. It uses most of the methods above:

```python
# file: packing.py
items = ["passport", "charger", "umbrella"]

items.append("camera")
items.insert(0, "tickets")
items.remove("umbrella")
print(items)

items.sort()
print("Sorted:", items)
print("Total items:", len(items))
print("Packed:", "camera" in items)

last_item = items.pop()
print("Removed:", last_item)
print("Packing list:", ", ".join(items))
```

Output:

```text
['tickets', 'passport', 'charger', 'camera']
Sorted: ['camera', 'charger', 'passport', 'tickets']
Total items: 4
Packed: True
Removed: tickets
Packing list: camera, charger, passport
```

First the list is changed with `append`, `insert` and `remove`. Then `sort()` orders it, and `len()` and `in` ask questions about it. `pop()` removes the last item (`tickets` is last after sorting) and returns it, and `join()` builds the final text.

## 🛠 Try it

1. Create `cities = ["Lisbon", "Porto", "Faro"]`. Print the first city, the last city, the first two cities as a list, and the number of cities. Expected output: `Lisbon`, `Faro`, `['Lisbon', 'Porto']` and `3`
2. Add `"Sintra"` to the end of `cities`, insert `"Braga"` at index 1, and print the list. Expected output: `['Lisbon', 'Braga', 'Porto', 'Faro', 'Sintra']`
3. Remove `"Faro"` with `remove()`, then remove the last city with `pop()` and print it, then print the list. Expected output: `Sintra` and `['Lisbon', 'Braga', 'Porto']`
4. Create `distances = [320, 45, 280, 120]`. Print the list sorted from the largest to the smallest (without changing `distances`), then the sum, then the largest value. Expected output: `[320, 280, 120, 45]`, `765` and `320`
5. Split the text `"Lisbon,Porto,Faro"` on the commas into a list `route` and print it. Make a copy `backup` of `route`, add `"Sintra"` to `route`, and print `backup`. Finally, print `route` joined with `" -> "`. Expected output: `['Lisbon', 'Porto', 'Faro']`, `['Lisbon', 'Porto', 'Faro']` and `Lisbon -> Porto -> Faro -> Sintra`

:::solution
```python
# 1.
cities = ["Lisbon", "Porto", "Faro"]
print(cities[0])
print(cities[-1])
print(cities[:2])
print(len(cities))

# 2.
cities.append("Sintra")
cities.insert(1, "Braga")
print(cities)

# 3.
cities.remove("Faro")
print(cities.pop())
print(cities)

# 4.
distances = [320, 45, 280, 120]
print(sorted(distances, reverse=True))
print(sum(distances))
print(max(distances))

# 5.
route = "Lisbon,Porto,Faro".split(",")
print(route)
backup = route.copy()
route.append("Sintra")
print(backup)
print(" -> ".join(route))
```
:::

## 🧾 Recap

- A list holds items in order: `["a", 1, True]`. Indexes start at `0`, and `len()` counts the items. Slices `items[1:3]` give a new list.
- `in` checks whether a value is in the list. Lists are mutable: `items[0] = "x"` changes an item.
- `append`, `insert` and `extend` add items. `remove`, `pop` and `del` take items out. `index` and `count` find them.
- `sort()` sorts in place and returns `None`. `sorted()` returns a new list. `reverse=True` sorts from the largest to the smallest.
- `min()`, `max()` and `sum()` work on lists of numbers.
- `"a,b".split(",")` makes a list from text, and `", ".join(items)` makes text from a list of strings.
- `b = a` makes two names for one list. Use `a.copy()` or `a[:]` for a real copy.

## ⚠️ Common mistakes

**Using an index that doesn't exist.**

```python
cities = ["Lisbon", "Porto"]
print(cities[2])
```

You'll see an error like this:

```text
IndexError: list index out of range
```

A list of 2 items has the indexes `0` and `1`. Use `cities[-1]` for the last item.

**Saving the result of `sort()` or `append()`.**

```python
distances = [320, 45, 280]
distances = distances.sort()
print(distances)  # None
```

These methods change the list and return `None`, so your list is lost. Call `distances.sort()` on its own line, or use `sorted_distances = sorted(distances)`.

**Thinking that `=` copies a list.**

```python
trip = ["Lisbon", "Porto"]
backup = trip
trip.append("Faro")
print(backup)  # ['Lisbon', 'Porto', 'Faro']
```

Both names point to the same list. Make a real copy with `backup = trip.copy()`.

**Removing a value that is not in the list.**

```python
cities = ["Lisbon", "Porto"]
cities.remove("Rome")
```

You'll see an error like this:

```text
ValueError: list.remove(x): x not in list
```

Check with `in` first, using an `if` from lesson 1.09: `if "Rome" in cities:` and then `cities.remove("Rome")` in the block. In lesson 1.19 you will also learn to handle the error with `try`.

**Joining a list that contains numbers.**

```python
distances = [320, 45]
print(", ".join(distances))
```

```text
TypeError: sequence item 0: expected str instance, int found
```

`join()` works only with strings. Convert the numbers first. For example, for one item: `str(distances[0])`. Lesson 1.16 shows a short way to convert a whole list.

## ❓ Quiz

```quiz
- question: "What does `print([10, 20, 30, 40][1:3])` print?"
  options: ["[10, 20, 30]", "[20, 30, 40]", "[20, 30]", "[10, 20]"]
  answer: 2
  explanation: "The slice starts at index 1 and stops before index 3, so it has the items at indexes 1 and 2."
- question: "What does `print(result)` show after `nums = [3, 1, 2]` and `result = nums.sort()`?"
  options: ["[1, 2, 3]", "None", "[3, 1, 2]", "An error"]
  answer: 1
  explanation: "`sort()` changes the list in place and returns `None`. The sorted list is in `nums`, not in `result`."
- question: "After `a = [1, 2]`, `b = a` and `b.append(3)`, what does `print(a)` show?"
  options: ["[1, 2]", "[3]", "[1, 2, 3]"]
  answer: 2
  explanation: "`b = a` doesn't copy the list. Both names point to the same list, so the change is visible through `a`."
- question: "After `x = [1]` and `x.append([2, 3])`, what does `print(x)` show?"
  options: ["[1, 2, 3]", "[1, [2, 3]]", "[[1], [2, 3]]", "[1, 2, 3, None]"]
  answer: 1
  explanation: "`append()` adds exactly one item. Here the item is the list `[2, 3]`. To add both numbers as separate items, use `extend()`."
- question: 'What does `print("-".join("a b c".split()))` print?'
  options: ["a-b-c", "a b c", "-a-b-c-", "['a', 'b', 'c']"]
  answer: 0
  explanation: "`split()` cuts the text at the spaces into `['a', 'b', 'c']`, and `\"-\".join(...)` joins the items with a dash."
```
