---
title: Goroutines
summary: "Run functions at the same time with the go statement, wait for them with sync.WaitGroup, and collect their results safely."
---

## 🎯 Goal

Real programs often wait: for the network, for a disk, for a user. While one task waits, another one could work. Go makes this easy with **goroutines**: functions that run at the same time as the rest of your program.

In this lesson you will learn:

- explain the difference between concurrency and parallelism
- start a goroutine with the `go` statement
- wait for goroutines with `sync.WaitGroup`
- collect results from goroutines without breaking anything
- describe how Go runs many goroutines on a few threads

## 📖 Explanation

As before, every example is a complete program: put it in `main.go` and run `go run .`.

### Concurrency and parallelism

Think of a kitchen. One cook makes soup and pasta. While the soup boils, the cook chops vegetables for the pasta, then goes back to stir the soup. Both dishes are "in progress" at the same time, but only one thing happens at any moment. That's **concurrency**: dealing with many tasks by switching between them.

Now put three cooks in the kitchen. Each one works on a different dish at the same moment. That's **parallelism**: really doing several things at once.

| | Concurrency | Parallelism |
|---|---|---|
| Kitchen | One cook switches between dishes | Several cooks work at once |
| Computer | Tasks take turns, even on one CPU core | Tasks run at the same moment on several cores |
| Main benefit | No time is wasted while a task waits | Heavy work finishes sooner |

Go gives you concurrency with goroutines. If your computer has several cores, Go also runs them in parallel. You write the same code in both cases.

### Starting a goroutine

A **goroutine** is a function running on its own, next to the rest of the program. In [Panic and recover](panic-and-recover) you saw that `main` itself runs in goroutine 1. To start a new one, write `go` before a function call:

```go
package main

import "fmt"

func greet(name string) {
	fmt.Println("hello,", name)
}

func main() {
	go greet("Ana")
	fmt.Println("main: done")
}
```

Most of the time, this prints only `main: done`. Where is `hello, Ana`? The `go` statement starts `greet` and returns at once; it doesn't wait. `main` prints its line and returns. **When `main` returns, the program ends, and all other goroutines stop with it**, finished or not. On some runs `greet` might print, and that's exactly the problem: you can't rely on it.

The life of a goroutine is short and simple. It **starts** with `go`, **runs** its function, and **ends** when the function returns. There's no way to stop a goroutine from outside. If you need that, the goroutine must check for a "please stop" signal itself; you'll learn how in [Managing concurrency](concurrency-management).

### Waiting for goroutines

A first idea is to make `main` sleep for a while. `time.Sleep` pauses the current goroutine; `time.Millisecond` is one thousandth of a second. This example also starts an **anonymous function** ([Functions as values](function-values)); don't forget the `()` at the end, which calls it:

```go
package main

import (
	"fmt"
	"time"
)

func main() {
	go func() {
		fmt.Println("hello from a goroutine")
	}()
	time.Sleep(100 * time.Millisecond)
	fmt.Println("main: done")
}
```

It prints `hello from a goroutine`, then `main: done`. It works here, but it's fragile. How long should you sleep? If the work takes longer than you guessed, it's cut off. If it takes less, the program waits for nothing. Never use `time.Sleep` to wait for goroutines.

The right tool is `sync.WaitGroup` from the `sync` package. Think of it as **a counter of running goroutines**:

```go
package main

import (
	"fmt"
	"sync"
)

func main() {
	var wg sync.WaitGroup
	wg.Go(func() {
		fmt.Println("hello from a goroutine")
	})
	wg.Wait()
	fmt.Println("main: done")
}
```

This time the output is the same on every run: `hello from a goroutine`, then `main: done`.

- `var wg sync.WaitGroup` creates the counter. Its zero value is ready to use.
- `wg.Go(f)` adds 1 to the counter and runs `f` in a new goroutine. When `f` returns, the counter goes down by 1.
- `wg.Wait()` blocks until the counter is 0, that is, until every goroutine started with `wg.Go` has finished. `main` waits exactly as long as needed.

:::note
`wg.Go` was added in Go 1.25. In older code you'll see the same thing done by hand: `wg.Add(1)` before `go`, and `defer wg.Done()` at the start of the goroutine. Both styles do the same job.
:::

### Getting results back

A goroutine can't return a value to the caller: `go` throws the results away. Until you learn channels in [Channels](channels), here is a safe way: make a slice with one element per task, and let **each goroutine write only to its own element**:

```go
package main

import (
	"fmt"
	"sync"
)

func main() {
	words := []string{"go", "channel", "goroutine", "mutex"}
	lengths := make([]int, len(words))

	var wg sync.WaitGroup
	for i, w := range words {
		wg.Go(func() {
			lengths[i] = len(w)
		})
	}
	wg.Wait()

	fmt.Println(lengths) // [2 7 9 5]
}
```

