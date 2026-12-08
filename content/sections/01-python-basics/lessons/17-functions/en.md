---
title: Functions
summary: Name a piece of code with def, give it parameters, get a result back with return, and use defaults, keyword arguments and docstrings.
---

## 🎯 Goal

You already use functions such as `print()`, `len()` and `sorted()`. Now you write your own. A function gives a name to a few lines of code, so you can run them again and again, and so a long program becomes a list of small, clear steps.

In this lesson you will learn:

- define a function with `def` and call it
- pass values in with parameters and get a result out with `return`
- tell `return` and `print()` apart, and know when a function gives `None`
- return several values, and use default values and keyword arguments
- document a function with a docstring
- split a small program into functions

## 📖 Explanation

### Why functions

Imagine you calculate the cost of a hotel stay in five places of your program. If the price rule changes, you must find and fix five places, and you will miss one. With a function, the rule lives in one place and has a name. Functions give you:

- **reuse**: write the code once, use it many times
- **names for steps**: `hotel_cost(...)` explains itself better than a formula
- **shorter programs**: the main part reads like a plan, and the details are in the functions

### Defining and calling a function

You create a function with `def`, a name, round brackets and a colon. The indented lines below are the **body**, the code that runs when you call the function:

```python
def greet():
    print("Hello, traveler!")


greet()
greet()
```

Output:

```text
Hello, traveler!
Hello, traveler!
```

`def greet():` only **defines** the function. Nothing is printed until you **call** it with `greet()`. Here we call it twice, and the body runs twice. PEP 8 asks for two empty lines after a function.

The name follows the rules of variable names: `snake_case`, with a verb when the function does something (`greet`, `calculate_cost`).

A function must be defined **before** the line that calls it runs. If you call `greet()` before the `def`, you get a `NameError`.

### Parameters and arguments

A function becomes useful when it can work with different values. Put names in the round brackets. These are **parameters**:

```python
def greet(name):
    print(f"Hello, {name}!")


greet("Maria")
greet("Tom")
```

Output:

```text
Hello, Maria!
Hello, Tom!
```

`name` is a **parameter**: a variable inside the function. `"Maria"` is an **argument**: the actual value you pass in the call. In short, parameters are in the `def`, and arguments are in the call.

With several parameters, the arguments are matched by position:

```python
def trip_line(city, nights):
    print(f"{city}: {nights} nights")


trip_line("Lisbon", 4)
trip_line("Porto", 2)
```

Output:

```text
Lisbon: 4 nights
Porto: 2 nights
```

If you pass the wrong number of arguments, Python raises a `TypeError`:

```python
def trip_line(city, nights):
    print(f"{city}: {nights} nights")


trip_line("Lisbon")
```

You'll see an error like this:

```text
TypeError: trip_line() missing 1 required positional argument: 'nights'
```

### Getting a value back with return

Most functions calculate something and give it back. `return` sends a value to the place where the function was called:

```python
def hotel_cost(nights, price):
    return nights * price


total = hotel_cost(4, 85.5)
print(total)  # 342.0
print(hotel_cost(2, 70) + hotel_cost(3, 60))  # 320
```

A call such as `hotel_cost(4, 85.5)` is an expression. When it runs, it is replaced by the returned value, so you can store it, print it, or use it in a calculation.

### return is not print

This is the most common confusion. `print()` shows something on the screen for a person. `return` hands a value to the code that called the function. A function that only prints gives back nothing useful:

```python
def show_cost(nights, price):
    print(nights * price)


result = show_cost(2, 85)
print(result)
```

Output:

```text
170
None
```

The first `170` came from the `print()` inside the function. Then `result` got the value `None`: **a function without `return` gives `None`**, the special value for "nothing" (lesson 1.08). You can't calculate with `None`. As a rule, let functions return values, and print in the main part of the program.

### return ends the function

When `return` runs, the function stops immediately. Code after it is not executed. This is useful for handling special cases first:

```python
def describe_distance(km):
    if km < 0:
        return "invalid"
    if km < 100:
        return "short"
    return "long"


print(describe_distance(45))  # short
print(describe_distance(320))  # long
print(describe_distance(-5))  # invalid
```

Only one `return` runs per call. The last line is reached only when both `if` tests fail. There is no need for `else` after a `return`.

### Returning several values

A function can return more than one value. Write them separated by commas. Python returns them as a **tuple** (lesson 1.13), and you unpack the result into several variables:

```python
def min_max(numbers):
    return min(numbers), max(numbers)


distances = [320, 45, 280, 120]
print(min_max(distances))  # (45, 320)

lowest, highest = min_max(distances)
print(lowest, highest)  # 45 320
```

