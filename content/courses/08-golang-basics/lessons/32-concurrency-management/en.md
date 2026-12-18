---
title: Managing concurrency
summary: "Stop goroutines with context cancellation and timeouts, find data races with the race detector, and avoid deadlocks and goroutine leaks."
---

## 🎯 Goal

Starting goroutines is easy. The hard part is stopping them on time and keeping them from breaking each other. This lesson gives you the tools that real Go servers use every day.

In this lesson you will learn:

- stop goroutines with `context.WithCancel` and `context.WithTimeout`, and check why with `ctx.Err()`
- find data races with the race detector
- recognize deadlocks and goroutine leaks, and fix them
- explain which tools make one goroutine's writes visible to another

## 📖 Explanation

As before, every example is a complete program: put it in `main.go` and run `go run .`.

### Stopping goroutines with a context

In [Goroutines](goroutines) you saw that you can't kill a goroutine from outside: it has to stop by itself. So you need a way to tell it "please stop now". In Go, a **context** carries that message. It's a value of type `context.Context` from the `context` package:

```go
package main

import (
	"context"
	"fmt"
	"sync"
)

func count(ctx context.Context, out chan<- int) {
	for i := 1; ; i++ {
		select {
		case out <- i:
		case <-ctx.Done():
			fmt.Println("count: stopped")
			return
		}
	}
}

func main() {
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	out := make(chan int)
	var wg sync.WaitGroup
	wg.Go(func() { count(ctx, out) })

	fmt.Println(<-out, <-out, <-out) // 1 2 3
	cancel()
	wg.Wait()
	fmt.Println("main:", ctx.Err()) // main: context canceled
}
```

- `context.Background()` is the empty starting context. `context.WithCancel` makes a new context from it and returns a **cancel function**; calling `cancel()` cancels the context.
- `ctx.Done()` returns a channel that is closed on cancel. A receive from a closed channel never blocks ([Channels](channels)), so the `select` picks `<-ctx.Done()` and `count` returns.
- `ctx.Err()` tells you why the context ended. It is `nil` while the context is active.
- The output is `1 2 3`, then `count: stopped`, then `main: context canceled`: `wg.Wait()` waits until `count` has returned.

A context stops nothing by itself. The goroutine must check `ctx.Done()` and return. By convention, a function that can be cancelled takes the context as its **first parameter**, named `ctx`.

:::tip
Write `defer cancel()` right after you create a context, even if you call `cancel()` earlier too. Calling it twice is safe, and the `defer` frees the context's resources on every path out of the function.
:::

### Timeouts with context.WithTimeout

Often you want to say "give up after 50 milliseconds". `context.WithTimeout` creates a context that cancels itself when the time is over. You still get a cancel function, and `defer cancel()` is still the rule:

```go
ctx, cancel := context.WithTimeout(context.Background(), 50*time.Millisecond)
defer cancel()
```

`ctx.Err()` returns `context.Canceled` after `cancel()`, and `context.DeadlineExceeded` when the time is over. They are sentinel errors ([Error handling](error-handling)): if you wrap them with `%w`, check them with `errors.Is`, not `==`.

A context made from `ctx`, like `context.WithTimeout(ctx, ...)`, is also cancelled when `ctx` is, so one `cancel()` in `main` can stop all the work below it. You'll see a full timeout program in "Putting it together".

```check
question: "You create `ctx, cancel := context.WithTimeout(context.Background(), time.Second)` and call `ctx.Err()` at once. What does it return?"
options: ["`context.DeadlineExceeded`", "`nil`", "`context.Canceled`", "It blocks for one second"]
answer: 1
explanation: "`ctx.Err()` is `nil` while the context is active. It changes only after `cancel()` or when the time is over, and it never blocks."
```

### Data races and the race detector

A **data race** happens when two goroutines use the same variable at the same time, at least one of them writes, and nothing synchronizes them. In [Select and synchronization](select-and-sync) you saw the result: lost updates. Races are hard to find, because the program often looks fine. This one almost always prints `2`:

```go
package main

import (
	"fmt"
	"sync"
)

func main() {
	count := 0
	var wg sync.WaitGroup
	wg.Go(func() { count++ })
	count++
	wg.Wait()
	fmt.Println(count)
}
```