Each goroutine is a closure that uses its own `i` and `w`: since Go 1.22, every loop iteration has new variables. Two rules make this safe:

- No two goroutines touch the same element. Goroutine 0 writes `lengths[0]`, goroutine 1 writes `lengths[1]`, and so on.
- `main` reads the slice only **after** `wg.Wait()`, when all writers are done.

The slice was created with `make` before the loop, so its length never changes. Don't `append` from goroutines: you'll see why in Common mistakes.

```check
question: "Several goroutines run `counts[i] = ...`, each with a different `i`, and `main` prints `counts` after `wg.Wait()`. Is this safe?"
options: ["Yes: each goroutine writes its own element, and `main` reads after all are done", "No: goroutines can never write to a shared slice", "Only if the slice has fewer than 100 elements", "Only with `time.Sleep` before printing"]
answer: 0
explanation: "Writing different elements of a slice from different goroutines is safe. Reading after `Wait` guarantees all the writes are finished."
```

### Cheap goroutines and the scheduler

Goroutines are cheap. Each one starts with a small stack of a few kilobytes that grows when needed ([Memory management](memory)). Starting 10 000 of them is no problem:

```go
package main

import (
	"fmt"
	"sync"
)

func main() {
	squares := make([]int, 10_000)

	var wg sync.WaitGroup
	for i := range squares {
		wg.Go(func() {
			squares[i] = i * i
		})
	}
	wg.Wait()

	sum := 0
	for _, s := range squares {
		sum += s
	}
	fmt.Println("goroutines:", len(squares))
	fmt.Println("sum:", sum)
}
```

Output:

```text
goroutines: 10000
sum: 333283335000
```

Your computer doesn't have 10 000 CPU cores. The Go **scheduler** is part of every Go program. It runs many goroutines on a few operating system threads. When a goroutine waits (sleeps, reads a file, waits for the network), the scheduler puts another one on that thread.

The `runtime` package tells you how many cores Go uses. `fmt.Println(runtime.NumCPU())` prints the number of CPU cores on the machine, for example `8`. `runtime.GOMAXPROCS(0)` returns how many goroutines Go runs at the same moment; by default it's the same number.

The scheduler decides which goroutine runs when, so **the order is not guaranteed**:

```go
package main

import (
	"fmt"
	"sync"
)

func main() {
	var wg sync.WaitGroup
	for i := range 3 {
		wg.Go(func() {
			fmt.Println("worker", i)
		})
	}
	wg.Wait()
}
```

One possible output:

```text
worker 2
worker 0
worker 1
```

Run it a few times: the order can change. Each worker prints exactly once, but in any order. If the order matters, store the results by index, as you saw above, and print them after `Wait`.

:::warning
Never write code that depends on which goroutine runs first. It may work a hundred times on your laptop and fail on a server with more cores.
:::

### Putting it together

A program "downloads" four pages at once. `fetchSize` pretends to wait for the network for 100 ms. `time.Now()` returns the current time, and `time.Since(start)` the time passed since `start`:

```go
package main

import (
	"fmt"
	"sync"
	"time"
)

func fetchSize(url string) int {
	time.Sleep(100 * time.Millisecond) // pretend to wait for the network
	return len(url) * 100
}

func main() {
	urls := []string{"go.dev", "pkg.go.dev", "example.com", "golang.org"}
	sizes := make([]int, len(urls))

	start := time.Now()
	var wg sync.WaitGroup
	for i, url := range urls {
		wg.Go(func() {
			sizes[i] = fetchSize(url)
		})
	}
	wg.Wait()
	elapsed := time.Since(start)

	for i, url := range urls {
		fmt.Printf("%-12s %5d bytes\n", url, sizes[i])
	}
	fmt.Println("faster than one by one:", elapsed < 200*time.Millisecond)
}
```

Output:

```text
go.dev         600 bytes
pkg.go.dev    1000 bytes
example.com   1100 bytes
golang.org    1000 bytes
faster than one by one: true
```

- Four goroutines wait for the "network" at the same time, so the whole job takes about 100 ms instead of 400 ms.
- Each goroutine writes only `sizes[i]`, so the results never mix.
- `wg.Wait()` makes sure all sizes are ready before `main` reads them.
- The pages print in the order of `urls`, not in the order the goroutines finished, so the output is the same on every run.

## 🛠 Try it

1. Compute the squares of `1` to `5` in five goroutines, each writing its own element of a slice. Print the slice after waiting. Expected output: `[1 4 9 16 25]`.
2. Start 1000 goroutines. Each sets its own element of a `[]bool` to `true`. After waiting, count the `true` values and print them. Expected output: `done: 1000`.
3. Start three goroutines that each sleep 100 ms. Measure the time with `time.Now()` and `time.Since`, and print whether it was less than 200 ms. Expected output: `fast: true`.

