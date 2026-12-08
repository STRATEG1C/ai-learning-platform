---
title: While loops
summary: Repeat code while a condition is true, stop or skip with break and continue, avoid infinite loops, and ask for input until it is valid.
---

## 🎯 Goal

Many tasks repeat: ask again until the answer is valid, count down, keep reading commands until the user types `quit`. A `while` loop repeats a block of code as long as a condition is true.

In this lesson you will learn:

- repeat code with a `while` loop and a counter
- name the three parts of a loop that works
- recognise and stop an infinite loop
- leave a loop with `break` and skip a round with `continue`
- keep asking for input until it is valid

## 📖 Explanation

### The while loop

A **loop** is code that runs again and again. A `while` loop checks a condition before every round, and runs its block while the condition is `True`. The form is like an `if` statement from lesson 1.09:

```python
nights = 3

while nights > 0:
    print(f"Nights left: {nights}")
    nights = nights - 1

print("Time to travel!")
```

Output:

```text
Nights left: 3
Nights left: 2
Nights left: 1
Time to travel!
```

This is how Python runs it:

1. Check `nights > 0`. It is true, so run the block: print, then reduce `nights` to 2.
2. Go back to the top and check again. It is true again (2 > 0), so run the block again.
3. Repeat until `nights` is 0. Now `0 > 0` is false, so Python skips the block and goes to the line after the loop.

One run of the block is called an **iteration**. Here there were three iterations. The block is indented by 4 spaces, as in `if`. Unlike `if`, which runs its block at most once, `while` goes back and checks the condition again.

If the condition is false from the start, the block never runs, and the loop does zero iterations.

### The three parts of a working loop

A `while` loop that does what you want has three parts:

1. **A start value**: a variable that is set before the loop (`nights = 3`).
2. **A condition**: a question that is checked before every round (`nights > 0`).
3. **A change**: something inside the block that moves the variable toward the end of the loop (`nights = nights - 1`).

