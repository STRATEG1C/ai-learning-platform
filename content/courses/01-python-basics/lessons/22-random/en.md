---
title: Random
summary: Pick random numbers and items with random, choose with weights, shuffle and sample, repeat results with seeds, and know when to use secrets.
---

## 🎯 Goal

Games, test data, "surprise me" buttons and fair draws all need random choices. Lesson 1.20 gave you a first look at `random`. Now you will learn the rest of the tools, and when you must not use them.

In this lesson you will learn:

- create random decimals and numbers in a range with `random()`, `uniform()` and `randrange()`
- pick several items with `choices()` (with weights) and `sample()`
- shuffle a list, and know what `shuffle()` returns
- repeat results with `seed()`, for examples and tests
- use `secrets` when the value must be secure, such as a password

## 📖 Explanation

### A short recap

In lesson 1.20 you used `random.randint(a, b)` for a whole number (both ends included), `random.choice(items)` for one item, `random.shuffle(items)` to reorder a list in place, and `random.seed()` for repeatable results. This lesson builds on that.

### Random numbers: `random()`, `uniform()` and `randrange()`

```python
import random

print(random.random())  # for example: 0.8444218515250481
print(random.uniform(10, 20))  # for example: 13.579765799754146
print(random.randrange(0, 100, 10))  # for example: 40
```

- `random.random()` gives a float from `0.0` up to, but not including, `1.0`. Many other tools are built on it. For example, `random.random() < 0.3` is true in about 30% of the cases.
- `random.uniform(a, b)` gives a float between `a` and `b`, for example a random price or temperature.
- `random.randrange(start, stop, step)` works like `range()`: the `stop` is **not** included, and `step` is optional. The example above picks one of `0, 10, 20, ..., 90`. `random.randrange(5)` picks from `0` to `4`.

Compare `randint` and `randrange`: `random.randint(1, 6)` includes the 6, and `random.randrange(1, 6)` does not.

### Several items: `choices()` and `sample()`

`random.choice()` picks one item. To pick several, you have two functions, and the difference is important:

```python
import random

cities = ["Lisbon", "Porto", "Faro", "Sintra"]

print(random.choices(cities, k=3))  # may repeat items
print(random.sample(cities, k=3))  # never repeats an item
```

For example, the output is:

```text
['Faro', 'Faro', 'Lisbon']
['Sintra', 'Lisbon', 'Faro']
```

- `random.choices(items, k=3)` (with an **s**) picks `k` items **with repeats**: after an item is chosen, it goes back, so it can be chosen again. Think of rolling a die three times.
- `random.sample(items, k=3)` picks `k` **different** items. Think of drawing three cards from a deck. Asking for more items than the list has is an error.

`random.sample(items, k)` returns a **new list** and does not change `items`.

### Weights

Sometimes the choices should not be equally likely. `choices()` has a `weights` argument, one number for each item:

```python
import random

cities = ["Lisbon", "Porto", "Faro", "Sintra"]
weights = [5, 3, 1, 1]

picks = random.choices(cities, weights=weights, k=1000)
print(picks.count("Lisbon"))  # for example: 503
```

Here Lisbon has weight 5 of a total of 10, so it is chosen about half of the time. The weights are relative numbers, they do not need to add up to 100. You can use this for a travel quiz where popular cities appear more often.

### Shuffling: `shuffle()` or `sample()`

`random.shuffle(items)` reorders the list **in place** and returns `None`. If you need to keep the original list, use `random.sample()` with the full length, which returns a new shuffled list:

```python
import random

stops = ["Lisbon", "Porto", "Faro"]

mixed = random.sample(stops, k=len(stops))
print(mixed)  # for example: ['Faro', 'Lisbon', 'Porto']
print(stops)  # ['Lisbon', 'Porto', 'Faro']

random.shuffle(stops)
print(stops)  # for example: ['Porto', 'Faro', 'Lisbon']
```

`shuffle()` works only on lists (it needs to change the object), while `sample()` also works with tuples and strings.

### Repeatable results with `seed()`

