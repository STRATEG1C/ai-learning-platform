---
title: Standard library power tools
summary: Use collections, itertools and functools to count, group, combine and remember data with less code than loops and dictionaries.
---

## 🎯 Goal

Many small jobs repeat in every program: counting things, grouping them, taking the first few items, trying all combinations. Python's standard library already has a tool for each, and using it makes your code shorter and easier to read than a hand-written loop.

In this lesson you will learn:

- count, group and store records with `collections`
- build, join, group and combine sequences with `itertools`
- remember results and prepare functions with `functools`
- choose the right tool for a small job

## 📖 Explanation

### Counter: counting things

In lesson 1.14 you counted words with a dictionary and `counts.get(word, 0) + 1`. `Counter` does that work for you:

```python
from collections import Counter

words = "rome porto rome lisbon porto rome".split()

# the dictionary way from lesson 1.14
old: dict[str, int] = {}
for word in words:
    old[word] = old.get(word, 0) + 1

# the Counter way
counts = Counter(words)
print(old)  # {'rome': 3, 'porto': 2, 'lisbon': 1}
print(counts)  # Counter({'rome': 3, 'porto': 2, 'lisbon': 1})
print(counts["rome"])  # 3
print(counts["paris"])  # 0
print(counts.most_common(2))  # [('rome', 3), ('porto', 2)]
```

`Counter(words)` counts every item of any iterable. It is a dictionary, so `counts["rome"]` works, and an item that was never counted gives `0` instead of a `KeyError`. `most_common(2)` returns the two most frequent items as a list of `(item, count)` tuples, biggest first. Items with the same count keep the order in which they were first seen. Without a number, `most_common()` returns all items.

### defaultdict: grouping

Grouping means collecting items under a key, such as cities under their country. With a plain dictionary you must create the list first. A `defaultdict` creates a missing value for you, using the function you give it:

```python
from collections import defaultdict

trips = [("Portugal", "Lisbon"), ("Italy", "Rome"), ("Portugal", "Porto")]

by_country: defaultdict[str, list[str]] = defaultdict(list)
for country, city in trips:
    by_country[country].append(city)

print(dict(by_country))  # {'Portugal': ['Lisbon', 'Porto'], 'Italy': ['Rome']}
```

`defaultdict(list)` means "when a key is missing, start with an empty `list()`". So the first `append` for `"Portugal"` creates the list, and the next one adds to it. `defaultdict(int)` starts with `0`, which is handy for sums.

:::warning
Even **reading** a missing key creates it. `by_country["Spain"]` adds `"Spain"` with an empty list. If you only want to look, use `"Spain" in by_country` or `.get("Spain")`.
:::

### namedtuple: a light record

A tuple (lesson 1.13) is light, but you read its items by index: `stop[1]` doesn't say what it means. A `namedtuple` gives every position a name:

```python
from collections import namedtuple

Stop = namedtuple("Stop", ["city", "nights"])

stop = Stop("Lisbon", 3)
print(stop.city)  # Lisbon
print(stop[1])  # 3
city, nights = stop
print(city, nights)  # Lisbon 3
```

The first argument is the class name, and the list holds the field names. A `Stop` is still a tuple: you can unpack it and use an index, but it can't be changed. Compared with a dataclass (lesson 2.05), it is smaller and immutable, but it has no defaults or custom methods. Use it for simple, fixed records. If you want type hints for the fields, write the class form from the `typing` module:

```python
from typing import NamedTuple


class Stop(NamedTuple):
    city: str
    nights: int


print(Stop("Lisbon", 3))  # Stop(city='Lisbon', nights=3)
```

### deque: fast at both ends

A `deque` (say "deck") is a list-like sequence that is fast to add to and remove from **both** ends. `popleft()` takes the first item, which is slow on a list. With `maxlen`, it keeps only the newest items and drops the oldest ones, which fits "the last 3 searches":

```python
from collections import deque

recent: deque[str] = deque(maxlen=3)
for city in ["Rome", "Porto", "Faro", "Lisbon"]:
    recent.append(city)

print(recent)  # deque(['Porto', 'Faro', 'Lisbon'], maxlen=3)

queue = deque(["first", "second", "third"])
print(queue.popleft())  # first
print(queue)  # deque(['second', 'third'])
```

When the fourth city arrives, `"Rome"` falls out at the left end. A deque is a good queue: `append` to add at the end, `popleft` to take from the front.

### itertools: infinite and sliced sequences

The `itertools` module works with iterators (lesson 2.07), and its tools are lazy: they produce items when you ask for them. `count()` is an infinite counter, and `islice()` takes a part of any iterator, even an infinite one. Slicing with `[:3]` does not work on generators, so `islice` is the way:

```python
from collections.abc import Iterator
from itertools import count, islice

print(list(islice(count(1), 5)))  # [1, 2, 3, 4, 5]
print(list(islice(count(100, 50), 3)))  # [100, 150, 200]


def day_labels() -> Iterator[str]:
    for number in count(1):
        yield f"Day {number}"


print(list(islice(day_labels(), 3)))  # ['Day 1', 'Day 2', 'Day 3']
```

`count(start, step)` goes on forever, and `islice(iterator, 5)` stops after 5 items. Never call `list()` on an infinite iterator without `islice`.

### itertools: chain, pairwise and accumulate

`chain` joins several iterables into one, without making a new list. `pairwise` gives each item with the next one, so a route of cities becomes its legs. `accumulate` gives running totals:

```python
from itertools import accumulate, chain, pairwise

route = ["Lisbon", "Porto", "Faro"]
print(list(chain(route, ["Rome"], ["Paris"])))

for start, end in pairwise(route):
    print(f"{start} -> {end}")

print(list(accumulate([120, 80, 45, 60])))
```

Output:

```text
['Lisbon', 'Porto', 'Faro', 'Rome', 'Paris']
Lisbon -> Porto
Porto -> Faro
[120, 200, 245, 305]
```

A route with 3 cities has 2 legs, so `pairwise` makes 2 pairs.

### itertools: groupby

`groupby` groups **neighbouring** items that have the same key. It needs the data to be **sorted** by that key first. This is the classic trap:

```python
from itertools import groupby

trips = [
    ("Portugal", "Lisbon"),
    ("Portugal", "Porto"),
    ("Italy", "Rome"),
    ("Portugal", "Faro"),
]

print("Not sorted:")
for country, group in groupby(trips, key=lambda trip: trip[0]):
    print(country, [city for _, city in group])

print("Sorted:")
trips.sort(key=lambda trip: trip[0])
for country, group in groupby(trips, key=lambda trip: trip[0]):
    print(country, [city for _, city in group])
```

Output:

```text
Not sorted:
Portugal ['Lisbon', 'Porto']
Italy ['Rome']
Portugal ['Faro']
Sorted:
Italy ['Rome']
Portugal ['Lisbon', 'Porto', 'Faro']
```

Without sorting, `"Portugal"` appears twice, because the two groups are not neighbours. A `defaultdict` doesn't need sorted input, so use it when your data is not sorted by the key.

### itertools: combinations, permutations and product

These three try all options. `combinations(items, 2)` makes pairs where the order does not matter. `permutations(items)` makes all orders, such as routes through all cities. `product(a, b)` pairs every item of `a` with every item of `b`:

```python
from itertools import combinations, permutations, product

cities = ["Lisbon", "Porto", "Faro"]
print(list(combinations(cities, 2)))
for route in permutations(cities):
    print(" -> ".join(route))
print(list(product(["train", "bus"], ["Porto", "Faro"])))
```

Output:

```text
[('Lisbon', 'Porto'), ('Lisbon', 'Faro'), ('Porto', 'Faro')]
Lisbon -> Porto -> Faro
Lisbon -> Faro -> Porto
Porto -> Lisbon -> Faro
Porto -> Faro -> Lisbon
Faro -> Lisbon -> Porto
Faro -> Porto -> Lisbon
[('train', 'Porto'), ('train', 'Faro'), ('bus', 'Porto'), ('bus', 'Faro')]
```

Be careful: the number of permutations grows very fast. 3 cities give 6 routes, but 10 cities give 3,628,800.

### functools: cache and partial

A function that always returns the same result for the same arguments can remember its results. `@cache` is a decorator (lesson 2.08) that keeps them in a dictionary inside a closure:

```python
from functools import cache


@cache
def price_for(nights: int) -> float:
    print(f"computing {nights}")
    return nights * 80.0


print(price_for(3))
print(price_for(3))
```

Output:

```text
computing 3
240.0
240.0
```

The second call does not run the function body: the answer comes from memory. Caching is safe only for a function that depends on nothing but its arguments, and does nothing else (no printing, no file or network access, no change of data). The arguments must be hashable (numbers, texts, tuples; not lists). The `print` above is only there to show when the body runs. `@lru_cache(maxsize=128)` does the same but keeps only the 128 most recently used results, which limits memory use.

`partial` makes a new function from an old one, with some arguments already filled in:

```python
from functools import partial


def convert(amount: float, rate: float) -> float:
    return round(amount * rate, 2)


eur_to_usd = partial(convert, rate=1.1)
print(eur_to_usd(100.0))  # 110.0
```

