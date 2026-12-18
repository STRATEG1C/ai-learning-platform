---
title: Conditionals
summary: Make a program choose what to do with if, elif and else, and combine conditions, nested checks and the conditional expression.
---

## 🎯 Goal

Programs make decisions all the time: show an error when a field is empty, give a discount to a long trip, pick a message for the weather. A conditional runs some lines only when a question has the answer `True`.

In this lesson you will learn:

- run code only when a condition is true with `if`
- choose between two or more paths with `else` and `elif`
- use indentation to show which lines belong to a branch
- combine conditions, use truthy values and nest checks
- write a short choice in one line with a conditional expression

## 📖 Explanation

### The if statement

A **conditional statement** runs a block of code only when a condition is `True`. The **condition** is a question like the ones from lesson 1.08.

```python
temperature = 31

if temperature > 30:
    print("It's hot")
    print("Drink water")

print("Done")
```

Output:

```text
It's hot
Drink water
Done
```

Look at the structure:

- The word `if`, then the condition, then a **colon** `:` at the end of the line.
- The lines under it are indented by **4 spaces**. These lines form the **block**: the code that runs when the condition is true.
- The last line, `print("Done")`, is not indented. It is outside the block, so it always runs.

If the condition is `False`, Python skips the whole block. Change `temperature` to `20` and run the code again: only `Done` is printed.

### Indentation is structure

In many languages, braces `{}` mark a block. Python uses **indentation**: the spaces at the start of a line. The indentation is not decoration. It tells Python which lines belong together.

