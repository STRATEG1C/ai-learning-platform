---
title: Comprehensions
summary: Build lists, dictionaries and sets from other collections in one readable line, with transforming and filtering.
---

## 🎯 Goal

In lesson 1.12 you built new lists with a loop and `append()`. This is so common that Python has a short form for it, the comprehension. It is the way most Python programmers write "take these items, change them, keep some of them".

In this lesson you will learn:

- write a list comprehension that transforms items
- filter items with `if`, and choose values with `x if condition else y`
- convert a list of numbers to strings for `join()`
- build dictionaries and sets with comprehensions
- decide when a plain loop is the better choice

## 📖 Explanation

### From a loop to a comprehension

Here is the pattern from lesson 1.12: create an empty list, loop, and append one new value per round.

```python
nights = [4, 2, 3]

hotel_costs = []
for n in nights:
    hotel_costs.append(n * 85)

print(hotel_costs)  # [340, 170, 255]
```

A **list comprehension** does the same in one expression:

```python
nights = [4, 2, 3]

hotel_costs = [n * 85 for n in nights]

print(hotel_costs)  # [340, 170, 255]
```

Read it from the left, as a sentence: "`n * 85` for each `n` in `nights`". The square brackets mean that the result is a new list. The parts are the same as in the loop:

```text
[ n * 85   for n in nights ]
  ^ value    ^ the loop
```

The first part is the value to put into the new list. The second part is the `for` loop, without a colon and without `append()`. The original list `nights` is not changed.

### Transforming items

The value part can be any expression: a calculation, a method call, an f-string.

```python
cities = ["lisbon", "porto", "faro"]

print([city.title() for city in cities])  # ['Lisbon', 'Porto', 'Faro']
print([len(city) for city in cities])  # [6, 5, 4]
print([f"{city}!" for city in cities])  # ['lisbon!', 'porto!', 'faro!']
```

A comprehension works with any collection you can loop over, including `range()` and strings:

```python
print([n * n for n in range(1, 6)])  # [1, 4, 9, 16, 25]
print([ch.upper() for ch in "faro"])  # ['F', 'A', 'R', 'O']
```

### Filtering with if

Add an `if` at the end to keep only some items. The `if` is a **filter**: items that don't pass the test are left out.

```python
distances = [320, 45, 280, 120]

long_distances = [d for d in distances if d >= 100]
print(long_distances)  # [320, 280, 120]
```

It is the short form of this loop:

```python
distances = [320, 45, 280, 120]

long_distances = []
for d in distances:
    if d >= 100:
        long_distances.append(d)
```

You can transform and filter at the same time. The filter looks at the original item, and the first part is the new value:

```python
distances = [320, 45, 280, 120]

print([d * 2 for d in distances if d >= 100])  # [640, 560, 240]
```

### A condition inside the value

Lesson 1.09 showed the conditional expression `x if condition else y`. You can use it in the value part, to choose between two values for **every** item. Nothing is left out here:

```python
distances = [320, 45, 280, 120]

labels = ["long" if d >= 100 else "short" for d in distances]
print(labels)  # ['long', 'short', 'long', 'long']
```

Compare the two places where an `if` can stand:

- `[x for x in items if condition]`: the `if` is at the **end** and filters. The new list can be shorter.
- `[a if condition else b for x in items]`: the `if ... else` is at the **front** and chooses a value. The new list has as many items as the old one.

A filter has no `else`, and a conditional expression must have one.

### Numbers to strings for join()

Lesson 1.11 said that `join()` works only with strings. A comprehension converts a whole list of numbers in one line:

```python
distances = [320, 45, 280, 120]

text = ", ".join([str(d) for d in distances])
print(text)  # 320, 45, 280, 120
```

`str(d)` makes a string from each number, and `join()` glues them together.

### Dictionary comprehensions

Curly brackets with `key: value` before the `for` build a dictionary. Use `zip()` (lesson 1.12) to make a dictionary from two lists:

```python
cities = ["Lisbon", "Porto", "Faro"]
distances = [320, 45, 280]

by_city = {city: d for city, d in zip(cities, distances)}
print(by_city)  # {'Lisbon': 320, 'Porto': 45, 'Faro': 280}
```