### functools: total_ordering and reduce

In lesson 2.04 you saw that comparing objects needs many methods (`__lt__`, `__le__`, `__gt__`, `__ge__`). `@total_ordering` is the shortcut: write `__eq__` and **one** of the others, and it creates the rest:

```python
from functools import total_ordering


@total_ordering
class Trip:
    def __init__(self, city: str, nights: int) -> None:
        self.city = city
        self.nights = nights

    def __eq__(self, other: object) -> bool:
        if not isinstance(other, Trip):
            return NotImplemented
        return self.nights == other.nights

    def __lt__(self, other: "Trip") -> bool:
        return self.nights < other.nights


rome = Trip("Rome", 5)
porto = Trip("Porto", 2)
print(rome >= porto)  # True
print(max(rome, porto).city)  # Rome
```

`>=` and `max()` work, although only `__eq__` and `__lt__` were written.

`reduce` combines all items of a list into one value, by calling a function on the result so far and the next item:

```python
from functools import reduce

print(reduce(lambda total, nights: total + nights, [3, 2, 4]))  # 9
```

It works, but `sum([3, 2, 4])` says the same thing more clearly. A plain loop or a tool such as `sum()` is usually easier to read, so use `reduce` rarely.

:::note
The standard library has more tools. `heapq` finds the smallest items fast, and `bisect` searches sorted lists. You can read about them in the official documentation when you need them.
:::

### Putting it together: journal statistics

This program uses `Counter`, `defaultdict`, `pairwise` and `accumulate` on a small journal:

```python
# file: stats.py
from collections import Counter, defaultdict
from itertools import accumulate, pairwise

# (city, country, distance from the previous stop in km)
stops = [
    ("Lisbon", "Portugal", 0),
    ("Porto", "Portugal", 313),
    ("Madrid", "Spain", 560),
    ("Seville", "Spain", 390),
]

visits = Counter(country for _, country, _ in stops)
cities: defaultdict[str, list[str]] = defaultdict(list)
for city, country, _ in stops:
    cities[country].append(city)

print(visits.most_common())
print(dict(cities))

route = [city for city, _, _ in stops]
distances = [km for _, _, km in stops]
for (start, end), total in zip(pairwise(route), accumulate(distances[1:])):
    print(f"{start} -> {end}: {total} km so far")
```

Output:

```text
[('Portugal', 2), ('Spain', 2)]
{'Portugal': ['Lisbon', 'Porto'], 'Spain': ['Madrid', 'Seville']}
Lisbon -> Porto: 313 km so far
Porto -> Madrid: 873 km so far
Madrid -> Seville: 1263 km so far
```

The `Counter` counts visits per country, the `defaultdict` groups cities under their country, and `pairwise` and `accumulate` work in step to print each leg with the running distance. (`zip` from lesson 1.15 puts the two sequences side by side. `distances[1:]` skips the first stop, which has no leg before it.)

## 🛠 Try it

1. Use `Counter` to count the words in `"rome porto rome lisbon rome".split()`. Print the most common word with `most_common(1)`. Expected output: `[('rome', 3)]`
2. Use a `defaultdict(list)` to group the pairs `[("Italy", "Rome"), ("Portugal", "Lisbon"), ("Italy", "Milan")]` by country. Print the result as a normal `dict`. Expected output: `{'Italy': ['Rome', 'Milan'], 'Portugal': ['Lisbon']}`
3. Define a `namedtuple` called `Stop` with the fields `city` and `nights`. Make a `deque` with `maxlen=2`, and append `Stop("Rome", 2)`, `Stop("Porto", 3)` and `Stop("Faro", 1)`. Print the list of cities that are left in the deque. Expected output: `['Porto', 'Faro']`
4. For the route `["Lisbon", "Porto", "Faro"]`, print each leg with `pairwise`, in the form `Lisbon -> Porto`. Then print the running totals of `[100, 50, 25]` with `accumulate`, as a list. Expected output: `Lisbon -> Porto`, `Porto -> Faro` and `[100, 150, 175]`
5. Write a function `slow_price(nights: int) -> float` that prints `computing`, and returns `nights * 80.0`. Add `@cache` and print `slow_price(3)` twice. Expected output: `computing`, `240.0` and `240.0`

