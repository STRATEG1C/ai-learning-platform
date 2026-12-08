---
title: Functions
summary: Package code into reusable functions with parameters, return values, defaults and docstrings.
---

## 🎯 Goal

You have already used functions such as `print()`, `len()` and `sorted()`. Now you will write your own. A function is a named, reusable piece of code. It is the main tool for keeping programs short and clear.

After this lesson you will be able to:

- define a function with parameters and call it;
- return a value and explain how `return` differs from `print`;
- use default values, keyword arguments, `*args` and `**kwargs`;
- explain local and global scope, and write a docstring.

## 📖 Explanation

### Defining and calling a function

You create a function with `def`, a name, parentheses and a colon. The indented body is the code that runs when you **call** the function:

```python
def greet():
    print("Welcome to Python Journey!")

greet()
greet()
```

Output:

```text
Welcome to Python Journey!
Welcome to Python Journey!
```

Defining a function only stores it. Nothing runs until you call it by name with parentheses.

### Parameters and arguments

A **parameter** is a name in the function definition. An **argument** is the actual value you pass when you call it:

```python
def greet(name):
    print(f"Hello, {name}!")

greet("Ada")   # Hello, Ada!
greet("Bob")   # Hello, Bob!
```

A function can have several parameters, separated by commas. The values are matched by position:

```python
def trip_info(city, days):
    print(f"{city} for {days} days")

trip_info("Porto", 3)  # Porto for 3 days
```

### return

`print()` shows a value on the screen. `return` **sends a value back** to the code that called the function, so you can store it or use it in a calculation:

```python
def add(a, b):
    return a + b

result = add(2, 3)
print(result)          # 5
print(add(10, 5) * 2)  # 30
```

A function that has no `return` gives back `None`. This is a classic beginner trap:

```python
def add_wrong(a, b):
    print(a + b)

value = add_wrong(2, 3)   # prints 5
print(value)              # None
```

Think of it this way: `print` is for **people** reading the screen, `return` is for **your code**. Most functions should return a value and let the caller decide whether to print it.

When Python reaches `return`, the function ends right there. Code after it does not run.

```python
def sign(n):
    if n < 0:
        return "negative"
    if n == 0:
        return "zero"
    return "positive"

print(sign(-5))  # negative
print(sign(0))   # zero
print(sign(8))   # positive
```

### Default values and keyword arguments

A parameter can have a **default value**. The caller can leave that argument out:

```python
def greet(name, greeting="Hello"):
    return f"{greeting}, {name}!"

print(greet("Ada"))           # Hello, Ada!
print(greet("Ada", "Hi"))     # Hi, Ada!
```

You can also pass arguments **by name**. These are **keyword arguments**. They make calls easier to read, and the order no longer matters:

```python
def trip_cost(days, daily_price=80, tax=0.0):
    return days * daily_price * (1 + tax)

print(trip_cost(3))                          # 240.0
print(trip_cost(3, tax=0.1))                 # 264.0
print(trip_cost(daily_price=100, days=2))    # 200.0
```

Parameters with defaults must come after those without.

:::warning
**Never use a mutable value (a list or dict) as a default.** The default is created once and shared by every call:

```python
def add_stop(stop, stops=[]):
    stops.append(stop)
    return stops

print(add_stop("Lisbon"))  # ['Lisbon']
print(add_stop("Porto"))   # ['Lisbon', 'Porto']
```

The second call still contains `"Lisbon"`, because both calls used the same list. The safe pattern is to use `None` and create the list inside:

```python
def add_stop(stop, stops=None):
    if stops is None:
        stops = []
    stops.append(stop)
    return stops

print(add_stop("Lisbon"))  # ['Lisbon']
print(add_stop("Porto"))   # ['Porto']
```
:::

### *args and **kwargs

Sometimes you don't know how many arguments will come. A parameter written with one star, `*args`, collects extra **positional** arguments into a tuple. A parameter with two stars, `**kwargs`, collects extra **keyword** arguments into a dict:

```python
def total(*numbers):
    return sum(numbers)

print(total(1, 2, 3))  # 6
print(total(10))       # 10
```

And for keyword arguments:

```python
def show(**details):
    for key, value in details.items():
        print(f"{key} = {value}")

show(city="Faro", days=2)
```

Output:

```text
city = Faro
days = 2
```

The names `args` and `kwargs` are only a convention. What matters are the stars. You will see `*args` and `**kwargs` often in other people's code, for example in web frameworks.

### Scope

A variable created inside a function is **local**: it exists only while the function runs. Code outside can't see it:

```python
def make_label():
    label = "Trip"
    return label

print(make_label())  # Trip
print(label)
```

You'll see an error like this:

```text
NameError: name 'label' is not defined
```

A function can **read** a variable that was created outside (a **global** variable), but if it assigns to a name, Python creates a new local variable instead:

```python
count = 10

def show():
    print(count)   # reads the global value

def change():
    count = 99     # creates a new local variable
    print(count)

show()    # 10
change()  # 99
print(count)  # 10
```

