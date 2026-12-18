---
title: Select and synchronization
summary: "Wait on several channels with select, add timeouts, and protect shared data with sync.Mutex, RWMutex, Once and atomic counters."
---

## 🎯 Goal

Real programs often wait for several things at once: a result, a timeout, a stop signal. And sometimes goroutines must share one piece of data, like a counter or a cache. This lesson gives you the tools for both.

In this lesson you will learn:

- wait on several channels with `select`
- add a timeout or a non-blocking step with `time.After` and `default`
- protect shared data with `sync.Mutex` and `sync.RWMutex`
- run setup once with `sync.Once` and count with `atomic.Int64`

## 📖 Explanation

As before, every example is a complete program: put it in `main.go` and run `go run .`.

### Waiting on several channels with select

A receive `<-ch` waits for one channel. `select` waits for **several** channel operations and runs the first one that can go ahead. It looks like `switch`, but every `case` is a send or a receive.

`time.After(d)` returns a channel that receives a value after the time `d`. As a case in `select`, it gives you a **timeout**:

```go
package main

import (
	"fmt"
	"time"
)

func main() {
	result := make(chan string, 1)
	go func() {
		time.Sleep(200 * time.Millisecond)
		result <- "report ready"
	}()

	select {
	case r := <-result:
		fmt.Println(r)
	case <-time.After(50 * time.Millisecond):
		fmt.Println("timeout after 50ms")
	}
}
```

Output:

```text
timeout after 50ms
```

- `time.Sleep` pauses a goroutine; `time.Millisecond` is one millisecond.
- `select` **waits** until one case is ready. The work takes 200 ms and the timeout is 50 ms, so the timeout wins.
- If several cases are ready at the same moment, `select` picks one **at random**. The order of the cases doesn't matter.
- The buffer of 1 lets the goroutine send its value later, even though nobody reads it. You'll see why that matters in [Managing concurrency](concurrency-management).

A `default` case runs when **no other case is ready**, so `select` doesn't wait at all. With `default`, a receive becomes "take a value if there is one", and a send becomes "send if there is room, otherwise drop it": `select { case jobs <- j: default: fmt.Println("queue full") }`.

```check
question: "A `select` has two receive cases and no `default`. Both channels already have a value. What happens?"
options: ["The first case always runs", "One case runs, chosen at random", "Both cases run", "The program panics"]
answer: 1
explanation: "When several cases are ready, select picks one at random. Without any ready case it would wait."
```

:::note
A `nil` channel blocks forever ([Channels](channels)), so a `select` case on a `nil` channel is **never chosen**. That's how you switch a case off. When you read from two channels in a loop and one is closed, set it to `nil` (`if !ok { a = nil; continue }`). Otherwise the closed channel is ready all the time, returns `0, false` again and again, and the loop spins. Stop the loop when both are `nil`.
:::

### Shared data and sync.Mutex

Sometimes several goroutines change the **same** variable. Say 1000 goroutines each run `counter++` on one `int`, and `main` waits for them with a WaitGroup. You'd expect `1000`, but you'll usually get less, and a different number each time. `counter++` is three steps: read the value, add 1, write it back. Two goroutines can both read `41` and both write `42`, so one update is **lost**.

A **mutex** ("mutual exclusion") is a lock. Only one goroutine can hold it; the others wait at `Lock` until it's free. Keep the mutex in a struct, next to the data it protects:

```go
package main

import (
	"fmt"
	"sync"
)

type Counter struct {
	mu sync.Mutex
	n  int
}

func (c *Counter) Inc() {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.n++
}

func main() {
	var c Counter
	var wg sync.WaitGroup
	for range 1000 {
		wg.Go(c.Inc)
	}
	wg.Wait()
	fmt.Println(c.n)
}
```

Output:

```text
1000
```

- `Lock` with `defer Unlock` ([Scope and defer](scope-and-defer)) makes sure the lock is always released, even on an early return. The zero value of a `sync.Mutex` is unlocked and ready to use.
- `Inc` has a **pointer receiver** ([Methods](methods)). A copy of a mutex is a different lock, so it protects nothing.
- `main` reads `c.n` after `wg.Wait()`, when no goroutine runs any more. While goroutines run, reads need the lock too.

### Many readers: sync.RWMutex

Many programs read data often and change it rarely, like a cache. A `sync.RWMutex` allows **many readers at once, or one writer**. Writers use `Lock`/`Unlock` as before; readers use `RLock`/`RUnlock`. Here is the cache type and its read method:

```go
type Cache struct {
	mu   sync.RWMutex
	data map[string]string
}

func (c *Cache) Get(key string) (string, bool) {
	c.mu.RLock()
	defer c.mu.RUnlock()
	v, ok := c.data[key]
	return v, ok
}
```

