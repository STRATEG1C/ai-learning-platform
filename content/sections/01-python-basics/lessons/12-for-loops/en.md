---
title: For loops
summary: Repeat code for every item of a list or string, count with range(), and use enumerate(), zip(), break and continue.
---

## 🎯 Goal

Most loops go through a collection: every city of a trip, every line of a file, every user in a list. A `for` loop does this without a counter that you must manage yourself, so it is shorter and safer than a `while` loop.

In this lesson you will learn:

- repeat code for every item of a list or string with `for`
- count with `range()` using one, two or three arguments
- add up a total and build a new list inside a loop
- get the position of each item with `enumerate()` and go through two lists together with `zip()`
- leave a loop with `break`, skip an item with `continue` and nest two loops
- choose between `for` and `while`

## 📖 Explanation

### Looping over a list

A `for` loop takes the items of a collection one by one, and runs its block once for each item:

```python
cities = ["Lisbon", "Porto", "Faro"]

for city in cities:
    print(f"Visit {city}")
```

Output:

```text
Visit Lisbon
Visit Porto
Visit Faro
```

The word `city` is the **loop variable**. In every round, Python sets it to the next item. In the first round `city` is `"Lisbon"`, in the second `"Porto"`, and so on. When there are no items left, the loop ends, and the program continues with the first line after the block.

The structure is like `while` and `if`: the line ends with a colon, and the block is indented by 4 spaces. You choose the name of the loop variable. Give it a singular name that fits the items: `for city in cities`, `for distance in distances`. That makes the code read like English.

The loop variable stays after the loop and keeps the last value. If the list is empty, the block runs zero times.

### Looping over a string

A string is a sequence of characters, so you can loop over it too. The loop variable is one character at a time:

```python
for letter in "Faro":
    print(letter)
```

Output:

```text
F
a
r
o
```

Any collection that can give its items one by one can be used in a `for` loop. You will meet more of them in the next lessons.

### Counting with range()

To repeat something a number of times, or to count, use `range()`. It produces a sequence of whole numbers:

```python
for number in range(3):
    print(number)
```

Output:

```text
0
1
2
```

`range(3)` gives `0, 1, 2`. It starts at 0 and stops **before** the number you give, just like slicing. With one argument, `range(stop)` gives `stop` numbers, so the loop above runs 3 times.

With two arguments, `range(start, stop)` starts at `start`:

```python
for day in range(1, 4):
    print(f"Day {day}")
```

Output:

```text
Day 1
Day 2
Day 3
```

With three arguments, `range(start, stop, step)` moves by `step` each time. A negative step counts down:

```python
for number in range(0, 10, 3):
    print(number)  # 0, 3, 6, 9

for number in range(3, 0, -1):
    print(number)  # 3, 2, 1
```

The `range()` object itself is not a list. If you print it, you see only its description. To see all the numbers, convert it with `list()`:

```python
print(range(3))  # range(0, 3)
print(list(range(3)))  # [0, 1, 2]
print(list(range(1, 6)))  # [1, 2, 3, 4, 5]
print(list(range(10, 0, -3)))  # [10, 7, 4, 1]
print(list(range(0)))  # []
```

`range(0)` is empty, and so is every range whose start is already past the stop, such as `range(5, 1)`.

### Accumulating a total

A very common pattern is to go through the numbers and collect a result. Create a variable **before** the loop, and update it **inside**:

```python
distances = [320, 45, 280, 120]
total = 0

for distance in distances:
    total += distance

print(total)  # 765
```

The variable `total` starts at 0. In each round it grows by the current distance. You could also use `sum(distances)` here, but the loop is the way to go when you do more than add, for example when you count only some of the items:

```python
distances = [320, 45, 280, 120]
long_trips = 0

for distance in distances:
    if distance > 100:
        long_trips += 1

print(long_trips)  # 3
```

A counter that starts at 0 and is increased inside an `if` counts the items that fit a condition.

### Building a new list

Another pattern is to create an empty list before the loop and `append` to it in every round:

```python
nights = [4, 2, 3]
hotel_costs = []

for n in nights:
    hotel_costs.append(n * 85)

print(hotel_costs)  # [340, 170, 255]
```

Each round calculates one value and adds it to the new list. You can add a condition to keep only some items:

```python
distances = [320, 45, 280, 120]
long_distances = []

for distance in distances:
    if distance >= 100:
        long_distances.append(distance)

print(long_distances)  # [320, 280, 120]
```

In lesson 1.16 you will learn a shorter way to write such loops.

### enumerate(): the item and its position

Sometimes you need the position of each item as well, for example to number a list. `enumerate()` gives pairs of a position and an item:

```python
cities = ["Lisbon", "Porto", "Faro"]

for index, city in enumerate(cities):
    print(index, city)
```

Output:

```text
0 Lisbon
1 Porto
2 Faro
```

The loop has two variables, separated by a comma. Python puts the position in the first one and the item in the second. (The details of this way of unpacking a pair come in lesson 1.13.)

