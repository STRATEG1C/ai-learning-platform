---
title: Numbers
summary: Calculate with int and float, use operators and precedence, round results, and meet the math module.
---

## 🎯 Goal

Prices, distances, durations, totals: almost every program calculates something. Python can do all the usual arithmetic, plus a few operators that are very useful in real programs. It also has one surprise with decimal numbers that you should know about early.

In this lesson you will learn:

- calculate with `+`, `-`, `*`, `/`, `//`, `%` and `**`
- predict the result of an expression using operator precedence
- understand float precision and round results
- use `abs()`, `min()`, `max()` and augmented assignment such as `+=`
- use the `math` module for square roots, `floor`, `ceil` and `pi`

## 📖 Explanation

### Two kinds of numbers

Python has two main number types, which you met in lesson 1.04:

- `int`: whole numbers, such as `5`, `-12` or `2800`
- `float`: numbers with a decimal point, such as `3.5` or `-0.25`

```python
trips = 3
average_km = 412.5
print(type(trips))  # <class 'int'>
print(type(average_km))  # <class 'float'>
```

Use `int` when you count things (trips, days, people) and `float` when you measure (kilometres, prices, temperatures).

### Basic arithmetic

The first four operators work as in maths:

```python
print(7 + 3)  # 10
print(7 - 3)  # 4
print(7 * 3)  # 21
print(7 / 2)  # 3.5
```

An **operator** is a symbol that does an operation, and the values around it are its **operands**. Note that `*` is multiplication (not `x`) and `/` is division.

When you mix an `int` and a `float`, the result is a `float`:

```python
print(2 + 0.5)  # 2.5
print(3 * 1.0)  # 3.0
```

Division with `/` **always** gives a `float`, even when the result is a whole number:

```python
print(10 / 2)  # 5.0
print(7 / 2)  # 3.5
```

### Floor division and remainder

Two more operators solve everyday problems. **Floor division** `//` divides and drops the fraction. The **remainder** `%` (also called "modulo") gives what is left over:

```python
print(17 // 5)  # 3
print(17 % 5)  # 2
```

Here 5 fits into 17 three times (`//`), and 2 is left over (`%`). The two operators always go together: `5 * 3 + 2` is `17`.

A realistic use is converting days to weeks and days:

```python
total_days = 17
weeks = total_days // 7
days_left = total_days % 7
print(weeks, "weeks and", days_left, "days")  # 2 weeks and 3 days
```

With negative numbers, `//` rounds **down** (towards smaller numbers), not towards zero:

```python
print(-7 // 2)  # -4
```

:::tip
`x % 2` is `0` for even numbers and `1` for odd numbers. Programmers also use `%` to repeat things in cycles, such as "every 7th day".
:::

### Powers

The operator `**` raises a number to a power:

```python
print(2 ** 3)  # 8
print(10 ** 2)  # 100
print(9 ** 0.5)  # 3.0
```

`2 ** 3` means 2 × 2 × 2. A power of `0.5` is a square root, though `math.sqrt()` (below) is easier to read.

### Operator precedence

When an expression has several operators, Python does not simply go from left to right. It follows **precedence**, the same order as in maths:

1. `**` (powers) first
2. `*`, `/`, `//`, `%`
3. `+` and `-` last

```python
print(2 + 3 * 4)  # 14
print(2 ** 3 * 2)  # 16
```

In the first line, `3 * 4` is calculated before the addition. Use **parentheses** to choose the order yourself:

```python
print((2 + 3) * 4)  # 20
```

Operators of the same level go from left to right. When an expression is not obvious to read, add parentheses, even if Python doesn't need them. They make your intention clear:

```python
price = 80
nights = 3
discount = 20
total = price * nights - discount
print(total)  # 220
print(price * (nights - 1))  # 160
```

### Float precision

Computers store floats in binary, and many decimal fractions can't be stored exactly. So some results look strange:

```python
print(0.1 + 0.2)  # 0.30000000000000004
```

This is **not a Python bug**. Every programming language that uses standard floats behaves like this. The error is tiny, so for distances and averages it doesn't matter, but it is good to know it exists.

The standard fix is to round the number when you show it. `round(number, digits)` rounds to the given number of decimal places:

```python
print(round(0.1 + 0.2, 2))  # 0.3
print(round(3.14159, 2))  # 3.14
print(round(2.5))  # 2
```

With one argument, `round()` returns a whole number (an `int`). You may be surprised that `round(2.5)` is `2`, not `3`. Python rounds exactly-half values to the **nearest even number**, so `round(3.5)` is `4`. This avoids a bias when you round many numbers.

:::note
For money, floats can be risky. Python has a `decimal` module for exact decimal arithmetic. You don't need it now. Just remember that `round()` is for showing a result, not a way to make float math exact.
:::

### abs(), min() and max()

Three built-in functions are often useful:

```python
print(abs(-12))  # 12
print(min(4, 9, 2))  # 2
print(max(4, 9, 2))  # 9
```

`abs()` removes the minus sign (the "absolute value"). `min()` and `max()` give the smallest and the largest of their arguments. You can pass as many numbers as you like.

For example, the distance between two points on a road is the absolute difference of their positions:

```python
start_km = 120
end_km = 45
print(abs(end_km - start_km))  # 75
```

### Augmented assignment

In lesson 1.04 you wrote `days = days + 2`. Python has a shorter form:

```python
days = 5
days += 2
print(days)  # 7
```

`days += 2` means "add 2 to `days`". The same works for the other operators:

```python
distance = 100
distance -= 20  # 80
distance *= 2  # 160
distance /= 4  # 40.0
distance //= 3  # 13.0
distance %= 5  # 3.0
distance **= 2  # 9.0
print(distance)  # 9.0
```

After `/=`, the variable is a `float`, because `/` always returns a float. Use `+=` whenever you add up totals, count things, or move a counter.

### Big numbers and underscores

Python integers have no size limit. Very large numbers just work:

```python
print(2 ** 100)  # 1267650600228229401496703205376
```

To read long numbers easily, you may add underscores in the code. Python ignores them:

```python
population = 1_000_000
print(population)  # 1000000
```

The underscores are only in your code, not in the printed result.

### The math module

Python comes with a collection of tools called the **standard library**. Its parts are called **modules**, and you load one with `import`. For now, take it as a rule: write `import math` at the top of your file, and then you can use `math.` followed by a name. Lesson 1.20 explains imports properly.

```python
import math

print(math.sqrt(16))  # 4.0
print(math.floor(3.7))  # 3
print(math.ceil(3.2))  # 4
print(math.pi)  # 3.141592653589793
```

- `math.sqrt(x)` is the square root, always a `float`.
- `math.floor(x)` rounds **down** to a whole number, and `math.ceil(x)` rounds **up**.
- `math.pi` is the number π. It is a value, so there are no parentheses.

`floor` and `ceil` always go in one direction, unlike `round()`. For example, how many 400 km days do you need for a 1000 km trip? You can't drive 2.5 days, so round **up**:

```python
import math

trip_km = 1000
km_per_day = 400
days = math.ceil(trip_km / km_per_day)
print(days)  # 3
```

### Putting it together

Let's plan a trip budget:

```python
# file: budget.py
import math

distance_km = 1000
km_per_day = 400
hotel_price = 85.5
fuel_per_100km = 7.2
fuel_price = 1.85

days = math.ceil(distance_km / km_per_day)
nights = days - 1
hotel_total = nights * hotel_price
fuel_total = distance_km / 100 * fuel_per_100km * fuel_price
total = hotel_total + fuel_total

print("Days:", days)
print("Hotel:", hotel_total)
print("Fuel:", round(fuel_total, 2))
print("Total:", round(total, 2))
```

Output:

```text
Days: 3
Hotel: 171.0
Fuel: 133.2
Total: 304.2
```

