---
title: Pattern matching
summary: Use match and case to choose by the shape of data (commands, lists, dictionaries, dataclasses and enums) instead of long if and elif chains.
---

## 🎯 Goal

Programs often have to look at a piece of data and decide what to do, based on what it looks like: a command with two words, a record with certain keys, an object of a certain class. A long `if` / `elif` chain can do it, but `match` / `case` says it more clearly, and it takes the data apart at the same time.

In this lesson you will learn:

- choose between cases with `match` / `case`, `_` and `|`
- capture values with names, and add conditions with guards
- match sequences, dictionaries, dataclasses and built-in types
- match enum members without the capture trap
- rewrite a command loop with `match`

## 📖 Explanation

### The first match

`match` takes a value (the **subject**) and compares it with a series of `case` **patterns**, from top to bottom. The first pattern that fits wins, and only its block runs:

```python
def run(command):
    match command:
        case "list":
            return "Showing all trips"
        case "quit" | "exit":
            return "Goodbye"
        case _:
            return "Unknown command"


print(run("list"))  # Showing all trips
print(run("exit"))  # Goodbye
print(run("dance"))  # Unknown command
```

A text like `"list"` is a **literal pattern**: it matches when the subject is equal to it. The `|` joins several patterns into an **or-pattern**: `"quit" | "exit"` matches either. The underscore `_` is the **wildcard**: it matches anything, and it is the usual last case, like `else`.

If no case matches and there is no wildcard, nothing happens, and the program goes on after the `match`.

### Capture patterns and guards

A bare name in a pattern does **not** compare with a variable. It **captures**: it matches anything, and stores the subject under that name.

```python
def describe(nights):
    match nights:
        case 1:
            return "one night"
        case 0:
            return "no nights"
        case number if number < 0:
            return "invalid"
        case number:
            return f"{number} nights"


print(describe(1))  # one night
print(describe(-2))  # invalid
print(describe(5))  # 5 nights
```

`case number:` matches every value and gives it the name `number`. A **guard** is an `if` after the pattern: the case matches only if the pattern fits **and** the condition is true. So `case number if number < 0` catches negative numbers, and the next case takes the rest.

Because a bare name matches everything, a capture pattern is a final case, like `_`. Patterns after it can never run.

### match or if?

Use `match` when you choose by the **shape** of the data: which words a command has, which keys a dictionary has, which class an object is. Use `if` when you test a condition, such as `nights > 3`, or when there are only two branches. A `match` with a guard on every case is usually a sign that an `if` chain is simpler.

### Sequence patterns

A pattern in square brackets matches a list or tuple, item by item. This is the tool for commands that you split into words with `split()` (lesson 1.08):

```python
def handle(line):
    match line.split():
        case ["quit"]:
            return "Bye"
        case ["add", city, nights]:
            return f"Add {city} for {nights} nights"
        case ["delete", number]:
            return f"Delete trip {number}"
        case [command, *rest]:
            return f"Unknown: {command} (with {len(rest)} more words)"
        case []:
            return "Type a command"


print(handle("quit"))  # Bye
print(handle("add Lisbon 4"))  # Add Lisbon for 4 nights
print(handle("delete 2"))  # Delete trip 2
print(handle("jump high now"))  # Unknown: jump (with 2 more words)
print(handle(""))  # Type a command
```

Look at how each pattern works:

- `"add"` is a literal: the first word must be `add`. `city` and `nights` are captures: they take the second and third word.
- The pattern has exactly three items, so `add Lisbon` (two words) doesn't match it.
- `[command, *rest]` matches one or more items. The star collects the remaining items into a list (lesson 1.15). So it catches every other command.
- `[]` matches an empty list. It comes last here, because `[command, *rest]` needs at least one item and so never matches an empty line.

Order matters: put the specific patterns first, and the general ones last. A string is **not** treated as a sequence by `match`, so `"add"` is never split into letters.

### Mapping patterns

A pattern in curly brackets matches a dictionary. It only checks the keys you write, and **extra keys are fine**. This works well for JSON data (lesson 1.26):

```python
def describe_record(record):
    match record:
        case {"type": "trip", "city": city, "nights": nights}:
            return f"Trip to {city}, {nights} nights"
        case {"type": "expense", "amount": amount}:
            return f"Expense: {amount:.2f}"
        case {"type": kind}:
            return f"Unknown type: {kind}"
        case _:
            return "Not a record"


print(describe_record({"type": "trip", "city": "Porto", "nights": 2}))
print(describe_record({"type": "expense", "amount": 12.5, "note": "Cake"}))
print(describe_record({"type": "photo"}))
print(describe_record({"city": "Faro"}))
```

