---
title: Lists & tuples
summary: Store ordered collections of values, change them safely, and understand what mutable means.
---

## 🎯 Goal

A trip has many stops, a shop has many products, a user has many messages. Whenever you have "many of something", you need a collection. This lesson covers the two ordered collections in Python: lists and tuples.

After this lesson you will be able to:

- create lists, read items by index and take slices;
- add, remove and sort items;
- explain why two names can point to the same list;
- use tuples and unpack them into variables.

## 📖 Explanation

### Creating lists

A **list** is an ordered collection of values in square brackets, separated by commas. The values can be of any type:

```python
stops = ["Lisbon", "Sintra", "Porto"]
numbers = [3, 1, 2]
empty = []
print(stops)       # ['Lisbon', 'Sintra', 'Porto']
print(len(stops))  # 3
```

Each value in a list is called an **item** (or element). `len()` returns the number of items.

### Indexing and slicing

Lists use the same indexes and slices as strings: the first item has index `0`, negative indexes count from the end.

```python
stops = ["Lisbon", "Sintra", "Porto", "Faro"]
print(stops[0])     # Lisbon
print(stops[-1])    # Faro
print(stops[1:3])   # ['Sintra', 'Porto']
print(stops[:2])    # ['Lisbon', 'Sintra']
```

Asking for an index that doesn't exist raises an `IndexError`:

```python
stops = ["Lisbon", "Sintra"]
print(stops[5])
```

You'll see an error like this:

```text
IndexError: list index out of range
```

Unlike strings, lists are **mutable**: you can change them after creation. You can replace an item by assigning to its index:

```python
stops = ["Lisbon", "Sintra", "Porto"]
stops[1] = "Cascais"
print(stops)  # ['Lisbon', 'Cascais', 'Porto']
```

### Changing a list

Lists have **methods** to add and remove items. These methods change the list itself:

```python
stops = ["Lisbon", "Porto"]

stops.append("Faro")         # add to the end
print(stops)                 # ['Lisbon', 'Porto', 'Faro']

stops.insert(1, "Sintra")    # add at index 1
print(stops)                 # ['Lisbon', 'Sintra', 'Porto', 'Faro']

stops.remove("Porto")        # remove the first matching value
print(stops)                 # ['Lisbon', 'Sintra', 'Faro']

last = stops.pop()           # remove and return the last item
print(last)                  # Faro
print(stops)                 # ['Lisbon', 'Sintra']
```

`pop(index)` removes the item at a given index. `remove(value)` raises a `ValueError` if the value is not in the list. To check first, use `in`:

```python
stops = ["Lisbon", "Sintra"]
print("Porto" in stops)   # False
print("Lisbon" in stops)  # True
```

### Sorting

There are two ways to sort, and the difference is important:

- `list.sort()` sorts the list **in place** and returns `None`.
- `sorted(list)` returns a **new** sorted list and leaves the original alone.

```python
distances = [320, 45, 210]

print(sorted(distances))                # [45, 210, 320]
print(distances)                        # [320, 45, 210]

distances.sort()
print(distances)                        # [45, 210, 320]

distances.sort(reverse=True)
print(distances)                        # [320, 210, 45]
```

### Two names, one list

Because lists are mutable, assignment does not copy them. It gives the same list a second name. This is called **aliasing**:

```python
a = ["Lisbon", "Porto"]
b = a
b.append("Faro")
print(a)  # ['Lisbon', 'Porto', 'Faro']
print(a is b)  # True
```

Both `a` and `b` point to **one** list, so a change through one name shows through the other. `is` checks whether two names point to the very same object.

If you want an independent copy, make one explicitly:

```python
a = ["Lisbon", "Porto"]
b = a.copy()    # or list(a), or a[:]
b.append("Faro")
print(a)  # ['Lisbon', 'Porto']
print(b)  # ['Lisbon', 'Porto', 'Faro']
```

:::warning
This is a common source of bugs. When a program changes a list "by accident", look for a place where two names share it.
:::

### Tuples

A **tuple** is like a list, but **immutable**: after you create it, you can't add, remove or replace items. You write tuples with parentheses:

```python
point = (10, 20)
print(point[0])     # 10
print(len(point))   # 2
```

Trying to change a tuple fails:

```python
point = (10, 20)
point[0] = 99
```

You'll see an error like this:

```text
TypeError: 'tuple' object does not support item assignment
```

A tuple with one item needs a trailing comma: `(5,)`. Without the comma, `(5)` is just the number 5 in parentheses.

