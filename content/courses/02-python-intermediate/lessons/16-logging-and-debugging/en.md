---
title: Logging & debugging
summary: Replace print() with the logging module, and find bugs with tracebacks, breakpoint() and the VS Code debugger.
---

## 🎯 Goal

Sooner or later a program does something you did not expect, and you need to see what happened inside it. Two tools help: **logging**, which records what the program does while it runs, and a **debugger**, which stops the program so you can look around.

In this lesson you will learn:

- send messages to the console or a file with the `logging` module, using levels
- give every module its own logger with `logging.getLogger(__name__)`
- record errors with `logger.exception()` and format messages the lazy way
- stop a program with `breakpoint()` and move through it with `pdb`
- debug in VS Code with breakpoints, stepping and the call stack

## 📖 Explanation

### Why not print()?

`print()` is fine for a quick check, but you must delete every debug `print` before you share the program, you can't say "show only the important messages", and everything goes to the screen.

With the `logging` module you write a message **once**, with a **level** that says how important it is. Then you decide, in one place, which levels are shown and where they go.

### The five levels

```python
import logging

logging.debug("Reading the journal")
logging.info("Found 3 trips")
logging.warning("Trip 'Faro' has no cost")
logging.error("Could not save the journal")
logging.critical("Disk is full")
```

Output:

```text
WARNING:root:Trip 'Faro' has no cost
ERROR:root:Could not save the journal
CRITICAL:root:Disk is full
```

The levels, from least to most serious:

| Level | Use it for |
|---|---|
| `DEBUG` | details for finding bugs |
| `INFO` | normal events: "Saved 3 trips" |
| `WARNING` | something odd, but the program goes on |
| `ERROR` | an operation failed |
| `CRITICAL` | the program can't continue |

By default Python shows only `WARNING` and above, so the first two messages did not appear. The part `root` in each line is the name of the logger, which you will meet in a moment.

### Setting the level with basicConfig()

`logging.basicConfig()` sets up logging for the whole program. Call it **once**, at the start. The `level` argument means "show this level and everything above it":

```python
import logging

logging.basicConfig(level=logging.DEBUG)

logging.debug("Reading the journal")
logging.info("Found 3 trips")
```

Output:

```text
DEBUG:root:Reading the journal
INFO:root:Found 3 trips
```

Now you can change one line to see more or fewer messages, and no other code changes. This is the main reason to use logging.

The `format` argument controls how each line looks, using `%(name)s` placeholders:

```python
import logging

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logging.info("Reading journal.json")
logging.warning("Trip 'Faro' has no cost")
```

Output:

```text
INFO: Reading journal.json
WARNING: Trip 'Faro' has no cost
```

