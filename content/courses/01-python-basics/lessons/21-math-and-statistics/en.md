---
title: Math & statistics
summary: Compare floats safely, summarise data with statistics, and use Decimal and Fraction when exact numbers matter.
---

## 🎯 Goal

Numbers in real programs are rarely just "add two things". You compare measurements, summarise a list of costs and calculate money, where a missing cent is a bug. Python's standard library has modules for all of this.

In this lesson you will learn:

- use more of `math`: `isclose`, `gcd`, `prod`, `log` and `trunc`
- summarise data with `mean`, `median`, `mode` and `stdev` from `statistics`
- handle empty data with `StatisticsError`
- calculate exact money with `Decimal` and round it with `quantize`
- choose between `float`, `Decimal` and `Fraction`

## 📖 Explanation

### More of `math`

In lesson 1.05 you used `math.sqrt`, `math.floor`, `math.ceil` and `math.pi`. The module has many more tools. Here are the ones you will meet most often:

```python
import math

print(math.gcd(12, 18))  # 6
print(math.prod([2, 3, 4]))  # 24
print(math.trunc(-3.7))  # -3
print(math.floor(-3.7))  # -4
```

- `math.gcd(a, b)` is the greatest common divisor, the biggest whole number that divides both. It is used to simplify ratios, for example `12 : 18` becomes `2 : 3`.
- `math.prod(numbers)` multiplies all numbers in a list. It is the multiplication version of `sum()`.
- `math.trunc(x)` cuts off the decimal part and keeps the integer part. For negative numbers, this differs from `floor`, which goes down: `-3.7` becomes `-3` with `trunc` and `-4` with `floor`.

Logarithms answer the question "which power gives this number?". `math.log10(1000)` is `3.0`, because `10 ** 3` is `1000`. `math.log(x)` uses the number `e` (about 2.718) as the base, and `math.log(x, 2)` lets you choose the base. You will meet logarithms in data and science work; for now it is enough to know where they are:

```python
import math

print(math.log10(1000))  # 3.0
print(math.log(8, 2))  # 3.0
```

Another value you may meet is `math.inf`, "infinity". It is bigger than every number, which makes it a handy start value when you search for the smallest item:

```python
import math

cheapest = math.inf
for price in [120, 85, 99]:
    if price < cheapest:
        cheapest = price
print(cheapest)  # 85
```

The module also has trigonometry (`sin`, `cos` and more), which we skip here.

### Comparing floats with `isclose`

In lesson 1.05 you saw that `0.1 + 0.2` is `0.30000000000000004`. This means that comparing floats with `==` can fail, even when the maths is correct:

```python
import math

total = 0.1 + 0.2
print(total == 0.3)  # False
print(math.isclose(total, 0.3))  # True
```

`math.isclose(a, b)` answers "are these two numbers equal, apart from a tiny error?". By default, the allowed difference is very small and relative to the size of the numbers. You can also set an absolute allowed difference with `abs_tol`:

```python
import math

print(math.isclose(100.0, 100.4, abs_tol=0.5))  # True
```

Use `isclose` whenever you compare floats that came from calculations. Comparing a float to a whole number you typed (`price == 100`) is usually fine.

### Summarising data with `statistics`

The `statistics` module calculates the usual summary numbers of a list. Here are the costs of five trips:

```python
import statistics

costs = [420.5, 380.0, 515.25, 380.0, 610.75]

print(statistics.mean(costs))  # 461.3
print(statistics.median(costs))  # 420.5
print(statistics.mode(costs))  # 380.0
print(statistics.stdev(costs))  # 100.16227458479565
```

- `mean` is the average: the sum divided by the count.
- `median` is the middle value after sorting. For an even number of values, it is the average of the two middle ones: `statistics.median([1, 2, 3, 4])` is `2.5`.
- `mode` is the value that appears most often. It also works with text: `statistics.mode(["a", "b", "a"])` is `"a"`.
- `stdev` is the standard deviation, a number that shows how spread out the values are. A small `stdev` means the costs are all close to the mean.

When is the median better than the mean? One very expensive trip pulls the mean up, but the median hardly moves. If you want to know what a *typical* trip costs, look at the median too.

### Empty data and `StatisticsError`

What if the list is empty? There is no average of nothing, so the module raises its own error, `StatisticsError` (an exception, lesson 1.19):

```python
import statistics

try:
    print(statistics.mean([]))
except statistics.StatisticsError as error:
    print("Cannot calculate:", error)
```

Output:

```text
Cannot calculate: mean requires at least one data point
```

`stdev` needs at least two values, and also raises `StatisticsError` for fewer. The wording of these messages can differ a little between Python versions, so print your own text if it matters. As in lesson 1.19, you can either check `if costs:` first, or catch the error, as above.