Use a tuple for a small group of values that belong together and should not change, such as coordinates or a (name, country) pair.

### Unpacking

**Unpacking** assigns the items of a tuple (or list) to several variables in one line:

```python
point = (10, 20)
x, y = point
print(x)  # 10
print(y)  # 20

name, country = ("Lisbon", "Portugal")
print(f"{name} is in {country}")  # Lisbon is in Portugal
```

The number of variables must match the number of items. Unpacking also gives a neat way to swap two variables:

```python
a, b = 1, 2
a, b = b, a
print(a, b)  # 2 1
```

## 🛠 Try it

1. Create a list `stops` with `"Lisbon"`, `"Porto"`, `"Faro"`. Add `"Sintra"` at the end and print the list. Expected output: `['Lisbon', 'Porto', 'Faro', 'Sintra']`.
2. Using the list from step 1, print the first and the last stop on one line. Expected output: `Lisbon Sintra`.
3. Sort `[320, 45, 210]` from the biggest to the smallest without changing the original list, and print the new list. Expected output: `[320, 210, 45]`.
4. Create a tuple `place = ("Porto", 41.15, -8.61)`, unpack it into `name`, `lat`, `lon` and print `Porto at 41.15, -8.61`.

:::solution
```python
# 1.
stops = ["Lisbon", "Porto", "Faro"]
stops.append("Sintra")
print(stops)  # ['Lisbon', 'Porto', 'Faro', 'Sintra']

# 2.
print(stops[0], stops[-1])  # Lisbon Sintra

# 3.
distances = [320, 45, 210]
print(sorted(distances, reverse=True))  # [320, 210, 45]

# 4.
place = ("Porto", 41.15, -8.61)
name, lat, lon = place
print(f"{name} at {lat}, {lon}")  # Porto at 41.15, -8.61
```
:::

## ⚠️ Common mistakes

- **Saving the result of `sort()`.** `stops = stops.sort()` makes `stops` equal to `None`, because `sort()` returns nothing. Write `stops.sort()` on its own, or `stops = sorted(stops)`.
- **Thinking `b = a` makes a copy.** Both names share one list. Use `b = a.copy()` when you need a separate list.
- **Index out of range.** A list with 3 items has indexes `0`, `1` and `2`. `items[3]` raises `IndexError: list index out of range`. The last item is `items[-1]`.
- **Removing a value that isn't there.** `stops.remove("Rome")` raises `ValueError: list.remove(x): x not in list`. Check with `in` first.
- **Forgetting the comma in a one-item tuple.** `(5)` is an `int`. Write `(5,)`.

## ❓ Quiz

```quiz
- question: "What does this code print? `a = [1, 2]; b = a; b.append(3); print(a)`"
  options: ["[1, 2]", "[1, 2, 3]", "[3]"]
  answer: 1
  explanation: "`b = a` doesn't copy the list. Both names point to the same list, so the change shows in `a`."
- question: "What is the value of `x` after `x = [3, 1, 2].sort()`?"
  options: ["`[1, 2, 3]`", "`[3, 1, 2]`", "`None`"]
  answer: 2
  explanation: "`sort()` sorts in place and returns `None`. Use `sorted()` if you want a new list."
- question: What does `["a", "b", "c", "d"][1:3]` return?
  options: ["`['b', 'c']`", "`['a', 'b', 'c']`", "`['b', 'c', 'd']`"]
  answer: 0
  explanation: "The slice starts at index 1 and stops before index 3."
- question: Which statement about tuples is true?
  options: ["You can add items with `append`", "You can't replace an item after creation", "They can only hold numbers"]
  answer: 1
  explanation: "Tuples are immutable, so their items can't be replaced, added or removed."
- question: "After `x, y = (5, 8)`, what is `y`?"
  options: ["5", "13", "8"]
  answer: 2
  explanation: "Unpacking assigns the items in order: `x` gets 5 and `y` gets 8."
```

## 🧾 Recap

- A **list** `[...]` is an ordered, **mutable** collection. Use indexes and slices like with strings.
- `append`, `insert`, `remove` and `pop` change a list. `in` checks if a value is present, `len` counts items.
- `list.sort()` changes the list and returns `None`. `sorted(list)` returns a new list.
- `b = a` creates a second name for the same list (**aliasing**). Use `.copy()` for a separate list.
- A **tuple** `(...)` is ordered and **immutable**. Unpack it with `x, y = point`.