Output:

```text
Trip to Porto, 2 nights
Expense: 12.50
Unknown type: photo
Not a record
```

In `{"type": "trip", "city": city, ...}`, the key `"type"` must exist and have the value `"trip"`, and `city` captures the value of the key `"city"`. The expense has a `note` key that the pattern doesn't mention, and it still matches. If a required key is missing, that case simply doesn't match, and there is no `KeyError`.

### Class patterns

A class pattern looks like a call: `Trip(...)`. It matches if the subject is an instance of that class, and then checks its attributes. With a dataclass (lesson 2.05) you can use **keyword** patterns, which name the attributes, or **positional** patterns, because a dataclass sets `__match_args__`, the list of fields in order:

```python
from dataclasses import dataclass


@dataclass
class Trip:
    city: str
    nights: int


def describe_trip(trip):
    match trip:
        case Trip(city="Lisbon"):
            return "The capital"
        case Trip(city, nights) if nights >= 5:
            return f"Long trip to {city}"
        case Trip(city=city):
            return f"Short trip to {city}"
        case _:
            return "Not a trip"


print(describe_trip(Trip("Lisbon", 2)))  # The capital
print(describe_trip(Trip("Rome", 7)))  # Long trip to Rome
print(describe_trip(Trip("Porto", 2)))  # Short trip to Porto
print(describe_trip("Porto"))  # Not a trip
```

`Trip(city="Lisbon")` checks one attribute. `Trip(city, nights)` captures both, in the order of the fields. `Trip(city=city)` captures only one: the name on the left is the attribute, and the name on the right is the new variable.

Built-in types work too. `int()`, `str()`, `float()` and `list()` with empty brackets match any value of that type:

```python
def kind(value):
    match value:
        case int() | float() as number:
            return f"a number: {number}"
        case str() as text:
            return f"a text: {text}"
        case _:
            return "something else"


print(kind(4))  # a number: 4
print(kind(2.5))  # a number: 2.5
print(kind("hi"))  # a text: hi
print(kind([1]))  # something else
```

The keyword `as` gives a name to the part that matched: `str() as text`. For an or-pattern, it names whichever alternative fitted.

### Enums in patterns

Enum members (lesson 2.05) are matched with their **dotted name**:

```python
from enum import Enum


class Category(Enum):
    FOOD = "food"
    STAY = "stay"
    TRANSPORT = "transport"


def label(category):
    match category:
        case Category.FOOD:
            return "Eat"
        case Category.STAY | Category.TRANSPORT:
            return "Travel"
        case _:
            return "Other"


print(label(Category.FOOD))  # Eat
print(label(Category.STAY))  # Travel
```

:::warning
A name **with a dot** (`Category.FOOD`) is a value pattern: it is compared with the subject. A **bare** name (`FOOD`) is a capture: it matches anything and is not compared with the member. This is the biggest trap of `match`, and it is the reason for the dot. Always write the class name before the member.
:::

### Putting it together: the expense tracker

In the tracker of Section 1, the main loop was a chain of `if` / `elif`. With `match`, each command is a pattern, and its words are already separated. Save this program as `tracker.py`:

```python
# file: tracker.py
def main():
    expenses = []
    while True:
        match input("> ").split():
            case ["quit"]:
                print("Bye")
                break
            case ["list"]:
                if not expenses:
                    print("No expenses yet.")
                for number, (category, amount) in enumerate(expenses, 1):
                    print(f"{number}. {category} {amount:.2f}")
            case ["add", category, amount]:
                try:
                    value = float(amount)
                except ValueError:
                    print("The amount must be a number.")
                else:
                    expenses.append((category, value))
                    print(f"Added: {category} {value:.2f}")
            case ["delete", number] if number.isdigit():
                index = int(number) - 1
                if 0 <= index < len(expenses):
                    category, _ = expenses.pop(index)
                    print(f"Deleted: {category}")
                else:
                    print("No such number.")
            case [("add" | "delete") as command, *_]:
                print(f"Wrong arguments for {command}.")
            case []:
                continue
            case [command, *_]:
                print(f"Unknown command: {command}")


main()
```

