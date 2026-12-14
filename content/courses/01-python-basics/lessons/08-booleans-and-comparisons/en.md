---
title: Booleans and comparisons
summary: Ask yes-or-no questions with comparison operators, combine them with and, or and not, and learn which values count as true or false.
---

## 🎯 Goal

A program that can't ask questions can't make decisions: is the user old enough, is the password correct, is the trip within budget? In Python, every such question is answered with `True` or `False`.

In this lesson you will learn:

- explain what a boolean is and where it comes from
- compare values with `==`, `!=`, `<`, `>`, `<=` and `>=`
- compare numbers and strings, and chain comparisons
- combine questions with `and`, `or` and `not`
- predict which values count as true or false
- check for `None` with `is None`

## 📖 Explanation

### Booleans

A **boolean** (type `bool`) is a value with only two possibilities: `True` or `False`. You met them in lesson 1.04. They are the answers to yes-or-no questions:

```python
print(5 > 3)  # True
print(5 < 3)  # False
print(type(5 > 3))  # <class 'bool'>
```

The expression `5 > 3` asks "is 5 greater than 3?", and Python answers `True`. You can keep the answer in a variable, like any other value:

```python
is_cheap = 85 < 100
print(is_cheap)  # True
```

Remember that `True` and `False` are written with a capital first letter and without quotes. The text `"True"` is a string, not a boolean.

In this lesson we only **print** the answers. In the next lesson you will use them to make your program choose between actions.

### Comparison operators

A **comparison operator** compares two values and returns a boolean. Python has six of them:

| Operator | Question | Example | Result |
|---|---|---|---|
| `==` | equal to? | `3 == 3` | `True` |
| `!=` | not equal to? | `3 != 3` | `False` |
| `<` | less than? | `2 < 5` | `True` |
| `>` | greater than? | `2 > 5` | `False` |
| `<=` | less than or equal to? | `5 <= 5` | `True` |
| `>=` | greater than or equal to? | `4 >= 5` | `False` |

```python
days = 5
print(days == 5)  # True
print(days != 5)  # False
print(days >= 7)  # False
print(days <= 7)  # True
```

Both `<=` and `>=` are written with the `=` **second**, and without a space between the two characters. `=<` is an error.

### = and == are different

A single `=` **stores** a value in a variable. A double `==` **asks** whether two values are equal. They look similar, but they do very different things:

```python
days = 5  # store 5 in days
# ask: is days equal to 5?
print(days == 5)  # True
```

This is one of the most common beginner mistakes. If you write `days = 7` when you wanted to ask a question, nothing warns you: Python simply changes the variable.

```python
days = 5
days = 7  # meant to ask "is days 7?", but this changes days
print(days)  # 7
```

When you read a line aloud, say "equals" for `==` and "becomes" or "is set to" for `=`.

:::warning
A single `=` never asks a question. `days = 7` on its own line is a valid statement that silently changes the variable, and Python does not warn you. Read your code once and check every `=` and `==`.
:::

### Comparing numbers

Numbers compare by their value. An `int` and a `float` are compared by value too:

```python
print(2 == 2.0)  # True
print(10 > 9.5)  # True
print(-3 < 0)  # True
```

Be careful with floats that came out of a calculation. You learned in lesson 1.05 that floats are not exact, and that affects `==`:

```python
print(0.1 + 0.2 == 0.3)  # False
print(round(0.1 + 0.2, 2) == 0.3)  # True
```

When you compare the results of float calculations, round them first, as in the second line.

### Comparing strings

Strings can be compared too. `==` checks that the text is exactly the same, and **case matters**:

```python
print("Lisbon" == "Lisbon")  # True
print("Lisbon" == "lisbon")  # False
print("Lisbon" != "Porto")  # True
```

To ignore the case, convert both sides first, with the method `lower()` from lesson 1.06:

```python
answer = "LISBON"
print(answer.lower() == "lisbon")  # True
```

The operators `<` and `>` compare strings **alphabetically**, like in a dictionary:

```python
print("apple" < "banana")  # True
print("Lisbon" < "Faro")  # False
```

Python compares letter by letter, using the order of the characters in its character table. This has two surprises. First, all uppercase letters come **before** all lowercase letters:

```python
print("Zebra" < "apple")  # True
print("zebra" < "apple")  # False
```

Second, digits in a string are characters, not numbers, and they are compared one at a time:

```python
print("10" < "9")  # True
print(10 < 9)  # False
```

`"10" < "9"` is `True` because the first character `"1"` comes before `"9"`. So don't compare numbers as text. Convert them with `int()` or `float()` first, as you learned in lesson 1.07.

A string is never equal to a number, even when it looks like one:

```python
print("5" == 5)  # False
print(int("5") == 5)  # True
```

This matters with `input()`, because it always returns a string. Also, comparing with `<` or `>` a string and a number is an error (a `TypeError`), because the order of a text and a number is not defined.