A `Set` method looks like `Inc`: `Lock`, `defer Unlock`, write to the map. Many `Get` calls can hold `RLock` together. `Set` waits until all readers are gone, and while it writes, everyone else waits. A map that goroutines write to always needs a lock: Go stops the program if it detects concurrent map writes. Use a plain `Mutex` by default, and `RWMutex` only when reads are much more frequent than writes.

### Once and atomic counters

`sync.Once` runs a function **exactly once**, however many goroutines call it. It's good for lazy setup, like loading a config the first time it's needed. For a single number, the `sync/atomic` package has types like `atomic.Int64` whose methods are safe from many goroutines without a lock:

```go
package main

import (
	"fmt"
	"sync"
	"sync/atomic"
)

func main() {
	var once sync.Once
	var hits atomic.Int64
	var wg sync.WaitGroup
	for range 1000 {
		wg.Go(func() {
			once.Do(func() { fmt.Println("loading config") })
			hits.Add(1)
		})
	}
	wg.Wait()
	fmt.Println("hits:", hits.Load())
}
```

Output:

```text
loading config
hits: 1000
```

- All 1000 goroutines call `once.Do`, but the function runs once. The others wait until it has finished.
- `hits.Add(1)` changes the value in one step that can't be interrupted; `Load` reads it. Never use `=` or `++` on it.
- If the setup returns a value, `sync.OnceValue(f)` gives you a function that calls `f` once and then always returns the same result.

Which tool when:

| You need to… | Use |
|---|---|
| Pass data or a signal between goroutines | a channel |
| Wait for the first of several events, or time out | `select` |
| Protect a struct or map that goroutines change | `sync.Mutex` |
| The same, with many reads and few writes | `sync.RWMutex` |
| Run setup exactly once | `sync.Once` |
| Count or flag with one number | `atomic.Int64`, `atomic.Bool` |

### Putting it together

A link checker checks pages in parallel. It counts status codes in a map protected by a mutex, and stops waiting after a timeout:

```go
package main

import (
	"fmt"
	"sync"
	"time"
)

type Stats struct {
	mu     sync.Mutex
	byCode map[int]int
}

func (s *Stats) Add(code int) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.byCode[code]++
}

func main() {
	urls := []string{"/home", "/about", "/old", "/blog"}
	stats := Stats{byCode: map[int]int{}}
	var wg sync.WaitGroup
	for _, url := range urls {
		wg.Go(func() {
			time.Sleep(10 * time.Millisecond) // pretend to fetch the page
			code := 200
			if url == "/old" {
				code = 404
			}
			stats.Add(code)
		})
	}

	done := make(chan struct{})
	go func() {
		wg.Wait()
		close(done)
	}()

	select {
	case <-done:
		fmt.Println("by code:", stats.byCode)
	case <-time.After(time.Second):
		fmt.Println("timeout")
	}
}
```

Output:

```text
by code: map[200:3 404:1]
```

- `stats.Add` locks the mutex, so the map updates from four goroutines never collide.
- `wg.Wait()` can't be a `select` case, so a helper goroutine waits and then closes `done`. A `chan struct{}` carries no data; closing it is the signal.
- The checks take about 10 ms, far below the one-second timeout. If a check hung, the `time.After` case would stop the waiting.

## 🛠 Try it

1. Write `func slowSquare(n int) <-chan int` that starts a goroutine, sleeps 200 ms, and sends `n*n` on a channel with a buffer of 1. Wait for `slowSquare(7)` with a 500 ms timeout, then for another `slowSquare(7)` with a 50 ms timeout. Print the number or `timeout`. Expected output: `49`, then `timeout`.
2. Write a `Votes` struct with a `sync.Mutex` and a `map[string]int`, and a method `Add(name string)`. Start one goroutine per vote in `[]string{"go", "rust", "go", "go"}`, wait for all of them, and print the map. Expected output: `map[go:3 rust:1]`.
3. Start 500 goroutines that each add `2` to an `atomic.Int64`, and print the result. Expected output: `1000`.

