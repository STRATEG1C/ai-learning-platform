---
title: Dates & times
summary: Work with datetime, timedelta, parsing and formatting, comparing and sorting, time zones with zoneinfo, and the time module.
---

## 🎯 Goal

Trips have departure times, bookings have deadlines, and logs need timestamps. Dates and times look simple, but they hide many traps: formats, time zones and clock changes. The standard library handles all of this, if you use it the right way.

In this lesson you will learn:

- work with `datetime` and `time`, and read their parts
- calculate with `timedelta` in hours and minutes
- compare and sort dates, and convert between text and dates with `strptime` and `strftime`
- convert times between time zones with `zoneinfo`
- pause a program and measure time with the `time` module

## 📖 Explanation

### A short recap

In lesson 1.20 you used `date(2026, 5, 1)`, `date.today()`, `timedelta(days=30)`, `date.fromisoformat()` and `strftime()`. A `date` has no time of day. This lesson adds the time.

### `datetime`: date and time together

A `datetime` stores a year, month, day, hour, minute, second (and more). The first three are required, the time parts are optional and start at `0`:

```python
from datetime import datetime

departure = datetime(2026, 5, 1, 14, 30)
print(departure)  # 2026-05-01 14:30:00
print(departure.year, departure.month, departure.day)  # 2026 5 1
print(departure.hour, departure.minute)  # 14 30
print(departure.weekday())  # 4
print(departure.date())  # 2026-05-01
print(departure.time())  # 14:30:00
```

`weekday()` gives the day of the week as a number: Monday is `0` and Sunday is `6`, so `4` is Friday. The methods `.date()` and `.time()` take the two parts out again.

`datetime.now()` gives the current date and time of your computer, so its result is different every time:

```python
from datetime import datetime

print(datetime.now())  # for example: 2026-12-08 09:41:07.512346
```

For everything that you calculate with in this lesson, we use fixed values such as `datetime(2026, 5, 1, 14, 30)`, so the results are always the same.

The `time` class (`from datetime import time`) stores only a time of day, such as `time(9, 45)`, which prints as `09:45:00`. Do not confuse it with the `time` module at the end of this lesson.

### Calculating with `timedelta`

You know `timedelta(days=...)`. It also takes `hours`, `minutes` and `seconds`. Adding it to a `datetime` moves the time, and subtracting two `datetime` objects gives a `timedelta`:

```python
from datetime import datetime, timedelta

departure = datetime(2026, 5, 1, 14, 30)
arrival = departure + timedelta(hours=5, minutes=20)
print(arrival)  # 2026-05-01 19:50:00

duration = datetime(2026, 5, 1, 22, 0) - departure
print(duration)  # 7:30:00
print(duration.total_seconds())  # 27000.0
print(duration.total_seconds() / 3600)  # 7.5
```

A `timedelta` shows as `hours:minutes:seconds`. Its `.days` is only the whole-days part. To get the full length as one number, use `.total_seconds()` and divide: by `60` for minutes and by `3600` for hours.

### Comparing and sorting

Dates and datetimes can be compared with `<`, `>` and `==`, so `sorted()` and `max()` work on them. For a list of dictionaries, use `key=` (lesson 1.18):

```python
from datetime import date

trips = [
    {"city": "Faro", "start": date(2026, 7, 1)},
    {"city": "Lisbon", "start": date(2026, 5, 1)},
    {"city": "Porto", "start": date(2026, 6, 10)},
]

by_date = sorted(trips, key=lambda trip: trip["start"])
print([trip["city"] for trip in by_date])  # ['Lisbon', 'Porto', 'Faro']

latest = max(trips, key=lambda trip: trip["start"])
print(latest["city"])  # Faro
```

### Text to datetime: `strptime`

`strftime()` (lesson 1.20) turns a datetime into text. The opposite is `datetime.strptime(text, format)` ("string parse time"): it reads a text and gives a `datetime`. The format must **match the text exactly**, using the same codes:

```python
from datetime import datetime

booking = datetime.strptime("03.05.2026 18:45", "%d.%m.%Y %H:%M")
print(booking)  # 2026-05-03 18:45:00
print(booking.strftime("%A, %d %B %Y, %H:%M"))  # Sunday, 03 May 2026, 18:45
```