When you type the lines below, the program prints this (the text after `> ` is what the user types):

Example run:

```text
> add food 12.5
Added: food 12.50
> add stay abc
The amount must be a number.
> add stay
Wrong arguments for add.
> add transport 30
Added: transport 30.00
> list
1. food 12.50
2. transport 30.00
> delete 5
No such number.
> delete 1
Deleted: food
> 
> fly away
Unknown command: fly
> quit
Bye
```

Every command is easy to see, and the order of the cases is important. `case ["delete", number] if number.isdigit()` uses a guard, so `delete abc` goes on to the next cases. `[("add" | "delete") as command, *_]` catches a known command with the wrong number of words, and `_` in `*_` means "I don't need these". An empty line matches `[]`, and `continue` shows the prompt again. The last case catches every other command.

## 🛠 Try it

1. Write `describe(command)` with `match`: `"list"` returns `Showing trips`, `"quit"` or `"exit"` returns `Bye`, and anything else returns `Unknown: ` followed by the command. Print `describe("exit")` and `describe("dance")`. Expected output: `Bye` and `Unknown: dance`
2. Write `handle(line)` that matches `line.split()`: `["add", city, nights]` returns `Added Lisbon (4)` (with the real city and nights), `["delete", number]` returns `Deleted 2` (with the real number), and `[command, *_]` returns `Unknown: ` followed by the command. Print `handle("add Lisbon 4")`, `handle("delete 2")` and `handle("jump high")`. Expected output: `Added Lisbon (4)`, `Deleted 2` and `Unknown: jump`
3. Write `describe_record(record)` for dictionaries: `{"type": "trip", "city": city, "nights": nights}` returns `Trip: Porto, 2 nights`, `{"type": "expense", "amount": amount}` returns `Expense: 12.50` (two decimals), and anything else returns `Unknown`. Print the result for `{"type": "trip", "city": "Porto", "nights": 2}`, `{"type": "expense", "amount": 12.5, "note": "Cake"}` and `{"type": "photo"}`. Expected output: `Trip: Porto, 2 nights`, `Expense: 12.50` and `Unknown`
4. Write a dataclass `Trip` with `city` and `nights`. Write `describe(trip)` with a class pattern: a trip with 5 or more nights (use a guard) returns `Long trip to ` and the city, and any other `Trip` returns `Short trip to ` and the city. Print the result for `Trip("Lisbon", 7)` and `Trip("Porto", 2)`. Expected output: `Long trip to Lisbon` and `Short trip to Porto`
5. Write an enum `Category` with `FOOD`, `STAY` and `TRANSPORT`. Write `label(category)` with `match`: `Category.FOOD` returns `eat`, and `Category.STAY` and `Category.TRANSPORT` (with `|`) return `go`. Print `label(Category.FOOD)` and `label(Category.TRANSPORT)`. Expected output: `eat` and `go`

:::solution
```python
from dataclasses import dataclass
from enum import Enum


# 1.
def describe(command):
    match command:
        case "list":
            return "Showing trips"
        case "quit" | "exit":
            return "Bye"
        case _:
            return f"Unknown: {command}"


print(describe("exit"))
print(describe("dance"))


# 2.
def handle(line):
    match line.split():
        case ["add", city, nights]:
            return f"Added {city} ({nights})"
        case ["delete", number]:
            return f"Deleted {number}"
        case [command, *_]:
            return f"Unknown: {command}"


print(handle("add Lisbon 4"))
print(handle("delete 2"))
print(handle("jump high"))


# 3.
def describe_record(record):
    match record:
        case {"type": "trip", "city": city, "nights": nights}:
            return f"Trip: {city}, {nights} nights"
        case {"type": "expense", "amount": amount}:
            return f"Expense: {amount:.2f}"
        case _:
            return "Unknown"


print(describe_record({"type": "trip", "city": "Porto", "nights": 2}))
print(describe_record({"type": "expense", "amount": 12.5, "note": "Cake"}))
print(describe_record({"type": "photo"}))


# 4.
@dataclass
class Trip:
    city: str
    nights: int


def describe_trip(trip):
    match trip:
        case Trip(city, nights) if nights >= 5:
            return f"Long trip to {city}"
        case Trip(city=city):
            return f"Short trip to {city}"


print(describe_trip(Trip("Lisbon", 7)))
print(describe_trip(Trip("Porto", 2)))


# 5.
class Category(Enum):
    FOOD = "food"
    STAY = "stay"
    TRANSPORT = "transport"


def label(category):
    match category:
        case Category.FOOD:
            return "eat"
        case Category.STAY | Category.TRANSPORT:
            return "go"


print(label(Category.FOOD))
print(label(Category.TRANSPORT))
```
:::

