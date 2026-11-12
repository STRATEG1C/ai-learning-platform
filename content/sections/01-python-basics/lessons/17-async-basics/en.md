---
title: async / await basics
summary: Run many waiting tasks at the same time with asyncio, async def, await and gather.
---

## 🎯 Goal

Many programs spend most of their time **waiting**: for a web server to answer, a database to respond, a file to download. While one task waits, the computer could do other work. Asynchronous code lets you do exactly that. You will need this idea for the web part of the course, because the FastAPI framework uses it.

After this lesson you will be able to:

- explain why async code helps with waiting (I/O);
- write and run `async def` functions with `await` and `asyncio.run`;
- run several tasks at the same time with `asyncio.gather`;
- avoid blocking calls such as `time.sleep` in async code.

## 📖 Explanation

### The problem: waiting

Imagine you check three websites, and each takes 1 second to answer. If you do it one after another, the total is 3 seconds. Nearly all of that time your program does nothing, it only waits.

Waiting for input or output (reading a file, a network request, a database query) is called **I/O** (input/output). With **async** code, while the program waits for one task, it can start or continue other tasks. The total time becomes about 1 second, not 3.

To keep this lesson simple, we simulate I/O with `asyncio.sleep()`, which also "waits" without using the processor.

### async def and await

A function defined with `async def` is a **coroutine function**. Calling it does not run the body right away. It returns a coroutine object, which describes the work to do. The keyword `await` runs it, and pauses the current function until the result is ready:

```python
import asyncio

async def greet(name):
    await asyncio.sleep(1)
    return f"Hello, {name}!"

async def main():
    message = await greet("Ada")
    print(message)

asyncio.run(main())
```

Output:

```text
Hello, Ada!
```

Three rules to remember:

- you can use `await` only inside an `async def` function;
- `asyncio.run(main())` is the entry point. It starts the **event loop**, the machinery that switches between tasks, runs your `main()` and stops when it finishes;
- `await` is the place where the function says "I am waiting, other tasks may run now".

### Doing things one after another

If you simply `await` three calls in a row, they still run **one after another**:

```python
import asyncio
import time

async def fetch(city):
    await asyncio.sleep(1)
    return f"Weather in {city}: sunny"

async def main():
    start = time.perf_counter()
    for city in ["Lisbon", "Porto", "Faro"]:
        print(await fetch(city))
    print(f"Took {time.perf_counter() - start:.1f} s")

asyncio.run(main())
```

Output:

```text
Weather in Lisbon: sunny
Weather in Porto: sunny
Weather in Faro: sunny
Took 3.0 s
```

Async by itself is not faster. You get the speed-up only when tasks wait **at the same time**.

### Running tasks together with gather

`asyncio.gather()` takes several coroutines, runs them concurrently and returns their results in a list, in the same order you passed them:

```python
import asyncio
import time

async def fetch(city):
    await asyncio.sleep(1)
    return f"Weather in {city}: sunny"

async def main():
    start = time.perf_counter()
    results = await asyncio.gather(
        fetch("Lisbon"),
        fetch("Porto"),
        fetch("Faro"),
    )
    for line in results:
        print(line)
    print(f"Took {time.perf_counter() - start:.1f} s")

asyncio.run(main())
```

Output:

```text
Weather in Lisbon: sunny
Weather in Porto: sunny
Weather in Faro: sunny
Took 1.0 s
```

All three tasks started together and waited together, so the whole thing took 1 second instead of 3. This is **concurrency**: several tasks making progress during the same period of time.

You can pass a list of coroutines with a star: `await asyncio.gather(*tasks)`.

### What not to do: blocking calls

Async code only works well if every task **hands control back** when it waits. A normal blocking call, such as `time.sleep(1)`, freezes the whole program, and all other tasks too:

```python
import asyncio
import time

async def slow(name):
    time.sleep(1)  # WRONG: blocks everything
    return name

async def main():
    start = time.perf_counter()
    await asyncio.gather(slow("a"), slow("b"), slow("c"))
    print(f"Took {time.perf_counter() - start:.1f} s")

asyncio.run(main())
```

Output:

```text
Took 3.0 s
```

Although we used `gather`, there is no speed-up, because `time.sleep` doesn't give control back. Replace it with `await asyncio.sleep(1)`.

:::warning
The same goes for any blocking operation inside an `async def`: a slow calculation, `requests.get(...)`, or a blocking database call. Use an async version of the library (you will meet some in the web section), or keep the blocking work out of async code.
:::

### When to use async