Positions start at 0. For a numbered list that people read, you usually want to start at 1. Use the argument `start`:

```python
cities = ["Lisbon", "Porto", "Faro"]

for number, city in enumerate(cities, start=1):
    print(f"{number}. {city}")
```

Output:

```text
1. Lisbon
2. Porto
3. Faro
```

`enumerate()` is better than counting by hand, and better than `range(len(cities))`, because the code is shorter and it is hard to make a mistake with it.

:::tip
You may see code like `for i in range(len(cities)):` with `cities[i]` inside. It works, but `for city in cities:` or `enumerate()` is shorter and has fewer ways to go wrong. Use `range(len(...))` only when you really need the index and can't use `enumerate()`.
:::

### zip(): two lists together

When you have two lists that belong together, `zip()` goes through them in parallel and gives one item from each in every round:

```python
cities = ["Lisbon", "Porto", "Faro"]
nights = [4, 2, 3]

for city, n in zip(cities, nights):
    print(f"{city}: {n} nights")
```

Output:

```text
Lisbon: 4 nights
Porto: 2 nights
Faro: 3 nights
```

The first round takes the first city and the first number, the second round takes the second of each, and so on. If the lists have different lengths, `zip()` stops when the **shorter** one ends. You can use more than two lists: `zip(cities, nights, prices)`.

### break and continue

You know `break` and `continue` from `while` loops in lesson 1.10. They work in `for` loops too.

`break` ends the loop immediately. It is useful for searching: stop when you have found what you need.

```python
cities = ["Lisbon", "Porto", "Faro", "Sintra"]

for city in cities:
    if city == "Faro":
        print("Found Faro!")
        break
    print(f"Checking {city}")
```

Output:

```text
Checking Lisbon
Checking Porto
Found Faro!
```

`continue` skips the rest of the current round and goes to the next item:

```python
for number in range(1, 6):
    if number == 3:
        continue
    print(number)  # 1, 2, 4, 5
```

In a `for` loop it is safe to use `continue`, because Python takes the next item by itself, and there is no counter that you could forget to update.

### Nested loops

The block of a loop can contain another loop. The inner loop runs completely for every round of the outer loop:

```python
cities = ["Lisbon", "Porto"]

for city in cities:
    for day in range(1, 3):
        print(f"{city}, day {day}")
```

Output:

```text
Lisbon, day 1
Lisbon, day 2
Porto, day 1
Porto, day 2
```

The outer loop has 2 rounds, and the inner loop has 2 rounds in each of them, so the `print()` runs 4 times. Nested loops are useful, but the number of rounds multiplies, so keep them small.

:::warning
Don't add items to a list or remove items from it while you loop over that same list. The loop can skip items or behave in a strange way. Build a new list instead, or loop over a copy: `for city in cities.copy():`.
:::

### for or while?

Both repeat code. The choice depends on what you know:

- Use `for` when you have a collection to go through, or you know how many times to repeat. This is most of the time.
- Use `while` when you repeat **until something happens** and you can't know when: the user types `quit`, or the input is valid.

A `for` loop ends by itself when the items are over. A `while` loop needs a change in its block that eventually ends it. When both could work, `for` is shorter and has fewer ways to go wrong.

### Putting it together

A trip report for the travel journal. It uses `zip()`, `enumerate()`, an accumulated total and `continue`:

```python
# file: report.py
cities = ["Lisbon", "Porto", "Faro", "Sintra"]
nights = [4, 2, 0, 1]
price_per_night = 85.5

total = 0
number = 0

for city, n in zip(cities, nights):
    if n == 0:
        continue  # nothing booked for this city
    number += 1
    cost = n * price_per_night
    total += cost
    print(f"{number}. {city:<8}{n} nights{cost:>9.2f}")

print(f"Total: {total:.2f} euros")
```

Output:

```text
1. Lisbon  4 nights   342.00
2. Porto   2 nights   171.00
3. Sintra  1 nights    85.50
Total: 598.50 euros
```

`zip()` pairs each city with its nights. `continue` skips Faro, which has 0 nights, and the counter `number` is increased only for the cities that were booked. The total grows in every round, and the f-string specs from lesson 1.06 make neat columns.

## 🛠 Try it

1. Create `cities = ["Lisbon", "Porto", "Faro", "Sintra"]`. Loop over it and print each city in uppercase, but stop the loop with `break` when the city is `"Faro"` (Faro is not printed). Expected output: `LISBON` and `PORTO`
2. Use `range()` with three arguments to print the even numbers from 2 to 10, one per line. Expected output: `2`, `4`, `6`, `8` and `10`
3. Create `distances = [320, 45, 280, 120]`. Add up the distances with a loop, but skip (with `continue`) every distance under 100. Print the total after the loop. Expected output: `720`
4. Create `nights = [3, 5, 2]` and an empty list `hotel_costs`. In a loop, append `n * 85` for each number of nights. Print the new list. Expected output: `[255, 425, 170]`
5. With `cities = ["Lisbon", "Porto"]` and `days = [4, 2]`, print the cities numbered from 1, in the form `1. Lisbon`. Then print each city with its days, in the form `Lisbon: 4 days`. Expected output: `1. Lisbon`, `2. Porto`, `Lisbon: 4 days` and `Porto: 2 days`