The **race detector** catches races while the program runs. Run `go run -race .` and it prints a report like this (addresses and goroutine numbers will be different on your machine):

```text
WARNING: DATA RACE
Read at 0x00c0000180b8 by goroutine 8:
  main.main.func1()
      ./main.go:11 +0x2e

Previous write at 0x00c0000180b8 by main goroutine:
  main.main()
      ./main.go:12 +0xfa
...
2
Found 1 data race(s)
exit status 66
```

The report names both lines: the `count++` in the goroutine (line 11) and the one in `main` (line 12). The result was right this time, but the program is still wrong: another run can lose an update. Fix it with a `sync.Mutex` or an `atomic.Int64` ([Select and synchronization](select-and-sync)), and the report disappears.

:::note
The race detector needs cgo, Go's bridge to C, so on Windows you must install a C compiler (for example, MinGW-w64) first. It finds only races that really happen during the run and makes the program slower, so use it while developing and testing: `go test -race ./...`.
:::

### Deadlocks

A **deadlock** means goroutines wait for each other forever. The two classic causes are **waiting on a channel that nobody uses** ([Channels](channels)) and **waiting on a lock that is never released**. For example, when a goroutine calls `mu.Lock()` twice on the same mutex, the second `Lock` waits for an `Unlock` that can never come. You'll see an error like this:

```text
fatal error: all goroutines are asleep - deadlock!

goroutine 1 [sync.Mutex.Lock]:
```

In the opposite-order case, goroutine A locks `accounts` and then wants `logs`, while goroutine B locks `logs` and then wants `accounts`. Each waits for the other forever. The fix: **always lock mutexes in the same order**.

:::warning
The runtime reports a deadlock only when **all** goroutines are stuck. In a web server, other goroutines still wait for requests, so stuck goroutines produce no message. The program just stops answering some requests.
:::

### Goroutine leaks

A **goroutine leak** is a goroutine that never ends: it stays blocked forever and keeps its memory. A function that leaks on every call slowly eats the memory of a long-running program. `runtime.NumGoroutine()` returns how many goroutines exist right now. Here, `fastest` starts three helpers and takes only the first answer:

```go
package main

import (
	"fmt"
	"runtime"
	"time"
)

func fastest() int {
	ch := make(chan int)
	for i := range 3 {
		go func() {
			time.Sleep(time.Duration(i+1) * time.Millisecond)
			ch <- i
		}()
	}
	return <-ch
}

func main() {
	for range 5 {
		fastest()
	}
	time.Sleep(100 * time.Millisecond)
	fmt.Println("goroutines:", runtime.NumGoroutine()) // goroutines: 11
}
```

Each call reads one value. The other two helpers try to send on a channel that nobody reads anymore, so they wait forever: 5 calls × 2 helpers + `main` = 11. Two common fixes:

- **Give every sender room:** `ch := make(chan int, 3)`. All sends succeed, the helpers end, and the program prints `goroutines: 1`.
- **Cancel the helpers** with a context: each helper selects on `ch <- i` and `<-ctx.Done()`. You'll do this in Try it. Before you start a goroutine, always ask: **how will it end?**

### The memory model in plain words

Without synchronization, one goroutine may **not see** what another wrote, or see it late, or in a different order: the compiler and the CPU reorder and cache memory access for speed. The **Go memory model** says a write is guaranteed to be visible only when a synchronization tool puts the write and the read in order. Go says the write **happens before** the read. These tools create that order:

| Tool | What it guarantees |
|---|---|
| `go` statement | everything written before `go f()` is visible inside `f` |
| channel | everything before a send is visible after the matching receive |
| `sync.Mutex` | everything before `Unlock` is visible after the next `Lock` |
| `sync.WaitGroup` | everything a goroutine did is visible after `Wait` returns |
| `sync/atomic` | a value stored atomically is seen by an atomic `Load` |

That's why "write into a slice by index, then `wg.Wait()`" from [Goroutines](goroutines) works. A plain `bool` flag that one goroutine sets and another reads in a loop has no such order: it's a data race, and the reader may never see the change.

### Putting it together