We use `math.ceil` to get whole days, simple arithmetic for the costs, and `round()` to cut the results to at most two decimals. (To always show exactly two, as in `133.20`, you'll use f-strings in lesson 1.06.)

## 🛠 Try it

1. Print the number of full weeks in 100 days, and the days that are left over. Expected output: `14` on the first line and `2` on the second.
2. Print the result of `(8 + 4) * 3 - 10 / 4`. Expected output: `33.5`
3. Calculate `10 / 3` and print it rounded to 2 decimal places. Expected output: `3.33`
4. Create `budget = 500`. Subtract `120` and then `45.5` using `-=`, and print `budget`. Expected output: `334.5`
5. Use `math` to print the square root of `81`, and the number `7.1` rounded up. Then print the biggest of `12`, `47` and `30`. Expected output: `9.0`, `8` and `47`

:::solution
```python
# 1.
print(100 // 7)
print(100 % 7)

# 2.
print((8 + 4) * 3 - 10 / 4)

# 3.
print(round(10 / 3, 2))

# 4.
budget = 500
budget -= 120
budget -= 45.5
print(budget)

# 5.
import math

print(math.sqrt(81))
print(math.ceil(7.1))
print(max(12, 47, 30))
```
:::

## 🧾 Recap

- `int` holds whole numbers and `float` holds decimals. `/` always gives a `float`.
- `//` is floor division, `%` is the remainder, and `**` is a power.
- Precedence: `**` first, then `* / // %`, then `+ -`. Use parentheses to be clear.
- Floats are not exact (`0.1 + 0.2`). Use `round(x, digits)` to show a clean result.
- `abs()`, `min()` and `max()` are built in. `+=`, `-=`, `*=` and the others shorten `x = x + 1`.
- Integers can be huge, and `1_000_000` is allowed. After `import math`, use `math.sqrt`, `math.floor`, `math.ceil` and `math.pi`.

## ⚠️ Common mistakes

**Dividing by zero.**

```python
print(10 / 0)
```

You'll see an error like this:

```text
ZeroDivisionError: division by zero
```

Dividing by zero is impossible in maths too. Check that the divisor is not zero before you divide. You'll learn how to do that in later lessons.

**Using `math` without importing it.**

```python
print(math.sqrt(16))
```

```text
NameError: name 'math' is not defined. Did you forget to import 'math'?
```

The hint at the end appears in newer Python versions, so you may see only the first part. Add `import math` at the top of the file, before the first use.

**Forgetting precedence.**

```python
average = 10 + 20 / 2
print(average)  # 20.0
```

Python divides first, so the result is `10 + 10`. To average two numbers, write `average = (10 + 20) / 2`, which gives `15.0`.

**Writing `=+` instead of `+=`.**

```python
days = 5
days =+ 2
print(days)  # 2
```

`days =+ 2` is read as `days = +2`, a plain assignment, so the old value is lost. The operator is written `+=`, with the `+` first.

**Expecting `/` to give a whole number.**

```python
print(10 / 2)  # 5.0
```

`/` always returns a `float`, so you get `5.0`, not `5`. For a whole number use floor division `10 // 2`, which gives `5`.

## ❓ Quiz

```quiz
- question: "What does `print(17 // 5, 17 % 5)` print?"
  options: ["3 2", "3.4 2", "2 3", "3 3"]
  answer: 0
  explanation: "`//` gives how many times 5 fits into 17 (3), and `%` gives the remainder (2)."
- question: "What does `print(2 + 3 * 4)` print?"
  options: ["20", "24", "14", "10"]
  answer: 2
  explanation: "Multiplication goes before addition, so Python calculates `3 * 4 = 12`, then `2 + 12 = 14`."
- question: "Why does `print(0.1 + 0.2)` show `0.30000000000000004`?"
  options: ["Python has a bug in addition", "Floats can't store many decimal fractions exactly", "`0.1` is an `int`", "`print` adds extra digits"]
  answer: 1
  explanation: "Floats are stored in binary, so some decimal values are only close approximations. Use `round()` to show a clean result."
- question: "A trip needs 2.1 days of driving, and you want the number of whole days to book. Which expression is right?"
  options: ["`math.floor(2.1)`", "`round(2.1)`", "`math.ceil(2.1)`", "`math.sqrt(2.1)`"]
  answer: 2
  explanation: "`math.ceil` always rounds up, so 2.1 days becomes 3 days. `floor` and `round` would give 2."
- question: "After `x = 10` and `x /= 4`, what is `x`?"
  options: ["2", "2.5", "2.0", "6"]
  answer: 1
  explanation: "`x /= 4` means `x = x / 4`, which is 2.5. Division always gives a `float`."
```