These are the codes you will use most:

| Code | Meaning | Example |
|---|---|---|
| `%Y` | year, 4 digits | `2026` |
| `%y` | year, 2 digits | `26` |
| `%m` | month number | `05` |
| `%B` / `%b` | month name, full / short | `May` / `May` |
| `%d` | day of the month | `03` |
| `%A` / `%a` | weekday name, full / short | `Sunday` / `Sun` |
| `%H` | hour, 24-hour clock | `18` |
| `%I` and `%p` | hour, 12-hour clock, and AM/PM | `06` and `PM` |
| `%M` | minute | `45` |
| `%S` | second | `00` |

If the text doesn't match the format, you get a `ValueError`:

```python
from datetime import datetime

datetime.strptime("2026-05-03", "%d.%m.%Y")
```

You'll see an error like this:

```text
ValueError: time data '2026-05-03' does not match format '%d.%m.%Y'
```

### ISO format for storing dates

When you save a date as text, for example in a file, use the ISO format. It is unambiguous (`03.05.2026` could be 3 May or 5 March), and texts in this format sort in the right order. `isoformat()` and `fromisoformat()` do the work, and there is no format string to write:

```python
from datetime import datetime

moment = datetime(2026, 5, 1, 14, 30)
text = moment.isoformat()
print(text)  # 2026-05-01T14:30:00
print(datetime.fromisoformat(text) == moment)  # True
```

The `T` separates the date from the time. Use `isoformat(sep=" ")` if you prefer a space. Lesson 1.26 shows how to store such texts in a file.

### Time zones: naive and aware

The datetimes so far are **naive**: they do not know in which place on Earth they are. "14:30" can mean different moments in Lisbon and in New York. A datetime that carries a time zone is called **aware**.

The `zoneinfo` module gives you time zones by their standard names, such as `"Europe/Lisbon"`. You pass one as `tzinfo`:

```python
from datetime import datetime
from zoneinfo import ZoneInfo

lisbon = ZoneInfo("Europe/Lisbon")
departure = datetime(2026, 5, 1, 10, 30, tzinfo=lisbon)
print(departure)  # 2026-05-01 10:30:00+01:00
```

