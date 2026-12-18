---
title: Concurrency intro
summary: Make programs that wait or compute faster with threads, processes and asyncio, and learn which tool fits which kind of work.
---

## 🎯 Goal

Some programs spend most of their time waiting: for a web server, a file or a database. Others spend it calculating. Python has different tools for each kind, and the wrong tool gives you no speed-up at all.

In this lesson you will learn:

- tell I/O-bound work from CPU-bound work
- run waiting tasks together with threads and `ThreadPoolExecutor`
- run heavy calculations on several CPU cores with `ProcessPoolExecutor`
- write basic `async` code with `await`, `asyncio.run()` and `asyncio.gather()`
- protect shared data with a `threading.Lock`

## 📖 Explanation

### Concurrency, parallelism and two kinds of work

**Concurrency** means several tasks are in progress during the same period: while one task waits, another one runs. **Parallelism** means several tasks really run at the same moment, on different CPU cores. Concurrency is about organizing the waiting. Parallelism needs more than one core.

What slows a program down decides which tool helps:

- **I/O-bound** work waits for something outside the program: a network answer, a disk, a database. The CPU is mostly idle. Fetching ten web pages is I/O-bound.
- **CPU-bound** work keeps the CPU busy with calculations: resizing images, counting primes, compressing data.

For I/O-bound work you don't need more cores, only a way to **wait for many things at once**. For CPU-bound work you need more cores doing the calculations. Python offers threads and `asyncio` for the first kind, and processes for the second.

### The slow way: one task after another

Here is the starting point. `fetch_page` simulates a slow server with `time.sleep()`, and we time the loop with `perf_counter()` (lesson 1.23):

```python
import time


def fetch_page(city: str) -> str:
    time.sleep(1)  # pretend we wait for a server
    return f"page about {city}"


cities = ["Lisbon", "Porto", "Faro", "Rome"]

start = time.perf_counter()
pages = [fetch_page(city) for city in cities]
elapsed = time.perf_counter() - start

print(pages)
print(f"took {elapsed:.1f} s")
```

Output (the time is an example):

```text
['page about Lisbon', 'page about Porto', 'page about Faro', 'page about Rome']
took 4.0 s
```

Four pages, one second each, four seconds in total. Every task waits for the previous one, although the program does nothing while it waits. All timings in this lesson come from Python 3.14 on one laptop. Yours will differ, but the pattern will be the same.

### Threads with ThreadPoolExecutor

A **thread** is a separate line of execution inside your program. Many threads can wait at the same time. The `concurrent.futures` module gives you a **pool**: a group of worker threads that take tasks from you, so you don't manage threads yourself.

```python
import time
from concurrent.futures import ThreadPoolExecutor


def fetch_page(city: str) -> str:
    time.sleep(1)  # pretend we wait for a server
    return f"page about {city}"


cities = ["Lisbon", "Porto", "Faro", "Rome"]

start = time.perf_counter()
with ThreadPoolExecutor(max_workers=4) as executor:
    pages = list(executor.map(fetch_page, cities))
elapsed = time.perf_counter() - start

print(pages)
print(f"took {elapsed:.1f} s")
```

Output (the time is an example):

```text
['page about Lisbon', 'page about Porto', 'page about Faro', 'page about Rome']
took 1.0 s
```

`executor.map(function, items)` works like the built-in `map()` (lesson 1.17), but the calls run in the pool's threads. The results come back **in the order of the input**, even if the tasks finish in a different order. The `with` block (lesson 2.09) waits for all tasks and then shuts the pool down. Four seconds became one.

When you need more control, use `submit()`. It starts one call and returns a **future**: an object that stands for a result that may not be ready yet. `future.result()` waits for the result, or raises the exception the function raised:

```python
import time
from concurrent.futures import ThreadPoolExecutor


def fetch_page(city: str, delay: float) -> str:
    time.sleep(delay)  # pretend we wait for a server
    if city == "Atlantis":
        raise ValueError("no such city")
    return f"page about {city}"


with ThreadPoolExecutor(max_workers=3) as executor:
    lisbon = executor.submit(fetch_page, "Lisbon", 0.3)
    porto = executor.submit(fetch_page, "Porto", 0.1)
    atlantis = executor.submit(fetch_page, "Atlantis", 0.1)

    print(lisbon.result())  # waits until the result is ready
    print(porto.result())
    try:
        atlantis.result()
    except ValueError as error:
        print("failed:", error)
```

Output:

```text
page about Lisbon
page about Porto
failed: no such city
```

`submit(function, *arguments)` passes the arguments after the function. Use `map` for "the same function on many items" and `submit` for different calls or when you want to handle errors one by one (lesson 1.19).

