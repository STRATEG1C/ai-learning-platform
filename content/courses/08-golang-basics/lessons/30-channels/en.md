---
title: Channels
summary: "Send values between goroutines with channels: unbuffered and buffered channels, closing and ranging, direction types, deadlocks and nil channels."
---

## 🎯 Goal

In [Goroutines](goroutines) you started goroutines and collected their results in a slice, with a `WaitGroup` to wait for them. Go has a tool made for exactly this job: a **channel**, a pipe that one goroutine puts values into and another takes them out of.

In this lesson you will learn:

- send and receive values on a channel, and explain why an unbuffered send waits
- use buffered channels and know when a send blocks
- close a channel and read from it with `range` and comma-ok
- limit a channel to sending or receiving in function parameters

## 📖 Explanation

### A pipe between goroutines

A **channel** is a typed pipe. One goroutine **sends** a value into it, another **receives** the value from it:

```go
package main

import "fmt"

func main() {
	ch := make(chan string)
	go func() {
		ch <- "hello from a goroutine"
	}()
	msg := <-ch
	fmt.Println(msg) // hello from a goroutine
}
```

- `chan string` is the type: a channel that carries `string` values only. `make(chan string)` creates the channel; as you saw in [Memory management](memory), `make` builds slices, maps and channels.
- `ch <- "hello..."` **sends** a value: the arrow points into the channel. `msg := <-ch` **receives** one: the arrow points out of it.

There is no `WaitGroup` here, and yet `main` doesn't end too early. The receive `<-ch` **blocks**: `main` waits on that line until a value arrives. This channel is **unbuffered**: it has no room to store a value. A send waits until another goroutine receives, and a receive waits until another goroutine sends. The two goroutines meet, hand the value over, and both go on:

```flow
- icon: rocket
  title: The goroutine sends
  text: "`ch <- v` waits for a receiver"
- icon: timer
  title: main receives
  text: "`<-ch` waits for a sender"
- icon: flag
  title: Both go on
  text: The value has moved across
```

### Collecting results with a channel

In [Goroutines](goroutines) each goroutine wrote its result into its own slice element. With a channel, each goroutine sends its result, and `main` receives exactly as many values as it started goroutines:

```go
package main

import "fmt"

func main() {
	nums := []int{1, 2, 3, 4}
	results := make(chan int)
	for _, n := range nums {
		go func() {
			results <- n * n
		}()
	}
	sum := 0
	for range len(nums) {
		sum += <-results
	}
	fmt.Println("sum:", sum) // sum: 30
}
```

- Four goroutines each send one value to `results`. The loop receives four times. Each receive waits until some goroutine sends, so after the loop every goroutine has done its work.
- The results arrive **in any order**: `16` may come before `1`. That's fine for a sum. If the order matters, keep the slice-by-index trick from [Goroutines](goroutines).

### Buffered channels

You can give a channel a **buffer**: room for a few values. The second argument of `make` is its size, the **capacity**:

```go
package main

import "fmt"

func main() {
	ch := make(chan string, 3)
	ch <- "a"
	ch <- "b"
	fmt.Println(len(ch), cap(ch)) // 2 3
	fmt.Println(<-ch)             // a
	fmt.Println(len(ch), cap(ch)) // 1 3
}
```

- A send on a buffered channel doesn't wait for a receiver. It puts the value in the buffer and goes on. That's why this program works with only one goroutine.
- A send blocks only when the buffer is **full**. A receive blocks only when it's **empty**. Values come out in the order they went in.
- `len(ch)` is the number of values waiting in the buffer; `cap(ch)` is its size.

:::tip
Start with unbuffered channels: they hand a value over and keep two goroutines in step. Add a buffer when you know why, for example to let a sender run a little ahead. A buffer doesn't fix a program that blocks: it only moves the problem until the buffer is full.
:::

```check
question: "What does a send do when the buffer of a buffered channel is full?"
options: ["It drops the new value", "It panics", "It waits until a receiver makes room", "It replaces the oldest value"]
answer: 2
explanation: "A send blocks while the buffer is full. If no goroutine will ever receive, it waits forever and Go reports a deadlock."
```

### Closing a channel

A receiver often doesn't know how many values will come. The sender can say "no more values" by **closing** the channel with `close(ch)`. A `for ... range` loop over a channel receives values until the channel is closed and empty:

```go
package main

import "fmt"

func main() {
	ch := make(chan int)
	go func() {
		for i := range 3 {
			ch <- i * 10
		}
		close(ch)
	}()

	for v := range ch {
		fmt.Println("got", v)
	}
	v, ok := <-ch
	fmt.Println(v, ok)
}
```

Output:

```text
got 0
got 10
got 20
0 false
```

