---
title: Variables & core types
summary: Store values in named variables and meet Python's basic types - int, float, str, bool and None.
---

## 🎯 Goal

A program is mostly about data: names, prices, distances, yes/no answers. To work with data you need to store it and give it a name. That is what variables do.

After this lesson you will be able to:

- store values in variables and change them later;
- choose clear variable names that follow Python's rules;
- recognise the basic types `int`, `float`, `str`, `bool` and `None`;
- show several values at once with `print()`.

## 📖 Explanation

### Variables

A **variable** is a name that points to a value. You create one with the **assignment** operator `=`:

```python
city = "Lisbon"
days = 4
print(city)  # Lisbon
print(days)  # 4
```

Read `city = "Lisbon"` as "the name `city` now refers to the text `"Lisbon"`". The `=` is not a math equals sign. It means "put the value on the right under the name on the left".

You can change what a name points to at any time. This is called **reassignment**:

```python
days = 4
days = 5
print(days)  # 5
```

The old value is simply forgotten. You can also use a variable's current value to compute its next one:

```python
days = 4
days = days + 1
print(days)  # 5
```

Python first calculates the right side (`4 + 1`), then stores the result under `days`.

### Naming rules and conventions

Python has a few hard **rules** for names:

- use letters, digits and underscores `_`;
- do not start with a digit (`2nd_trip` is invalid);
- no spaces or dashes (`trip-name` is invalid);
- names are case-sensitive: `City` and `city` are two different variables;
- you can't use Python's reserved words, such as `if`, `for`, `class` or `None`.

On top of the rules, the Python community follows a **convention** called `snake_case`: lowercase words joined by underscores.

```python
trip_name = "Portugal"
total_distance_km = 320
is_visited = True
print(trip_name, total_distance_km, is_visited)  # Portugal 320 True
```

Choose names that say what the value means. `total_distance_km` is much better than `x` or `tdk`. You will read your code far more often than you write it.

### The core types

Every value in Python has a **type** that says what kind of data it is. These five are the ones you will use all the time:

| Type | Meaning | Examples |
|---|---|---|
| `int` | whole numbers | `42`, `-7`, `0` |
| `float` | numbers with a decimal point | `3.14`, `-0.5`, `2.0` |
| `str` | text (a "string") | `"Lisbon"`, `"42"` |
| `bool` | true or false | `True`, `False` |
| `NoneType` | "no value" | `None` |

Use the built-in `type()` function to ask for the type of a value:

```python
print(type(42))        # <class 'int'>
print(type(3.14))      # <class 'float'>
print(type("Lisbon"))  # <class 'str'>
print(type(True))      # <class 'bool'>
print(type(None))      # <class 'NoneType'>
```

Two details matter here. First, `True` and `False` are written with a capital first letter. Second, `"42"` in quotes is text, not a number, even though it looks like one:

```python
print(type(42))    # <class 'int'>
print(type("42"))  # <class 'str'>
```

`None` is a special value that means "nothing here yet". You can use it for a variable that has no real value at the moment:

```python
next_stop = None
print(next_stop)  # None
```

### Dynamic typing

In Python, the **type belongs to the value**, not to the variable name. A variable can point to a number now and to text later:

```python
thing = 10
print(type(thing))  # <class 'int'>
thing = "ten"
print(type(thing))  # <class 'str'>
```

This is called **dynamic typing**: Python works out types while the program runs, and you don't have to declare them. It is flexible, but it also means that you must keep track of what each variable holds. Clear names help a lot.

:::tip
Python has no constants, but by convention a name in `UPPER_CASE` means "don't change this": `MAX_DAYS = 30`.
:::

### Printing several values

`print()` can take several values separated by commas. It shows them on one line, with a space between them:

```python
city = "Porto"
days = 3
print("Trip to", city, "for", days, "days")
```

Output:

```text
Trip to Porto for 3 days
```

Notice that `print()` converts numbers to text by itself. You can also change the separator and the ending with the `sep` and `end` options:

```python
print("2026", "11", "12", sep="-")  # 2026-11-12
```

The `end` option changes what `print()` adds at the end. By default it is a new line:

```python
print("Loading", end="...")
print("done")
```

Output:

```text
Loading...done
```

## 🛠 Try it

1. Create variables `city = "Sintra"` and `days = 2`. Print them on one line so the output is `Sintra 2`.
2. Add one more day to `days` using reassignment, then print `days`. Expected output: `3`.
3. Create `rating = 4.5`, `visited = True` and `note = None`. Print the type of each one. Expected output, one line each: `<class 'float'>`, `<class 'bool'>`, `<class 'NoneType'>`.
4. Print the date `2026`, `11`, `12` joined with dots, so the output is `2026.11.12`.

:::solution
```python
# 1.
city = "Sintra"
days = 2
print(city, days)  # Sintra 2

# 2.
days = days + 1
print(days)  # 3

# 3.
rating = 4.5
visited = True
note = None
print(type(rating))   # <class 'float'>
print(type(visited))  # <class 'bool'>
print(type(note))     # <class 'NoneType'>

# 4.
print("2026", "11", "12", sep=".")  # 2026.11.12
```
:::

## ⚠️ Common mistakes

- **Using a variable before you create it.** You'll see an error like this:

  ```text
  NameError: name 'city' is not defined
  ```

  Assign the value first, then use it. A typo in the name (`citty`) gives the same error.
- **Starting a name with a digit or using a dash.** `2nd_stop = "Faro"` is a `SyntaxError`. Write `second_stop`. Likewise, `trip-name` is read as "trip minus name". Use `trip_name`.
- **Writing `true` instead of `True`.** Python sees `true` as an unknown name and raises `NameError: name 'true' is not defined`. Booleans start with a capital letter.
- **Mixing up `"5"` and `5`.** `"5"` is text. `type("5")` is `str`, so you can't do number math on it directly. Remove the quotes for a number.
- **Using a reserved word as a name.** `class = "A"` is a `SyntaxError`. Choose another name, such as `class_name`.

## ❓ Quiz

```quiz
- question: "What does this code print? `days = 4; days = days + 1; print(days)`"
  options: ["4", "5", "days + 1"]
  answer: 1
  explanation: "Python calculates the right side first (`4 + 1`) and stores the result in `days`."
- question: Which variable name is valid in Python?
  options: ["2nd_stop", "trip-name", "trip_name"]
  answer: 2
  explanation: "Names can contain letters, digits and underscores, but can't start with a digit or contain dashes."
- question: What is the type of the value `"42"`?
  options: ["`int`", "`str`", "`float`"]
  answer: 1
  explanation: "Anything inside quotes is text, even if it looks like a number."
- question: After running `x = 5` and then `x = "five"`, what is `type(x)`?
  options: ["`int`", "A `TypeError` is raised", "`str`"]
  answer: 2
  explanation: "Python uses dynamic typing: the type belongs to the value, so a name can point to a different type later."
- question: What does `print("a", "b", sep="-")` print?
  options: ["a b", "a-b", "ab-"]
  answer: 1
  explanation: "The `sep` option replaces the default space between the values."
```

## 🧾 Recap

- A **variable** is a name for a value. Create it with `=` and change it by reassignment.
- Names use letters, digits and `_`, don't start with a digit, and follow `snake_case`.
- The core types are `int`, `float`, `str`, `bool` (`True` / `False`) and `None`.
- `type()` tells you the type of a value.
- With **dynamic typing**, a name can point to values of different types over time.
- `print()` accepts several values and the `sep` and `end` options.
