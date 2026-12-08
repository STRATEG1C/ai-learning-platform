---
title: Command-line tools
summary: Read command-line arguments with sys.argv and argparse, exit with codes, read environment variables, and build a small CLI tool.
---

## 🎯 Goal

So far your programs asked questions with `input()`. Many real tools work differently: you give them everything in the command itself, like `git commit -m "message"`. Such programs are easy to repeat, to automate and to combine with other tools. Python has what you need to build them.

In this lesson you will learn:

- read command-line arguments from `sys.argv`
- stop a program with `sys.exit()` and an exit code
- read environment variables with `os.environ.get()`
- build a command-line tool with `argparse`, with options and a generated `--help`

## 📖 Explanation

### What command-line arguments are

In lesson 1.02 you typed commands such as `python3 -m venv .venv` and `pip install requests`. Everything after the program name is a list of **arguments**: extra words that tell the program what to do. When you run `python3 trip_cost.py Lisbon --nights 3`, `trip_cost.py` is the script for Python, and `Lisbon`, `--nights` and `3` are arguments for your script.

The advantage over `input()`: the user doesn't have to wait for questions, and the same command can be saved in a script or run again from the history.

### `sys.argv`

The module `sys` keeps the arguments in `sys.argv`, a list of strings. The first item is always the script name:

```python
# file: show_args.py
import sys

print(sys.argv)
print(len(sys.argv))
```

```bash
python3 show_args.py Lisbon 3
```

Output:

```text
['show_args.py', 'Lisbon', '3']
3
```

Run without arguments, it prints `['show_args.py']` and `1`. (On Windows, use `py` instead of `python3`.)

Two things to remember. Every item is a **string**, even `3`, so convert it with `int()` or `float()` when you need a number (lesson 1.07). And the list always has at least one item, so with one argument from the user, `len(sys.argv)` is `2`. Check the count before you read an item, or you get an `IndexError`:

```python
# file: greet.py
import sys

if len(sys.argv) != 2:
    print("Usage: python3 greet.py CITY")
    sys.exit(1)

city = sys.argv[1]
print(f"Welcome to {city}!")
```

Running `python3 greet.py Porto` prints `Welcome to Porto!`. Running `python3 greet.py` prints `Usage: python3 greet.py CITY`. A short text that shows how to use a program is called a **usage message**.

### Exit codes with `sys.exit()`

When a program ends, it gives a number to the terminal, the **exit code**. `0` means success, and any other number means an error. Other tools and scripts check this number to know whether your program worked. A program that ends normally returns `0` on its own.

`sys.exit(1)` stops the program immediately with code `1`. If you give `sys.exit()` a **text** instead, Python prints the text to the error output and ends with code `1`. That is a short way to stop with a message:

```python
# file: nights.py
import sys

if len(sys.argv) != 2:
    sys.exit("Usage: python3 nights.py NIGHTS")

try:
    nights = int(sys.argv[1])
except ValueError:
    sys.exit(f"Not a whole number: {sys.argv[1]}")

print(f"{nights} nights, {nights + 1} days")
```

You can see the exit code of the last command in the terminal. On macOS and Linux, type `echo $?` right after the program. On Windows, use `echo %errorlevel%` in cmd, or `$LASTEXITCODE` in PowerShell.

```bash
python3 nights.py 4
echo $?
python3 nights.py abc
echo $?
```

Output:

```text
4 nights, 5 days
0
Not a whole number: abc
1
```

### Environment variables

An **environment variable** is a named setting that the operating system gives to every program it starts, for example `HOME` or `PATH`. People use them to pass settings that should not be written in the code, such as a path, a mode or a password. You will meet them again in web projects.

In Python, they are in `os.environ`, which works like a dictionary. Use `.get()` with a default (lesson 1.14), because a missing variable would raise a `KeyError` with `os.environ["NAME"]`:

```python
# file: currency.py
import os

currency = os.environ.get("TRIP_CURRENCY", "EUR")
print(f"Prices are in {currency}")
```

When the variable is **not set**, the program prints `Prices are in EUR`. To set it for one run:

```bash
TRIP_CURRENCY=USD python3 currency.py
```

Now it prints `Prices are in USD`. That form works on macOS and Linux. On Windows, in PowerShell, write `$env:TRIP_CURRENCY = "USD"` and then `py currency.py`; in cmd, `set TRIP_CURRENCY=USD`. In PowerShell and cmd the variable stays set in that terminal until you close it. Values are always strings. A variable that is set but empty (`TRIP_CURRENCY=`) gives an empty text, not the default.

### `argparse`

With `sys.argv` you have to check the count, convert types, build the usage message and handle errors yourself. For anything with options, use the standard module `argparse`, which does all of this. You describe the arguments that your program accepts, and `argparse` reads `sys.argv`:

```python
import argparse

parser = argparse.ArgumentParser(description="Calculate a hotel stay.")
parser.add_argument("city", help="the destination")
parser.add_argument("--nights", type=int, default=3, help="number of nights")
parser.add_argument("--verbose", action="store_true", help="show details")
args = parser.parse_args()

print(args.city, args.nights, args.verbose)
```

Here is what each piece does:

- `"city"` (no dashes) is a **positional argument**: it is required and is identified by its place.
- `"--nights"` (with two dashes) is an **option**: it is optional, and the user writes its name before the value. `type=int` converts the text to a number for you, and `default=3` is used when the option is missing.
- `action="store_true"` makes a **flag**, an option without a value: `args.verbose` is `True` when the user writes `--verbose`, and `False` otherwise.
- `choices=["low", "high"]` would accept only these values.
- `parse_args()` reads the command line and returns an object `args`, where each argument is an attribute: `args.city`, `args.nights`. A name with a dash such as `--max-price` becomes `args.max_price`.

With `python3 show.py Lisbon --nights 5 --verbose` (the script above saved as `show.py`), it prints `Lisbon 5 True`.

### Help and errors for free

`argparse` creates a `--help` option from your `description` and the `help` texts. It also checks the input and prints a clear error, with exit code `2`.

### Putting it together: a trip cost tool

The program calculates the cost of a hotel stay. The logic is in a function, and `main()` only reads the arguments. The `if __name__ == "__main__":` block (lesson 1.20) lets you import `trip_cost` from elsewhere without running the tool:

```python
# file: trip_cost.py
import argparse

SEASON_FACTOR = {"low": 0.8, "high": 1.3}


def trip_cost(nights, price, season):
    return nights * price * SEASON_FACTOR[season]


def main():
    parser = argparse.ArgumentParser(
        description="Calculate the cost of a hotel stay."
    )
    parser.add_argument("city", help="the destination")
    parser.add_argument(
        "--nights", type=int, default=3, help="number of nights"
    )
    parser.add_argument(
        "--price", type=float, default=80.0, help="price per night"
    )
    parser.add_argument(
        "--season", choices=["low", "high"], default="low",
        help="low or high season",
    )
    parser.add_argument(
        "--verbose", action="store_true", help="show the calculation"
    )
    args = parser.parse_args()

    total = trip_cost(args.nights, args.price, args.season)
    if args.verbose:
        print(f"{args.nights} nights x {args.price:.2f} "
              f"({args.season} season)")
    print(f"{args.city}: {total:.2f}")


if __name__ == "__main__":
    main()
```

The tool uses the defaults when you give only the city:

```bash
python3 trip_cost.py Lisbon
```

Output:

```text
Lisbon: 192.00
```

(3 nights, 80.00 per night, low season factor 0.8: `3 * 80 * 0.8` is `192`.) Now with all options:

```bash
python3 trip_cost.py Faro --nights 5 --price 95.5 --season high --verbose
```

Output:

```text
5 nights x 95.50 (high season)
Faro: 620.75
```

The generated help:

```bash
python3 trip_cost.py --help
```

Output:

```text
usage: trip_cost.py [-h] [--nights NIGHTS] [--price PRICE]
                    [--season {low,high}] [--verbose]
                    city

Calculate the cost of a hotel stay.

positional arguments:
  city                 the destination

options:
  -h, --help           show this help message and exit
  --nights NIGHTS      number of nights
  --price PRICE        price per night
  --season {low,high}  low or high season
  --verbose            show the calculation
```

The exact wording of the help can differ a little between Python versions, for example the heading `options:` was `optional arguments:` in old versions. And for wrong input, `argparse` prints the usage and an error, then ends with exit code `2`:

```bash
python3 trip_cost.py Faro --nights many
```

Output:

```text
usage: trip_cost.py [-h] [--nights NIGHTS] [--price PRICE]
                    [--season {low,high}] [--verbose]
                    city
trip_cost.py: error: argument --nights: invalid int value: 'many'
```

A missing city gives `error: the following arguments are required: city`. A value outside `choices`, such as `--season summer`, gives `error: argument --season: invalid choice: 'summer' (choose from low, high)`; older versions put quotes around the choices.

## 🛠 Try it

For all exercises, save the code in a file and run the command given.

1. Write `count_args.py` that prints how many arguments the user gave (not counting the script name), as `Arguments: N`. Run `python3 count_args.py a b c`. Expected output: `Arguments: 3`
2. Write `double.py` that reads one number from `sys.argv`, and prints its double. If the user gives no number, stop with the message `Usage: python3 double.py NUMBER`. Run `python3 double.py 21`. Expected output: `42`. Run `python3 double.py`. Expected output: `Usage: python3 double.py NUMBER`, and `echo $?` shows `1`.
3. Write `hello.py` that reads the environment variable `TRIP_NAME`, with the default `traveller`, and prints `Hello, <name>!`. Run `python3 hello.py`. Expected output: `Hello, traveller!`. Run `TRIP_NAME=Anna python3 hello.py`. Expected output: `Hello, Anna!`
4. Write `distance.py` with `argparse`: a positional argument `km` (a float) and a flag `--miles`. Without the flag it prints the distance as `10.00 km`, with the flag as miles, with two decimals (1 km is 0.621371 miles). Run `python3 distance.py 10`. Expected output: `10.00 km`. Run `python3 distance.py 10 --miles`. Expected output: `6.21 miles`