- The goroutine sends three values, then closes the channel. The `range` loop ends after the last value. After that, a receive from a closed, empty channel doesn't block: it returns the **zero value** of the type at once.
- The **comma-ok** form tells you why you got a value: `ok` is `true` for a real value and `false` when the channel is closed. It's the same idea as `v, ok := m[key]` for maps ([Maps](maps)).

**Only the sender closes**, because only the sender knows when it's done. Sending on a closed channel is a bug, and the program panics with `panic: send on closed channel`. Close a channel only when receivers need to know that the values have ended, for example for a `range` loop. A channel that nobody closes is cleaned up by the garbage collector like any other value.

### Send-only and receive-only channels

A function that only sends on a channel can say so in its parameter type. `chan<- int` is **send-only**, `<-chan int` is **receive-only**. You can pass an ordinary channel to such a parameter, and Go converts it automatically. Inside the function, the compiler stops you from using the channel the wrong way:

```go
package main

func consume(in <-chan int) {
	in <- 5
}

func main() {}
```

You'll see an error like this:

```text
./main.go:4:2: invalid operation: cannot send to receive-only channel <-chan int in (variable of type <-chan int)
```

The arrow in the type shows the direction of the data: in `chan<- int` the arrow points into the channel, in `<-chan int` it points out of it. Use these types in function parameters and results: they document what the function does, and the compiler checks it. A receive-only channel can't be closed either, which fits the rule "only the sender closes".

### Deadlocks and nil channels

A goroutine blocked on a channel waits until another goroutine helps it. If **every** goroutine is blocked, nothing can ever happen. This is a **deadlock**, and the Go runtime stops the program. The shortest example is `ch := make(chan int)` and then `ch <- 1` in `main`, with no other goroutines:

```text
fatal error: all goroutines are asleep - deadlock!

goroutine 1 [chan send]:
```

The send waits for a receiver that doesn't exist. `goroutine 1 [chan send]` tells you where `main` got stuck. Fix it by receiving in another goroutine, or by giving the channel a buffer.

:::warning
The runtime reports a deadlock only when **all** goroutines are stuck. If some other goroutine is still running or sleeping, a stuck goroutine just waits forever, with no message. You'll learn how to find such goroutine leaks in [Managing concurrency](concurrency-management).
:::

