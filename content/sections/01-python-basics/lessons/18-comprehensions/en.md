---
title: Comprehensions
summary: Build lists, dicts and sets in one readable line, and know when a plain loop is better.
---

## 🎯 Goal

In lesson 1.14 you built lists with a loop and `append`. Python has a shorter way for the common case: a **comprehension**. It is one of the most "Pythonic" features, and you will see it everywhere in real code.

After this lesson you will be able to:

- write list comprehensions with and without a condition;
- write dict and set comprehensions;
- decide when a plain `for` loop is clearer.

## 📖 Explanation

### From a loop to a list comprehension

Here is a loop that builds a list of squares:

```python
squares = []
for n in range(1, 6):
    squares.append(n * n)
print(squares)  # [1, 4, 9, 16, 25]
```

The same thing as a **list comprehension**:

```python
squares = [n * n for n in range(1, 6)]
print(squares)  # [1, 4, 9, 16, 25]
```

The pattern is `[expression for item in collection]`. Read it like a sentence: "give me `n * n` for each `n` in the range". The result is always a new list.

Another example, with text:

```python
names = ["ada", "bob", "cy"]
titles = [name.title() for name in names]
print(titles)  # ['Ada', 'Bob', 'Cy']
```

### Filtering with if

Add an `if` at the end to keep only some items:

```python
distances = [120, 0, 45, 300, 80]

long_trips = [d for d in distances if d > 100]
print(long_trips)  # [120, 300]

valid = [d for d in distances if d != 0]
print(valid)  # [120, 45, 300, 80]
```

The pattern is `[expression for item in collection if condition]`. The condition decides which items are used. You can combine a transformation and a filter:

```python
words = ["Lisbon", "Porto", "Faro", "Sintra"]
short_upper = [w.upper() for w in words if len(w) <= 5]
print(short_upper)  # ['PORTO', 'FARO']
```

### Choosing between two values

If you want to **transform** every item in one of two ways (not remove some), put a conditional expression **before** the `for`:

```python
numbers = [1, 2, 3, 4]
labels = ["even" if n % 2 == 0 else "odd" for n in numbers]
print(labels)  # ['odd', 'even', 'odd', 'even']
```

Remember the difference: `if` at the **end** filters items out. `if ... else` at the **start** picks a value for every item.

### Dict comprehensions

Curly braces with `key: value` build a dictionary:

```python
cities = ["Lisbon", "Porto", "Faro"]
lengths = {city: len(city) for city in cities}
print(lengths)  # {'Lisbon': 6, 'Porto': 5, 'Faro': 4}
```

You can build one from two lists with `zip`, or flip an existing dict:

```python
names = ["Ada", "Bob"]
ages = [36, 41]
people = {name: age for name, age in zip(names, ages)}
print(people)  # {'Ada': 36, 'Bob': 41}

by_age = {age: name for name, age in people.items()}
print(by_age)  # {36: 'Ada', 41: 'Bob'}
```

### Set comprehensions

Curly braces **without** a colon build a set, so duplicates disappear:

```python
words = ["apple", "avocado", "banana", "blueberry", "cherry"]
first_letters = {w[0] for w in words}
print(sorted(first_letters))  # ['a', 'b', 'c']
```

### When a plain loop is clearer

Comprehensions are great for simple "make a new collection from another one" tasks. They are **not** a replacement for every loop. Use a normal loop when:

- you need several statements for each item;
- you want to `print`, or change something outside the loop;
- the comprehension doesn't fit comfortably on one or two lines.

You can nest `for` parts inside one comprehension. For example, to flatten a list of lists:

```python
days = [["Lisbon", "Sintra"], ["Porto"], ["Faro", "Lagos"]]
flat = [stop for day in days for stop in day]
print(flat)  # ['Lisbon', 'Sintra', 'Porto', 'Faro', 'Lagos']
```

The `for` parts read in the same order as nested loops: first `for day in days`, then `for stop in day`.

:::warning
Nested comprehensions become hard to read very quickly. If you need more than two `for` parts, or an `if` with a complex condition, write a regular loop. Clear code matters more than short code.
:::

