---
title: Sets
summary: Keep unique items in a set, remove duplicates from a list, and combine or compare sets with union, intersection and difference.
---

## 🎯 Goal

Sometimes you don't care how often something appears or in which order, only whether it is there: the countries you have visited, the tags of a post, the users who logged in today. A set stores each item once and answers "is it in there?" very fast.

In this lesson you will learn:

- create sets and explain how they differ from lists
- remove duplicates from a list with `set()`
- add and remove items safely
- combine and compare sets with `|`, `&`, `-` and `^`
- decide when to use a set and when a list

## 📖 Explanation

### Creating a set

A **set** is a collection of **unique** items with **no order**. It is written in curly brackets, like a dictionary, but with single values and no colons:

```python
visited = {"Lisbon", "Porto", "Faro", "Porto"}
print(len(visited))  # 3
print("Porto" in visited)  # True
```

The second `"Porto"` is ignored, because a set keeps each value once. `len()` counts the unique items.

A set has no order, so it has no positions. You can't use an index like `visited[0]`, and the order in which Python prints a set can change from one run to another. To show a set in a stable order, sort it. `sorted()` returns a list:

```python
visited = {"Lisbon", "Porto", "Faro"}
print(sorted(visited))  # ['Faro', 'Lisbon', 'Porto']
```

Like dictionary keys, the items of a set must be values that can't change: strings, numbers, tuples. A list can't be an item of a set.

### The empty set

`{}` is an **empty dictionary**, not an empty set, because dictionaries came first. To create an empty set, use `set()`:

```python
empty_dict = {}
empty_set = set()
print(type(empty_dict))  # <class 'dict'>
print(type(empty_set))  # <class 'set'>
```

`set()` also converts any collection into a set. It takes the items of a list, a tuple or a string, and keeps each one once:

```python
print(sorted(set("lisbon")))  # ['b', 'i', 'l', 'n', 'o', 's']
```

### Removing duplicates

The best-known use of a set is removing duplicates from a list:

```python
visits = ["Lisbon", "Porto", "Lisbon", "Faro", "Porto"]
unique = list(set(visits))
print(len(unique))  # 3
```

`set(visits)` removes the duplicates, and `list()` turns the result back into a list. But the **order is lost**: the items of `unique` can be in any order. If you need an order, sort the result:

```python
visits = ["Lisbon", "Porto", "Lisbon", "Faro", "Porto"]
print(sorted(set(visits)))  # ['Faro', 'Lisbon', 'Porto']
```

If you need to keep the original order of first appearance, a set alone is not the right tool.

### Adding and removing

`add()` puts one item in. If the item is already there, nothing happens:

```python
visited = {"Lisbon", "Porto"}
visited.add("Faro")
visited.add("Porto")
print(sorted(visited))  # ['Faro', 'Lisbon', 'Porto']
```

There are two ways to remove an item. `remove()` raises a `KeyError` when the item is missing, and `discard()` does nothing:

```python
visited = {"Lisbon", "Porto"}
visited.discard("Rome")  # fine: nothing happens
visited.remove("Porto")
print(visited)  # {'Lisbon'}
visited.remove("Rome")
```

You'll see an error like this:

```text
KeyError: 'Rome'
```

Use `remove()` when a missing item is a bug you want to see, and `discard()` when it does not matter.

### Checking with in

`in` works as it does for lists and dictionaries:

```python
visited = {"Lisbon", "Porto", "Faro"}
print("Faro" in visited)  # True
print("Rome" in visited)  # False
```

For a big collection, a set is much faster than a list. To find an item, a list looks at the items one by one, and the time grows with the size of the list. A set jumps almost straight to the place where the item would be, so the time is nearly the same for ten items and for ten million.

### Set operations

Sets support the operations you know from school mathematics. They are a good way to compare two groups. Here are the countries two friends have visited:

```python
anna = {"Portugal", "Spain", "France", "Italy"}
ben = {"Spain", "Italy", "Greece"}

print(sorted(anna | ben))  # ['France', 'Greece', 'Italy', 'Portugal', 'Spain']
print(sorted(anna & ben))  # ['Italy', 'Spain']
print(sorted(anna - ben))  # ['France', 'Portugal']
print(sorted(anna ^ ben))  # ['France', 'Greece', 'Portugal']
```

| Operator | Method | Result |
|---|---|---|
| `a \| b` | `a.union(b)` | all items that are in `a` or in `b` (or both) |
| `a & b` | `a.intersection(b)` | items that are in **both** |
| `a - b` | `a.difference(b)` | items that are in `a` but **not** in `b` |
| `a ^ b` | `a.symmetric_difference(b)` | items that are in **one** of them, but not in both |

In the example, `anna & ben` is "countries that both visited", and `anna - ben` is "countries only Anna visited". Note that `-` depends on the order: `ben - anna` is a different set.

The methods do the same as the operators. A method also accepts any collection, not only a set, for example `anna.union(["Greece", "Malta"])`.

To check if one set is completely inside another, use `issubset()`:

```python
anna = {"Portugal", "Spain", "France", "Italy"}
print({"Spain", "Italy"}.issubset(anna))  # True
print({"Spain", "Greece"}.issubset(anna))  # False
```

### Set or list?

Choose by what you need:

- Use a **list** when the order matters, when the same value can appear several times, or when you need positions (`items[0]`).
- Use a **set** when you only care whether something is there, when each value should appear once, or when you compare groups of values.

You can combine both. A common pattern: collect items in a list, and convert to a set at the moment you need to remove duplicates or compare.

### Putting it together

Two travelers plan a trip. The program finds the places they both want to see, the places only one of them wants, and checks the plan for duplicates in the list:

```python
anna_wants = ["Lisbon", "Porto", "Faro", "Porto"]
ben_wants = ["Porto", "Sintra", "Lisbon"]

anna_set = set(anna_wants)
ben_set = set(ben_wants)

print("Duplicates in Anna's list:", len(anna_wants) - len(anna_set))
print("Both want:", sorted(anna_set & ben_set))
print("Only Anna:", sorted(anna_set - ben_set))
print("Only Ben:", sorted(ben_set - anna_set))
print("All places:", len(anna_set | ben_set))
```

Output:

```text
Duplicates in Anna's list: 1
Both want: ['Lisbon', 'Porto']
Only Anna: ['Faro']
Only Ben: ['Sintra']
All places: 4
```

The difference between the length of the list and the length of its set tells you how many items were repeated.

## 🛠 Try it

1. Create the list `cities = ["Faro", "Lisbon", "Faro", "Porto", "Lisbon"]`. Remove the duplicates and print the unique cities in alphabetical order. Expected output: `['Faro', 'Lisbon', 'Porto']`
2. Create an empty set `seen` with `set()`. Add `"Lisbon"` twice and `"Porto"` once, then print the number of items. Expected output: `2`
3. With `seen`, remove `"Rome"` in a way that does not raise an error, then remove `"Porto"` and print `seen`. Expected output: `{'Lisbon'}`
4. Create `anna = {"Portugal", "Spain", "France"}` and `ben = {"Spain", "Greece"}`. Print, as sorted lists, the countries both visited and the countries only Anna visited. Expected output: `['Spain']` and `['France', 'Portugal']`
5. Print whether `{"Spain"}` is a subset of `anna`, and then print the sorted list of all countries that either of them visited. Expected output: `True` and `['France', 'Greece', 'Portugal', 'Spain']`