### Chained comparisons

You can write two comparisons in one, the way you write them in mathematics. This checks that a value is between two limits:

```python
x = 7
print(0 < x < 10)  # True
print(10 < x < 20)  # False
```

`0 < x < 10` means `0 < x and x < 10`. Python's version reads naturally, and most other languages don't have it. Use it for ranges:

```python
age = 18
print(18 <= age <= 65)  # True
```

### Combining with and, or and not

Often one question is not enough. **Logical operators** combine booleans:

- `and` is `True` only when **both** sides are `True`
- `or` is `True` when **at least one** side is `True`
- `not` turns `True` into `False`, and `False` into `True`

```python
age = 25
has_ticket = True
print(age >= 18 and has_ticket)  # True
print(age < 18 or has_ticket)  # True
print(not has_ticket)  # False
```

Here are the **truth tables**. They list every possible case:

| `a` | `b` | `a and b` | `a or b` |
|---|---|---|---|
| `True` | `True` | `True` | `True` |
| `True` | `False` | `False` | `True` |
| `False` | `True` | `False` | `True` |
| `False` | `False` | `False` | `False` |

| `a` | `not a` |
|---|---|
| `True` | `False` |
| `False` | `True` |

Each side of `and` and `or` is a full question. Write `x > 5 and x < 10`, not `x > 5 and < 10`. And remember that `0 < x < 10` is the short way to write the first.

### Precedence

When an expression has more than one logical operator, Python evaluates them in this order: first `not`, then `and`, then `or`. This is similar to multiplication before addition in arithmetic.

```python
print(True or False and False)  # True
print((True or False) and False)  # False
```

In the first line, `and` goes first: `False and False` is `False`, and then `True or False` is `True`. The parentheses in the second line change the order.

Nobody should have to remember these rules while reading your code. **Use parentheses to make the meaning clear**, even when they are not needed:

```python
is_weekend = True
is_holiday = False
age = 70
print(is_weekend or is_holiday and age < 18)  # True
print(is_weekend or (is_holiday and age < 18))  # True
print((is_weekend or is_holiday) and age < 18)  # False
```

The first and the second lines have the same meaning, because `and` goes first. Only the version with parentheses shows that clearly. Compare the results of the first and the third lines: parentheses can change the answer.

### Truthy and falsy values

Every value in Python can be treated as a boolean. The function `bool()` shows how Python sees a value:

```python
print(bool(0))  # False
print(bool(0.0))  # False
print(bool(""))  # False
print(bool(None))  # False
```

These values are **falsy**: they count as `False`. They are all "empty" or "nothing" values: zero, an empty string and `None`. Every other value is **truthy**:

```python
print(bool(1))  # True
print(bool(-5))  # True
print(bool(0.1))  # True
print(bool("Lisbon"))  # True
print(bool(" "))  # True
```

Note that a string with a single space is not empty, so it is truthy. The same is true for the strings `"0"` and `"False"`:

```python
print(bool("0"))  # True
print(bool("False"))  # True
```

Both are non-empty text, and the content does not matter. Empty collections, which you meet in later lessons, are falsy too.

Why does this matter? In the next lesson you will use values directly as conditions, for example to check whether the user typed anything. A text is truthy when the user typed something, and falsy when the string is empty.

:::tip
`and` and `or` don't always return `True` or `False`. They return one of their sides, and the result is truthy or falsy as expected. That's why you will see code such as `name or "Unknown"`, which gives `"Unknown"` when `name` is an empty string:

```python
name = ""
print(name or "Unknown")  # Unknown
```
:::

### Comparing with None

`None` means "no value" (lesson 1.04). To check for it, use `is None`, and for the opposite, `is not None`:

```python
notes = None
print(notes is None)  # True
print(notes is not None)  # False

notes = "Great food"
print(notes is None)  # False
```

`is` asks "is this exactly the same object?". There is only one `None` in a Python program, so `is None` is the correct and standard way to check for it.

Don't use `if notes:` or `bool(notes)` as a test for `None`. An empty string `""` and the number `0` are falsy too, but they are real values, not "nothing". `is None` is exact: only `None` passes the test.

```python
notes = ""
print(notes is None)  # False
print(bool(notes))  # False
```

### Putting it together

Let's check a trip against some rules, and print every answer:

```python
# file: checks.py
city = "Lisbon"
days = 4
budget = 1200
hotel_per_night = 85.5
flight = 450

total = flight + days * hotel_per_night
print("Total:", total)
print("Within budget:", total <= budget)
print("Short trip (1 to 3 days):", 1 <= days <= 3)
print("Needs a visa check:", city != "Lisbon" and days > 90)
print("Good deal:", total < 600 or days >= 7)
```

Output:

```text
Total: 792.0
Within budget: True
Short trip (1 to 3 days): False
Needs a visa check: False
Good deal: False
```