Three workers run at the same time. The whole batch has 100 ms; workers that are too slow stop on the timeout instead of running on:

```go
package main

import (
	"context"
	"errors"
	"fmt"
	"sync"
	"time"
)

func run(ctx context.Context, name string, d time.Duration) error {
	select {
	case <-time.After(d):
		return nil
	case <-ctx.Done():
		return fmt.Errorf("%s: %w", name, ctx.Err())
	}
}

func main() {
	names := []string{"resize", "upload", "backup"}
	durs := []time.Duration{20, 400, 500} // milliseconds
	ctx, cancel := context.WithTimeout(context.Background(), 100*time.Millisecond)
	defer cancel()
	start := time.Now()
	errs := make([]error, len(names))
	var wg sync.WaitGroup
	for i, name := range names {
		wg.Go(func() { errs[i] = run(ctx, name, durs[i]*time.Millisecond) })
	}
	wg.Wait()

	for i, err := range errs {
		if errors.Is(err, context.DeadlineExceeded) {
			fmt.Println("timeout:", err)
		} else {
			fmt.Println("ok:     ", names[i])
		}
	}
	fmt.Println("stopped in time:", time.Since(start) < 300*time.Millisecond)
}
```

Output:

```text
ok:      resize
timeout: upload: context deadline exceeded
timeout: backup: context deadline exceeded
stopped in time: true
```

- All workers share one `ctx`. After 100 ms its `Done` channel closes, and every worker still running returns at once.
- Each goroutine writes only its own `errs[i]`, and `wg.Wait()` makes those writes visible to `main`: no data race.
- `errors.Is` finds `context.DeadlineExceeded` inside the wrapped error. `time.Now()` and `time.Since(start)` show that the batch ends after about 100 ms, not 500 ms.

## 🛠 Try it

1. Write `func wait(ctx context.Context, d time.Duration) error` that returns `nil` after `d`, or `ctx.Err()` when the context ends first. With a 100 ms timeout, print `wait(ctx, 10*time.Millisecond)` and then `wait(ctx, time.Second)`. Expected output: `<nil>`, then `context deadline exceeded`.
2. Save the second error in `err` and also print `errors.Is(err, context.DeadlineExceeded)`. Expected output: `true`.
3. Fix the leak in `fastest` with a context: create `ctx, cancel := context.WithCancel(context.Background())` and `defer cancel()` in `fastest`, and let each helper `select` between `ch <- i` and `<-ctx.Done()`. Keep `main` the same. Expected output: `goroutines: 1`.

:::solution
```go
package main

import (
	"context"
	"errors"
	"fmt"
	"runtime"
	"time"
)

// 1.
func wait(ctx context.Context, d time.Duration) error {
	select {
	case <-time.After(d):
		return nil
	case <-ctx.Done():
		return ctx.Err()
	}
}

// 3.
func fastest() int {
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	ch := make(chan int)
	for i := range 3 {
		go func() {
			time.Sleep(time.Duration(i+1) * time.Millisecond)
			select {
			case ch <- i:
			case <-ctx.Done():
			}
		}()
	}
	return <-ch
}

func main() {
	// 1.
	ctx, cancel := context.WithTimeout(context.Background(), 100*time.Millisecond)
	defer cancel()
	fmt.Println(wait(ctx, 10*time.Millisecond))
	err := wait(ctx, time.Second)
	fmt.Println(err)
	fmt.Println(errors.Is(err, context.DeadlineExceeded)) // 2.

	// 3.
	for range 5 {
		fastest()
	}
	time.Sleep(100 * time.Millisecond)
	fmt.Println("goroutines:", runtime.NumGoroutine())
}
```

Output:

```text
<nil>
context deadline exceeded
true
goroutines: 1
```
:::

## 🧾 Recap

- A `context.Context` carries a "stop now" signal; create it with `context.WithCancel` or `context.WithTimeout`, and always `defer cancel()`.
- A goroutine stops by checking `<-ctx.Done()` in a `select`; `ctx.Err()` then returns `context.Canceled` or `context.DeadlineExceeded`, which you check with `errors.Is`.
- A data race is unsynchronized access to shared data with at least one write; `go run -race .` finds the races that happen during a run.
- Deadlocks come from channels nobody uses and locks nobody releases; a goroutine leak is a goroutine blocked forever.
- Channels, mutexes, `WaitGroup` and atomics make writes visible between goroutines; without them, there are no guarantees.

