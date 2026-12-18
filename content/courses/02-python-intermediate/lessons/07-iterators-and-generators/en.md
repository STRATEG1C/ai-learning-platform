---
title: Iterators & generators
summary: Learn what a for loop really does, then write generators with yield to produce values one at a time instead of building whole lists.
---

## 🎯 Goal

You have used `for` since Section 1, on lists, strings, dictionaries, `range()` and files. Behind all of them is one simple mechanism. When you know it, you can make your own objects work in a `for` loop, and process large data without loading it all into memory.

In this lesson you will learn:

- explain what an iterable and an iterator are, and what a `for` loop does with them
- write generator functions with `yield`
- use lazy evaluation to handle big data step by step
- write generator expressions and decide when to use them instead of lists
- make your own class iterable

## 📖 Explanation

### Iterables and iterators

An **iterable** is any object that you can loop over: a list, a string, a dictionary, a file. An **iterator** is the object that does the walking. It remembers where you are and gives you the next item each time you ask.

Two built-in functions connect them. `iter()` asks an iterable for its iterator, and `next()` asks an iterator for the next item:

```python
cities = ["Lisbon", "Porto", "Faro"]
walker = iter(cities)

print(next(walker))  # Lisbon
print(next(walker))  # Porto
print(next(walker))  # Faro
print(next(walker))
```

After the last item, `next()` has nothing to give. It raises a special exception, `StopIteration`. You'll see an error like this:

```text
StopIteration
```

`StopIteration` is not a bug. It is the signal "there are no more items".

### What a for loop really does

A `for` loop does exactly these steps. Here is a loop, and the same loop written with `while` and `next()`:

```python
cities = ["Lisbon", "Porto", "Faro"]

for city in cities:
    print(city)

walker = iter(cities)
while True:
    try:
        city = next(walker)
    except StopIteration:
        break
    print(city)
```

Output:

```text
Lisbon
Porto
Faro
Lisbon
Porto
Faro
```

The `for` loop calls `iter()` once, then calls `next()` again and again. When `StopIteration` is raised, it ends the loop quietly. The same mechanism works in `list()`, `sum()`, `sorted()`, `in` and unpacking: they all accept any iterable.

### An iterator is used up

An iterator remembers its position, and it can only go forward. When it has reached the end, it stays empty:

```python
walker = iter(["Lisbon", "Porto"])

print(list(walker))  # ['Lisbon', 'Porto']
print(list(walker))  # []
```

A list is **not** an iterator, and this is why you can loop over a list many times. Each `for` loop calls `iter()` and gets a **new** iterator, which starts from the beginning. Keep this in mind: an iterator is good for one pass only.

### Making your own class iterable

To make your class work in a `for` loop, give it an `__iter__` method (a dunder method, lesson 2.04) that returns an iterator. The easiest way is to write `__iter__` as a **generator function**, which the next sections explain. For now, read `yield` as "give the next item to the loop":

```python
class Journal:
    def __init__(self, trips):
        self.trips = trips

    def __iter__(self):
        for trip in self.trips:
            yield trip


journal = Journal(["Lisbon", "Porto", "Faro"])
for trip in journal:
    print(trip)
print(sorted(journal, reverse=True))
```

Output:

```text
Lisbon
Porto
Faro
['Porto', 'Lisbon', 'Faro']
```

Because `Journal` is now iterable, `sorted()`, `list()`, `in` and the other tools accept it too.

You can also write the iterator by hand, as a class with `__iter__` (returning `self`) and `__next__` (returning the next item, or raising `StopIteration`):

```python
class Countdown:
    def __init__(self, start):
        self.current = start

    def __iter__(self):
        return self

    def __next__(self):
        if self.current <= 0:
            raise StopIteration
        value = self.current
        self.current -= 1
        return value


print(list(Countdown(3)))  # [3, 2, 1]
```

It works, but you must manage the state yourself. A generator does the same job with much less code, so it is the usual choice.

### Generator functions and yield

A function with `yield` in its body is a **generator function**. Calling it does not run the body. It returns a **generator**, a special iterator. The body runs in steps, each time something asks for the next item:

```python
def count_up(limit):
    print("start")
    number = 1
    while number <= limit:
        print("before yield", number)
        yield number
        print("after yield", number)
        number += 1
    print("end")


numbers = count_up(2)
print("created")
print(next(numbers))
print(next(numbers))
print(list(numbers))
```

Output:

```text
created
start
before yield 1
1
after yield 1
before yield 2
2
after yield 2
end
[]
```

Read the output step by step:

1. `count_up(2)` prints nothing. It only creates the generator, and `created` is printed first.
2. The first `next()` runs the body until the first `yield`. The value after `yield` is the result of `next()`.
3. The function **pauses** at the `yield`. All its local variables (`number`, `limit`) are kept.
4. The second `next()` **resumes** right after the `yield` and runs to the next one.
5. When the body ends, the generator raises `StopIteration`. A `for` loop or `list()` handles it for you. Here `list()` gets nothing more, because both items were already taken.