### The GIL: why threads don't speed up calculations

Threads fit I/O-bound work, but what about CPU-bound work? In the standard build of Python, the **GIL** (global interpreter lock) lets only **one thread run Python code at a time**. A waiting thread releases the lock, so other threads can work. A thread that calculates keeps it, so threads take turns instead of running in parallel.

That's why threads speed up waiting but not calculations. Python also has **free-threaded builds** without the GIL (experimental in 3.13, officially supported from 3.14). They are separate builds and not the default, so this course assumes the normal one.

### Processes with ProcessPoolExecutor

A **process** is a whole separate Python program with its own memory and its own GIL. Processes can run on different CPU cores at the same time. `ProcessPoolExecutor` has the same `map` and `submit` as the thread pool:

```python
import time
from concurrent.futures import ProcessPoolExecutor


def is_prime(number: int) -> bool:
    return all(number % divisor for divisor in range(2, int(number**0.5) + 1))


def count_primes(limit: int) -> int:
    """Count the prime numbers below limit, the slow way."""
    return sum(1 for number in range(2, limit) if is_prime(number))


if __name__ == "__main__":
    limits = [300_000, 300_000, 300_000, 300_000]
    start = time.perf_counter()
    with ProcessPoolExecutor() as executor:
        results = list(executor.map(count_primes, limits))
    print(results)
    print(f"took {time.perf_counter() - start:.1f} s")
```

Output (the time is an example):

```text
[25997, 25997, 25997, 25997]
took 0.6 s
```

On the same computer, the plain loop took 1.8 s, and the same code with `ThreadPoolExecutor` also took 1.8 s, because of the GIL. With processes it took 0.6 s. `ProcessPoolExecutor()` starts one worker per CPU core by default.

The `if __name__ == "__main__":` guard (lesson 1.20) is **required** here. To start a worker, Python may import your file again in the new process. Without the guard, every worker would run the pool code again and try to start more workers. Python stops this with a `RuntimeError` that says "An attempt has been made to start a new process before the current process has finished its bootstrapping phase".

:::note
Processes cost more than threads: starting them takes time, and data sent to a worker is copied (pickled). Arguments and results must be picklable, and the function must be defined at the top level of a module. For small tasks, the cost can be bigger than the gain.
:::

### asyncio: one thread, many waiting tasks

`asyncio` runs many tasks in **one thread**. The tasks agree to take turns: a task runs until it reaches a point where it has to wait, and then it gives control back so another task can run. It is lighter than threads and is the style used by modern web frameworks. Lesson 4.02 goes deeper; here are the basics.

```python
import asyncio
import time


async def fetch_page(city: str) -> str:
    await asyncio.sleep(1)  # pretend we wait for a server
    return f"page about {city}"


async def main() -> None:
    cities = ["Lisbon", "Porto", "Faro", "Rome"]
    start = time.perf_counter()
    pages = await asyncio.gather(*(fetch_page(city) for city in cities))
    elapsed = time.perf_counter() - start
    print(pages)
    print(f"took {elapsed:.1f} s")


asyncio.run(main())
```

Output (the time is an example):

```text
['page about Lisbon', 'page about Porto', 'page about Faro', 'page about Rome']
took 1.0 s
```

New words:

- `async def` defines a **coroutine function**. Calling it doesn't run the body. It returns a **coroutine** object, a task that is ready to start.
- `await` runs a coroutine, or waits for a result, and lets other tasks run in the meantime. It works only inside an `async def`.
- `asyncio.run(main())` starts the **event loop**, the manager that switches between tasks, runs `main()` and stops when it finishes. You call it once, at the top level.
- `asyncio.gather(...)` runs several coroutines together and returns their results as a list **in the order you gave them** (the `*` unpacks the generator into separate arguments).
- `asyncio.sleep(1)` is the waiting that other tasks can use. A coroutine that waits with it hands control back to the event loop.

Lesson 2.07 explained that a function with `yield` is a generator. `async def` is a similar idea: Python can pause the function and continue later.

:::warning
Never use `time.sleep()` inside `async def`. It blocks the **whole** event loop: no other task can run during the pause. Replace the `await asyncio.sleep(1)` above with `time.sleep(1)` and the program takes 4.0 s again, as if there were no `asyncio`. Use `await asyncio.sleep()`, or an async library for real I/O.
:::

Besides `gather`, there is `asyncio.TaskGroup` for managing groups of tasks. We leave it, and `async with` and `async for`, to lesson 4.02.

### A race condition and threading.Lock