:::solution
```go
package main

import (
	"fmt"
	"sync"
	"time"
)

func main() {
	// 1.
	var wg sync.WaitGroup
	squares := make([]int, 5)
	for i := range squares {
		wg.Go(func() {
			squares[i] = (i + 1) * (i + 1)
		})
	}
	wg.Wait()
	fmt.Println(squares)

	// 2.
	flags := make([]bool, 1000)
	for i := range flags {
		wg.Go(func() {
			flags[i] = true
		})
	}
	wg.Wait()
	count := 0
	for _, f := range flags {
		if f {
			count++
		}
	}
	fmt.Println("done:", count)

	// 3.
	start := time.Now()
	for range 3 {
		wg.Go(func() {
			time.Sleep(100 * time.Millisecond)
		})
	}
	wg.Wait()
	fmt.Println("fast:", time.Since(start) < 200*time.Millisecond)
}
```

Output:

```text
[1 4 9 16 25]
done: 1000
fast: true
```
:::

## 🧾 Recap

- Concurrency is dealing with many tasks by switching between them; parallelism is running them at the same moment on several cores.
- `go f()` starts `f` in a new goroutine and returns at once; when `main` returns, all goroutines stop.
- A goroutine ends when its function returns; it can't be stopped from outside.
- `sync.WaitGroup` is a counter of running goroutines: `wg.Go(f)` starts one, `wg.Wait()` waits for all of them.
- To collect results, let each goroutine write its own slice element and read the slice after `Wait`.
- Goroutines are cheap; the scheduler runs them on a few threads, in no guaranteed order.

## ⚠️ Common mistakes

**Not waiting for goroutines.**

```go
package main

import "fmt"

func main() {
	for i := range 3 {
		go fmt.Println("task", i)
	}
}
```

There's no error, but usually nothing is printed. `main` returns right after starting the goroutines, and the program ends before they run. Wait for them with a `sync.WaitGroup`.

**Appending to a shared slice from goroutines.**

```go
package main

import (
	"fmt"
	"sync"
)

func main() {
	var results []int
	var wg sync.WaitGroup
	for i := range 1000 {
		wg.Go(func() {
			results = append(results, i)
		})
	}
	wg.Wait()
	fmt.Println(len(results))
}
```

There's no error, but the program often prints less than `1000`, a different number on each run. Two goroutines can read the same old slice at the same moment, and one `append` overwrites the other. Create the slice with `make([]int, 1000)` and write `results[i] = i`. [Select and synchronization](select-and-sync) shows other ways to share data.

**Expecting a result from go.**

```go
package main

import "fmt"

func main() {
	s := go fmt.Sprint(42)
	fmt.Println(s)
}
```

You'll see an error like this:

```text
./main.go:6:7: syntax error: unexpected keyword go, expected expression
```

`go` is a statement, not an expression, so it has no value. Let the goroutine store its result in a variable or a slice element, and read it after `wg.Wait()`.

## ❓ Quiz

```quiz
- question: "What is the difference between concurrency and parallelism?"
  options: ["They are the same thing", "Parallelism means switching between tasks; concurrency means running them on several cores", "Concurrency needs several cores; parallelism works on one", "Concurrency means dealing with many tasks by switching; parallelism means running them at the same moment"]
  answer: 3
  explanation: "One cook switching between dishes is concurrency. Several cooks working at once is parallelism. Go gives you concurrency, and runs goroutines in parallel when there are several cores."
- question: "What happens to running goroutines when `main` returns?"
  options: ["They stop, finished or not", "They keep running until they finish", "`main` waits for them automatically", "They are moved to a new program"]
  answer: 0
  explanation: "When `main` returns, the program ends, and every other goroutine stops with it. That's why you must wait for them."
- question: "Why is `time.Sleep` a bad way to wait for goroutines?"
  options: ["It doesn't compile with goroutines", "You have to guess how long the work takes, so it's either too short or wastes time", "It stops all goroutines", "It works only on one CPU core"]
  answer: 1
  explanation: "Sleeping is a guess. If the work takes longer, it's cut off; if it takes less, the program waits for nothing. `sync.WaitGroup` waits exactly as long as needed."
- question: "What does `wg.Wait()` do?"
  options: ["Starts all goroutines", "Stops all running goroutines", "Blocks until every goroutine started with `wg.Go` has finished", "Pauses for a fixed time"]
  answer: 2
  explanation: "A `WaitGroup` is a counter of running goroutines. `Wait` blocks until the counter goes back to 0."
- question: "Three goroutines started with `wg.Go` print `0`, `1` and `2`, and `main` calls `wg.Wait()`. What is guaranteed?"
  options: ["The output is always `0 1 2`", "Each number is printed once, in any order", "Only `0` is printed", "The output is always `2 1 0`"]
  answer: 1
  explanation: "`Wait` guarantees that all three finish, but the scheduler decides the order. If order matters, store results by index and print them after `Wait`."
```