:::note
A comprehension with round brackets `( ... )` looks similar but makes something different, called a generator expression. You will meet it in lesson 2.10.
:::

## 🛠 Try it

1. Make a list of the numbers 1 to 10 doubled. Print it. Expected output: `[2, 4, 6, 8, 10, 12, 14, 16, 18, 20]`.
2. From `["Lisbon", "Porto", "Faro", "Sintra"]`, make a list of the names that have more than 4 letters. Expected output: `['Lisbon', 'Porto', 'Sintra']`.
3. From `temps = [18, -3, 25, 0, 30]`, make a list of `"warm"` for temperatures above 20 and `"not warm"` otherwise. Expected output: `['not warm', 'not warm', 'warm', 'not warm', 'warm']`.
4. Build a dict that maps each word in `["sun", "beach", "sea"]` to its length. Expected output: `{'sun': 3, 'beach': 5, 'sea': 3}`.

:::solution
```python
# 1.
print([n * 2 for n in range(1, 11)])

# 2.
cities = ["Lisbon", "Porto", "Faro", "Sintra"]
print([c for c in cities if len(c) > 4])  # ['Lisbon', 'Porto', 'Sintra']

# 3.
temps = [18, -3, 25, 0, 30]
labels = ["warm" if t > 20 else "not warm" for t in temps]
print(labels)  # ['not warm', 'not warm', 'warm', 'not warm', 'warm']

# 4.
words = ["sun", "beach", "sea"]
print({w: len(w) for w in words})  # {'sun': 3, 'beach': 5, 'sea': 3}
```
:::

## ⚠️ Common mistakes

- **Putting `else` at the end.** `[x for x in items if x > 0 else 0]` is a `SyntaxError`. Use the conditional expression at the start: `[x if x > 0 else 0 for x in items]`.
- **Forgetting that a comprehension returns a new list.** `[print(x) for x in items]` builds a useless list of `None` values. Use a normal `for` loop when you want side effects such as printing.
- **Using `{}` for an empty set.** `{x for x in []}` is a set, but `{}` alone is a dict. Use `set()`.
- **Cramming too much in.** A comprehension with three `for` parts and two conditions is hard to read. Split it into a loop, or into several steps.
- **Mixing up the order of nested `for`.** The first `for` is the outer loop. `[x for row in rows for x in row]` reads `row` first, then `x`.

## ❓ Quiz

```quiz
- question: What does `[n * 2 for n in range(4)]` return?
  options: ["`[0, 2, 4, 6]`", "`[2, 4, 6, 8]`", "`[0, 1, 2, 3]`"]
  answer: 0
  explanation: "`range(4)` gives 0, 1, 2, 3, and each one is doubled."
- question: "What does `[x for x in [5, 12, 8, 20] if x > 10]` return?"
  options: ["`[5, 8]`", "`[12, 20]`", "`[True, False, False, True]`"]
  answer: 1
  explanation: "The `if` at the end keeps only the items for which the condition is true."
- question: "Which comprehension builds a dict that maps each word to its length?"
  options: ["`[w: len(w) for w in words]`", "`{w for w in words}`", "`{w: len(w) for w in words}`"]
  answer: 2
  explanation: "A dict comprehension uses curly braces and a `key: value` pair."
- question: "What does `[\"big\" if n > 5 else \"small\" for n in [3, 8]]` return?"
  options: ["`['big', 'small']`", "`['small', 'big']`", "`['small']`"]
  answer: 1
  explanation: "The conditional expression picks a value for every item: 3 gives `small`, 8 gives `big`."
- question: When is a regular `for` loop a better choice than a comprehension?
  options: ["When each item needs several steps or you want side effects like printing", "When the list has only three items", "Never, comprehensions are always better"]
  answer: 0
  explanation: "Comprehensions are for building a collection simply. Complex logic or side effects read better in a loop."
```

## 🧾 Recap

- `[expression for item in collection]` builds a new list in one line.
- Add `if condition` at the end to filter items out.
- `a if condition else b` at the start picks one of two values for every item.
- `{k: v for ...}` builds a dict, and `{x for ...}` builds a set.
- Use a plain loop when the logic is complex, has side effects, or a comprehension would be hard to read.