### Why floats are wrong for money

Floats are fine for distances, but not for money. The next example adds 10 cents three times:

```python
total = 0.10 + 0.10 + 0.10
print(total)  # 0.30000000000000004
```

A tiny error like this grows when you add thousands of prices, and then an invoice does not match. For money, use `Decimal`, which calculates with decimal digits as people do.

### Exact numbers with `Decimal`

`Decimal` is in the `decimal` module. The important rule: **create it from a string**, not from a float.

```python
from decimal import Decimal

print(Decimal("0.1") + Decimal("0.2"))  # 0.3
print(Decimal(0.1))
```

Output of the last line:

```text
0.1000000000000000055511151231257827021181583404541015625
```

`Decimal(0.1)` takes the float, which is already wrong, and copies its error exactly. `Decimal("0.1")` starts clean. Always write the number as text, or get it from a string, for example from `input()`.

You can calculate with `Decimal` and whole numbers, and `Decimal` with `Decimal`. Mixing it with a `float` is an error, which protects you from the mistake above:

```python
from decimal import Decimal

price = Decimal("19.99")
print(price * 3)  # 59.97
print(price + 1)  # 20.99

print(price + 1.5)
```

You'll see an error like this:

```text
TypeError: unsupported operand type(s) for +: 'decimal.Decimal' and 'float'
```

Often a calculation gives more decimal places than you want, for example after adding 7.5% tax. `quantize` rounds a `Decimal` to the number of places you show with a pattern, here `Decimal("0.01")` for two places:

```python
from decimal import Decimal

price = Decimal("19.99")
with_tax = price * Decimal("1.075")
print(with_tax)  # 21.48925
print(with_tax.quantize(Decimal("0.01")))  # 21.49
```

`print()` shows a `Decimal` as a plain number. If you show the object itself with `repr()`, you see its type: `Decimal('21.49')`. The `quantize` step does the rounding of money amounts, and you do it once at the end, not after every step.

### Fractions

`fractions.Fraction` keeps a number as two integers, a numerator and a denominator, so there is no error at all:

```python
from fractions import Fraction

part = Fraction(1, 3) + Fraction(1, 6)
print(part)  # 1/2
print(repr(Fraction(1, 3)))  # Fraction(1, 3)
print(float(Fraction(1, 3)))  # 0.3333333333333333
```

A `Fraction` simplifies itself (`3/6` becomes `1/2`). It is useful for ratios and recipes ("1/3 of a cup"), but not very common in web applications.

### Which one to use

| Type | Use it for | Exact? |
|---|---|---|
| `float` | measurements: distance, temperature, averages | no, tiny errors |
| `Decimal` | money, prices, tax | yes, for decimal digits |
| `Fraction` | ratios and exact parts | yes |

Most numbers in programs are `int` or `float`. Switch to `Decimal` when a cent matters.

### Putting it together

Statistics of trip costs, and an exact total with tax:

```python
import statistics
from decimal import Decimal

costs = [420.5, 380.0, 515.25, 380.0, 610.75]

print(f"Trips: {len(costs)}")
print(f"Average: {statistics.mean(costs):.2f}")
print(f"Typical (median): {statistics.median(costs):.2f}")
print(f"Spread (stdev): {statistics.stdev(costs):.2f}")

# For the invoice we use Decimal, created from strings.
prices = ["19.99", "5.50", "7.25"]
subtotal = sum([Decimal(price) for price in prices])
tax = (subtotal * Decimal("0.075")).quantize(Decimal("0.01"))
print(f"Subtotal: {subtotal}")
print(f"Tax: {tax}")
print(f"Total: {subtotal + tax}")
```

Output:

```text
Trips: 5
Average: 461.30
Typical (median): 420.50
Spread (stdev): 100.16
Subtotal: 32.74
Tax: 2.46
Total: 35.20
```

The costs are measurements of money in the past, so `float` and `statistics` are fine for a summary. The invoice must be exact, so its prices are strings turned into `Decimal`. Note that `sum()` works with `Decimal` too, and that `quantize` rounds the tax once.

## 🛠 Try it

1. With `math.isclose`, check whether `0.1 * 3` is equal to `0.3`, and print the result of `0.1 * 3 == 0.3` too. Expected output: `True` and `False`
2. For `[12, 18, 30]`, print the greatest common divisor of `12` and `18`, and the product of all three numbers. Expected output: `6` and `6480`
3. For the costs `[90, 120, 150, 120, 400]`, print the mean, the median and the mode. Expected output: `176`, `120` and `120`
4. Write a function `safe_mean(values)` that returns `0` for an empty list and the mean otherwise. Print `safe_mean([])` and `safe_mean([2, 4])`. Expected output: `0` and `3`
5. Add `Decimal("12.10")` and `Decimal("0.20")`, then multiply the result by `Decimal("1.2")`. Print the result with two decimal places, using `quantize`. Expected output: `14.76`