A `return` inside a generator ends it early.

### Lazy evaluation

A list holds all its items in memory. A generator makes an item **only when asked**. This is called **lazy evaluation**. You already know lazy objects: `range(1_000_000)` doesn't create a million numbers, and a file object (lesson 1.25) reads one line at a time when you loop over it.

Compare a list with a generator expression, which the next section explains, for a million squares:

```python
import sys

squares_list = [number**2 for number in range(1_000_000)]
squares_lazy = (number**2 for number in range(1_000_000))

print(sys.getsizeof(squares_list))
print(sys.getsizeof(squares_lazy))
```

For example, this prints (the sizes differ between Python versions and computers):

```text
8448728
208
```

The list stores a million results. The generator stores only its position and the rule for the next one. For a big file, or data that arrives over a network, this is the difference between a program that works and one that runs out of memory.

The price: a lazy value has no `len()`, no indexing and no second pass. If you need these, use a list.

### Generator expressions

A **generator expression** looks like a list comprehension (lesson 1.16), but it uses round brackets and produces items lazily:

```python
costs = [320.5, 100.0, 410.0]

total = sum(cost for cost in costs)
print(total)  # 830.5
print(max(cost * 1.1 for cost in costs))  # 451.00000000000006
```

When the expression is the only argument of a function, the round brackets of the call are enough: write `sum(x for x in items)`, not `sum((x for x in items))`.

When to use which:

- Use a **generator expression** when you consume the items once, for example in `sum()`, `max()`, `any()`, `all()` or a `for` loop. No list is built.
- Use a **list comprehension** when you need the result more than once, need `len()` or indexing, or want to print it.

```python
nights = [4, 2, 3]
print(any(night > 3 for night in nights))  # True
```

`any()` stops at the first `True`, so a lazy expression never even looks at the rest.

### Infinite generators

Because a generator works only when asked, it can be infinite. The consumer decides when to stop:

```python
def trip_numbers():
    number = 1
    while True:
        yield f"TRIP-{number:03d}"
        number += 1


ids = trip_numbers()
print(next(ids))  # TRIP-001
print(next(ids))  # TRIP-002

for trip_id in ids:
    if trip_id == "TRIP-005":
        break
    print(trip_id)
```

Output:

```text
TRIP-001
TRIP-002
TRIP-003
TRIP-004
```

The generator remembers where it stopped, so the `for` loop continues from `TRIP-003`. Never call `list()` on an infinite generator: it would run forever. The `itertools` module (lesson 2.12) has more tools for this.

To pass on all items of another iterable, use `yield from`. It is a shorter way to write a `for` loop that yields each item:

```python
def all_stops(first, second):
    yield from first
    yield from second


print(list(all_stops(["Lisbon"], ["Porto", "Faro"])))
# ['Lisbon', 'Porto', 'Faro']
```

### Putting it together: valid trips from a file

A trips file has one trip per line: city, nights, cost. Some lines are broken. Create the file `trips.txt` with this content:

File `trips.txt`:

```text
Lisbon,4,320.50
# planned for later
Porto,two,100

Faro,3,
Rome,5,410
```

This generator reads the file line by line and yields only the valid trips:

```python
def valid_trips(path):
    with open(path, encoding="utf-8") as file:
        for line in file:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split(",")
            if len(parts) != 3:
                continue
            try:
                nights = int(parts[1])
                cost = float(parts[2])
            except ValueError:
                continue
            yield parts[0], nights, cost


for city, nights, cost in valid_trips("trips.txt"):
    print(f"{city}: {nights} nights, {cost:.2f}")

total = sum(cost for _, _, cost in valid_trips("trips.txt"))
print(f"Total: {total:.2f}")
```

Output:

```text
Lisbon: 4 nights, 320.50
Rome: 5 nights, 410.00
Total: 730.50
```

The generator skips empty lines, comments, `Porto` (nights is not a number) and `Faro` (the cost is empty), and the code that uses it sees only clean data. The file is read one line at a time, so it could have millions of lines. The `with` block stays open while the generator is paused, and closes when the generator ends. We call `valid_trips()` twice, because each call makes a new generator, and a used one is empty.

## 🛠 Try it

1. Create the iterator of `["red", "green"]` with `iter()`. Print `next()` of it three times, but catch `StopIteration` for the third call and print `done` instead. Expected output: `red`, `green` and `done`
2. Write a generator function `evens(limit)` that yields the even numbers from 2 up to and including `limit`. Print `list(evens(10))`. Expected output: `[2, 4, 6, 8, 10]`
3. Use a generator expression to print the sum of the lengths of the words in `["Lisbon", "Porto", "Faro"]`. Expected output: `15`
4. Write a class `Playlist` with a list of songs, and an `__iter__` generator method that yields the songs in reverse order. Loop over `Playlist(["a", "b", "c"])` and print each song. Expected output: `c`, `b` and `a` (one per line)
5. Write a generator `first_n_squares(n)` that uses an infinite `while True` loop (not `range()`) and stops after `n` squares by using `return`. Print `list(first_n_squares(4))`. Expected output: `[1, 4, 9, 16]`