There is a keyword `global` that lets a function change a global variable, but avoid it. Functions that change hidden outside data are hard to understand and test. Pass values in as parameters and `return` the results instead.

### Docstrings

A **docstring** is a string in triple quotes, written on the first line of a function body. It explains what the function does. Editors show it when you hover over the function, and `help()` prints it:

```python
def area(width, height):
    """Return the area of a rectangle."""
    return width * height

print(area(3, 4))  # 12
```

Now ask for help:

```python
def area(width, height):
    """Return the area of a rectangle."""
    return width * height

help(area)
```

Output of `help(area)`:

```text
Help on function area in module __main__:

area(width, height)
    Return the area of a rectangle.
```

Write short docstrings for functions whose purpose is not obvious from the name. Choose clear, verb-based names such as `calculate_total`, not `calc` or `f`.

## 🛠 Try it

1. Write `square(n)` that returns `n * n`. Print `square(7)`. Expected output: `49`.
2. Write `full_name(first, last, upper=False)` that returns `"first last"`, or the same text in capitals when `upper=True`. Print `full_name("Ada", "Lovelace")` and `full_name("Ada", "Lovelace", upper=True)`. Expected output: `Ada Lovelace` and `ADA LOVELACE`.
3. Write `average(*numbers)` that returns the average of any number of values. Print `average(2, 4, 9)`. Expected output: `5.0`.
4. Write `add_tag(tag, tags=None)` that adds a tag to a list without the mutable default trap. Call it twice with different tags and print both results. Expected output: `['a']` and `['b']`.

:::solution
```python
# 1.
def square(n):
    return n * n

print(square(7))  # 49

# 2.
def full_name(first, last, upper=False):
    """Return the full name, optionally in capitals."""
    name = f"{first} {last}"
    return name.upper() if upper else name

print(full_name("Ada", "Lovelace"))              # Ada Lovelace
print(full_name("Ada", "Lovelace", upper=True))  # ADA LOVELACE

# 3.
def average(*numbers):
    return sum(numbers) / len(numbers)

print(average(2, 4, 9))  # 5.0

# 4.
def add_tag(tag, tags=None):
    if tags is None:
        tags = []
    tags.append(tag)
    return tags

print(add_tag("a"))  # ['a']
print(add_tag("b"))  # ['b']
```
:::

## ⚠️ Common mistakes

- **Using `print` instead of `return`.** The function shows a value but gives back `None`, so `add(2, 3) * 2` fails with `TypeError: unsupported operand type(s) for *: 'NoneType' and 'int'`. Use `return`.
- **Forgetting the parentheses when calling.** `greet` is the function itself. `greet()` calls it.
- **Wrong number of arguments.** `greet()` for `def greet(name):` raises `TypeError: greet() missing 1 required positional argument: 'name'`. Pass all required arguments.
- **A mutable default value.** `def f(items=[])` shares one list between calls. Use `None` and create the list inside.
- **Expecting a local variable to be visible outside.** A name created inside a function exists only there. Return the value you need.

## ❓ Quiz

```quiz
- question: "What does this code print? `def f(x): x * 2`, then `print(f(4))`."
  options: ["8", "None", "4"]
  answer: 1
  explanation: "The function has no `return`, so it gives back `None`. The calculation `x * 2` is thrown away."
- question: What is the main difference between `print` and `return`?
  options: ["`print` shows text for people, `return` gives a value back to the code", "`return` shows text on the screen, `print` stores a value", "There is no difference"]
  answer: 0
  explanation: "`print` only displays a value. `return` hands it to the caller, who can use it."
- question: "What is `numbers` inside `def total(*numbers):` when you call `total(1, 2, 3)`?"
  options: ["A list `[1, 2, 3]`", "A dict", "A tuple `(1, 2, 3)`"]
  answer: 2
  explanation: "`*numbers` collects the extra positional arguments into a tuple."
- question: Why is `def add(item, items=[]):` a bad idea?
  options: ["The default list is created once and shared by all calls", "Defaults are not allowed in functions", "It makes the function slower"]
  answer: 0
  explanation: "A mutable default is created only once, so changes in one call show up in the next."
- question: "`x = 10`. `def f(): x = 5`. After calling `f()`, what is `x` outside the function?"
  options: ["5", "10", "An error"]
  answer: 1
  explanation: "Assigning inside the function creates a new local `x`. The global `x` is unchanged."
```

## 🧾 Recap

- `def name(parameters):` defines a function. Calling it with `name(arguments)` runs the body.
- `return` sends a value back and ends the function. Without it, the result is `None`.
- Defaults (`greeting="Hello"`) make arguments optional, and keyword arguments (`tax=0.1`) make calls clear.
- Never use a list or dict as a default value. Use `None` instead.
- `*args` collects extra positional arguments in a tuple, `**kwargs` collects keyword arguments in a dict.
- Variables made inside a function are local. Avoid `global`, and use parameters and `return`.
- A docstring on the first line describes what the function does.