Random numbers from a computer come from a formula, which starts from a **seed**. The same seed gives the same sequence. This is useful when you want a repeatable example, or a test that must give the same result each time:

```python
import random

random.seed(1)
print([random.randint(1, 6) for _ in range(5)])

random.seed(1)
print([random.randint(1, 6) for _ in range(5)])
```

Output:

```text
[2, 5, 1, 3, 1]
[2, 5, 1, 3, 1]
```

Both lines are the same because the seed was reset. The exact numbers are the same on every run for the same Python version, but may differ in another version, so don't rely on them in different environments. Never call `seed()` in a real game, or every game would be the same.

### Not for passwords: `secrets`

The numbers from `random` can be predicted by someone who knows the seed or enough earlier values. This is fine for games, but **never use `random` for passwords, tokens or anything secret**. Use the `secrets` module, which uses the secure source of your operating system:

```python
import secrets

print(secrets.token_hex(8))  # for example: 3f9a1c0b7d2e4a65
print(secrets.choice("abcdef0123456789"))  # for example: 7
```

`secrets.token_hex(n)` gives a random text of `2 * n` hexadecimal characters (digits `0-9` and letters `a-f`), good for tokens and reset links. `secrets.choice()` works like `random.choice()`, but is secure. You can't set a seed for `secrets`, and that is the point.

### Putting it together: a dice game

The program asks for a guess of the sum of two dice. It repeats with a `while` loop until you type `q`. We call `random.seed(4)` so that the example below gives the same dice every time; remove this line to play a real game. The player types `6`, then `abc`, then `7`, then `8`, then `q`.

```python
# file: dice_game.py
import random

random.seed(4)  # remove this line to get a different game each time
rounds = 0
wins = 0

while True:
    answer = input("Guess the sum of two dice (or q to quit): ")
    if answer == "q":
        break
    if not answer.isdigit():
        print("Please type a whole number.")
        continue
    first = random.randint(1, 6)
    second = random.randint(1, 6)
    rounds += 1
    if int(answer) == first + second:
        wins += 1
        print(f"Rolled {first} + {second}. You win!")
    else:
        print(f"Rolled {first} + {second} = {first + second}.")

print(f"You won {wins} of {rounds} rounds.")
```

Example run:

```text
Guess the sum of two dice (or q to quit): 6
Rolled 2 + 3 = 5.
Guess the sum of two dice (or q to quit): abc
Please type a whole number.
Guess the sum of two dice (or q to quit): 7
Rolled 1 + 6. You win!
Guess the sum of two dice (or q to quit): 8
Rolled 4 + 4. You win!
Guess the sum of two dice (or q to quit): q
You won 2 of 3 rounds.
```

`while True` with `break` repeats until the player quits, and `continue` skips to the next round after bad input (lesson 1.10). A wrong text does not use up a dice roll, because `continue` comes before `randint`.

## 🛠 Try it

1. Use `random.seed(5)` and print `random.randint(1, 6)` three times, each on its own line. Expected output: `5`, `3` and `6` (one per line).
2. Print `random.randrange(10, 50, 10)` and check that it is always one of `10, 20, 30, 40`. Use a `for` loop with `range(100)` and an `assert`. Expected output: `ok`, printed once at the end.
3. A list `cities = ["Lisbon", "Porto", "Faro"]`. Use `sample` to create a shuffled copy, and show that `cities` still has its original order. Expected output: `True` and `['Lisbon', 'Porto', 'Faro']`. The first value is whether the copy has the same items as the original (`sorted(copy) == sorted(cities)`).
4. With `random.seed(2)`, pick 3 cities from `["Lisbon", "Porto", "Faro", "Sintra"]` using `choices` with `weights=[0, 0, 1, 0]`. Expected output: `['Faro', 'Faro', 'Faro']`
5. Write a program that asks for a number of dice with `input()`, rolls that many dice with `random.seed(9)` and prints their sum. For the input `3`, the expected output is `Sum: 12`.

