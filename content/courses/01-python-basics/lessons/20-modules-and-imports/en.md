---
title: Modules & imports
summary: Use import properly, split code into your own modules, understand if __name__ == "__main__", and meet the random and datetime modules.
---

## 🎯 Goal

A real program is never one long file. Python lets you split code into **modules**, and comes with a large collection of ready-made ones. Knowing how to import them means you rarely write common tools from scratch.

In this lesson you will learn:

- import a module, or only some names from it, with a short alias
- write your own module and import it from another file
- explain what `if __name__ == "__main__":` does
- use `random` for random choices and repeatable results
- work with dates using `datetime`

## 📖 Explanation

### What a module is

A **module** is a Python file. That is all: `helpers.py` is a module named `helpers`. When you write `import something`, Python finds a file or a built-in module with that name, runs it once, and gives you its names (functions, variables) to use.

You met this in lesson 1.05 with `import math`. Python's **standard library** is a big collection of modules that is installed together with Python, so you can use them in every program without installing anything.

```python
import math

print(math.sqrt(16))  # 4.0
print(math.pi)  # 3.141592653589793
```

After `import math`, you write the module name, a dot, and the name inside it. The module name in front tells the reader where `sqrt` comes from.

### Different ways to import

There are three forms, and you will see all of them:

```python
import math  # use math.sqrt(...)
from math import sqrt, pi  # use sqrt(...) and pi directly
import datetime as dt  # use dt.date(...)
```

- `import math` is the safest and clearest form. Use it when you need several things from the module.
- `from math import sqrt, pi` brings only these names into your file, so you write them without the prefix. Good for one or two names that you use often.
- `import datetime as dt` gives the module a shorter **alias**, a nickname. Use it when the name is long, or when a nickname is a well-known habit.

Put the imports at the top of the file, one per line, so a reader sees at once what the file depends on.

There is also the form `from math import *`, which brings **every** name in. Avoid it. You can't tell where a name came from, and two modules can have a name that is the same, so the second import silently replaces the first. Your own variable can also replace a name from the module, or the other way around.

### Your own module

Because every `.py` file is a module, you can split a bigger program yourself. Put two files in one folder:

```python
# file: helpers.py
def format_distance(km):
    return f"{km:,.1f} km"


print("helpers.py is running, __name__ is", __name__)
```

```python
# file: main.py
import helpers

print(helpers.format_distance(1234.5))
```

Run `python3 main.py` in that folder (on Windows, `py main.py`). Output:

```text
helpers.py is running, __name__ is helpers
1,234.5 km
```

When Python reaches `import helpers`, it looks in the folder of the running script first, finds `helpers.py`, and **runs the whole file** from top to bottom. That is why the `print` in `helpers.py` appeared before our result. Then `helpers.format_distance` is a normal function call. You can also write `from helpers import format_distance`.

A module is run only the first time it is imported. A second `import helpers` in the same program does nothing.

### What `__name__` is

Look at the first line of the output again: `__name__` was `helpers`. Python gives every module a variable `__name__`:

- when the file is **imported**, `__name__` is the module's name (`helpers`)
- when the file is **run directly** (`python3 helpers.py`), `__name__` is the text `"__main__"`

Try it in the terminal:

```bash
python3 helpers.py
```

```text
helpers.py is running, __name__ is __main__
```

This lets a file know how it is used. Most files should do **nothing visible** when imported, and only define functions. But you also want to run or test the file alone. The standard solution is a check at the bottom:

```python
# file: helpers.py
def format_distance(km):
    return f"{km:,.1f} km"


if __name__ == "__main__":
    print(format_distance(1234.5))
```

Now `python3 helpers.py` prints `1,234.5 km`, but `import helpers` only defines the function and prints nothing. Programs you write from now on should have their starting code in this block, usually a `main()` function: `if __name__ == "__main__": main()`.

:::note
If you name your own file like a standard module, for example `random.py` or `math.py`, `import random` will find **your** file first and not the real module, which causes confusing errors. Choose names that are not in the standard library.
:::

### random

The `random` module makes random choices. It is useful for games, test data and sampling.

```python
import random

print(random.randint(1, 6))  # a whole number from 1 to 6, both included

cities = ["Lisbon", "Porto", "Faro"]
print(random.choice(cities))  # one item, chosen at random

random.shuffle(cities)  # changes the list itself, in place
print(cities)
```

Every run gives different results, for example `4`, `Porto` and `['Faro', 'Lisbon', 'Porto']`. Note that `randint` includes **both** ends, unlike `range`, and that `shuffle` changes the list and returns `None`.

Random numbers from a computer are not truly random. They come from a formula, which starts from a number called the **seed**. If you set the seed yourself with `random.seed()`, you get the same results every time. This is useful for examples, and for tests that must be repeatable:

```python
import random

random.seed(42)
print(random.randint(1, 100))
print(random.choice(["Lisbon", "Porto", "Faro"]))
stops = ["Lisbon", "Porto", "Faro", "Sintra"]
random.shuffle(stops)
print(stops)
```

Output:

```text
82
Lisbon
['Sintra', 'Porto', 'Faro', 'Lisbon']
```

Run it again and you get the same lines. Without `random.seed()` Python picks a different seed each time.

### datetime

The `datetime` module handles dates. The most useful class for now is `date`, which stores a year, a month and a day:

```python
from datetime import date

start = date(2026, 5, 1)
print(start)  # 2026-05-01
print(start.year, start.month, start.day)  # 2026 5 1
```

`date.today()` gives today's date, so its result is different every day:

```python
from datetime import date

print(date.today())  # for example: 2026-12-08
```

**Dates and calculation.** Subtracting two dates gives a `timedelta`, a length of time. Its `.days` is the number of days. You can also add a `timedelta` to a date:

```python
from datetime import date, timedelta

start = date(2026, 5, 1)
end = date(2026, 5, 15)

print(end - start)  # 14 days, 0:00:00
print((end - start).days)  # 14
print(start + timedelta(days=30))  # 2026-05-31
print(end > start)  # True
```

Dates can be compared with `<` and `>`, so sorting a list of dates works.

**Dates as text.** `isoformat()` returns the standard format `YYYY-MM-DD`, which is also what `print` shows. It is the best way to store a date in a file, because sorting such texts also sorts the dates. `date.fromisoformat()` goes back, from text to a date, and raises `ValueError` for a text that is not a real date (the error message differs between Python versions, so print your own):

```python
from datetime import date

start = date(2026, 5, 1)
text = start.isoformat()
print(text)  # 2026-05-01
print(date.fromisoformat(text) == start)  # True

try:
    date.fromisoformat("2026-02-30")  # February has no 30th day
except ValueError:
    print("not a real date")
```

**Showing dates to people.** `strftime()` (string format time) builds a text from codes: `%d` is the day, `%m` the month number, `%Y` the four-digit year, `%B` the month name and `%A` the weekday name.

```python
from datetime import date

start = date(2026, 5, 1)
print(start.strftime("%d.%m.%Y"))  # 01.05.2026
print(start.strftime("%A, %d %B %Y"))  # Friday, 01 May 2026
```

The names come in English, unless the computer's language is set differently.

:::tip
Keep dates as `date` objects while you calculate, convert them to ISO text for saving, and use `strftime()` only when showing them to a person.
:::

### Standard library and pip

The standard library (`math`, `random`, `datetime`, and many more) comes with Python. **Packages** that you install with `pip` (lesson 1.02) are written by other people, live outside Python, and go into your virtual environment. You write `import` for both in the same way, but with pip packages you must install them first. Prefer the standard library when it does the job.

### Putting it together

A small trip planner in two files. The module has the date logic, and the main file uses it. The seed makes the example repeatable:

```python
# file: planner.py
from datetime import date, timedelta


def return_date(start, nights):
    """Return the date of the last night plus one day."""
    return start + timedelta(days=nights)


def describe(city, start, nights):
    end = return_date(start, nights)
    return (
        f"{city}: {start.strftime('%d.%m.%Y')} to "
        f"{end.strftime('%d.%m.%Y')}"
    )


if __name__ == "__main__":
    print(describe("Test", date(2026, 1, 1), 2))
```

```python
# file: trip.py
import random
from datetime import date

from planner import describe

random.seed(2)
cities = ["Lisbon", "Porto", "Faro", "Sintra"]
random.shuffle(cities)

start = date(2026, 5, 1)
for city in cities[:2]:
    print(describe(city, start, random.randint(2, 5)))
```

Output of `python3 trip.py`:

```text
Porto: 01.05.2026 to 05.05.2026
Faro: 01.05.2026 to 04.05.2026
```

`trip.py` imports only the function it needs. The test line in `planner.py` doesn't run, because there `__name__` is `planner`, not `"__main__"`. The imports follow a common order: standard library first, then your own modules.

## 🛠 Try it

1. Import `sqrt` with `from math import sqrt` and print the square root of `144`. Expected output: `12.0`
2. With `random.seed(1)`, print `random.randint(1, 10)` and then `random.choice(["a", "b", "c"])`. Expected output: `3` and `c`
3. Create `date(2026, 5, 1)` and `date(2026, 5, 20)`. Print the number of days between them, and the second date in the format `20.05.2026`. Expected output: `19` and `20.05.2026`
4. Print the date 45 days after `date(2026, 5, 1)` in ISO format, and then its weekday name with `strftime("%A")`. Expected output: `2026-06-15` and `Monday`
5. Create two files. `greetings.py` has a function `welcome(name)` that returns `Welcome to the trip, <name>!`, and a block with `__name__` that prints `welcome("test")`. `main.py` imports `welcome` and prints `welcome("Anna")`. Run `python3 main.py`. Expected output: `Welcome to the trip, Anna!` (and nothing from the `__name__` block)