## ⚠️ Common mistakes

**Discarding the cancel function.**

```go
package main

import (
	"context"
	"fmt"
	"time"
)

func main() {
	ctx, _ := context.WithTimeout(context.Background(), time.Second)
	fmt.Println(ctx.Err())
}
```

There's no error when it runs, but `go vet .` warns:

```text
main.go:10:7: the cancel function returned by context.WithTimeout should be called, not discarded, to avoid a context leak
```

Until the time is over, the context keeps a timer and its resources alive. Keep the function and write `defer cancel()` on the next line.

**A worker that never checks the context.**

```go
package main

import (
	"context"
	"fmt"
	"time"
)

func work(ctx context.Context) {
	time.Sleep(200 * time.Millisecond)
	fmt.Println("work: finished anyway")
}

func main() {
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Millisecond)
	defer cancel()
	work(ctx)
}
```

There's no error, but the timeout has no effect: `work` runs the full 200 ms and prints `work: finished anyway`. The function must `select` on `<-ctx.Done()` (or pass `ctx` to functions that do) and return when it's closed.

**Passing a WaitGroup by value.**

```go
package main

import "sync"

func work(wg sync.WaitGroup) {
	defer wg.Done()
}

func main() {
	var wg sync.WaitGroup
	wg.Add(1)
	go work(wg)
	wg.Wait()
}
```

You'll see an error like this:

```text
fatal error: all goroutines are asleep - deadlock!

goroutine 1 [sync.WaitGroup.Wait]:
```

`work` gets a copy, so `Done` lowers the copy's counter, and `main` waits forever. It's the same trap as copying a mutex in [Select and synchronization](select-and-sync). Pass a pointer, `wg *sync.WaitGroup`, or use `wg.Go` with a closure; `go vet` reports `passes lock by value`.

## ❓ Quiz

```quiz
- question: "A goroutine runs `<-ctx.Done()` and then prints `ctx.Err()`. The context was created with `context.WithCancel`, and `main` called `cancel()`. What is printed?"
  options: ["`<nil>`", "`context deadline exceeded`", "`context canceled`", "Nothing, the goroutine blocks forever"]
  answer: 2
  explanation: "`cancel()` closes the `Done` channel, so the receive returns at once, and `ctx.Err()` is `context.Canceled`, which prints as `context canceled`."
- question: "Why do you write `defer cancel()` right after `context.WithTimeout`?"
  options: ["It frees the context's timer and resources on every path out of the function", "Without it the timeout never fires", "It makes the context wait for its goroutines", "It restarts the timer"]
  answer: 0
  explanation: "The timeout fires anyway, but until then the context holds resources. `defer cancel()` releases them as soon as the function returns; `go vet` warns when you discard it."
- question: "When does the Go runtime print `fatal error: all goroutines are asleep - deadlock!`?"
  options: ["Whenever one goroutine is blocked", "When a mutex is locked for more than one second", "When a goroutine leaks", "When every goroutine in the program is blocked"]
  answer: 3
  explanation: "The runtime detects only total deadlocks. If any goroutine can still run, stuck goroutines produce no message."
- question: "A function starts three goroutines that send to an unbuffered channel, then reads only one value and returns. What happens to the other two?"
  options: ["They are stopped when the function returns", "They block forever: a goroutine leak", "Their values are dropped and they end", "The program panics"]
  answer: 1
  explanation: "Nobody receives their values, so their sends block forever. Give the channel room for all senders, or cancel them with a context."
- question: "Goroutine A sets a plain `bool` variable `ready = true`. Goroutine B reads `ready` in a loop. Nothing else connects them. What is true?"
  options: ["B always sees the change right away", "B sees it after at most one second", "It is a data race, and B may never see the change", "The compiler refuses this code"]
  answer: 2
  explanation: "Without a channel, mutex, WaitGroup or atomic there is no happens-before order, so the write may never become visible. `go run -race .` reports it."
```