:::solution
```python
# 1.
import random

random.seed(5)
for _ in range(3):
    print(random.randint(1, 6))

# 2.
for _ in range(100):
    value = random.randrange(10, 50, 10)
    assert value in (10, 20, 30, 40)
print("ok")

# 3.
cities = ["Lisbon", "Porto", "Faro"]
copy = random.sample(cities, k=len(cities))
print(sorted(copy) == sorted(cities))
print(cities)

# 4.
random.seed(2)
print(random.choices(
    ["Lisbon", "Porto", "Faro", "Sintra"],
    weights=[0, 0, 1, 0],
    k=3,
))

# 5.
random.seed(9)
count = int(input())
total = sum([random.randint(1, 6) for _ in range(count)])
print(f"Sum: {total}")
```
:::

## 🧾 Recap

- `random()` gives a float from 0 up to 1, `uniform(a, b)` a float in a range, and `randrange()` works like `range()`, without the stop value.
- `choices(items, k=n)` picks with repeats and accepts `weights`. `sample(items, k=n)` picks different items.
- `shuffle()` changes a list in place and returns `None`. `sample(items, len(items))` gives a new shuffled list.
- `seed()` makes the results repeatable, for examples and tests. Don't use it in a real game.
- `random` is not secure. For passwords and tokens use `secrets`, for example `secrets.token_hex()`.

## ⚠️ Common mistakes

**Using `choices` when every item must be different.**

```python
import random

winners = random.choices(["Anna", "Ben", "Cleo"], k=2)
```

`choices` can pick the same person twice. Use `random.sample(["Anna", "Ben", "Cleo"], k=2)`.

**Asking `sample` for too many items.**

```python
import random

random.sample(["Lisbon", "Porto"], k=5)
```

You'll see an error like this:

```text
ValueError: Sample larger than population or is negative
```

You can't draw 5 different items from 2. Use `choices` if repeats are fine, or ask for at most `len(items)` items.

**Using the result of `shuffle()`.**

```python
import random

cities = ["Lisbon", "Porto", "Faro"]
mixed = random.shuffle(cities)
print(mixed)  # None
```

`shuffle()` changes `cities` itself. Use `mixed = random.sample(cities, k=len(cities))` if you want a new list.

**Picking from an empty list.**

```python
import random

print(random.choice([]))
```

You'll see an error like this:

```text
IndexError: Cannot choose from an empty sequence
```

Check that the list is not empty first.

**Using `random` for a password.** `"".join(random.choices(letters, k=12))` looks fine, but the result can be predicted. Use `secrets.choice` or `secrets.token_hex` for anything secret.

## ❓ Quiz

```quiz
- question: "Which call can return the same city twice?"
  options: ["`random.sample(cities, k=2)`", "`random.choices(cities, k=2)`", "`random.shuffle(cities)`", "`random.choice(cities)` called once"]
  answer: 1
  explanation: "`choices` puts every item back after choosing it, so repeats are possible. `sample` picks different items."
- question: "What does `random.randrange(1, 6)` never return?"
  options: ["1", "3", "5", "6"]
  answer: 3
  explanation: "Like `range()`, `randrange` does not include the stop value, so it returns 1 to 5. `randint(1, 6)` would include 6."
- question: "You want a shuffled copy of `stops` and the original must stay unchanged. What do you use?"
  options: ["`random.shuffle(stops)`", "`stops = random.shuffle(stops)`", "`random.sample(stops, k=len(stops))`", "`random.choice(stops)`"]
  answer: 2
  explanation: "`sample` returns a new list. `shuffle` changes the original and returns `None`."
- question: "Why call `random.seed(42)` in a test?"
  options: ["It makes the numbers more random", "It makes the same numbers come out on every run", "It makes the code faster", "It makes the numbers secure"]
  answer: 1
  explanation: "The same seed gives the same sequence, so the test gives the same result each time."
- question: "Which one should you use to create a password reset token?"
  options: ["`random.randint`", "`random.choices`", "`secrets.token_hex`", "`random.seed`"]
  answer: 2
  explanation: "`secrets` uses a secure source, so the result can't be predicted. `random` is only for games and simulations."
```