Useful placeholders are `%(levelname)s`, `%(message)s`, `%(name)s` (the logger's name) and `%(asctime)s` (the time; you will see it in the file example below).

### A logger for every module

So far you used `logging.info()` directly, which writes to the **root logger**. In a real project, each module should have its own logger, named after the module:

```python
import logging

logger = logging.getLogger(__name__)
```

`__name__` (lesson 1.20) is the module's name. In the `travel_journal` package of lesson 2.14, the module `storage.py` has the name `travel_journal.storage`, so its messages show where they came from.

A module only **sends** messages. The **program** decides what to do with them, so `basicConfig()` belongs in the place where the program starts: `main()` in `cli.py`.

Here are the two files of lesson 2.14 with logging **added**. In `storage.py` the new parts are the `logging` import, the module-level `logger`, and four `logger` calls (three in `load_trips()` and one in `save_trips()`). `Trip`, `total_cost()` and `cost_per_night()` are exactly as in 2.14:

```python
# file: src/travel_journal/storage.py
import json
import logging
from dataclasses import asdict, dataclass
from pathlib import Path

logger = logging.getLogger(__name__)


@dataclass
class Trip:
    city: str
    nights: int
    cost: float


def load_trips(path: Path) -> list[Trip]:
    logger.debug("Loading trips from %s", path)
    if not path.exists():
        logger.warning("No file %s, starting with no trips", path)
        return []
    with path.open(encoding="utf-8") as file:
        data = json.load(file)
    trips = [Trip(**item) for item in data]
    logger.info("Loaded %d trips", len(trips))
    return trips


def save_trips(trips: list[Trip], path: Path) -> None:
    data = [asdict(trip) for trip in trips]
    with path.open("w", encoding="utf-8") as file:
        json.dump(data, file, indent=2)
    logger.info("Saved %d trips to %s", len(trips), path)


def total_cost(trips: list[Trip]) -> float:
    return sum(trip.cost for trip in trips)


def cost_per_night(trip: Trip) -> float:
    if trip.nights <= 0:
        raise ValueError("nights must be positive")
    return trip.cost / trip.nights
```

In `cli.py` the new parts are the `logging` import, the `logger`, a `-v` / `--verbose` option, the `basicConfig()` call and one `logger.debug()` line. `summary()` is unchanged:

```python
# file: src/travel_journal/cli.py
import argparse
import logging
from pathlib import Path

from .storage import Trip, load_trips, total_cost

logger = logging.getLogger(__name__)


def summary(trips: list[Trip]) -> str:
    if not trips:
        return "No trips yet."
    lines = [f"{t.city}: {t.nights} nights, {t.cost:.2f}" for t in trips]
    lines.append(f"Total: {total_cost(trips):.2f}")
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Show your trips.")
    parser.add_argument(
        "file",
        nargs="?",
        default="trips.json",
        help="the JSON file with your trips (default: trips.json)",
    )
    parser.add_argument(
        "-v",
        "--verbose",
        action="store_true",
        help="show log messages, including DEBUG",
    )
    args = parser.parse_args()

    logging.basicConfig(
        level=logging.DEBUG if args.verbose else logging.WARNING,
        format="%(levelname)s %(name)s: %(message)s",
    )
    logger.debug("Showing trips from %s", args.file)
    print(summary(load_trips(Path(args.file))))
```

The package also keeps its `__init__.py` and `__main__.py` from lesson 2.14. Create `trips.json` as in that lesson (Lisbon and Porto), and run the command with `-v`:

```bash
journal -v
```

Output:

```text
DEBUG travel_journal.cli: Showing trips from trips.json
DEBUG travel_journal.storage: Loading trips from trips.json
INFO travel_journal.storage: Loaded 2 trips
Lisbon: 3 nights, 240.00
Porto: 2 nights, 150.50
Total: 390.50
```

Every line says which module wrote it. Without `-v`, only the last three lines appear. If `trips.json` does not exist, even a run without `-v` shows the warning from `load_trips()`:

```text
WARNING travel_journal.storage: No file trips.json, starting with no trips
No trips yet.
```

The result for the user still uses `print()`: output the user asked for is `print()`, and messages about what the program is doing are logging.

:::note
Logger names form a tree split by dots: `travel_journal.storage` is a child of `travel_journal`. A setting on the parent, such as the level, also applies to its children. That is why one `basicConfig()` call covers every module of the package.
:::

### Lazy formatting

Look at how the messages above pass values: `logger.info("Loaded %d trips", len(trips))`. The values are separate arguments, and `%d` and `%s` mark where they go. The alternative is an f-string. Both give the same text, but they work differently:

```python
import logging


class Noisy:
    def __str__(self) -> str:
        print("formatting...")
        return "noisy"


logging.basicConfig(level=logging.WARNING)

logging.debug(f"Value: {Noisy()}")
print("after f-string")
logging.debug("Value: %s", Noisy())
print("after lazy call")
```

Output:

```text
formatting...
after f-string
after lazy call
```

The level is `WARNING`, so neither `debug` message is shown. But the f-string was built anyway (`formatting...` was printed), because Python builds an f-string before the call. With `%s` and separate arguments, `logging` builds the text **only if the message is really shown**. For a `DEBUG` message in a loop of a million items, that saves real time. So use `%s`, `%d` and `%r` placeholders in logging calls, and f-strings everywhere else.

### Recording errors with logger.exception()

In lesson 1.19 you caught errors with `try` / `except`, and in lesson 2.06 you wrote your own. When you catch an error and keep going, you still want a record of what went wrong. `logger.exception()` is made for this: it logs at `ERROR` level **and** adds the full traceback:

```python
import logging

logger = logging.getLogger(__name__)


def parse_cost(text: str) -> int:
    try:
        return int(text)
    except ValueError:
        logger.exception("Cannot parse cost %r", text)
        return 0


logging.basicConfig(format="%(levelname)s %(name)s: %(message)s")
print(parse_cost("ten"))
```

Output (the file path in the traceback is an example):

```text
ERROR __main__: Cannot parse cost 'ten'
Traceback (most recent call last):
  File "/home/you/costs.py", line 8, in parse_cost
    return int(text)
ValueError: invalid literal for int() with base 10: 'ten'
0
```

Use it only inside an `except` block, where an error is being handled. The program continues and prints `0`, but the log keeps the whole story.

### Logging to a file

Pass `filename` to `basicConfig()` and the messages go to that file instead of the screen:

```python
import logging

logging.basicConfig(
    filename="journal.log",
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(message)s",
)

logging.info("Saved %d trips", 3)
logging.warning("Trip %s has no cost", "Faro")
```

The script prints nothing. The file `journal.log` now contains lines like this (the times are examples):

```text
2026-12-09 10:14:20,952 INFO Saved 3 trips
2026-12-09 10:14:20,952 WARNING Trip Faro has no cost
```

New runs **add** to the end of the file. A log file is what you read when a program ran on a server and you were not watching it.

Often you want both: warnings on the screen and everything in a file. For that you attach two **handlers**, objects that decide where a message goes. This is the one example of handlers in this lesson:

```python
import logging

logger = logging.getLogger("journal")
logger.setLevel(logging.DEBUG)

console = logging.StreamHandler()
console.setLevel(logging.WARNING)
logger.addHandler(console)

logfile = logging.FileHandler("journal.log", encoding="utf-8")
logfile.setLevel(logging.DEBUG)
logfile.setFormatter(logging.Formatter("%(levelname)s %(message)s"))
logger.addHandler(logfile)

logger.debug("Reading the journal")
logger.warning("Trip 'Faro' has no cost")
```

Output:

```text
Trip 'Faro' has no cost
```

The screen shows only the warning, because the console handler has the level `WARNING`. The file `journal.log` gets both messages:

```text
DEBUG Reading the journal
WARNING Trip 'Faro' has no cost
```

### Reading a traceback and using breakpoint()

When a program crashes, Python prints a traceback. As in lesson 1.19, read it **from the bottom**: the last line says what went wrong, and the lines above show where.

Logs tell you what happened. To look at the program while it is running, use a debugger. Python has one built in, called `pdb`, and the function `breakpoint()` starts it. This script uses `cost_per_night()` from the project (installed as in lesson 2.14), and one trip has no nights:

```python
# file: budget.py
from travel_journal.storage import Trip, cost_per_night

trips = [Trip("Lisbon", 3, 240.0), Trip("Porto", 0, 150.5)]
for trip in trips:
    breakpoint()
    print(f"{trip.city}: {cost_per_night(trip):.2f}")
```

When Python reaches `breakpoint()`, it **stops** and shows the `(Pdb)` prompt. You type a command and press Enter. The most useful commands are:

| Command | Meaning |
|---|---|
| `p expression` | print the value of an expression |
| `l` | list the source code around the current line (`l 4, 6` lists lines 4 to 6) |
| `n` | run the current line and go to the next one (*next*) |
| `s` | step **into** the function called on this line |
| `c` | continue until the next breakpoint, or the end |
| `q` | quit the debugger |

Run `python budget.py`. In the session below you type `l 5, 7`, `p trip` and `c`. At the second stop you type `p trip`, `n`, `s`, `n`, `n` and `p trip.nights`. Everything else is printed by pdb:

```text
> /home/you/budget.py(6)<module>()
-> breakpoint()
(Pdb) l 5, 7
  5  	for trip in trips:
  6  ->	    breakpoint()
  7  	    print(f"{trip.city}: {cost_per_night(trip):.2f}")
(Pdb) p trip
Trip(city='Lisbon', nights=3, cost=240.0)
(Pdb) c
Lisbon: 80.00
> /home/you/budget.py(6)<module>()
-> breakpoint()
(Pdb) p trip
Trip(city='Porto', nights=0, cost=150.5)
(Pdb) n
> /home/you/budget.py(7)<module>()
-> print(f"{trip.city}: {cost_per_night(trip):.2f}")
(Pdb) s
--Call--
> /home/you/travel-journal/src/travel_journal/storage.py(40)cost_per_night()
-> def cost_per_night(trip: Trip) -> float:
(Pdb) n
> /home/you/travel-journal/src/travel_journal/storage.py(41)cost_per_night()
-> if trip.nights <= 0:
(Pdb) n
> /home/you/travel-journal/src/travel_journal/storage.py(42)cost_per_night()
-> raise ValueError("nights must be positive")
(Pdb) p trip.nights
0
```

The arrow `->` marks the next line to run. The program is about to raise the error, and you can see why: the second trip has `nights` equal to `0`. You found the bug by looking at the real values, with no extra `print` lines. Type `q` to leave (Python 3.14 asks "Quit anyway? [y/n]", answer `y`). The line numbers in `storage.py` and the paths are examples.

:::warning
Remove `breakpoint()` before you finish. A program that reaches it on a server waits for someone to type at a prompt, forever. Setting the environment variable `PYTHONBREAKPOINT=0` makes Python ignore every `breakpoint()` call.
:::

### The VS Code debugger

In VS Code you get the same power with a visual interface, and you don't edit the code at all. You need the Python extension, which installs the debugger.

1. **Set a breakpoint.** Click in the empty space left of a line number. A red dot appears. Python will stop **before** that line runs.
2. **Start.** Press `F5` and choose "Python Debugger", then "Python File" for the open file. The program runs and stops at the dot, and the line is highlighted.
3. **Look.** The **Variables** panel on the left shows the values of the local variables. Hover over a name in the code to see its value. The **Call Stack** panel shows which function called which, and clicking a row jumps to that place.
4. **Step.** The toolbar at the top has buttons, and each has a key. `F10` is *step over* (like `n`), `F11` is *step into* (like `s`), `Shift+F11` is *step out* (run until the current function ends), `F5` is *continue* (like `c`) and `Shift+F5` stops the program. On some laptops you hold `Fn` as well.

A **conditional breakpoint** stops only when a condition is true, which is useful inside a loop with thousands of rounds. Right-click the red dot, choose "Edit Breakpoint", pick "Expression", and write a Python condition such as `trip.nights == 0`. Now the program stops only for the bad trip.

To debug a package such as `travel_journal`, VS Code needs a launch configuration (a `launch.json` file). Choose "Python Debugger: Module" with the name `travel_journal`; in the file you can add `"args"` for the command-line arguments, for example `["-v"]`.

:::tip
Use the tool that fits the moment. Logs are best for things that happen when you are not watching, and for "what did the program do?" after the fact. A debugger is best when you can reproduce a bug and want to inspect the values at the exact moment it happens.
:::

## 🛠 Try it

1. Write a script that calls `logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")` and then logs one `info` message `Journal loaded` and one `debug` message `Details`.
   Expected output: `INFO: Journal loaded`
2. Create a logger with `logging.getLogger(__name__)` and use it to log the warning `Trip Faro has no cost` with the format `"%(levelname)s %(name)s: %(message)s"`. Run the file as a script.
   Expected output: `WARNING __main__: Trip Faro has no cost`
3. Write a function `to_int(text)` that returns `int(text)`, or logs the error with `logger.exception("Bad number %r", text)` and returns `-1` for `"ten"`. Print the result of `to_int("ten")`.
   Expected output: the first line is `ERROR __main__: Bad number 'ten'`, then a traceback follows, whose last line is `ValueError: invalid literal for int() with base 10: 'ten'`. The last output line is `-1`.
4. Log two messages (`info` and `warning`) to the file `trip.log` with the format `"%(levelname)s %(message)s"`, then read the file and print it. Delete `trip.log` before you run the script again, because new runs add to the end of the file.
   Expected output:
   ```text
   INFO Saved 3 trips
   WARNING Trip Faro has no cost
   ```
5. Write a script with `total = 0`, and a loop over `[400, 250, 120]` that adds each cost to `total` and then calls `breakpoint()`. After the loop, print `total`. Run it, and at each stop type `p total`, then `c`.
   Expected output: the three `p total` commands show `400`, `650` and `770`. After the last `c`, the script prints `770`.

:::solution
```python
# 1.
import logging

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logging.info("Journal loaded")
logging.debug("Details")
```

```python
# 2.
import logging

logging.basicConfig(format="%(levelname)s %(name)s: %(message)s")
logger = logging.getLogger(__name__)
logger.warning("Trip Faro has no cost")
```

```python
# 3.
import logging

logger = logging.getLogger(__name__)


def to_int(text: str) -> int:
    try:
        return int(text)
    except ValueError:
        logger.exception("Bad number %r", text)
        return -1


logging.basicConfig(format="%(levelname)s %(name)s: %(message)s")
print(to_int("ten"))
```

```python
# 4.
import logging
from pathlib import Path

logging.basicConfig(
    filename="trip.log",
    level=logging.INFO,
    format="%(levelname)s %(message)s",
)
logging.info("Saved %d trips", 3)
logging.warning("Trip %s has no cost", "Faro")
print(Path("trip.log").read_text(encoding="utf-8"), end="")
```

```python
# 5.
total = 0
for cost in [400, 250, 120]:
    total += cost
    breakpoint()
print(total)
```
:::

## 🧾 Recap

- `logging` has five levels, `DEBUG` to `CRITICAL`; by default only `WARNING` and above are shown.
- Call `logging.basicConfig(level=..., format=...)` once, where the program starts; add `filename="app.log"` to write to a file.
- Each module uses `logger = logging.getLogger(__name__)` and only sends messages.
- Pass values as arguments, `logger.info("Saved %d trips", count)`, so the text is built only when the message is shown.
- `logger.exception()` inside `except` logs the message and the traceback.
- `breakpoint()` opens `pdb`: `p` prints, `n` goes to the next line, `s` steps into a call, `c` continues, `l` lists code, `q` quits.
- In VS Code, click left of a line number, press `F5`, step with `F10` and `F11`, and read the Variables and Call Stack panels.

## ⚠️ Common mistakes

**Expecting `info` or `debug` messages without setting the level.**

```python
import logging

logging.basicConfig()
logging.info("Reading journal.json")
```

This prints nothing, because the default level is `WARNING`. Set it: `logging.basicConfig(level=logging.INFO)`.

**Calling `basicConfig()` a second time.**

```python
import logging

logging.basicConfig(level=logging.INFO)
logging.basicConfig(level=logging.DEBUG)

logging.debug("Hidden")
logging.info("Shown")
```

Output:

```text
INFO:root:Shown
```

The second call is ignored, because logging is already set up. Call `basicConfig()` once, in the place where the program starts. (Python also has `force=True` to replace an existing setup.)

**Using `logger.exception()` outside an `except` block.**

```python
import logging

logging.basicConfig()
logging.exception("Something failed")
```

Output:

```text
ERROR:root:Something failed
NoneType: None
```

There is no error to report, so the traceback part is `NoneType: None`. Outside `except`, use `logger.error()`.

**Leaving `breakpoint()` in the code.** The program stops at that line for everyone who runs it. Remove the call when the bug is fixed, or set `PYTHONBREAKPOINT=0`.

## ❓ Quiz

```quiz
- question: "A program uses the default logging setup. Which of these messages is shown?"
  options: ["`logging.debug()`", "`logging.info()`", "`logging.warning()`"]
  answer: 2
  explanation: "The default level is `WARNING`, so only `WARNING`, `ERROR` and `CRITICAL` messages are shown."
- question: "Where should `logging.basicConfig()` be called in a project with many modules?"
  options: ["At the top of every module", "Once, where the program starts", "Inside every function that logs"]
  answer: 1
  explanation: "Modules only send messages. The program decides what to do with them, and a second `basicConfig()` call is ignored anyway."
- question: "Why is `logger.debug(\"Trip %s\", trip)` better than an f-string?"
  options: ["The text is built only if the message is shown", "It is always shown, whatever the level", "It saves the message to a file"]
  answer: 0
  explanation: "An f-string is built before the call, even if the level hides the message. With `%s` and arguments, logging builds the text only when needed."
- question: "What does `logger.exception()` add to a normal `ERROR` message?"
  options: ["The time of the error", "The traceback of the error being handled", "A restart of the program"]
  answer: 1
  explanation: "It logs at `ERROR` level and appends the full traceback. Use it inside an `except` block."
- question: "You stopped in `pdb` on a line that calls a function. Which command goes inside that function?"
  options: ["`n`", "`c`", "`s`"]
  answer: 2
  explanation: "`s` steps into the called function. `n` runs the whole call and goes to the next line, and `c` continues to the next breakpoint."
```