- Use **4 spaces** for each level. Your editor inserts them when you press the Tab key. (Don't mix tabs and spaces in one file.)
- All lines of one block must have the same indentation.
- A block must contain at least one line.

If you forget to indent the block, Python tells you:

```python
temperature = 31
if temperature > 30:
print("It's hot")
```

You'll see an error like this:

```text
IndentationError: expected an indented block after 'if' statement on line 2
```

A missing colon is also an error: `if temperature > 30` without `:` gives a `SyntaxError: expected ':'`. Both are easy to fix once you know them.

### else

`else` gives the code to run when the condition is `False`. It has no condition of its own:

```python
nights = 2

if nights >= 7:
    print("Long trip")
else:
    print("Short trip")
```

Output:

```text
Short trip
```

Exactly one of the two blocks runs: the `if` block when the condition is true, and the `else` block when it is not. The `else` line is at the same indentation as its `if`, and it also ends with a colon.

### elif

When there are more than two possibilities, add `elif` (short for "else if"). Python checks the conditions from top to bottom:

```python
temperature = 22

if temperature >= 30:
    print("Hot")
elif temperature >= 20:
    print("Warm")
elif temperature >= 10:
    print("Cool")
else:
    print("Cold")
```

Output:

```text
Warm
```

The rules for the chain:

- It starts with one `if`, has any number of `elif` branches, and may end with one `else`.
- **Only the first branch with a true condition runs.** After that, Python skips the rest of the chain.
- `else` is optional. It catches everything that no condition matched.

Here `22 >= 30` is false, `22 >= 20` is true, so `Warm` is printed. The condition `22 >= 10` is also true, but Python never checks it, because an earlier branch has already run.

### The order of the conditions matters

Because the first true branch wins, you must put the **most specific** conditions first. This code has a bug:

```python
temperature = 35

if temperature >= 10:
    print("Cool")
elif temperature >= 20:
    print("Warm")
elif temperature >= 30:
    print("Hot")
```

Output:

```text
Cool
```

A temperature of 35 is "Hot", but the first condition is also true, so the other branches never run. Put the strictest condition first, as in the previous example, and go down from there.

Compare this with several separate `if` statements. Each `if` is checked on its own, so more than one can run:

```python
temperature = 35

if temperature >= 10:
    print("Not cold")
if temperature >= 30:
    print("Hot")
```

Output:

```text
Not cold
Hot
```

Use `elif` when the options exclude each other. Use separate `if` statements when the checks are independent.

:::note
In some languages the condition needs parentheses, such as `if (age >= 18)`. In Python you don't write them: `if age >= 18:` is the usual style. Use parentheses only to group parts of a longer condition.
:::

### Combining conditions

Use `and`, `or` and `not` from lesson 1.08 inside a condition. Add parentheses when the meaning is not obvious:

```python
age = 16
has_permission = True

if age >= 18 or (age >= 14 and has_permission):
    print("You can join the trip")
else:
    print("Sorry, not this time")
```

Output:

```text
You can join the trip
```

A condition can also be a value that is truthy or falsy. This is a shorter way to check that a string is not empty:

```python
name = "Anna"

if name:
    print(f"Hello, {name}!")
else:
    print("Hello, stranger!")
```

Output:

```text
Hello, Anna!
```

`if name:` is true when `name` is a non-empty string, and false when it is `""`. It means the same as `if name != "":`. Use this shorter style for strings and numbers (`0` is false), but write `is None` when you really check for `None`.

### Nested conditionals

A block can contain another `if`. This is called **nesting**. The inner block is indented 4 more spaces:

```python
age = 20
has_ticket = True

if age >= 18:
    if has_ticket:
        print("Welcome!")
    else:
        print("You need a ticket")
else:
    print("Adults only")
```

Output:

```text
Welcome!
```

Nesting is correct, but deep nesting is hard to read. When an inner `if` has no `else` of its own, you can usually flatten it with `and`:

```python
age = 20
has_ticket = True

if age >= 18 and has_ticket:
    print("Welcome!")
```

Both versions do the same. Use nesting when the inner checks need different messages, as in the first example. Use `and` when you only test that all the conditions are true.

### The conditional expression

Sometimes you only want to choose between two **values**. Python has a one-line form called the **conditional expression** (some call it the ternary expression):

```python
nights = 1
word = "night" if nights == 1 else "nights"
print(f"{nights} {word}")  # 1 night
```

The form is `value_if_true if condition else value_if_false`. Python checks the condition in the middle first. This is the same as:

```python
nights = 1
if nights == 1:
    word = "night"
else:
    word = "nights"
print(word)  # night
```

It is an **expression**, so you can use it inside other code, for example directly in an f-string:

```python
nights = 3
print(f"{nights} night{'s' if nights != 1 else ''}")  # 3 nights
```

The single quotes inside the f-string are needed, because the f-string already uses double quotes.

:::tip
Use the conditional expression for simple choices between two values. When you need several branches, or each branch has more than one line, use a normal `if` statement. A nested one-liner is hard to read.
:::

### Putting it together

A booking check for the travel journal. It reads the name and the number of nights, checks them, and prints a message:

```python
# file: booking.py
name = input("Your name: ").strip()
nights = int(input("Nights: "))
price_per_night = 85.5

if not name:
    print("Please enter your name.")
elif nights < 1:
    print("You must book at least 1 night.")
else:
    total = nights * price_per_night
    if nights >= 7:
        total = total * 0.9  # 10 percent discount
        print("Long stay discount applied.")
    print(f"Thank you, {name}! Total: {total:.2f} euros")
```

Example run (the user types `Anna` and `3`):

```text
Your name: Anna
Nights: 3
Thank you, Anna! Total: 256.50 euros
```

Example run (the user types `Anna` and `8`):

```text
Your name: Anna
Nights: 8
Long stay discount applied.
Thank you, Anna! Total: 615.60 euros
```

Example run (the user only presses Enter, and then types `2`):

```text
Your name: 
Nights: 2
Please enter your name.
```

The checks run in a good order: first the name, then the number of nights. The `else` branch means that both are fine, and there we calculate the total. A discount is the nested `if`: it changes the total only for long stays. Notice that the program still stops with an error if the user types text such as `two` for the nights. You will learn how to handle that in lessons 1.10 and 1.19.

## 🛠 Try it

1. Create `temperature = 31`. Print `hot` if it is 30 or more, `warm` if it is 15 or more, and `cold` otherwise. Expected output: `hot`
2. Create `age = 70`. Print `free` for ages under 6, `child` for ages under 18, `senior` for ages 65 and more, and `adult` otherwise. Expected output: `senior`
3. Create `name = ""`. If `name` has text, print it, otherwise print `Anonymous`. Use the truthiness of the string. Expected output: `Anonymous`
4. Create `nights = 1`. Use a conditional expression to choose `night` or `nights`, and print the number and the word together. Expected output: `1 night`
5. Read the number of nights with `input()` (without a prompt text) and convert it to an integer. Print `long trip` if it is more than 7, and `short trip` otherwise. Input: `9`. Expected output: `long trip`

:::solution
```python
# 1.
temperature = 31
if temperature >= 30:
    print("hot")
elif temperature >= 15:
    print("warm")
else:
    print("cold")

# 2.
age = 70
if age < 6:
    print("free")
elif age < 18:
    print("child")
elif age >= 65:
    print("senior")
else:
    print("adult")

# 3.
name = ""
if name:
    print(name)
else:
    print("Anonymous")

# 4.
nights = 1
word = "night" if nights == 1 else "nights"
print(nights, word)

# 5.
nights = int(input())
if nights > 7:
    print("long trip")
else:
    print("short trip")
```
:::

## 🧾 Recap

- `if condition:` runs its indented block only when the condition is true. The colon and the 4-space indentation are required.
- `else` runs when no condition matched. `elif` adds more conditions, and only the first true branch runs.
- Put the most specific condition first, because the order decides which branch wins.
- Conditions can use `and`, `or`, `not` and truthy values, for example `if name:`.
- A nested `if` is fine, but flatten it with `and` when you can.
- `a if condition else b` chooses between two values in one line.

## ⚠️ Common mistakes

**Forgetting the colon.**

```python
nights = 3
if nights > 2
    print("Long trip")
```

You'll see an error like this:

```text
SyntaxError: expected ':'
```

Every `if`, `elif` and `else` line ends with a colon.

**Forgetting to indent the block.**

```python
nights = 3
if nights > 2:
print("Long trip")
```

```text
IndentationError: expected an indented block after 'if' statement on line 2
```

Indent the lines of the block with 4 spaces.

**Using `=` instead of `==`.**

```python
nights = 3
if nights = 3:
    print("Three nights")
```

```text
SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?
```

A condition asks a question, so it needs `==`. A single `=` stores a value.

**Putting the conditions in the wrong order.**

```python
score = 95
if score >= 50:
    print("Pass")
elif score >= 90:
    print("Excellent")
```

The output is `Pass`, and `Excellent` can never be printed. Put the strictest condition first: check `score >= 90` before `score >= 50`.

**Comparing a typed number as text.**

```python
nights = input("Nights: ")
if nights > 7:
    print("Long trip")
```

```text
TypeError: '>' not supported between instances of 'str' and 'int'
```

`input()` returns a string. Convert it first: `nights = int(input("Nights: "))`.

## ❓ Quiz

```quiz
- question: "With `n = 15`, which letter does the code print? `if n > 5: print(\"A\")`, then `elif n > 10: print(\"B\")`, then `else: print(\"C\")`."
  options: ["A", "B", "C", "A and B"]
  answer: 0
  explanation: "`n > 5` is true, so that branch runs, and Python skips the rest of the chain, even though `n > 10` is true too."
- question: 'What does this code print? `n = 3`, then `if n > 5:` with the indented line `print("big")`, then the line `print("done")` with no indentation.'
  options: ["Nothing", "big", "done", "big and done"]
  answer: 2
  explanation: "`n > 5` is false, so the indented line is skipped. `print(\"done\")` is outside the block, so it always runs."
- question: 'With `x = 5`, what does `print("yes" if x > 10 else "no")` print?'
  options: ["no", "yes", "True"]
  answer: 0
  explanation: "The condition `x > 10` is false, so the conditional expression gives the value after `else`."
- question: 'With `value = "0"`, what does `if value:` do?'
  options: ["The block is skipped, because the value is zero", "The block runs, because a non-empty string is truthy", "It raises a `TypeError`"]
  answer: 1
  explanation: "`\"0\"` is a string with one character, not the number zero. Every non-empty string is truthy."
- question: "Which condition is the same as a nested `if age >= 18:` with `if has_ticket:` inside, and no `else`?"
  options: ["`age >= 18 or has_ticket`", "`age >= 18 and has_ticket`", "`not (age >= 18) and has_ticket`", "`age >= 18 == has_ticket`"]
  answer: 1
  explanation: "The inner block runs only when both conditions are true, which is what `and` means."
```
