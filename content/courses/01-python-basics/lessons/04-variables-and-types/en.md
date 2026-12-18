---
title: Variables and types
summary: Store values under names, choose good names, and learn the basic types int, float, str, bool and None.
---

## 🎯 Goal

A program that only prints fixed text is not very useful. Real programs remember things: a city, a distance, whether a trip is finished. Variables are how Python remembers values, and types describe what kind of value each one is.

In this lesson you will learn:

- store a value in a variable and use it later
- choose valid, readable variable names
- change a variable's value
- recognise the types `int`, `float`, `str`, `bool` and `None`
- check a value's type with `type()`

## 📖 Explanation

### What a variable is

A **variable** is a name that points to a value. You create one with the **assignment** operator `=`:

```python
city = "Lisbon"
print(city)  # Lisbon
```

Read the first line as: "`city` now means the text `Lisbon`". The name goes on the left, and the value on the right. After that, wherever you write `city`, Python uses the value `"Lisbon"`.

You can think of a variable as a label on a value. The value exists in the computer's memory, and the label helps you find it again.

:::note
The `=` sign in Python is not "equals" as in maths. It means "give this name to this value". Python always evaluates the right side first, then attaches the name on the left.
:::

### Using variables

A variable can be used anywhere the value itself could be used. In `print()`, it prints the value, not the name:

```python
city = "Lisbon"
days = 5
print(city)  # Lisbon
print(days)  # 5
print("Trip to", city, "for", days, "days")  # Trip to Lisbon for 5 days
```

Notice that `city` without quotes is the variable, and `"city"` with quotes is just the text `city`:

```python
city = "Lisbon"
print(city)  # Lisbon
print("city")  # city
```

You must assign a variable before you use it. Python reads the file from top to bottom, so a name that doesn't exist yet is an error (see "Common mistakes").

### Changing a value

A variable can be given a new value at any time. This is called **reassignment**:

```python
days = 5
print(days)  # 5
days = 7
print(days)  # 7
```

The label `days` moved from `5` to `7`. The old value is forgotten. The new value can even depend on the old one:

```python
days = 5
days = days + 2
print(days)  # 7
```

Python first evaluates `days + 2` using the current value (`5 + 2`), then assigns the result back to `days`. This pattern, "take the old value, change it, store it again", is used in almost every program.

You can also copy a value from one variable to another:

```python
favorite_city = "Lisbon"
next_trip = favorite_city
favorite_city = "Rome"
print(next_trip)  # Lisbon
print(favorite_city)  # Rome
```

`next_trip` got the value `"Lisbon"` at that moment. Changing `favorite_city` later does not change `next_trip`.

### Naming variables

A variable name can use letters, digits and underscores `_`, with these rules:

- It cannot start with a digit: `trip1` is fine, `1trip` is not.
- It cannot contain spaces or symbols such as `-`, `$` or `!`.
- It is case-sensitive: `city`, `City` and `CITY` are three different names.
- It cannot be a **reserved word**: a word Python uses for its own syntax, such as `if`, `for`, `class`, `def`, `True`, `None`, `import` or `return`. You will meet them over the course.

Beyond the rules, there is the style guide **PEP 8**, which most Python programmers follow. For variables it says: use lowercase words separated by underscores. This style is called `snake_case`.

```python
trip_name = "Lisbon in June"
distance_km = 2800
is_finished = False
```

Choose names that say what the value is. `distance_km` is much clearer than `d` or `x`. A good name often replaces a comment, and it makes the code easier to read when you come back in a month. Don't use a one-letter name unless the meaning is obvious. Names can be long if that helps.

### Multiple assignment

You can give names to several values on one line:

```python
start_city, end_city = "Lisbon", "Porto"
print(start_city)  # Lisbon
print(end_city)  # Porto
```

Python matches the names and the values by position: the first name gets the first value, the second name gets the second value. You need the same number of each. This is a first look at a feature called **unpacking**, which lesson 1.13 explains fully.