:::solution
```python
# 1.
import math

print(math.isclose(0.1 * 3, 0.3))
print(0.1 * 3 == 0.3)

# 2.
print(math.gcd(12, 18))
print(math.prod([12, 18, 30]))

# 3.
import statistics

costs = [90, 120, 150, 120, 400]
print(statistics.mean(costs))
print(statistics.median(costs))
print(statistics.mode(costs))


# 4.
def safe_mean(values):
    if not values:
        return 0
    return statistics.mean(values)


print(safe_mean([]))
print(safe_mean([2, 4]))

# 5.
from decimal import Decimal

total = (Decimal("12.10") + Decimal("0.20")) * Decimal("1.2")
print(total.quantize(Decimal("0.01")))
```
:::

## 🧾 Recap

- `math` also has `gcd`, `prod`, `trunc`, `log` / `log10` and `inf`. Use `math.isclose(a, b)` instead of `==` to compare floats from calculations.
- `statistics` gives `mean`, `median`, `mode` and `stdev` for a list of numbers.
- Empty data raises `StatisticsError`; check the list first or catch the error.
- Floats are not exact, so use `Decimal` for money, and create it from **strings**: `Decimal("19.99")`.
- `quantize(Decimal("0.01"))` rounds a `Decimal` to two decimal places.
- `Fraction` keeps exact ratios. Use `float` for measurements, `Decimal` for money and `Fraction` for exact parts.

## ⚠️ Common mistakes

**Comparing floats with `==`.**

```python
total = 0.1 + 0.2
if total == 0.3:
    print("equal")
else:
    print("not equal")  # this runs
```

The values differ in the last digits. Use `math.isclose(total, 0.3)`.

**Creating a `Decimal` from a float.**

```python
from decimal import Decimal

print(Decimal(19.99))
```

Output:

```text
19.989999999999998436805981327779591083526611328125
```

The float was already not exact. Write `Decimal("19.99")`.

**Calculating the average of an empty list.**

```python
import statistics

costs = []
print(statistics.mean(costs))
```

You'll see an error like this:

```text
statistics.StatisticsError: mean requires at least one data point
```

Check `if costs:` first, or catch `StatisticsError`.

**Mixing `Decimal` and `float`.**

```python
from decimal import Decimal

print(Decimal("10.00") * 1.2)
```

You'll see an error like this:

```text
TypeError: unsupported operand type(s) for *: 'decimal.Decimal' and 'float'
```

Write the multiplier as `Decimal("1.2")`. Whole numbers, such as `Decimal("10.00") * 2`, are fine.

## ❓ Quiz

```quiz
- question: "Why is `0.1 + 0.2 == 0.3` false in Python?"
  options: ["Python cannot add floats", "Floats are stored in binary and cannot hold 0.1 exactly", "The `==` operator only works for integers", "`0.3` is stored as a string"]
  answer: 1
  explanation: "Many decimal fractions cannot be stored exactly in binary, so the sum is slightly different from `0.3`. Use `math.isclose` to compare."
- question: "Costs are `[100, 110, 120, 1000]`. Which statement is true?"
  options: ["The mean is smaller than the median", "The mean and the median are the same", "The median is 115 and the mean is 332.5", "The median is 1000"]
  answer: 2
  explanation: "The median is the average of the two middle values (110 and 120), so 115. The one big value pulls the mean up to 332.5."
- question: "How should you create a `Decimal` for the price 19.99?"
  options: ["`Decimal(19.99)`", "`Decimal(\"19.99\")`", "`Decimal(float(\"19.99\"))`", "`Decimal(1999) / 100.0`"]
  answer: 1
  explanation: "A string has no float error. `Decimal(19.99)` copies the inexact float, and dividing by a float gives an error or a float again."
- question: "What does `Decimal(\"21.48925\").quantize(Decimal(\"0.01\"))` give?"
  options: ["`21.4`", "`21.48`", "`21.49`", "`21.5`"]
  answer: 2
  explanation: "The pattern `0.01` means two decimal places, and `21.48925` is rounded to `21.49`."
- question: "What happens with `statistics.mean([])`?"
  options: ["It returns `0`", "It returns `None`", "It raises `StatisticsError`", "It raises `ZeroDivisionError`"]
  answer: 2
  explanation: "There is no average of no data, so the module raises its own `StatisticsError`."
```