:::solution
```python
# 1.
from math import sqrt

print(sqrt(144))

# 2.
import random

random.seed(1)
print(random.randint(1, 10))
print(random.choice(["a", "b", "c"]))

# 3.
from datetime import date

first = date(2026, 5, 1)
second = date(2026, 5, 20)
print((second - first).days)
print(second.strftime("%d.%m.%Y"))

# 4.
from datetime import timedelta

later = first + timedelta(days=45)
print(later.isoformat())
print(later.strftime("%A"))
```

```python
# file: greetings.py
# 5.
def welcome(name):
    return f"Welcome to the trip, {name}!"


if __name__ == "__main__":
    print(welcome("test"))
```

```python
# file: main.py
# 5.
from greetings import welcome

print(welcome("Anna"))
```
:::

## 🧾 Recap

- A module is a `.py` file. `import name` runs it once and gives you its names with the prefix `name.`.
- `from name import a, b` brings single names in, and `import name as alias` gives a short name. Avoid `from name import *`.
- Your own module is a file in the same folder as your script. Don't name it like a standard module.
- `__name__` is `"__main__"` when a file runs directly, and the module name when it is imported. Put code that should run only directly under `if __name__ == "__main__":`.
- `random` gives `randint`, `choice` and `shuffle`, and `random.seed()` makes the results repeatable.
- `date`, `timedelta`, `isoformat()`, `fromisoformat()` and `strftime()` handle dates. The standard library comes with Python, and pip packages are installed separately.

## ⚠️ Common mistakes

**Using a module name that doesn't exist.**

```python
import helper

print(helper.format_distance(10))
```

You'll see an error like this:

```text
ModuleNotFoundError: No module named 'helper'
```

The module is called `helpers`, with an `s`. Check the spelling, and check that the file is in the same folder as the script that imports it.

**Naming your own file like a standard module.**

```python
# file: random.py
import random

print(random.randint(1, 6))
```

You'll see an error like this:

```text
AttributeError: module 'random' has no attribute 'randint' (consider renaming '/Users/anna/trips/random.py' since it has the same name as the standard library module named 'random' and prevents importing that standard library module)
```

The file `random.py` imported itself instead of the standard module. Older Python versions say `partially initialized module 'random' has no attribute 'randint' (most likely due to a circular import)`. Rename your file, for example to `dice.py`, and delete the `__pycache__` folder next to it.

**Importing a name that doesn't exist.**

```python
from math import squareroot
```

You'll see an error like this:

```text
ImportError: cannot import name 'squareroot' from 'math' (/opt/homebrew/.../math.cpython-314-darwin.so)
```

The name is `sqrt`. The path in brackets is different on every computer, but the message always starts with `cannot import name`.

**Forgetting that `shuffle` returns `None`.**

```python
import random

cities = ["Lisbon", "Porto", "Faro"]
cities = random.shuffle(cities)
print(cities)  # None
```

`shuffle()` changes the list in place and returns `None`, so the assignment throws the list away. Call `random.shuffle(cities)` alone. Use `random.sample(cities, len(cities))` if you need a new list.

**Mixing up a date and a string.**

```python
from datetime import date

start = date(2026, 5, 1)
print("Departure: " + start)
```

You'll see an error like this:

```text
TypeError: can only concatenate str (not "datetime.date") to str
```

A `date` is not a string. Use an f-string, `f"Departure: {start}"`, or `start.isoformat()` first.

## ❓ Quiz

```quiz
- question: "What does `if __name__ == \"__main__\":` check?"
  options: ["Whether the file has a function called `main`", "Whether the file is run directly and not imported", "Whether the file is in the standard library", "Whether the file was imported twice"]
  answer: 1
  explanation: "`__name__` is `\"__main__\"` only in the file that you run. In an imported file it is the module name."
- question: "Why is `from helpers import *` a bad idea?"
  options: ["It is slower than `import helpers`", "It only works for the standard library", "You can't see where a name comes from, and names can silently replace each other", "It imports the file twice"]
  answer: 2
  explanation: "With `*` all names come in without a prefix, so a reader can't tell where each one came from, and a later name can replace an earlier one."
- question: "What does `random.shuffle(items)` return?"
  options: ["A new shuffled list", "`None`, because it changes `items` in place", "A random item of `items`", "The number of items"]
  answer: 1
  explanation: "`shuffle()` reorders the list itself and returns `None`, as `append()` and `sort()` do."
- question: "`date(2026, 5, 20) - date(2026, 5, 1)` gives a `timedelta`. Which expression gives the number `19`?"
  options: ["`(date(2026, 5, 20) - date(2026, 5, 1)).days`", "`date(2026, 5, 20) - date(2026, 5, 1) + 1`", "`date(2026, 5, 20).days`", "`str(date(2026, 5, 20) - date(2026, 5, 1))`"]
  answer: 0
  explanation: "Subtracting two dates gives a `timedelta`, and its `.days` is the number of days: 19."
- question: "What is the difference between a standard library module and a package installed with pip?"
  options: ["The standard library comes with Python, and pip packages are installed separately first", "pip packages are built into Python, and the standard library is not", "You import them in different ways", "The standard library works only in virtual environments"]
  answer: 0
  explanation: "You import both with `import`, but only the standard library is already there. A pip package must be installed into your environment first."
```