## 🧾 Recap

- `match` compares a subject with `case` patterns from top to bottom, and runs the first one that fits. Literals compare, `|` means "or", and `_` matches anything.
- A bare name captures the subject instead of comparing. A guard (`case n if n < 0`) adds a condition. Use `if` for simple conditions, and `match` for the shape of data.
- Sequence patterns such as `["add", city, nights]` match the words of a command, and `[command, *rest]` collects the rest.
- Mapping patterns such as `{"type": "trip", "city": city}` need only the keys you name. Class patterns such as `Trip(city, nights)` or `Trip(city=city)` check the class and its attributes, and `int()` or `str()` check a type.
- `as` names a matched part. Enum members need the dotted name: `Category.FOOD` compares, a bare `FOOD` captures.
- The command loop of the tracker becomes one `match` with one case per command, and the order of the cases is important.

## ⚠️ Common mistakes

**Using a bare name for an enum member.**

```python
from enum import Enum


class Category(Enum):
    FOOD = "food"
    STAY = "stay"
    TRANSPORT = "transport"


match Category.TRANSPORT:
    case Category.FOOD:
        print("food")
    case STAY:
        print("stay")
```

Output:

```text
stay
```

`STAY` has no dot, so it is a capture that matches everything. The subject was `TRANSPORT`, and the program says `stay`, with no error. Write `Category.STAY`.

**Putting a capture or wildcard before other cases.**

```python
def run(command):
    match command:
        case other:
            return "other"
        case "quit":
            return "Bye"
```

You'll see an error like this:

```text
SyntaxError: name capture 'other' makes remaining patterns unreachable
```

A capture matches everything, so `"quit"` could never be reached, and Python refuses the code. Put the general case last.

**Putting a general pattern before a specific one.**

```python
def handle(words):
    match words:
        case [command, *rest]:
            return "unknown"
        case ["quit"]:
            return "Bye"


print(handle(["quit"]))  # unknown
```

`[command, *rest]` also matches `["quit"]`, and the first matching case wins, so `"Bye"` is never returned. Python can't see this problem for you, because the pattern is valid. Write the specific cases first.

## ❓ Quiz

```quiz
- question: "What does `case other:` do in a `match` block?"
  options: ["Compares the subject with a variable named `other`", "Matches any subject and stores it in the name `other`", "Matches only the text `\"other\"`", "Raises a `NameError`"]
  answer: 1
  explanation: "A bare name is a capture pattern. It always matches and gives the subject that name."
- question: "Which pattern matches the list `[\"add\", \"Lisbon\", \"4\"]`?"
  options: ["`[\"add\", city]`", "`[\"delete\", city, nights]`", "`[]`", "`[\"add\", city, nights]`"]
  answer: 3
  explanation: "A sequence pattern needs the same number of items, and the literal `\"add\"` must match the first item."
- question: "A dictionary is `{\"type\": \"expense\", \"amount\": 5, \"note\": \"Cake\"}`. Does `case {\"type\": \"expense\", \"amount\": amount}:` match?"
  options: ["No, because the pattern doesn't list `note`", "No, because the keys are in a different order", "Yes, and `amount` is `5`; extra keys are allowed", "Yes, but it raises a `KeyError` for `note`"]
  answer: 2
  explanation: "A mapping pattern checks only the keys it names, and extra keys are ignored."
- question: "Why is `case Category.FOOD:` correct but `case FOOD:` wrong for an enum member?"
  options: ["The dotted name is compared with the subject, but a bare name captures everything", "Only dotted names can be written in a `case`", "`FOOD` is a reserved word", "There is no difference"]
  answer: 0
  explanation: "A name with a dot is a value pattern. A bare name is a capture, so it would match any member."
- question: "What does `case Trip(city, nights) if nights >= 5:` need to match?"
  options: ["The subject must be a `Trip` and `nights` must be at least 5", "The subject must be any object with `nights` of 5", "The subject must be a tuple of two items", "The guard is checked before the class"]
  answer: 0
  explanation: "The class pattern checks the class and takes the fields in order (`__match_args__`). Then the guard checks the condition."
```