You can also build a new dictionary from the `.items()` of another one, with a filter or a change of the values:

```python
by_city = {"Lisbon": 320, "Porto": 45, "Faro": 280}

far = {city: d for city, d in by_city.items() if d > 100}
print(far)  # {'Lisbon': 320, 'Faro': 280}

in_miles = {city: round(d * 0.62) for city, d in by_city.items()}
print(in_miles)  # {'Lisbon': 198, 'Porto': 28, 'Faro': 174}
```

### Set comprehensions

Curly brackets with a single value before the `for` build a set. Duplicates disappear, as in any set (lesson 1.15):

```python
cities = ["Lisbon", "LISBON", "porto", "Porto"]

unique = {city.lower() for city in cities}
print(sorted(unique))  # ['lisbon', 'porto']
```

The difference between the two kinds is the colon: `{k: v for ...}` is a dictionary and `{x for ...}` is a set. An empty `{}` is still a dictionary.

### When not to use a comprehension

A comprehension is for building a new collection from another one. Use a normal loop when the loop **does** something instead of building a collection, for example `print()`. This is a bad idea:

```python
[print(city) for city in ["Lisbon", "Porto"]]
```

It builds a list of `None` values that nobody uses. Write a `for` loop.

Use a loop also when the logic needs several steps, several `if`s or several lines, or when you would have to read the line twice to understand it. A long comprehension is hard to read.

The goal is code that is easy to read, not the shortest code. If a comprehension doesn't fit on one line of 79 characters, it is often a sign to use a loop.

:::note
A comprehension can also have two `for` parts, for example to go through a list of lists. These nested comprehensions are hard to read, and you will rarely need them now.
:::

### Putting it together

The travel journal again, a list of trip dictionaries. Each result is one comprehension:

```python
journal = [
    {"city": "Lisbon", "nights": 4, "price": 85.5},
    {"city": "Porto", "nights": 2, "price": 70.0},
    {"city": "Faro", "nights": 3, "price": 60.0},
    {"city": "Sintra", "nights": 1, "price": 95.0},
]

cities = [trip["city"] for trip in journal]
long_stays = [t["city"] for t in journal if t["nights"] >= 3]
costs = {t["city"]: t["nights"] * t["price"] for t in journal}

print("Cities:", ", ".join(cities))
print("Long stays:", long_stays)
print("Costs:", costs)
print("Total:", sum([cost for cost in costs.values()]))
```

Output:

```text
Cities: Lisbon, Porto, Faro, Sintra
Long stays: ['Lisbon', 'Faro']
Costs: {'Lisbon': 342.0, 'Porto': 140.0, 'Faro': 180.0, 'Sintra': 95.0}
Total: 757.0
```

The last line only shows that a comprehension can be an argument. `sum(costs.values())` would do the same job and is shorter.

## 🛠 Try it

1. Create `distances = [320, 45, 280, 120]`. With a list comprehension, build a list of the distances in miles, each one multiplied by `0.62` and rounded with `round()`, and print it. Expected output: `[198, 28, 174, 74]`
2. From the same `distances`, build and print a list of those that are less than 200. Expected output: `[45, 120]`
3. With `cities = ["Lisbon", "Porto", "Faro"]`, build a list that has `"+"` before the name of each city if its length is more than 4, and `"-"` otherwise, for example `+Lisbon`. Print it. Expected output: `['+Lisbon', '+Porto', '-Faro']`
4. Print `distances` as one string with the items separated by ` | `, using `join()` and a comprehension. Expected output: `320 | 45 | 280 | 120`
5. With `cities` and `distances` (use only the first three distances), build a dictionary of the cities that are farther than 100 km, with `zip()`, and print it. Then build a set of the lengths of the city names and print it as a sorted list. Expected output: `{'Lisbon': 320, 'Faro': 280}` and `[4, 5, 6]`

:::solution
```python
# 1.
distances = [320, 45, 280, 120]
miles = [round(d * 0.62) for d in distances]
print(miles)

# 2.
print([d for d in distances if d < 200])

# 3.
cities = ["Lisbon", "Porto", "Faro"]
marked = [f"+{c}" if len(c) > 4 else f"-{c}" for c in cities]
print(marked)

# 4.
print(" | ".join([str(d) for d in distances]))

# 5.
far = {c: d for c, d in zip(cities, distances[:3]) if d > 100}
print(far)
lengths = {len(c) for c in cities}
print(sorted(lengths))
```
:::