The zero value of a channel type is `nil`. A **nil channel** was declared but never created with `make`. Sending to it or receiving from it blocks forever. (That has a use with `select`, which you'll meet in [Select and synchronization](select-and-sync).) Here is what each operation does:

| Operation | `nil` channel | Open channel | Closed channel |
|---|---|---|---|
| Send `ch <- v` | blocks forever | waits for a receiver or room | panic |
| Receive `<-ch` | blocks forever | waits for a value | buffered values, then the zero value and `ok == false` |
| `close(ch)` | panic | closes it | panic |

### Putting it together

A **pipeline** is a chain of stages connected by channels. Each stage is a goroutine that receives values, does one job, and sends the results on. This one generates numbers, squares them, and prints them:

```go
package main

import "fmt"

func generate(nums ...int) <-chan int {
	out := make(chan int)
	go func() {
		defer close(out)
		for _, n := range nums {
			out <- n
		}
	}()
	return out
}

func square(in <-chan int) <-chan int {
	out := make(chan int)
	go func() {
		defer close(out)
		for n := range in {
			out <- n * n
		}
	}()
	return out
}

func main() {
	for v := range square(generate(2, 3, 4)) {
		fmt.Println(v)
	}
}
```

Output:

```text
4
9
16
```

- Each stage creates its own channel, starts a goroutine that fills it, and returns the channel as receive-only. The caller can only read from it.
- Each goroutine closes its own output with `defer close(out)` when its input runs out. The closing travels down the chain, and each `range` ends in turn.
- The order is kept, because each stage handles one value at a time. All three goroutines run at the same time: while `main` prints `4`, `square` can already work on `3`.

## 🛠 Try it

1. Create a buffered `chan string` with capacity `2`. Send `"x"` and `"y"` without any goroutine, print `len` and `cap`, then receive and print both values. Expected output: `2 2`, `x`, `y`.
2. Write `func countdown(n int, out chan<- int)` that sends `n`, `n-1`, …, `1` and then closes `out`. Start it as a goroutine with `n = 3` and print the values with `range`. Expected output: `3`, `2`, `1`.
3. Write a stage `func double(in <-chan int) <-chan int`, like `square` above. Start `countdown(3, ...)` again on a new channel, put `double` after it, and print the values. Expected output: `6`, `4`, `2`.

:::solution
```go
package main

import "fmt"

// 2.
func countdown(n int, out chan<- int) {
	for i := n; i >= 1; i-- {
		out <- i
	}
	close(out)
}

// 3.
func double(in <-chan int) <-chan int {
	out := make(chan int)
	go func() {
		defer close(out)
		for v := range in {
			out <- v * 2
		}
	}()
	return out
}

func main() {
	// 1.
	buf := make(chan string, 2)
	buf <- "x"
	buf <- "y"
	fmt.Println(len(buf), cap(buf))
	fmt.Println(<-buf)
	fmt.Println(<-buf)

	// 2.
	nums := make(chan int)
	go countdown(3, nums)
	for v := range nums {
		fmt.Println(v)
	}

	// 3.
	more := make(chan int)
	go countdown(3, more)
	for v := range double(more) {
		fmt.Println(v)
	}
}
```

Output:

```text
2 2
x
y
3
2
1
6
4
2
```
:::

## 🧾 Recap

- A channel is a typed pipe between goroutines: `make(chan int)`, send with `ch <- v`, receive with `v := <-ch`.
- On an unbuffered channel, a send and a receive wait for each other, so the channel also keeps goroutines in step.
- `make(chan int, n)` creates a buffered channel; a send blocks only when it's full, a receive only when it's empty.
- The sender closes a channel with `close(ch)`; `range` reads until it's closed, and `v, ok := <-ch` gives `ok == false` after that.
- `chan<- T` is send-only and `<-chan T` is receive-only; the compiler checks how a function uses them.
- When every goroutine is blocked, Go stops with a deadlock; a `nil` channel (no `make`) blocks forever.

## ⚠️ Common mistakes

**Ranging over a channel that is never closed.**

```go
package main

import "fmt"

func main() {
	ch := make(chan int)
	go func() {
		for i := range 3 {
			ch <- i
		}
	}()
	for v := range ch {
		fmt.Println(v)
	}
}
```

You'll see an error like this:

```text
0
1
2
fatal error: all goroutines are asleep - deadlock!

goroutine 1 [chan receive]:
```

After three values, `range` waits for a fourth one or for a close, and neither comes. Add `close(ch)` in the goroutine after the loop.

**Closing the channel on the receiving side.**

```go
package main

import "fmt"

func main() {
	ch := make(chan int)
	done := make(chan bool)
	go func() {
		for i := range 3 {
			ch <- i
		}
		done <- true
	}()
	fmt.Println(<-ch)
	close(ch)
	<-done
}
```

You'll see an error like this:

```text
0
panic: send on closed channel
```

`main` wanted only one value and closed the channel, but the goroutine was still sending, so its next send panics. (`done` only lets `main` wait for the goroutine.) Only the sender knows when it's done, so let it close the channel. If the receiver needs to stop the sender, you'll learn the right tools in [Select and synchronization](select-and-sync) and [Managing concurrency](concurrency-management).

**Forgetting `make`.**

```go
package main

import "fmt"

func main() {
	var ch chan int
	fmt.Println(<-ch)
}
```

You'll see an error like this:

```text
fatal error: all goroutines are asleep - deadlock!

goroutine 1 [chan receive (nil chan)]:
```

`var ch chan int` declares a `nil` channel, and a receive from it blocks forever. Create the channel with `ch := make(chan int)`.

## ❓ Quiz

```quiz
- question: "A goroutine runs `ch <- 5` on an unbuffered channel, and no one is receiving yet. What happens?"
  options: ["The value is stored and the goroutine goes on", "The program panics", "The goroutine waits until another goroutine receives", "The value is lost"]
  answer: 2
  explanation: "An unbuffered channel has no room to store a value, so the sender waits until a receiver takes it."
- question: "For a buffered channel, what do `len(ch)` and `cap(ch)` report?"
  options: ["Values waiting in the buffer, and the buffer size", "The buffer size, and values waiting in it", "Values sent so far, and values received so far", "Waiting senders, and waiting receivers"]
  answer: 0
  explanation: "`len` is the number of values waiting in the buffer right now. `cap` is the buffer size given to `make`."
- question: "What does a receive `v, ok := <-ch` do on a channel that is closed and empty?"
  options: ["It blocks forever", "It panics", "It gives the last value again and `true`", "It returns at once with the zero value and `false`"]
  answer: 3
  explanation: "A receive from a closed, empty channel returns at once with the zero value of the element type and `ok == false`. That's how `ok` tells you the channel is closed."
- question: "What does the parameter type `in <-chan int` mean?"
  options: ["The function can only send on `in`", "The function can only receive from `in`", "`in` is a buffered channel", "`in` must be closed before the call"]
  answer: 1
  explanation: "The arrow points out of `chan`: values only come out. Sending on `in` or closing it is a compile error."
- question: "In the pipeline, why does each stage run `defer close(out)`?"
  options: ["So that the `range` loop in the next stage ends", "To free the memory of the channel", "So that the stage can receive more values", "To make the channel buffered"]
  answer: 0
  explanation: "Closing tells the next stage that no more values will come, so its `range` loop ends. Without it, the loop waits forever and the program deadlocks."
```