:::solution
```python
# 1.
cities = ["Faro", "Lisbon", "Faro", "Porto", "Lisbon"]
print(sorted(set(cities)))

# 2.
seen = set()
seen.add("Lisbon")
seen.add("Lisbon")
seen.add("Porto")
print(len(seen))

# 3.
seen.discard("Rome")
seen.remove("Porto")
print(seen)

# 4.
anna = {"Portugal", "Spain", "France"}
ben = {"Spain", "Greece"}
print(sorted(anna & ben))
print(sorted(anna - ben))

# 5.
print({"Spain"}.issubset(anna))
print(sorted(anna | ben))
```
:::

## 🧾 Recap

- A set stores unique items with no order, in curly brackets. It has no indexes, and the order of a printed set can change, so use `sorted()` to show it.
- `{}` is an empty dictionary. An empty set is `set()`.
- `list(set(items))` removes duplicates, but the order is lost.
- `add()` adds an item. `remove()` raises a `KeyError` for a missing item, and `discard()` doesn't.
- `in` is very fast for sets, even for big ones.
- `|` (`union`), `&` (`intersection`), `-` (`difference`) and `^` (`symmetric_difference`) combine and compare sets, and `issubset()` checks if one set is inside another.
- Use a list when order or repeated values matter, and a set for uniqueness, fast checks and comparing groups.

## ⚠️ Common mistakes

**Creating an empty set with `{}`.**

```python
seen = {}
seen.add("Lisbon")
```

You'll see an error like this:

```text
AttributeError: 'dict' object has no attribute 'add'
```

`{}` is a dictionary. Write `seen = set()`.

**Reading a set by position.**

```python
visited = {"Lisbon", "Porto"}
print(visited[0])
```

You'll see an error like this:

```text
TypeError: 'set' object is not subscriptable
```

A set has no order and no positions. Convert it with `sorted(visited)` if you need a list, and then read from the list.

**Putting a list into a set.**

```python
groups = {["Lisbon", "Porto"], ["Faro"]}
```

You'll see an error like this:

```text
TypeError: cannot use 'list' as a set element (unhashable type: 'list')
```

Older Python versions show only `TypeError: unhashable type: 'list'`. Items of a set can't change, and a list can. Use tuples: `{("Lisbon", "Porto"), ("Faro",)}`.

**Relying on the order of a set.**

```python
unique = list(set(["Lisbon", "Porto", "Faro"]))
print(unique[0])  # can be any of the three
```

The order can be different on another run. When the order matters, use `sorted(...)`, or keep a list.

## ❓ Quiz

```quiz
- question: "What does `print(len({1, 2, 2, 3, 3, 3}))` print?"
  options: ["`6`", "`3`", "`2`", "`1`"]
  answer: 1
  explanation: "A set keeps each value once, so the set is `{1, 2, 3}` and its length is 3."
- question: "How do you create an empty set?"
  options: ["`{}`", "`[]`", "`set()`", "`()`"]
  answer: 2
  explanation: "`{}` creates an empty dictionary. An empty set must be created with `set()`."
- question: "What is the difference between `remove(\"Rome\")` and `discard(\"Rome\")` when `\"Rome\"` is not in the set?"
  options: ["`remove()` raises a `KeyError`, and `discard()` does nothing", "`discard()` raises a `KeyError`, and `remove()` does nothing", "Both raise a `KeyError`", "Both do nothing"]
  answer: 0
  explanation: "`remove()` treats a missing item as an error. `discard()` is the quiet version."
- question: "With `a = {1, 2, 3}` and `b = {2, 3, 4}`, what does `sorted(a - b)` give?"
  options: ["`[2, 3]`", "`[4]`", "`[1]`", "`[1, 4]`"]
  answer: 2
  explanation: "`a - b` keeps the items that are in `a` but not in `b`. Only `1` fits."
- question: "You need to remove the duplicates from a list and keep the items sorted. Which code does it?"
  options: ["`set(items)`", "`sorted(set(items))`", "`list(items.set())`"]
  answer: 1
  explanation: "`set(items)` removes the duplicates, but a set has no order. `sorted()` returns a sorted list of the items."
```