### Default values and keyword arguments

A parameter can have a **default value**. If the caller doesn't pass an argument for it, the default is used:

```python
def trip_summary(city, nights=1, price=85.0):
    return f"{city}: {nights} nights, {nights * price:.2f} euros"


print(trip_summary("Lisbon"))
print(trip_summary("Lisbon", 4))
print(trip_summary("Lisbon", 4, 70))
```

Output:

```text
Lisbon: 1 nights, 85.00 euros
Lisbon: 4 nights, 340.00 euros
Lisbon: 4 nights, 280.00 euros
```

Parameters with defaults must come **after** the parameters without defaults.

When you call a function, you can also pass an argument **by name**. This is a **keyword argument**. It makes the call clearer and lets you skip a parameter:

```python
def trip_summary(city, nights=1, price=85.0):
    return f"{city}: {nights} nights, {nights * price:.2f} euros"


print(trip_summary("Faro", price=60))
print(trip_summary(city="Porto", nights=2))
print(trip_summary("Sintra", price=95, nights=2))
```

Output:

```text
Faro: 1 nights, 60.00 euros
Porto: 2 nights, 170.00 euros
Sintra: 2 nights, 190.00 euros
```

With keyword arguments the order does not matter. You can mix both kinds, but the positional arguments must come first. The call `trip_summary(nights=3, "Lisbon")` is a `SyntaxError`.

The functions you know do the same: `print("a", "b", sep="-")` and `sorted(items, reverse=True)` use keyword arguments.

### Documenting a function: docstrings

A **docstring** is a string in triple quotes, as the first thing in the body. It says what the function does:

```python
def hotel_cost(nights, price=85.0):
    """Return the cost of a hotel stay in euros."""
    return nights * price


help(hotel_cost)
```

Output:

```text
Help on function hotel_cost in module __main__:

hotel_cost(nights, price=85.0)
    Return the cost of a hotel stay in euros.

```

`help()` shows the name, the parameters and the docstring of any function, also of built-in ones: try `help(len)`. Editors show the docstring when you hover over a call. A short, one-line docstring that says what the function **returns or does** is enough for most functions.

### Functions calling functions

A function can call other functions. This is how you build bigger things from small, tested parts:

```python
def hotel_cost(nights, price):
    return nights * price


def trip_cost(nights, price, transport):
    return hotel_cost(nights, price) + transport


print(trip_cost(4, 85.5, 40))  # 382.0
```

Each function does one job and has a name that tells which. `trip_cost()` doesn't need to know how the hotel part is calculated.

:::note
Variables created inside a function (including the parameters) exist only while the function runs. The next lesson explains this in detail.
:::

### Putting it together

Here is the trip report from lesson 1.12, rewritten with functions. The data is the same. Each step has a name, and the main part at the bottom reads like a plan:

```python
# file: report.py
def trip_cost(nights, price_per_night):
    """Return the cost of a stay."""
    return nights * price_per_night


def format_line(number, city, nights, cost):
    """Return one line of the report."""
    return f"{number}. {city:<8}{nights} nights{cost:>9.2f}"


cities = ["Lisbon", "Porto", "Faro", "Sintra"]
nights = [4, 2, 0, 1]
price_per_night = 85.5

total = 0
number = 0

for city, n in zip(cities, nights):
    if n == 0:
        continue
    number += 1
    cost = trip_cost(n, price_per_night)
    total += cost
    print(format_line(number, city, n, cost))

print(f"Total: {total:.2f} euros")
```

Output:

```text
1. Lisbon  4 nights   342.00
2. Porto   2 nights   171.00
3. Sintra  1 nights    85.50
Total: 598.50 euros
```

The output is the same as before. But now the formula and the format each live in one place, and you can reuse them in other programs.

## 🛠 Try it

1. Write a function `greet(name)` that prints `Welcome, ` followed by the name and `!`. Call it with `"Maria"`. Expected output: `Welcome, Maria!`
2. Write a function `hotel_cost(nights, price=85)` that **returns** the cost. Print `hotel_cost(3)` and `hotel_cost(3, price=70)`. Expected output: `255` and `210`
3. Write a function `describe_distance(km)` that returns `"short"` when `km` is under 100 and `"long"` otherwise, using an early `return`. Print the result for `45` and for `320`. Expected output: `short` and `long`
4. Write a function `stats(numbers)` that returns the smallest number, the largest number and the sum. Call it with `[320, 45, 280, 120]`, unpack the result and print the three values on one line. Expected output: `45 320 765`
5. Write a function `total_cost(nights, price, transport=0)` that calls your `hotel_cost()` from exercise 2 and adds the transport. Add a one-line docstring. Print `total_cost(2, 70, transport=40)` and `total_cost(2, 70)`. Expected output: `180` and `140`