The `+01:00` is the **UTC offset**: Lisbon is one hour ahead of UTC (the world's reference time) in summer. In winter it is `+00:00`. Python knows the rules of daylight saving time (DST), the yearly clock change, from the time zone database, so you don't have to.

:::note
On Windows, Python has no time zone database. If `ZoneInfo("Europe/Lisbon")` fails with `ZoneInfoNotFoundError`, run `pip install tzdata` once (in your virtual environment).
:::

To show the same moment in another city, use `.astimezone()`:

```python
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

lisbon = ZoneInfo("Europe/Lisbon")
new_york = ZoneInfo("America/New_York")
utc = ZoneInfo("UTC")

departure = datetime(2026, 5, 1, 10, 30, tzinfo=lisbon)
arrival_utc = departure.astimezone(utc) + timedelta(hours=8, minutes=30)
arrival = arrival_utc.astimezone(new_york)

print(departure.astimezone(utc))  # 2026-05-01 09:30:00+00:00
print(arrival_utc)  # 2026-05-01 18:00:00+00:00
print(arrival)  # 2026-05-01 14:00:00-04:00
print(arrival.strftime("%H:%M %Z"))  # 14:00 EDT
```

The flight leaves Lisbon at 10:30 local time, takes 8 hours 30 minutes and lands in New York at 14:00 local time. We checked it by hand: 10:30 in Lisbon is 09:30 UTC (offset +1), plus 8:30 is 18:00 UTC, and New York is 4 hours behind UTC (`-04:00`) on this date, so 14:00. Both cities are on summer time here. The two regions change their clocks on different dates, so for a few weeks in March and in autumn the gap between them is different from usual. The zone database handles this for you.

Add durations to the time in UTC, as above. This is the safe habit, because the clocks of a city can jump during the trip. Convert to the local zone only to show the result.

You can't compare or subtract a naive and an aware datetime. Python raises a `TypeError`: `can't compare offset-naive and offset-aware datetimes`. Decide for each program: either all naive, or all aware. For anything with several places, use aware times.

### The `time` module: `sleep` and measuring

The module `time` (not the class from before) has two tools that you will use often:

```python
import time

print("Packing...")
time.sleep(1.5)  # pause the program for 1.5 seconds
print("Ready!")

start = time.perf_counter()
total = sum(range(1_000_000))
elapsed = time.perf_counter() - start
print(f"Took {elapsed:.4f} seconds")  # for example: Took 0.0123 seconds
```

`time.sleep(seconds)` pauses the program, for example between retries or in a simple animation. `time.perf_counter()` returns a high-precision clock, in seconds, whose **starting point is not defined**. Only the difference of two readings is useful. It is the right tool to measure how long a piece of code takes. The measured time is different on every run and every computer.

### Putting it together

A trip schedule: sort the trips by departure, and show each one with its duration. The datetimes are fixed, so the output is always the same.

```python
from datetime import datetime

trips = [
    ("Faro", "2026-07-01 08:00", "2026-07-04 20:30"),
    ("Lisbon", "2026-05-01 14:30", "2026-05-03 09:15"),
    ("Porto", "2026-06-10 09:00", "2026-06-12 18:45"),
]

parsed = []
for city, start_text, end_text in trips:
    start = datetime.strptime(start_text, "%Y-%m-%d %H:%M")
    end = datetime.strptime(end_text, "%Y-%m-%d %H:%M")
    parsed.append((city, start, end))

for city, start, end in sorted(parsed, key=lambda trip: trip[1]):
    hours = (end - start).total_seconds() / 3600
    print(f"{start:%d.%m.%Y} {city}: {hours:.1f} hours")
```

Output:

```text
01.05.2026 Lisbon: 42.8 hours
10.06.2026 Porto: 57.8 hours
01.07.2026 Faro: 84.5 hours
```

Here the texts are parsed with `strptime`, sorted by their start with `key=`, and the duration comes from `total_seconds()`. The f-string `{start:%d.%m.%Y}` is a short form: after the colon you can write the same codes as for `strftime()`.

## 🛠 Try it

1. Create `datetime(2026, 5, 1, 14, 30)` and print its hour, its minute and its weekday number. Expected output: `14`, `30` and `4` (one per line).
2. Add 3 hours and 45 minutes to `datetime(2026, 5, 1, 22, 30)` and print the result. Expected output: `2026-05-02 02:15:00`
3. A flight departs at `datetime(2026, 5, 1, 8, 15)` and lands at `datetime(2026, 5, 1, 11, 5)`. Print the duration in minutes. Expected output: `170.0`
4. Parse the text `"25/12/2026 18:00"` with `strptime`, and print it formatted as `Friday, 25 December 2026`. Expected output: `Friday, 25 December 2026`
5. A flight leaves Lisbon (`Europe/Lisbon`) on 2026-05-01 at 10:30 and takes 8 hours 30 minutes. Print the landing time in `America/New_York` as `HH:MM`. Expected output: `14:00`

:::solution
```python
# 1.
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

moment = datetime(2026, 5, 1, 14, 30)
print(moment.hour)
print(moment.minute)
print(moment.weekday())

# 2.
print(datetime(2026, 5, 1, 22, 30) + timedelta(hours=3, minutes=45))

# 3.
departure = datetime(2026, 5, 1, 8, 15)
landing = datetime(2026, 5, 1, 11, 5)
print((landing - departure).total_seconds() / 60)

# 4.
party = datetime.strptime("25/12/2026 18:00", "%d/%m/%Y %H:%M")
print(party.strftime("%A, %d %B %Y"))

# 5.
start = datetime(2026, 5, 1, 10, 30, tzinfo=ZoneInfo("Europe/Lisbon"))
utc = ZoneInfo("UTC")
landing_utc = start.astimezone(utc) + timedelta(hours=8, minutes=30)
landing = landing_utc.astimezone(ZoneInfo("America/New_York"))
print(landing.strftime("%H:%M"))
```
:::

## 🧾 Recap

- `datetime(year, month, day, hour, minute)` holds date and time. Its parts are `.year`, `.hour`, `.weekday()` (Monday is `0`) and more, and `.date()` and `.time()` split it.
- `timedelta(hours=..., minutes=...)` moves a datetime, and `.total_seconds()` gives the whole length as one number.
- Datetimes can be compared and sorted, with `key=` for lists of records.
- `strptime(text, format)` reads text and `strftime(format)` writes it. Store dates as ISO text with `isoformat()`.
- A naive datetime has no time zone, an aware one has. Use `ZoneInfo`, `tzinfo=` and `.astimezone()`; on Windows you may need `pip install tzdata`.
- `time.sleep()` pauses, and the difference of two `time.perf_counter()` readings measures how long code takes.

## ⚠️ Common mistakes

**Using the wrong format code.**

```python
from datetime import datetime

print(datetime.strptime("03.05.2026", "%d-%m-%Y"))
```

You'll see an error like this:

```text
ValueError: time data '03.05.2026' does not match format '%d-%m-%Y'
```

The separators in the format must be the same as in the text: `"%d.%m.%Y"`.

**Using `.days` as the full duration.**

```python
from datetime import datetime

duration = datetime(2026, 5, 1, 22, 0) - datetime(2026, 5, 1, 14, 30)
print(duration.days)  # 0
```

`.days` is only the whole days, so a 7.5-hour flight shows `0`. Use `duration.total_seconds() / 3600` for hours.

**Comparing naive and aware datetimes.**

```python
from datetime import datetime
from zoneinfo import ZoneInfo

local = datetime(2026, 5, 1, 10, 30)
aware = datetime(2026, 5, 1, 10, 30, tzinfo=ZoneInfo("Europe/Lisbon"))
print(local < aware)
```

You'll see an error like this:

```text
TypeError: can't compare offset-naive and offset-aware datetimes
```

Give both a time zone, or neither.

**Saving dates in a local format.** `"03.05.2026"` can mean 3 May or 5 March, and a list of such texts does not sort by date. Save `isoformat()` text, and format for people only when you display.

**Forgetting that `sleep()` blocks the program.** `time.sleep(60)` stops everything for a minute, including the rest of your code. Use short pauses, and don't put `sleep` in code that should answer quickly.

## ❓ Quiz

```quiz
- question: "A flight takes `datetime(2026, 5, 1, 22, 0) - datetime(2026, 5, 1, 14, 30)`. How do you get the duration in hours?"
  options: ["`duration.days`", "`duration.hours`", "`duration.total_seconds() / 3600`", "`duration / 3600`"]
  answer: 2
  explanation: "`total_seconds()` returns the whole length in seconds, so dividing by 3600 gives 7.5 hours. `.days` is only the whole days."
- question: "What does `datetime.strptime(\"2026-05-03\", \"%Y-%m-%d\")` do?"
  options: ["It turns a datetime into text", "It reads the text and returns a `datetime`", "It returns the weekday number", "It always raises `ValueError`"]
  answer: 1
  explanation: "`strptime` parses text into a `datetime`. The format matches the text, so no error occurs."
- question: "Why is ISO format (`2026-05-03`) a good way to store dates as text?"
  options: ["It is not ambiguous and sorts in date order", "It is shorter than every other format", "It includes the time zone", "Python can't read any other format"]
  answer: 0
  explanation: "Year first, then month, then day gives a text that is clear and whose alphabetical order is the same as the date order."
- question: "What is the problem with `datetime(2026, 5, 1, 10, 30) < datetime(2026, 5, 1, 9, 0, tzinfo=ZoneInfo(\"UTC\"))`?"
  options: ["The result is always `True`", "It compares only the hours", "It raises `TypeError`, because one is naive and the other aware", "It converts both to UTC and works"]
  answer: 2
  explanation: "Python refuses to compare a datetime without a time zone with one that has it, because the result would be a guess."
- question: "Which tool measures how long a piece of code takes?"
  options: ["`time.sleep()`", "`datetime.now()` printed once", "The difference of two `time.perf_counter()` readings", "`timedelta(seconds=1)`"]
  answer: 2
  explanation: "`perf_counter()` is a precise clock, and the difference between the readings before and after the code is the time it took."
```