The total is a float, `792.0`, because `hotel_per_night` is a float. Every line after it asks a question and prints the boolean. `1 <= days <= 3` is a chained comparison. The `and` and `or` lines combine two questions each. In the next lesson, you will make the program react to these answers.

## 🛠 Try it

1. Create `temperature = 18`. Print whether it is between 15 and 25 (inclusive) with a chained comparison, and whether it is below 10 or above 30. Expected output: `True` and `False`
2. Print the result of the comparisons `"apple" < "banana"` and `"Apple" == "apple"`, and then compare `"Apple"` with `"apple"` ignoring the case. Expected output: `True`, `False` and `True`
3. Create `a = True` and `b = False`. Print `a and b`, `a or b` and `not (a and b)`. Expected output: `False`, `True` and `True`
4. Print `bool()` of these four values, one per line: `0`, `""`, `"0"` and `None`. Expected output: `False`, `False`, `True` and `False`
5. Create `answer = "10"` and `note = None`. Print whether `answer` equals `10`, whether `int(answer)` equals `10`, and whether `note` is `None`. Expected output: `False`, `True` and `True`

:::solution
```python
# 1.
temperature = 18
print(15 <= temperature <= 25)
print(temperature < 10 or temperature > 30)

# 2.
print("apple" < "banana")
print("Apple" == "apple")
print("Apple".lower() == "apple")

# 3.
a = True
b = False
print(a and b)
print(a or b)
print(not (a and b))

# 4.
print(bool(0))
print(bool(""))
print(bool("0"))
print(bool(None))

# 5.
answer = "10"
note = None
print(answer == 10)
print(int(answer) == 10)
print(note is None)
```
:::

## 🧾 Recap

- A boolean is `True` or `False`. Comparisons such as `5 > 3` return booleans.
- The six comparison operators are `==`, `!=`, `<`, `>`, `<=` and `>=`. One `=` stores a value, and `==` asks a question.
- Strings are compared by characters, so case matters (`"Zebra" < "apple"`). A string never equals a number: `"5" == 5` is `False`.
- Chained comparisons check a range: `0 < x < 10`.
- `and`, `or` and `not` combine booleans. `not` goes first, then `and`, then `or`. Use parentheses for clarity.
- `0`, `0.0`, `""` and `None` are falsy. Other values, such as `"0"` and `" "`, are truthy. Check for nothing with `is None`.

## ⚠️ Common mistakes

**Using `=` when you mean `==`.**

```python
days = 5
days = 7  # meant to ask "is days 7?"
print(days)  # 7
```

There is no error, but `days` was changed. To ask the question, write `days == 7`. Say "is equal to" when you read `==`.

**Writing a comparison with `and` incompletely.**

```python
x = 7
print(x > 5 and < 10)
```

```text
SyntaxError: invalid syntax
```

Each side of `and` must be a full question: `x > 5 and x < 10`. Or use the chained form: `5 < x < 10`.

**Comparing a typed number with a number.**

```python
age = "30"
print(age == 30)  # False
```

`input()` returns a string, and a string never equals a number. Convert it first: `int(age) == 30`.

**Comparing numbers as strings.**

```python
print("10" < "9")  # True
```

Text is compared character by character, and `"1"` comes before `"9"`. Convert to numbers: `int("10") < int("9")` is `False`.

**Expecting `bool("False")` to be `False`.**

```python
print(bool("False"))  # True
```

Any non-empty string is truthy, whatever it says. Compare with the text you expect: `answer == "False"`.

## ❓ Quiz

```quiz
- question: "With `x = 5`, what does `print(1 < x < 5)` print?"
  options: ["True", "False", "An error"]
  answer: 1
  explanation: "`1 < x < 5` means `1 < x and x < 5`. The second part is `5 < 5`, which is `False`."
- question: 'What does `print("Zebra" < "apple")` print?'
  options: ["False", "An error", "True", "It depends on the computer"]
  answer: 2
  explanation: "Uppercase letters come before lowercase letters in Python's character order, so `\"Z\"` is less than `\"a\"`."
- question: "What does `print(True or False and False)` print?"
  options: ["False", "True", "None"]
  answer: 1
  explanation: "`and` goes before `or`. `False and False` is `False`, and `True or False` is `True`."
- question: "Which of these values is truthy?"
  options: ["`0.0`", '`""`', '`"False"`', "`None`"]
  answer: 2
  explanation: "Any non-empty string is truthy, even the text `\"False\"`. The other three values are falsy."
- question: "With `result = None`, which line prints `True`?"
  options: ["`print(result is None)`", "`print(result is not None)`", "`print(bool(result))`", "`print(result = None)`"]
  answer: 0
  explanation: "`is None` checks whether the value is `None`. `bool(None)` is `False`, and `print(result = None)` is an error, not a comparison."
```