:::solution
```python
from collections import Counter, defaultdict, deque, namedtuple
from functools import cache
from itertools import accumulate, pairwise

# 1.
words = "rome porto rome lisbon rome".split()
print(Counter(words).most_common(1))

# 2.
pairs = [("Italy", "Rome"), ("Portugal", "Lisbon"), ("Italy", "Milan")]
grouped: defaultdict[str, list[str]] = defaultdict(list)
for country, city in pairs:
    grouped[country].append(city)
print(dict(grouped))

# 3.
Stop = namedtuple("Stop", ["city", "nights"])
recent: deque[Stop] = deque(maxlen=2)
recent.append(Stop("Rome", 2))
recent.append(Stop("Porto", 3))
recent.append(Stop("Faro", 1))
print([stop.city for stop in recent])

# 4.
route = ["Lisbon", "Porto", "Faro"]
for start, end in pairwise(route):
    print(f"{start} -> {end}")
print(list(accumulate([100, 50, 25])))


# 5.
@cache
def slow_price(nights: int) -> float:
    print("computing")
    return nights * 80.0


print(slow_price(3))
print(slow_price(3))
```
:::

## 🧾 Recap

- `Counter(items)` counts any iterable, gives `0` for missing items, and `most_common(n)` lists the biggest counts. `defaultdict(list)` creates the missing list for a key, which makes grouping short.
- A `namedtuple` is an immutable tuple with named fields: lighter than a dataclass. A `deque` is fast at both ends, and `maxlen` keeps only the newest items.
- `islice(iterator, n)` takes the first `n` items of any iterator, and `count()` never ends. `chain` joins iterables, `pairwise` makes the legs of a route, and `accumulate` makes running totals.
- `groupby` groups neighbours only, so sort by the key first. `combinations`, `permutations` and `product` try all options.
- `@cache` remembers results of functions that depend only on their (hashable) arguments, and `partial` fixes some arguments of a function.
- `@total_ordering` creates the other comparison methods from `__eq__` and one more. `reduce` is rarely clearer than a loop or `sum()`.

## ⚠️ Common mistakes

**Using `groupby` on unsorted data.** The code in the `groupby` subsection printed `Portugal` twice, because the data was not sorted by the key. Sort first with the same key function, or use a `defaultdict`.

**Taking a slice of an infinite iterator.**

```python
from itertools import count

numbers = count(1)
print(numbers[:3])
```

You'll see an error like this:

```text
TypeError: 'itertools.count' object is not subscriptable
```

An iterator has no slicing. Use `list(islice(numbers, 3))`.

**Using an iterator twice.**

```python
from itertools import pairwise

legs = pairwise(["Lisbon", "Porto", "Faro"])
print(list(legs))
print(list(legs))
```

Output:

```text
[('Lisbon', 'Porto'), ('Porto', 'Faro')]
[]
```

Most `itertools` results are iterators, and an iterator is used up after one pass (lesson 2.07). Keep the result in a list, or create it again.

**Caching a function with side effects.**

```python
from functools import cache

total = 0


@cache
def add_expense(amount: int) -> int:
    global total
    total += amount
    return total


print(add_expense(10))
print(add_expense(10))
print(total)
```

Output:

```text
10
10
10
```

The second call should have added 10 again, but the cached answer was returned and `total` did not change. Cache only functions that depend on nothing but their arguments.

## ❓ Quiz

```quiz
- question: "What does `Counter([\"a\", \"b\", \"a\"])[\"c\"]` give?"
  options: ["A `KeyError`", "`None`", "`0`", "`1`"]
  answer: 2
  explanation: "A `Counter` returns `0` for an item that was never counted, and does not raise an error."
- question: "Why does `groupby` need sorted data?"
  options: ["It groups only neighbouring items with the same key", "It can only compare numbers", "It sorts the data itself, but slowly", "It removes duplicate items"]
  answer: 0
  explanation: "A new group starts every time the key changes, so equal keys that are not next to each other give separate groups."
- question: "What is `deque(maxlen=3)` useful for?"
  options: ["Sorting the items in order", "Keeping only the last 3 items that were added", "Refusing to add a fourth item", "Storing exactly 3 different items"]
  answer: 1
  explanation: "When the deque is full, adding an item drops the oldest one at the other end."
- question: "Which function is safe to decorate with `@cache`?"
  options: ["One that reads the current time", "One that appends to a global list", "One that reads a text file that may change", "One that returns `nights * price` for its arguments"]
  answer: 3
  explanation: "A cached function must return the same result for the same arguments, and do nothing else."
- question: "What does `@total_ordering` need you to write?"
  options: ["All six comparison methods", "`__eq__` and one of `__lt__`, `__le__`, `__gt__`, `__ge__`", "Only `__str__`", "Only `__lt__`, with no `__eq__`"]
  answer: 1
  explanation: "From `__eq__` and one ordering method it creates the other comparison methods."
```