You can also give one value to several names:

```python
adults = children = 0
print(adults, children)  # 0 0
```

Use these forms only when they make the code easier to read. Separate lines are often clearer.

### The basic types

Every value has a **type**, which says what kind of value it is and what you can do with it. These five types are the core of Python:

| Type | What it holds | Examples |
|---|---|---|
| `int` | whole numbers | `5`, `-3`, `2800` |
| `float` | numbers with a decimal point | `3.5`, `-0.25`, `2800.0` |
| `str` | text ("string") | `"Lisbon"`, `'Hi'`, `""` |
| `bool` | yes or no | `True`, `False` |
| `NoneType` | "no value" | `None` |

```python
trips = 3  # int
distance_km = 2800.5  # float
city = "Lisbon"  # str
is_finished = True  # bool
notes = None  # NoneType
```

A few details:

- A number **with** a decimal point is a `float`, even when it ends in `.0`. So `5` is an `int`, and `5.0` is a `float`.
- Text is a `str` and needs quotes. A number in quotes, like `"5"`, is **text**, not a number.
- `True` and `False` are the only two `bool` values. They are written with a capital first letter and **no quotes**.
- `None` means "nothing here yet" or "no value". It is not the same as `0` or an empty text `""`. You can use it for something you don't know yet, such as the notes of a trip that you haven't written.

### Checking a type with type()

The function `type()` tells you the type of a value or a variable:

```python
print(type(3))  # <class 'int'>
print(type(2800.5))  # <class 'float'>
print(type("Lisbon"))  # <class 'str'>
print(type(True))  # <class 'bool'>
print(type(None))  # <class 'NoneType'>
```

The word `class` here is just how Python calls a type. Read `<class 'int'>` as "the type `int`". You can also check variables, and see the difference between a number and text that looks like a number:

```python
count = 5
text_count = "5"
print(type(count))  # <class 'int'>
print(type(text_count))  # <class 'str'>
```

They look similar when printed, but they are different kinds of values. You can do arithmetic with an `int`, but not with a `str`.

### Dynamic typing

In some languages you must declare a variable's type in advance. Python doesn't. The type belongs to the **value**, not to the name. The variable just points to whatever value you give it, so the same name can later point to a value of another type:

```python
data = 42
print(type(data))  # <class 'int'>
data = "forty-two"
print(type(data))  # <class 'str'>
```

This is called **dynamic typing**. It makes Python quick to write, but it also means Python won't stop you from changing a variable to something unexpected. So keep one variable for one kind of value, and name it clearly.

### Putting it together

Here is a small travel-journal entry, with a few variables of different types:

```python
# file: trip.py
trip_name = "Lisbon in June"
distance_km = 2800.5
days = 5
is_finished = False
notes = None

print("Trip:", trip_name)
print("Distance (km):", distance_km)
print("Days:", days)
print("Finished:", is_finished)
print("Notes:", notes)

# The trip is over, and we write a note
is_finished = True
notes = "Great food, warm weather"
print("Finished:", is_finished)
print("Notes:", notes)
```

Output:

```text
Trip: Lisbon in June
Distance (km): 2800.5
Days: 5
Finished: False
Notes: None
Finished: True
Notes: Great food, warm weather
```

All the values are stored in variables with clear names. When the trip ends, we reassign two of them. The program doesn't change in structure, only the values do.

## 🛠 Try it

1. Create variables `city` (text `"Porto"`) and `days` (number `4`). Print them in one line. Expected output: `Porto 4`
2. Reassign `days` to the old value plus `3`, then print it. Expected output: `7`
3. Create `distance_km = 320.5`, `is_booked = True` and `hotel = None`. Print the type of each, one per line. Expected output:
   `<class 'float'>`
   `<class 'bool'>`
   `<class 'NoneType'>`