Threads share the same variables. That is convenient, but dangerous when two threads change the same value. A **race condition** is a bug whose result depends on the timing of the threads. This counter should reach 4000, because four tasks add 1000 trips each:

```python
import time
from concurrent.futures import ThreadPoolExecutor

counter = 0


def add_trips(times: int) -> None:
    global counter
    for _ in range(times):
        current = counter
        time.sleep(0)  # lets another thread run between read and write
        counter = current + 1


with ThreadPoolExecutor(max_workers=4) as executor:
    for _ in range(4):
        executor.submit(add_trips, 1000)

print(counter)
```

Output (the number is an example, and changes from run to run):

```text
1016
```

`counter = counter + 1` is really three steps: read, add, write. If a thread reads the value and another thread writes a new one before the first writes, the first thread writes an old result, and an update is lost. The `time.sleep(0)` makes the switch likely, so you can see the bug. Without it, the bug is rarer, but it is still there.

The fix is a **lock**. Only one thread at a time can hold it, so the code under the lock runs without interruption:

```python
import threading
import time
from concurrent.futures import ThreadPoolExecutor

counter = 0
lock = threading.Lock()


def add_trips(times: int) -> None:
    global counter
    for _ in range(times):
        with lock:  # only one thread at a time in this block
            current = counter
            time.sleep(0)
            counter = current + 1


with ThreadPoolExecutor(max_workers=4) as executor:
    for _ in range(4):
        executor.submit(add_trips, 1000)

print(counter)  # 4000
```

`with lock:` takes the lock, runs the block and always releases it, like the context managers of lesson 2.09. The result is now always `4000`. The best fix is often to share less: if each task returns its own result, as with `map`, you have nothing to lock.

### Choosing the right tool

You have now seen the same job, four slow downloads, done with a loop (4.0 s), with threads (1.0 s) and with `asyncio` (1.0 s). All three give the same pages, so the work decides the tool:

| Your work | Tool |
|---|---|
| I/O-bound, using normal (blocking) libraries | threads |
| I/O-bound, thousands of tasks, or an async library or framework | `asyncio` |
| CPU-bound | processes |
| One task after another is fast enough | a plain loop |

Start with a plain loop. Add concurrency only when you have measured that waiting or calculating is the problem, because concurrent code is harder to read and to debug.

## 🛠 Try it

1. Write `check_hotel(name: str) -> str` that waits `0.5` s with `time.sleep()` and returns `f"{name}: ok"`. Use `ThreadPoolExecutor.map` on `["Sol", "Mar", "Rio"]`, and print the list of results. Then print whether the whole run took less than 1 second (`perf_counter()`). Expected output: `['Sol: ok', 'Mar: ok', 'Rio: ok']` and `True`
2. Write `price_for(city: str) -> float` that returns `80.0` for `"Faro"` and raises `ValueError` for any other city. With `submit()`, start it for `"Faro"` and `"Atlantis"`. Print the first result. For the second, catch the error and print `failed`. Expected output: `80.0` and `failed`
3. Write the async version of exercise 1: `async def check_hotel(name: str)` with `await asyncio.sleep(0.5)`. Run the three hotels with `asyncio.gather()` inside `asyncio.run()`, and print the list and whether it took less than 1 second. Expected output: `['Sol: ok', 'Mar: ok', 'Rio: ok']` and `True`
4. Use `ProcessPoolExecutor` to map a function `cube(n: int) -> int` over `[1, 2, 3, 4]` and print the list. Don't forget the guard. Expected output: `[1, 8, 27, 64]`
5. Four tasks each add `1` to a shared `total` 500 times, with `total += 1`. Protect the update with a `threading.Lock`, and print `total` at the end. Expected output: `2000`

:::solution
```python
import asyncio
import threading
import time
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor


HOTELS = ["Sol", "Mar", "Rio"]


def check_hotel(name: str) -> str:
    time.sleep(0.5)
    return f"{name}: ok"


def price_for(city: str) -> float:
    if city != "Faro":
        raise ValueError(f"no price for {city}")
    return 80.0


async def check_hotel_async(name: str) -> str:
    await asyncio.sleep(0.5)
    return f"{name}: ok"


async def check_all() -> list[str]:
    return list(await asyncio.gather(*(check_hotel_async(n) for n in HOTELS)))


def cube(n: int) -> int:
    return n**3


total = 0
lock = threading.Lock()


def add_trips() -> None:
    global total
    for _ in range(500):
        with lock:
            total += 1


if __name__ == "__main__":
    # 1.
    start = time.perf_counter()
    with ThreadPoolExecutor() as executor:
        print(list(executor.map(check_hotel, HOTELS)))
    print(time.perf_counter() - start < 1.0)

    # 2.
    with ThreadPoolExecutor() as executor:
        faro = executor.submit(price_for, "Faro")
        atlantis = executor.submit(price_for, "Atlantis")
        print(faro.result())
        try:
            atlantis.result()
        except ValueError:
            print("failed")

    # 3.
    start = time.perf_counter()
    print(asyncio.run(check_all()))
    print(time.perf_counter() - start < 1.0)

    # 4.
    with ProcessPoolExecutor() as process_pool:
        print(list(process_pool.map(cube, [1, 2, 3, 4])))

    # 5.
    with ThreadPoolExecutor(max_workers=4) as executor:
        for _ in range(4):
            executor.submit(add_trips)
    print(total)
```
:::