:::solution
```python
# 1.
def greet(name):
    print(f"Welcome, {name}!")


greet("Maria")


# 2.
def hotel_cost(nights, price=85):
    return nights * price


print(hotel_cost(3))
print(hotel_cost(3, price=70))


# 3.
def describe_distance(km):
    if km < 100:
        return "short"
    return "long"


print(describe_distance(45))
print(describe_distance(320))


# 4.
def stats(numbers):
    return min(numbers), max(numbers), sum(numbers)


lowest, highest, total = stats([320, 45, 280, 120])
print(lowest, highest, total)


# 5.
def total_cost(nights, price, transport=0):
    """Return the hotel cost plus the transport cost."""
    return hotel_cost(nights, price) + transport


print(total_cost(2, 70, transport=40))
print(total_cost(2, 70))
```
:::

## 🧾 Recap

- `def name(parameters):` defines a function, and `name(arguments)` calls it. Parameters are in the definition, and arguments are in the call.
- `return value` sends a result back and ends the function. A function without `return` gives `None`.
- `print()` shows text to a person, and `return` gives a value to the code. Prefer functions that return values.
- `return a, b` returns a tuple, and you can unpack it: `low, high = min_max(numbers)`.
- Default values (`nights=1`) make an argument optional, and keyword arguments (`price=70`) pass it by name. Positional arguments come first.
- A docstring in triple quotes describes the function, and `help()` shows it. Functions can call other functions.

## ⚠️ Common mistakes

**Forgetting the brackets when calling.**

```python
def greet():
    print("Hello!")


greet
```

Nothing is printed, because `greet` without brackets only names the function and doesn't run it. Write `greet()`.

**Printing instead of returning.**

```python
def hotel_cost(nights, price):
    print(nights * price)


total = hotel_cost(2, 85) + 40
```

You'll see an error like this:

```text
TypeError: unsupported operand type(s) for +: 'NoneType' and 'int'
```

The function printed the cost and returned `None`. Use `return nights * price`.

**Forgetting to use the returned value.**

```python
def add_tax(price):
    return price * 1.2


add_tax(100)
print(add_tax(100))  # 120.0
```

The first call calculates the result and throws it away. Store the result in a variable, or print it.

**Putting a parameter without a default after one with a default.**

```python
def trip_summary(nights=1, city):
    return f"{city}: {nights} nights"
```

You'll see an error like this:

```text
SyntaxError: parameter without a default follows parameter with a default
```

Write the parameters without defaults first: `def trip_summary(city, nights=1):`.

**Calling a function before it is defined.**

```python
print(hotel_cost(2, 85))


def hotel_cost(nights, price):
    return nights * price
```

You'll see an error like this:

```text
NameError: name 'hotel_cost' is not defined
```

Python runs the file from top to bottom, so the `def` must come before the call.

## ❓ Quiz

```quiz
- question: "In `def greet(name):` and the call `greet(\"Maria\")`, which one is the argument?"
  options: ["`name`", "`\"Maria\"`", "`greet`", "`def`"]
  answer: 1
  explanation: "`name` is the parameter, a variable in the definition. `\"Maria\"` is the argument, the value passed in the call."
- question: "What does `print(f(3))` print, if `def f(x): print(x * 2)`?"
  options: ["`6` and then `None`", "`6` only", "`None` only", "An error"]
  answer: 0
  explanation: "The `print()` inside the function shows `6`. The function has no `return`, so `f(3)` is `None`, and the outer `print()` shows `None`."
- question: "A function `check(n)` has the line `if n > 3: return \"big\"`, followed by `return \"small\"`. What does `check(5)` return?"
  options: ["`\"small\"`", "`None`", "`\"big\"`", "`\"big\"` and then `\"small\"`"]
  answer: 2
  explanation: "`5 > 3` is true, so `return \"big\"` runs and ends the function. The second `return` is never reached."
- question: "What type of value is returned by `return 1, 2`?"
  options: ["A list", "A tuple", "Two separate values", "A set"]
  answer: 1
  explanation: "Values separated by commas make a tuple, and you can unpack it with `a, b = f()`."
- question: "Which call is NOT allowed for `def f(a, b=2):`?"
  options: ["`f(1)`", "`f(1, b=3)`", "`f(b=3, a=1)`", "`f(b=3, 1)`"]
  answer: 3
  explanation: "A positional argument can't follow a keyword argument. The other calls pass `a` by position or by name correctly."
```