4. Use multiple assignment to set `start` to `"Lisbon"` and `end` to `"Faro"` in one line. Then print them with the word `to` between them, using one `print()` call. Expected output: `Lisbon to Faro`
5. Create `year = 2025` and `year_text = "2025"`. Print the type of both. Expected output:
   `<class 'int'>`
   `<class 'str'>`

:::solution
```python
# 1.
city = "Porto"
days = 4
print(city, days)

# 2.
days = days + 3
print(days)

# 3.
distance_km = 320.5
is_booked = True
hotel = None
print(type(distance_km))
print(type(is_booked))
print(type(hotel))

# 4.
start, end = "Lisbon", "Faro"
print(start, "to", end)

# 5.
year = 2025
year_text = "2025"
print(type(year))
print(type(year_text))
```
:::

## 🧾 Recap

- A variable is a name for a value: `city = "Lisbon"`. The right side is evaluated first, then the name is attached.
- Names use letters, digits and `_`, can't start with a digit, and are case-sensitive. PEP 8 says `snake_case`.
- Reassignment gives a name a new value: `days = days + 1`.
- Multiple assignment such as `a, b = 1, 2` matches names and values by position.
- The basic types are `int`, `float`, `str`, `bool` (`True` / `False`) and `None`. Check one with `type()`.
- Python is dynamically typed: the type belongs to the value, not to the name.

## ⚠️ Common mistakes

**Using a variable before it exists.**

```python
print(city)
city = "Lisbon"
```

You'll see an error like this:

```text
NameError: name 'city' is not defined
```

Python runs the lines in order, so `city` doesn't exist yet in the first line. Put the assignment first.

**Getting the capital letters wrong.**

```python
trip_name = "Lisbon"
print(Trip_name)
```

```text
NameError: name 'Trip_name' is not defined. Did you mean: 'trip_name'?
```

Names are case-sensitive. Use exactly the same spelling everywhere.

**Starting a name with a digit.**

```python
2nd_trip = "Rome"
```

```text
SyntaxError: invalid decimal literal
```

A name can't start with a digit. Use `second_trip` or `trip_2`.

**Using a reserved word as a name.**

```python
class = "economy"
```

```text
SyntaxError: invalid syntax
```

`class` is a reserved word. Pick another name, such as `travel_class`.

**Putting quotes around a number.**

```python
days = "5"
print(type(days))  # <class 'str'>
```

`"5"` is text, so `days` is a `str`, not an `int`. Write `days = 5` when you mean a number.

## ❓ Quiz

```quiz
- question: 'What does the line `city = "Lisbon"` do?'
  options: ["Gives the name `city` to the text `Lisbon`", "Compares `city` with `Lisbon`", "Prints the text `Lisbon`", "Creates a function called `city`"]
  answer: 0
  explanation: "`=` is assignment: it attaches the name on the left to the value on the right."
- question: "Which of these is a valid, PEP 8 style variable name?"
  options: ["`Trip-Name`", "`2nd_trip`", "`trip_name`", "`class`"]
  answer: 2
  explanation: "`trip_name` uses lowercase words with underscores. The others contain a dash, start with a digit, or are a reserved word."
- question: 'After `days = 5` and `days = days + 2`, what does `print(days)` show?'
  options: ["5", "2", "52", "7"]
  answer: 3
  explanation: "Python calculates `days + 2` with the current value 5 and stores the result 7 back into `days`."
- question: "Which type is the value `5.0`?"
  options: ["`int`", "`float`", "`str`", "`bool`"]
  answer: 1
  explanation: "A number with a decimal point is a `float`, even when the part after the point is zero."
- question: 'What happens when you run `data = 42` and then `data = "forty-two"`?'
  options: ["Python raises a type error", "`data` stays an `int`", "`data` is now a `str`, because the type belongs to the value", "`data` becomes `None`"]
  answer: 2
  explanation: "Python is dynamically typed. A name can point to a value of any type, and it can be changed later."
```