Use async when your program **waits a lot** and has **many things to do at once**, like a web server handling many requests. For simple scripts, normal code is easier to write and read. Don't use async only because it sounds modern. And remember that async doesn't speed up heavy calculations: tasks that keep the processor busy don't wait, so there is nothing to overlap.

## 🛠 Try it

1. Write `async def hello()` that waits 0.5 seconds with `asyncio.sleep` and returns `"hello"`. Run it with `asyncio.run` and print the result. Expected output: `hello`.
2. Write `async def double(n)` that waits 1 second and returns `n * 2`. Use `asyncio.gather` to run `double(1)`, `double(2)` and `double(3)`, and print the list of results. Expected output: `[2, 4, 6]`, and the whole run takes about 1 second.
3. Measure the time of step 2 with `time.perf_counter()` and print it rounded to 1 decimal. Expected output: `1.0`.
4. Change step 2 so that it awaits the three calls one by one in a loop. What is the total time now? Expected: about `3.0`.

:::solution
```python
import asyncio
import time

# 1.
async def hello():
    await asyncio.sleep(0.5)
    return "hello"

print(asyncio.run(hello()))  # hello

# 2 and 3.
async def double(n):
    await asyncio.sleep(1)
    return n * 2

async def together():
    start = time.perf_counter()
    results = await asyncio.gather(double(1), double(2), double(3))
    print(results)  # [2, 4, 6]
    print(round(time.perf_counter() - start, 1))  # 1.0

asyncio.run(together())

# 4.
async def one_by_one():
    start = time.perf_counter()
    results = []
    for n in [1, 2, 3]:
        results.append(await double(n))
    print(results)  # [2, 4, 6]
    print(round(time.perf_counter() - start, 1))  # 3.0

asyncio.run(one_by_one())
```
:::

## ⚠️ Common mistakes

- **Forgetting `await`.** `result = fetch("Lisbon")` gives a coroutine object, not the result. Python warns `RuntimeWarning: coroutine 'fetch' was never awaited`. Write `await fetch("Lisbon")`.
- **Calling an async function like a normal one at the top level.** `main()` alone does nothing. Start with `asyncio.run(main())`.
- **Using `await` outside of `async def`.** You'll see an error like this:

  ```text
  SyntaxError: 'await' outside function
  ```

  Put the code in an `async def` function.
- **Using `time.sleep` inside async code.** It blocks all the other tasks. Use `await asyncio.sleep(...)`.
- **Awaiting in a loop and expecting a speed-up.** Awaiting one call after another is sequential. Use `asyncio.gather` to overlap them.

## ❓ Quiz

```quiz
- question: What does `await` do inside an `async def` function?
  options: ["Pauses this function until the result is ready, and lets other tasks run", "Starts a new thread", "Makes the function run faster"]
  answer: 0
  explanation: "`await` marks the place where the function waits. While it waits, the event loop can run other tasks."
- question: Three tasks each wait 2 seconds. About how long does `await asyncio.gather(a(), b(), c())` take?
  options: ["6 seconds", "2 seconds", "0 seconds"]
  answer: 1
  explanation: "The tasks wait at the same time, so the total time is about the time of the longest one."
- question: "What is the problem with `time.sleep(1)` inside an `async def` function?"
  options: ["It raises a `TypeError`", "It is not available in Python 3.13", "It blocks the whole program, so other tasks can't run"]
  answer: 2
  explanation: "`time.sleep` doesn't give control back to the event loop. Use `await asyncio.sleep(1)`."
- question: "What does `result = fetch(\"Lisbon\")` give you, if `fetch` is an `async def` function?"
  options: ["The result of the function", "A coroutine object that has not run yet", "`None`"]
  answer: 1
  explanation: "Calling a coroutine function only creates a coroutine object. You must `await` it, or pass it to `asyncio.run` or `gather`."
- question: Which kind of program benefits most from async?
  options: ["One that does heavy calculations", "One that prints a long text", "One that handles many tasks that wait for I/O"]
  answer: 2
  explanation: "Async helps when tasks spend their time waiting, for example for network or database answers."
```

## 🧾 Recap

- Async code helps when a program **waits for I/O**, because other tasks can run during the wait.
- `async def` defines a coroutine function. `await` pauses it until a result is ready, and works only inside `async def`.
- `asyncio.run(main())` starts the event loop and runs your top-level coroutine.
- `await asyncio.gather(a(), b(), c())` runs tasks concurrently, and returns the results in order.
- Don't call blocking functions such as `time.sleep` in async code. Use `await asyncio.sleep`.