## 🧾 Recap

- Concurrency organizes waiting; parallelism runs on several cores. **I/O-bound** work waits, **CPU-bound** work calculates.
- `ThreadPoolExecutor` with `map` or `submit` runs waiting tasks together; `future.result()` returns the value or raises the error.
- The GIL lets one thread run Python code at a time, so threads don't speed up calculations. `ProcessPoolExecutor` does, and needs the `if __name__ == "__main__":` guard.
- `async def` makes a coroutine, `await` waits for it, `asyncio.run()` starts the event loop and `asyncio.gather()` returns results in order.
- `time.sleep()` blocks the event loop; use `await asyncio.sleep()` in async code.
- Shared data changed by several threads needs a `threading.Lock`. Choose threads or `asyncio` for I/O, processes for CPU, and a plain loop when it is fast enough.

## ⚠️ Common mistakes

**Calling a coroutine function without `await`.**

```python
import asyncio


async def fetch_page(city: str) -> str:
    await asyncio.sleep(0.1)
    return f"page about {city}"


async def main() -> None:
    page = fetch_page("Lisbon")  # forgot await
    print(page)


asyncio.run(main())
```

You'll see a warning like this, and `print` shows a coroutine object instead of the text:

```text
RuntimeWarning: coroutine 'fetch_page' was never awaited
```

Write `page = await fetch_page("Lisbon")`. The call alone only creates the coroutine; `await` runs it.

**Using threads to speed up a calculation.** A `ThreadPoolExecutor` running `count_primes` took 1.8 s, the same as a plain loop, because of the GIL. No error appears, there is just no gain. Use a `ProcessPoolExecutor` for CPU-bound work.

**Leaving out the main guard with processes.** If the `ProcessPoolExecutor` code is not under `if __name__ == "__main__":`, Python stops with a `RuntimeError` about the "bootstrapping phase" (see the explanation above). Put the code that creates the pool under the guard.

**Changing shared data from several threads without a lock.** The counter shows `1016` instead of `4000`, and the number is different each time. Wrap the read-and-write in `with lock:`, or give each task its own result.

## ❓ Quiz

```quiz
- question: "Downloading 20 web pages takes most of its time waiting for servers. What kind of work is this?"
  options: ["CPU-bound", "I/O-bound", "Memory-bound"]
  answer: 1
  explanation: "The program waits for something outside itself (the network), so it is I/O-bound. Threads or asyncio let the waits overlap."
- question: "Why does `ThreadPoolExecutor` not speed up counting primes in standard Python?"
  options: ["The GIL lets only one thread run Python code at a time", "Threads can't return values", "Thread pools only work with sleep", "Counting primes needs a lock"]
  answer: 0
  explanation: "Calculating threads keep the GIL, so they take turns. Processes have their own GIL and can use several cores."
- question: "What is the result of `asyncio.gather(a(), b(), c())` when the tasks finish in the order c, a, b?"
  options: ["Results in the order c, a, b", "Results in the order a, b, c", "Only the first finished result"]
  answer: 1
  explanation: "`gather` keeps the order of the arguments, whatever the finishing order."
- question: "Inside an `async def`, what does `time.sleep(1)` do?"
  options: ["Lets other tasks run for a second", "Raises a `TypeError`", "Blocks the whole event loop for a second", "Does nothing"]
  answer: 2
  explanation: "`time.sleep()` is blocking, so no other task can run. Use `await asyncio.sleep(1)` instead."
- question: "Four threads do `counter += 1` on a shared variable and the total is too small. What is the fix?"
  options: ["Use more threads", "Use `time.sleep()` after each update", "Use a `ProcessPoolExecutor`", "Protect the update with `with lock:`"]
  answer: 3
  explanation: "The update is read, add, write. A `threading.Lock` makes the three steps happen without another thread in between."
```