If one of the parts is missing or wrong, the loop breaks. A missing start value gives an error (the variable doesn't exist). A condition that is never true makes the loop never run. A missing change gives the loop that never stops, which is the next topic.

The most common pattern is a **counter**: a variable that counts the rounds. You can shorten the change with the augmented assignment from lesson 1.05:

```python
count = 1

while count <= 3:
    print(f"Day {count}")
    count += 1
```

Output:

```text
Day 1
Day 2
Day 3
```

Use `<=` when the last number should be included, and `<` when it should not. Both are fine, but be careful: this "off by one" decision is the source of many small bugs.

Loops also help to build up a result, such as a total. This one adds the numbers from 1 to 5:

```python
number = 1
total = 0

while number <= 5:
    total += number
    number += 1

print(total)  # 15
```

The variable `total` starts at 0 and collects the sum. `number` is the counter that makes the loop end.

### Infinite loops

An **infinite loop** never ends, because its condition always stays true. The most common reason is that the change is missing:

```python
# Stop it with Ctrl + C
count = 1

while count <= 3:
    print(f"Day {count}")
```

Nothing changes `count`, so `count <= 3` is true forever, and the program prints `Day 1` until you stop it. Other reasons are a change in the wrong direction (`count -= 1` in a loop that counts up) or a typo in the variable name.

Do not run this code. If you do get stuck in an infinite loop, press `Ctrl + C` in the terminal (on macOS too: the `Control` key, not `Cmd`). Python stops the program and shows a `KeyboardInterrupt` message. Closing the terminal window also works, but `Ctrl + C` is faster.

When a loop does not stop, check the three parts: does the variable change in every round, and does it change toward the end?

:::tip
When a loop doesn't behave as you expect, add a `print()` of the loop variable inside the block. You can see the value in every round, and you find out quickly if it changes in the right direction.
:::

### while True and break

Sometimes you don't know in advance when to stop. Then you can write an intentional infinite loop with `while True:` and leave it from the inside with `break`:

```python
count = 1

while True:
    print(f"Day {count}")
    if count == 3:
        break
    count += 1

print("Finished")
```

Output:

```text
Day 1
Day 2
Day 3
Finished
```

`break` ends the loop immediately, and the program continues after the loop. The `if` decides when. Without a `break` that can be reached, a `while True` loop is truly infinite, so always check that there is a way out.

This style is useful when the stopping condition is in the middle of the block, or when it is simpler to check it after something has happened, as in the input examples below.

### continue

`continue` skips the rest of the current iteration and jumps back to the condition check. The loop itself goes on:

```python
number = 0

while number < 6:
    number += 1
    if number % 2 == 0:
        continue
    print(number)
```

Output:

```text
1
3
5
```

When `number` is even, `continue` skips the `print()`. Note that `number += 1` comes **before** the `continue`. If it came after, the loop would get stuck: `continue` would jump back without ever changing the counter.

:::warning
Make sure that the change in your loop runs before every `continue`. Otherwise the loop may become infinite.
:::

### Looping until the user says quit

`while True` works well with `input()` from lesson 1.07. This program collects places until the user types `quit`:

```python
# file: places.py
count = 0

while True:
    place = input("Place (or quit): ").strip()
    if place.lower() == "quit":
        break
    count += 1
    print(f"Added {place}")

print(f"You visited {count} places")
```

Example run (the user types `Lisbon`, `Porto` and `quit`):

```text
Place (or quit): Lisbon
Added Lisbon
Place (or quit): Porto
Added Porto
Place (or quit): quit
You visited 2 places
```

Each iteration asks, cleans the answer with `strip()`, and checks it. We use `lower()` so that `quit`, `Quit` and `QUIT` all work. When the user types the word, `break` leaves the loop. Everything else is counted.

The word that ends the loop is called a **sentinel** value. Choose one that can't be a real answer.

### Asking again until the input is valid

In lesson 1.07, the program crashed when the user typed `abc` instead of a number. A loop can ask again until the answer is acceptable.

The string method `isdigit()` returns `True` when the string is not empty and has only the digits `0` to `9`:

```python
print("42".isdigit())  # True
print("abc".isdigit())  # False
print("".isdigit())  # False
print("3.5".isdigit())  # False
print("-2".isdigit())  # False
```

Because the method says `False` for `"3.5"` and `"-2"` too, it is only a test for whole numbers that are not negative. For nights, people or days, that is exactly what you need. Check the text **before** you call `int()`, and the conversion never fails:

```python
# file: nights.py
text = input("How many nights? ").strip()

while not text.isdigit():
    print("Please type a whole number, such as 3.")
    text = input("How many nights? ").strip()

nights = int(text)
print(f"You booked {nights} nights.")
```

Example run (the user types `abc`, `-2` and `4`):

```text
How many nights? abc
Please type a whole number, such as 3.
How many nights? -2
Please type a whole number, such as 3.
How many nights? 4
You booked 4 nights.
```

The loop runs as long as the text is **not** a number. The first `input()` is the start value, the `while` line is the condition, and the second `input()` is the change: it gets a new answer, so the condition is checked again. When the text is valid, the loop stops, and `int()` is safe.

The same loop can be written with `while True` and `break`, so that `input()` appears only once:

```python
while True:
    text = input("How many nights? ").strip()
    if text.isdigit():
        break
    print("Please type a whole number, such as 3.")
```

Both forms are common. Use the one that you find clearer.

### Putting it together

A program for the travel journal: it collects the distances of the stops of a trip in kilometres, ignores wrong input, and prints a total when the user types `done`.

```python
# file: trip_distance.py
total_km = 0
stops = 0

while True:
    text = input("Distance in km (or done): ").strip()
    if text.lower() == "done":
        break
    if not text.isdigit():
        print("Please type a whole number or done.")
        continue
    total_km += int(text)
    stops += 1

print(f"{stops} stops, {total_km} km in total")
```

Example run (the user types `120`, `abc`, `85` and `done`):

```text
Distance in km (or done): 120
Distance in km (or done): abc
Please type a whole number or done.
Distance in km (or done): 85
Distance in km (or done): done
2 stops, 205 km in total
```

The loop uses everything from this lesson. `while True` repeats until `done`. `break` leaves the loop. `continue` skips a wrong entry, and goes straight to the next question, without counting it. Only valid distances reach `int()`, so the program never crashes on text. The two totals start at 0 before the loop and grow inside it.

## 🛠 Try it

1. Use a counter and a `while` loop to print the numbers from 1 to 5, one per line. Expected output: `1`, `2`, `3`, `4` and `5`
2. Use a `while` loop to add the numbers from 1 to 10, and print the total after the loop. Expected output: `55`
3. Print the odd numbers from 1 to 9, one per line, with a loop that counts from 1 to 9 and uses `continue` to skip the even numbers. Expected output: `1`, `3`, `5`, `7` and `9`
4. Start with `n = 1`. In a `while True` loop, multiply `n` by 3 in every round, and use `break` when `n` is greater than 50. Print `n` after the loop. Expected output: `81`
5. Read words with `input()` (without a prompt text) in a loop, until the user types `stop`. After the loop, print how many words were typed (without `stop`). Input: `Rome`, `Paris` and `stop`. Expected output: `2`

:::solution
```python
# 1.
count = 1
while count <= 5:
    print(count)
    count += 1

# 2.
number = 1
total = 0
while number <= 10:
    total += number
    number += 1
print(total)

# 3.
number = 0
while number < 9:
    number += 1
    if number % 2 == 0:
        continue
    print(number)

# 4.
n = 1
while True:
    n *= 3
    if n > 50:
        break
print(n)

# 5.
words = 0
while True:
    word = input()
    if word == "stop":
        break
    words += 1
print(words)
```
:::

## 🧾 Recap

- `while condition:` repeats its block as long as the condition is true. Each run of the block is an iteration.
- A working loop has a start value, a condition and a change. A missing change makes an infinite loop. Stop it with `Ctrl + C`.
- `while True:` with `break` repeats until something inside the loop decides to stop.
- `continue` skips the rest of the current iteration. Update the counter before it.
- A loop with `input()` can run until the user types a stop word such as `quit`.
- Validate input with `isdigit()` in a loop, and ask again until the text is valid, before you call `int()`.

## ⚠️ Common mistakes

**Forgetting to change the variable.**

```python
# Stop it with Ctrl + C
count = 1
while count <= 3:
    print(count)
```

The condition never becomes false, so the program prints `1` forever. Add `count += 1` inside the loop, and press `Ctrl + C` to stop the program.

**Using `continue` before the counter changes.**

```python
# Stop it with Ctrl + C
number = 0
while number < 5:
    if number == 2:
        continue
    number += 1
```

When `number` is 2, `continue` jumps back before `number += 1` runs, so it stays 2 forever. Change the counter first, or before the `continue`.

**An off-by-one mistake in the condition.**

```python
count = 1
while count < 3:
    print(f"Day {count}")
    count += 1
```

This prints only `Day 1` and `Day 2`. To include 3, use `count <= 3`.

**Converting before checking.**

```python
text = input("Nights: ")
nights = int(text)
while not text.isdigit():
    text = input("Nights: ")
```

The `int()` call runs once, before any check, so `abc` still crashes the program with a `ValueError`. Check with `isdigit()` first, and convert after the loop.

**Expecting `isdigit()` to accept every number.**

```python
print("3.5".isdigit())  # False
print("-2".isdigit())  # False
```

`isdigit()` accepts only the digits `0` to `9`, so decimals and negative numbers fail the test. It is right for counts such as nights or people, and not for prices.

## ❓ Quiz

```quiz
- question: "How many times does the block run? `count = 0`, then `while count < 3:` with the single line `count += 1` inside."
  options: ["2 times", "3 times", "4 times", "It never ends"]
  answer: 1
  explanation: "The block runs while `count` is 0, 1 and 2. After the third run `count` is 3, and `3 < 3` is false."
- question: "A loop prints `Day 1` again and again and never stops. What is the most likely reason?"
  options: ["The loop variable is never changed inside the loop", "The condition uses `<=`", "The loop has an `if` inside", "The start value is 1"]
  answer: 0
  explanation: "Without a change that moves the variable toward the end, the condition never becomes false."
- question: "What does `continue` do inside a `while` loop?"
  options: ["It ends the loop", "It skips the rest of this iteration and checks the condition again", "It stops the whole program", "It restarts the program from the first line"]
  answer: 1
  explanation: "`continue` jumps back to the condition. The loop goes on with the next iteration."
- question: 'What does `print("-5".isdigit())` print?'
  options: ["True", "-5", "False", "An error"]
  answer: 2
  explanation: "`isdigit()` is `True` only for text made of the digits 0 to 9. The minus sign is not a digit."
- question: "When does a `while True:` loop stop?"
  options: ["After 100 iterations", "When Python finds the first `print()`", "Never, it is not allowed in Python", "When a `break` runs, or you stop it with `Ctrl + C`"]
  answer: 3
  explanation: "`True` is always true, so only `break` (or an error, or `Ctrl + C`) ends the loop."
```