:::solution
```python
# 1.
cities = ["Lisbon", "Porto", "Faro", "Sintra"]
for city in cities:
    if city == "Faro":
        break
    print(city.upper())

# 2.
for number in range(2, 11, 2):
    print(number)

# 3.
distances = [320, 45, 280, 120]
total = 0
for distance in distances:
    if distance < 100:
        continue
    total += distance
print(total)

# 4.
nights = [3, 5, 2]
hotel_costs = []
for n in nights:
    hotel_costs.append(n * 85)
print(hotel_costs)

# 5.
cities = ["Lisbon", "Porto"]
days = [4, 2]
for number, city in enumerate(cities, start=1):
    print(f"{number}. {city}")
for city, d in zip(cities, days):
    print(f"{city}: {d} days")
```
:::

## 🧾 Recap

- `for item in collection:` runs the block once for each item. The loop variable holds the current item. Strings work too, one character at a time.
- `range(stop)`, `range(start, stop)` and `range(start, stop, step)` give numbers. The stop is excluded, and `list(range(...))` shows them.
- Accumulate a total with a variable that starts before the loop, and build a new list with `append()` inside the loop.
- `enumerate(items, start=1)` gives a position and an item. `zip(a, b)` goes through two lists in parallel and stops at the shorter one.
- `break` ends the loop and `continue` skips to the next item. A nested loop runs completely for each round of the outer loop.
- Use `for` to go through items or repeat a known number of times, and `while` to repeat until something happens.

## ⚠️ Common mistakes

**Forgetting the colon.**

```python
for city in ["Lisbon", "Porto"]
    print(city)
```

You'll see an error like this:

```text
SyntaxError: expected ':'
```

The line of a `for` loop ends with a colon, like `if` and `while`.

**Expecting `range()` to include the stop number.**

```python
for number in range(5):
    print(number)  # 0, 1, 2, 3, 4
```

`range(5)` gives five numbers, from 0 to 4, and not 5. For the numbers 1 to 5, write `range(1, 6)`.

**Looping over a number.**

```python
for day in 5:
    print(day)
```

```text
TypeError: 'int' object is not iterable
```

A number is not a collection of items. To repeat 5 times, loop over `range(5)`, or `range(1, 6)` to count from 1.

**Changing a list while looping over it.**

```python
cities = ["Lisbon", "Porto", "Faro"]
for city in cities:
    if city.startswith("P") or city.startswith("L"):
        cities.remove(city)
print(cities)  # ['Porto', 'Faro']
```

Removing an item moves the others, so the loop skips an item: `Porto` was not checked. Build a new list with the items you keep, or loop over `cities.copy()`.

**Forgetting to create the total before the loop.**

```python
for distance in [320, 45]:
    total += distance
```

```text
NameError: name 'total' is not defined
```

`total += distance` needs an existing value. Write `total = 0` before the loop.

## ❓ Quiz

```quiz
- question: "What does `print(list(range(2, 8, 2)))` print?"
  options: ["[2, 4, 6, 8]", "[2, 4, 6]", "[4, 6, 8]", "[2, 3, 4, 5, 6, 7]"]
  answer: 1
  explanation: "The numbers start at 2 and go up by 2. The stop value 8 is excluded, so the last number is 6."
- question: 'What does the first line of output look like for `for n, c in enumerate(["a", "b"], start=1): print(n, c)`?'
  options: ["0 a", "1 a", "1 0", "a 1"]
  answer: 1
  explanation: "`enumerate()` gives the position first and the item second, and `start=1` makes the first position 1."
- question: "How many times does the block run in `for x, y in zip([1, 2, 3], [\"a\", \"b\"]):`?"
  options: ["3 times", "5 times", "2 times", "It raises an error"]
  answer: 2
  explanation: "`zip()` stops when the shorter list is used up. The pairs are `1, \"a\"` and `2, \"b\"`."
- question: "What is the purpose of `total = 0` before a loop that adds the distances?"
  options: ["It gives `total` a start value, so that `total += distance` works in every round", "It sets the first distance", "It makes the loop run 0 times"]
  answer: 0
  explanation: "`total += distance` reads the current value of `total`, so the variable must exist before the first round."
- question: "The user types names until they type `done`, and you don't know how many names there will be. Which loop fits?"
  options: ["`for` over `range(10)`", "`for` over a list of names", "`while`, because you repeat until something happens"]
  answer: 2
  explanation: "You can't know the number of rounds, and the stop depends on the input. That is the job of a `while` loop."
```