:::solution
```python
# 1.
walker = iter(["red", "green"])
print(next(walker))
print(next(walker))
try:
    print(next(walker))
except StopIteration:
    print("done")


# 2.
def evens(limit):
    number = 2
    while number <= limit:
        yield number
        number += 2


print(list(evens(10)))

# 3.
words = ["Lisbon", "Porto", "Faro"]
print(sum(len(word) for word in words))


# 4.
class Playlist:
    def __init__(self, songs):
        self.songs = songs

    def __iter__(self):
        for song in reversed(self.songs):
            yield song


for song in Playlist(["a", "b", "c"]):
    print(song)


# 5.
def first_n_squares(n):
    number = 1
    while True:
        if number > n:
            return
        yield number**2
        number += 1


print(list(first_n_squares(4)))
```
:::

## 🧾 Recap

- An iterable can be looped over. `iter()` gives its iterator, and `next()` gives the next item until `StopIteration` is raised.
- A `for` loop calls `iter()` once and `next()` repeatedly. An iterator is used up after one pass, and a list is not an iterator.
- To make your class iterable, write `__iter__` as a generator, or write a class with `__iter__` and `__next__`.
- A function with `yield` returns a generator. It pauses at each `yield`, keeps its local variables and resumes on the next `next()`.
- Lazy evaluation makes items only when asked, so it saves memory. Generators have no `len()`, no indexing and no second pass.
- A generator expression `(x for x in items)` is lazy; use it for one pass, and use a list comprehension when you need the list. `yield from` passes on another iterable.

## ⚠️ Common mistakes

**Using a generator twice.**

```python
squares = (number**2 for number in range(4))
print(sum(squares))  # 14
print(sum(squares))  # 0
```

The first `sum()` used up the generator, so the second one finds nothing, and no error warns you. Create the generator again, or use a list if you need the data more than once.

**Expecting `len()` or an index on a generator.**

```python
squares = (number**2 for number in range(4))
print(len(squares))
```

You'll see an error like this:

```text
TypeError: object of type 'generator' has no len()
```

A generator doesn't know how many items it will make. Use `list(squares)` first, if the data is small enough to keep.

**Writing `return` where you meant `yield`.**

```python
def valid_cities(names):
    for name in names:
        if name.strip():
            return name.strip()


for city in valid_cities(["Lisbon", " ", "Porto"]):
    print(city)
```

You expect `Lisbon` and `Porto`, but you get this:

```text
L
i
s
b
o
n
```

`return` ends the function at the first valid name, so `valid_cities()` is a normal function that returns the string `"Lisbon"`. Porto is never reached. The `for` loop then walks over that string, one letter at a time, and there is no error to warn you. Change `return` to `yield`: the function becomes a generator, gives each name to the loop and continues after it.

**Calling `next()` after the end without a plan.** `next(walker)` on an empty iterator raises `StopIteration`. In your own code, prefer a `for` loop, which handles the end for you, or give `next()` a default: `next(walker, None)` returns `None` instead of raising.

## ❓ Quiz

```quiz
- question: "What does a `for` loop do first with the object after `in`?"
  options: ["It calls `list()` on it", "It calls `iter()` to get an iterator", "It calls `len()` to count the items", "It copies it into a new tuple"]
  answer: 1
  explanation: "The loop asks the iterable for its iterator once, then calls `next()` on that iterator until `StopIteration`."
- question: "What does `list(walker)` return the second time, for `walker = iter([1, 2])`?"
  options: ["`[1, 2]`", "`[2]`", "`[]`", "`StopIteration` is raised"]
  answer: 2
  explanation: "An iterator is used up after one pass. The second `list()` finds nothing left, and `list()` handles the end quietly."
- question: "What happens when you call a generator function such as `count_up(2)`?"
  options: ["It returns a generator, and the body has not started yet", "The body runs up to the first `yield`", "The body runs completely and returns a list", "It raises `StopIteration`"]
  answer: 0
  explanation: "The body runs only when `next()` asks for an item. The call itself just creates the generator."
- question: "Which one is the best way to add up a million costs once?"
  options: ["`sum([c for c in costs])`", "`len(c for c in costs)`", "`sum(list(costs))[0]`", "`sum(c for c in costs)`"]
  answer: 3
  explanation: "A generator expression makes no list, and `sum()` needs only one pass. `len()` doesn't work on generators."
- question: "Why can a list be used in many `for` loops, but a generator only once?"
  options: ["A list has no iterator at all", "Each loop gets a new iterator from the list, but a generator is its own iterator and is used up", "Generators are deleted by Python after the first loop", "Lists are always lazy"]
  answer: 1
  explanation: "`iter(list)` makes a fresh iterator each time. A generator is already an iterator, so `iter()` returns the same used-up object."
```