## 🧾 Recap

- `[expression for item in items]` builds a new list in one line. It is the short form of "create an empty list, loop, `append()`".
- The expression can transform each item. The original collection is not changed.
- `if` at the end filters the items. `a if condition else b` at the front chooses a value for every item.
- `", ".join([str(d) for d in distances])` joins numbers.
- `{k: v for ...}` builds a dictionary, for example from `zip()` or from `.items()`, and `{x for ...}` builds a set.
- Use a normal loop when the code does something (such as `print()`), needs several steps, or is hard to read.

## ⚠️ Common mistakes

**Putting the filter in the wrong place.**

```python
labels = [d if d >= 100 for d in [320, 45]]
```

You'll see an error like this:

```text
SyntaxError: expected 'else' after 'if' expression
```

An `if` at the front chooses a value and needs an `else`. To drop items, put the `if` at the end: `[d for d in distances if d >= 100]`.

**Using a comprehension just to print.**

```python
[print(city) for city in ["Lisbon", "Porto"]]
```

It prints the cities, but it also builds a useless list `[None, None]`. A `for` loop says what you mean: `for city in cities: print(city)`.

**Forgetting that `{}` with `for` and a colon is a dictionary.**

```python
cities = ["Lisbon", "Porto"]
by_length = {city: len(city) for city in cities}
print(by_length)  # {'Lisbon': 6, 'Porto': 5}
```

With a colon you get a dictionary, and without a colon you get a set: `{len(city) for city in cities}` gives `{5, 6}`. Check which one you want.

**Joining numbers without converting.**

```python
distances = [320, 45]
print(", ".join([d for d in distances]))
```

You'll see an error like this:

```text
TypeError: sequence item 0: expected str instance, int found
```

The comprehension must convert each item: `[str(d) for d in distances]`.

**Writing a comprehension that is too long.**

```python
raw = [" lisbon ", "#note", "porto"]
result = [c.strip().title() for c in raw if c.strip() and not c.startswith("#") and len(c) > 2]
```

This is hard to read, and the line is far too long. Use a loop with a few clear steps, or give the parts names, and let the code explain itself.

## ❓ Quiz

```quiz
- question: "What does `print([n + 1 for n in [1, 2, 3]])` print?"
  options: ["`[1, 2, 3]`", "`[2, 3, 4]`", "`[2, 3]`", "`[4]`"]
  answer: 1
  explanation: "The expression `n + 1` is calculated for every item, so you get `[2, 3, 4]`."
- question: "What does `print([n for n in [1, 2, 3, 4] if n % 2 == 0])` print?"
  options: ["`[2, 4]`", "`[1, 3]`", "`[False, True, False, True]`"]
  answer: 0
  explanation: "The `if` at the end is a filter. It keeps only the items for which the condition is true, here the even numbers."
- question: "What is the length of the list `[\"big\" if n > 2 else \"small\" for n in [1, 2, 3, 4]]`?"
  options: ["`2`", "`1`", "`3`", "`4`"]
  answer: 3
  explanation: "`if ... else` at the front chooses a value for every item, so nothing is left out. There are 4 items, and the result has 4 items."
- question: "Which code gives the string `\"1, 2, 3\"`?"
  options: ["`\", \".join([1, 2, 3])`", "`\", \".join(str([1, 2, 3]))`", "`\", \".join([str(n) for n in [1, 2, 3]])`", "`[str(n) for n in [1, 2, 3]].join(\", \")`"]
  answer: 2
  explanation: "`join()` needs strings, so each number is converted with `str()` first. `join()` is called on the separator string."
- question: "What is `{len(c) for c in [\"ab\", \"cd\", \"efg\"]}`?"
  options: ["A list `[2, 2, 3]`", "A set `{2, 3}`", "A dictionary", "A tuple `(2, 2, 3)`"]
  answer: 1
  explanation: "There is no colon, so it is a set comprehension. The set keeps each length once, so the two 2s become one."
```