:::solution
```python
# file: count_args.py
# 1.
import sys

print(f"Arguments: {len(sys.argv) - 1}")
```

```python
# file: double.py
# 2.
import sys

if len(sys.argv) != 2:
    sys.exit("Usage: python3 double.py NUMBER")

print(int(sys.argv[1]) * 2)
```

```python
# file: hello.py
# 3.
import os

name = os.environ.get("TRIP_NAME", "traveller")
print(f"Hello, {name}!")
```

```python
# file: distance.py
# 4.
import argparse

parser = argparse.ArgumentParser(description="Show a distance.")
parser.add_argument("km", type=float, help="distance in kilometres")
parser.add_argument("--miles", action="store_true", help="show miles")
args = parser.parse_args()

if args.miles:
    print(f"{args.km * 0.621371:.2f} miles")
else:
    print(f"{args.km:.2f} km")
```
:::

## 🧾 Recap

- Command-line arguments come after the script name. `sys.argv` is a list of strings, and its first item is the script name.
- `sys.exit("message")` stops with the message and code `1`, `sys.exit(0)` means success. Check the code with `echo $?` (Windows: `echo %errorlevel%` or `$LASTEXITCODE`).
- `os.environ.get("NAME", default)` reads an environment variable and never fails when it is missing.
- `argparse` handles positional arguments, options with `type` and `default`, flags with `action="store_true"`, and `choices`.
- It also gives `--help` and clear errors, with exit code `2`.
- Put the logic in functions and the start in `if __name__ == "__main__":`.

## ⚠️ Common mistakes

**Reading `sys.argv[1]` without checking.**

```python
import sys

print(sys.argv[1])
```

If you run the script without arguments, you'll see an error like this:

```text
IndexError: list index out of range
```

Check `len(sys.argv)` first, as in `greet.py`, or use `argparse`.

**Forgetting that arguments are strings.**

```python
import sys

nights = sys.argv[1]
print(nights * 2)  # with the argument 4, this prints 44
```

`"4" * 2` repeats the text. Convert it first: `nights = int(sys.argv[1])`. With `argparse`, use `type=int`.

**Using `os.environ["NAME"]` for a variable that may be missing.**

```python
import os

print(os.environ["TRIP_CURRENCY"])
```

If the variable is not set, you'll see an error like this:

```text
KeyError: 'TRIP_CURRENCY'
```

Use `os.environ.get("TRIP_CURRENCY", "EUR")` to give a default.

**Calling `parse_args()` in a module that is imported.** If `parser.parse_args()` is at the top level of a file, importing the file reads the arguments of the importing program and may exit. Put it inside `main()` under `if __name__ == "__main__":`.

**Forgetting the exit code.** A tool that prints an error but ends with code `0` tells other programs that everything went well. Use `sys.exit("message")` or `sys.exit(1)` for failures.

## ❓ Quiz

```quiz
- question: "You run `python3 report.py Lisbon 3`. What is `len(sys.argv)` in the script?"
  options: ["2", "1", "3", "4"]
  answer: 2
  explanation: "The list holds the script name and the two arguments: `['report.py', 'Lisbon', '3']`."
- question: "What does `sys.exit(\"Not a number\")` do?"
  options: ["It prints the text and the program continues", "It prints the text to the error output and ends the program with code 1", "It ends the program with code 0 and no text", "It raises `ValueError`"]
  answer: 1
  explanation: "Given a text, `sys.exit()` prints it as an error message and ends the program with the exit code 1."
- question: "Which line reads the variable `MODE` and uses `\"dev\"` when it is not set?"
  options: ["`os.environ.get(\"MODE\", \"dev\")`", "`os.environ[\"MODE\"]`", "`os.environ.get(\"dev\", \"MODE\")`", "`os.get(\"MODE\")`"]
  answer: 0
  explanation: "`.get()` returns the default, the second argument, when the key is missing. Square brackets raise `KeyError`."
- question: "What is `args.verbose` after `parser.add_argument(\"--verbose\", action=\"store_true\")` when the user does not write `--verbose`?"
  options: ["`True`", "`None`", "`False`", "An error is raised"]
  answer: 2
  explanation: "A `store_true` flag is `False` by default and becomes `True` only when the user writes it."
- question: "A user runs `python3 trip_cost.py Faro --nights many` and `--nights` has `type=int`. What happens?"
  options: ["`args.nights` is the text `\"many\"`", "`args.nights` is `0`", "The default value is used", "`argparse` prints a usage message and an error, and exits with code 2"]
  answer: 3
  explanation: "`argparse` converts the value with `int()`. When this fails, it prints an error and exits with code 2."
```
