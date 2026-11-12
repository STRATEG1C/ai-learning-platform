---
title: "Loops, range, enumerate, zip"
summary: Repeat actions with for and while loops, and loop over several collections with enumerate and zip.
---

## 🎯 Goal

Computers are good at repeating work. A **loop** runs the same block of code many times: once for every stop on a trip, every line in a file, every user in a list. This lesson shows the two kinds of loops in Python and the helpers that make them tidy.

After this lesson you will be able to:

- loop over lists, strings and dictionaries with `for`;
- count with `range()` and repeat with `while`;
- stop or skip with `break` and `continue`;
- use `enumerate()` and `zip()`, and build totals and lists inside a loop.

## 📖 Explanation

### The for loop

A `for` loop takes the items of a collection one at a time. On each round, the **loop variable** holds the current item:

```python
stops = ["Lisbon", "Porto", "Faro"]

for stop in stops:
    print(f"Visiting {stop}")
```

Output:

```text
Visiting Lisbon
Visiting Porto
Visiting Faro
```

Like `if`, the line ends with a colon and the body is indented. One run of the body is called an **iteration**.

You can loop over a string (one character at a time) and over a dictionary. Looping over a dict gives its keys, so use `.items()` to get keys and values together:

```python
for letter in "Faro":
    print(letter, end=" ")
print()

ratings = {"Lisbon": 5, "Porto": 4}
for city, stars in ratings.items():
    print(f"{city}: {stars} stars")
```

Output:

```text
F a r o 
Lisbon: 5 stars
Porto: 4 stars
```

### range

`range()` creates a sequence of numbers. It is the standard way to repeat something a number of times:

```python
for i in range(3):
    print(i)
```

Output:

```text
0
1
2
```

`range(stop)` starts at `0` and stops **before** `stop`. You can also give a start and a step:

```python
print(list(range(5)))         # [0, 1, 2, 3, 4]
print(list(range(1, 6)))      # [1, 2, 3, 4, 5]
print(list(range(0, 10, 3)))  # [0, 3, 6, 9]
print(list(range(5, 0, -1)))  # [5, 4, 3, 2, 1]
```

(`list()` turns the range into a list so we can see it.)

### The while loop

A `while` loop repeats **as long as** its condition is true. Use it when you don't know in advance how many rounds you need.

```python
fuel = 3

while fuel > 0:
    print(f"Fuel left: {fuel}")
    fuel -= 1

print("Out of fuel")
```

Output:

```text
Fuel left: 3
Fuel left: 2
Fuel left: 1
Out of fuel
```

A `while` loop needs a clear **stop condition**: something inside the loop must eventually make the condition false. Here `fuel -= 1` does that. If nothing changes, the loop runs forever (press `Ctrl+C` to stop a program stuck in a loop).

### break and continue

Two keywords control a loop from the inside:

- `break` stops the loop immediately;
- `continue` skips the rest of this iteration and goes to the next one.

```python
distances = [120, 0, 45, 300, 80]

for d in distances:
    if d == 0:
        continue          # skip broken data
    if d > 200:
        print("Too far:", d)
        break             # stop searching
    print("OK:", d)
```

Output:

```text
OK: 120
OK: 45
Too far: 300
```

### enumerate

Sometimes you need the position of each item as well. Don't count by hand: `enumerate()` gives pairs of (index, item):

```python
stops = ["Lisbon", "Porto", "Faro"]

for number, stop in enumerate(stops, start=1):
    print(f"{number}. {stop}")
```

Output:

```text
1. Lisbon
2. Porto
3. Faro
```

Without `start=1`, the counting begins at `0`.

### zip

`zip()` walks through two (or more) collections at the same time, pairing items by position:

```python
cities = ["Lisbon", "Porto", "Faro"]
distances = [0, 313, 278]

for city, km in zip(cities, distances):
    print(f"{city}: {km} km")
```

Output:

```text
Lisbon: 0 km
Porto: 313 km
Faro: 278 km
```

If the collections have different lengths, `zip()` stops at the shortest one.

### Accumulating results

Loops are often used to build up a result. Start with an initial value before the loop and update it inside:

```python
distances = [313, 278, 45]

total = 0
for km in distances:
    total += km
print(total)  # 636
```

To collect values into a new list, start with an empty list and `append`:

```python
names = ["ada", "bob", "cy"]

shouting = []
for name in names:
    shouting.append(name.upper())
print(shouting)  # ['ADA', 'BOB', 'CY']
```

:::tip
For a plain sum, Python has the built-in `sum(distances)`. Writing the loop yourself is still a good way to learn how accumulating works, and you will need it for more complex cases.
:::

## 🛠 Try it

1. Print the numbers from 1 to 5, one per line.
2. Given `prices = [10, 20, 5, 15]`, print the total with a loop. Expected output: `50`.
3. Given `names = ["Ada", "Bob", "Cy"]`, print `1. Ada`, `2. Bob`, `3. Cy` using `enumerate`.
4. Given `cities = ["Lisbon", "Porto"]` and `days = [3, 2]`, print `Lisbon: 3 days` and `Porto: 2 days` using `zip`.
5. Use a `while` loop to print `3`, `2`, `1`, `Go!`, one per line.

:::solution
```python
# 1.
for n in range(1, 6):
    print(n)

# 2.
prices = [10, 20, 5, 15]
total = 0
for price in prices:
    total += price
print(total)  # 50

# 3.
names = ["Ada", "Bob", "Cy"]
for number, name in enumerate(names, start=1):
    print(f"{number}. {name}")

# 4.
cities = ["Lisbon", "Porto"]
days = [3, 2]
for city, d in zip(cities, days):
    print(f"{city}: {d} days")

# 5.
count = 3
while count > 0:
    print(count)
    count -= 1
print("Go!")
```
:::

## ⚠️ Common mistakes

- **An infinite `while` loop.** If you forget to change the variable (`fuel -= 1`), the condition never becomes false and the program never ends. Press `Ctrl+C` and add the update.
- **Off-by-one with `range`.** `range(5)` gives `0` to `4`, not `5`. For `1` to `5` use `range(1, 6)`.
- **Changing a list while looping over it.** Removing items from `stops` inside `for stop in stops:` skips items. Loop over a copy (`for stop in stops.copy():`) or build a new list.
- **Starting the total inside the loop.** If `total = 0` is inside the loop, it resets on every round. Put it before the loop.
- **Forgetting the colon or indentation** after `for` / `while`. You'll see an error like this:

  ```text
  SyntaxError: expected ':'
  ```

## ❓ Quiz

```quiz
- question: "What does `list(range(2, 7, 2))` return?"
  options: ["`[2, 4, 6]`", "`[2, 4, 6, 7]`", "`[2, 3, 4, 5, 6]`"]
  answer: 0
  explanation: "`range(2, 7, 2)` starts at 2, steps by 2 and stops before 7."
- question: How many times does the body of `for i in range(4):` run?
  options: ["3", "5", "4"]
  answer: 2
  explanation: "`range(4)` gives `0, 1, 2, 3`, which is four iterations."
- question: What is the difference between `break` and `continue`?
  options: ["`break` ends the loop, `continue` skips to the next iteration", "`break` skips one iteration, `continue` ends the loop", "They do the same thing"]
  answer: 0
  explanation: "`break` leaves the loop completely. `continue` only skips the rest of the current round."
- question: "What does `for i, x in enumerate([\"a\", \"b\"], start=1): print(i, x)` print?"
  options: ["`0 a` and `1 b`", "`1 a` and `2 b`", "`a 1` and `b 2`"]
  answer: 1
  explanation: "`enumerate` gives (index, item) pairs, and `start=1` makes the counting begin at 1."
- question: "`zip([1, 2, 3], [\"a\", \"b\"])` produces how many pairs?"
  options: ["3", "2", "5"]
  answer: 1
  explanation: "`zip` stops when the shortest collection runs out, so there are 2 pairs."
```

## 🧾 Recap

- `for item in collection:` repeats the body for every item. Use `.items()` to loop over a dict's keys and values.
- `range(stop)`, `range(start, stop)` and `range(start, stop, step)` make number sequences that stop **before** `stop`.
- `while condition:` repeats while the condition is true. Make sure something changes the condition.
- `break` stops a loop and `continue` skips to the next iteration.
- `enumerate()` gives (index, item) pairs, and `zip()` pairs up several collections.
- To build a result, start with `0` or `[]` before the loop and update it inside.