:::solution
```go
package main

import (
	"fmt"
	"sync"
	"sync/atomic"
	"time"
)

// 1.
func slowSquare(n int) <-chan int {
	ch := make(chan int, 1)
	go func() {
		time.Sleep(200 * time.Millisecond)
		ch <- n * n
	}()
	return ch
}

// 2.
type Votes struct {
	mu     sync.Mutex
	counts map[string]int
}

func (v *Votes) Add(name string) {
	v.mu.Lock()
	defer v.mu.Unlock()
	v.counts[name]++
}

func main() {
	// 1.
	for _, limit := range []time.Duration{500 * time.Millisecond, 50 * time.Millisecond} {
		select {
		case v := <-slowSquare(7):
			fmt.Println(v)
		case <-time.After(limit):
			fmt.Println("timeout")
		}
	}

	// 2.
	votes := Votes{counts: map[string]int{}}
	var wg sync.WaitGroup
	for _, name := range []string{"go", "rust", "go", "go"} {
		wg.Go(func() { votes.Add(name) })
	}
	wg.Wait()
	fmt.Println(votes.counts)

	// 3.
	var total atomic.Int64
	for range 500 {
		wg.Go(func() { total.Add(2) })
	}
	wg.Wait()
	fmt.Println(total.Load())
}
```

Output:

```text
49
timeout
map[go:3 rust:1]
1000
```
:::

## 🧾 Recap

- `select` waits on several channel operations and runs the first ready one; if several are ready, it picks one at random.
- A `time.After` case adds a timeout, and a `default` case makes a send or receive non-blocking.
- A case on a `nil` channel is never chosen, so setting a closed channel to `nil` switches its case off.
- Protect shared data with a `sync.Mutex` kept next to the data, and always `defer Unlock`; `sync.RWMutex` allows many readers or one writer.
- `sync.Once` runs setup exactly once, and `atomic.Int64` counts safely without a lock.

## ⚠️ Common mistakes

**Copying a mutex with a value receiver.**

```go
package main

import (
	"fmt"
	"sync"
)

type Counter struct {
	mu sync.Mutex
	n  int
}

func (c Counter) Inc() {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.n++
}

func main() {
	var c Counter
	c.Inc()
	fmt.Println(c.n) // 0
}
```

There's no error, but it prints `0`: `Inc` changes a copy, with its own copy of the lock. `go vet .` catches it (`hello` is your module name):

```text
main.go:13:9: Inc passes lock by value: hello.Counter contains sync.Mutex
```

Use a pointer receiver, `func (c *Counter) Inc()`, for every method of a struct that holds a mutex.

**Expecting select to try the cases in order.**

```go
package main

import "fmt"

func main() {
	urgent := make(chan string, 1)
	normal := make(chan string, 1)
	urgent <- "urgent"
	normal <- "normal"
	select {
	case m := <-urgent:
		fmt.Println(m)
	case m := <-normal:
		fmt.Println(m)
	}
}
```

There's no error, but the program sometimes prints `urgent` and sometimes `normal`. If one channel must win, check it first in its own `select` with a `default`.

**Unlocking twice.**

```go
package main

import "sync"

func main() {
	var mu sync.Mutex
	mu.Lock()
	defer mu.Unlock()
	mu.Unlock()
}
```

You'll see an error like this:

```text
fatal error: sync: unlock of unlocked mutex
```

The manual `Unlock` releases the lock, then the deferred one tries again. This is a fatal error, and `recover` can't stop it. Use `Lock` followed by `defer Unlock`, and nothing else.

## ❓ Quiz

```quiz
- question: "A `select` has two receive cases and a `default`. Neither channel has a value. What happens?"
  options: ["It waits until a value arrives", "It panics", "The `default` case runs at once", "It picks a case at random"]
  answer: 2
  explanation: "default runs when no other case is ready, so select doesn't wait at all. Without default, it would wait."
- question: "What does `time.After(50 * time.Millisecond)` return?"
  options: ["A channel that receives a value after 50 ms", "A function that sleeps for 50 ms", "An error after 50 ms", "The current time plus 50 ms"]
  answer: 0
  explanation: "time.After returns a channel. As a select case, it wins when nothing else is ready within the time."
- question: "Inside a `select` loop, why do you set a closed channel variable to `nil`?"
  options: ["To free its memory", "To reopen it", "To make the next receive panic", "So its case is never chosen again"]
  answer: 3
  explanation: "A closed channel is always ready and returns zero values. A nil channel blocks forever, so select ignores its case."
- question: "Which is true for `sync.RWMutex`?"
  options: ["Only one reader at a time", "Many readers at once, or one writer", "Writers never wait", "It doesn't need Unlock"]
  answer: 1
  explanation: "RLock lets many readers in together; Lock waits until nobody holds the lock and then lets one writer in."
- question: "1000 goroutines each add 1 to a shared counter. Which is the simplest correct choice?"
  options: ["A plain `int` with `++`", "`sync.Once`", "`atomic.Int64` with `Add(1)`", "A `time.Sleep` before each `++`"]
  answer: 2
  explanation: "atomic.Int64 updates one number safely without a lock. A plain ++ loses updates, and Sleep doesn't fix that."
```
