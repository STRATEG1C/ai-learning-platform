---
title: Memory management
summary: "Create values with new, & and make, see where Go keeps them (stack or heap), and let the garbage collector free what you no longer use."
---

## 🎯 Goal

Every value in your program needs some memory. In C you reserve and free that memory by hand, and mistakes crash programs. In Go, the compiler and the garbage collector do most of this work for you. This lesson shows what happens behind the scenes, so you can write clear code and trust Go with the rest.

In this lesson you will learn:

- create values with `new`, `&T{}` and `make`, and pick the right one
- explain what the stack and the heap are
- read the compiler's escape analysis with `go build -gcflags=-m`
- describe what the garbage collector frees, and when

## 📖 Explanation

As before, every example is a complete program: put it in `main.go` and run `go run .`.

### What "allocation" means

To **allocate** memory means to reserve a piece of memory for a value. Each time you declare a variable, write a literal like `[]int{1, 2}` or call `append`, Go may allocate memory for the result.

You never write "give me 8 bytes" in Go. You create values, and Go finds the memory. The rest of this lesson answers two questions: **where** does that memory come from, and **who frees** it when you are done?

### Creating values: new, & and make

You already know `&x`, which gives the address of a variable ([Pointers](pointers)). Go has two built-in functions that also create values: `new` and `make`.

`new(T)` creates a new variable of type `T`, sets it to the zero value, and returns a **pointer** to it:

```go
package main

import "fmt"

type Learner struct {
	Name string
	XP   int
}

func main() {
	count := new(int)
	*count += 3
	fmt.Println(*count) // 3

	a := new(Learner)
	a.Name = "Ana"
	b := &Learner{Name: "Ben", XP: 10}
	fmt.Println(*a, *b) // {Ana 0} {Ben 10}
}
```

`new(Learner)` and `&Learner{}` do the same thing: both give a `*Learner` that points to a new struct. Most Go code uses `&Learner{...}`, because it can set the fields in the same line. `new` is handy for simple types like `int`, where there is no literal you could take the address of.

:::tip
Since Go 1.26, `new` also accepts a value: `new(42)` gives an `*int` that points to `42`. That's shorter than `n := 42` followed by `&n`.
:::

`make` is different. It works only for slices, maps and channels (you'll meet channels later), and it returns the value itself, **ready to use**, not a pointer:

```go
package main

import "fmt"

func main() {
	nums := make([]int, 0, 10)
	scores := make(map[string]int, 100)

	nums = append(nums, 7)
	scores["Ana"] = 90
	fmt.Println(nums, len(nums), cap(nums)) // [7] 1 10
	fmt.Println(scores)                     // map[Ana:90]
}
```

The numbers are a **size hint**. `make([]int, 0, 10)` reserves room for 10 items at once, so the first 10 `append` calls don't need new memory. `make(map[string]int, 100)` prepares the map for about 100 keys. The map still grows if you add more.

| You write | You get | Use it for |
|---|---|---|
| `new(T)` | `*T` pointing to a zero `T` | a pointer to a simple value |
| `&T{...}` | `*T` pointing to the value you wrote | a pointer to a struct (most common) |
| `make(T, ...)` | a ready slice or map, not a pointer | slices and maps, often with a size |

```check
question: "Which line gives you a map you can write to right away?"
options: ["`m := new(map[string]int)`", "`var m map[string]int`", "`m := make(map[string]int)`"]
answer: 2
explanation: "`make` returns a ready map. `new` returns a pointer to a nil map, and `var` declares a nil map: writing to either one panics."
```

### The stack and the heap

A running program keeps its values in two kinds of memory.

The **stack** is a scratch area for function calls. Each call gets its own piece of the stack for its local variables. When the function returns, that whole piece is thrown away at once. This is very fast, and nobody has to clean up.

The **heap** is a big shared area for values that must live longer than the function that created them. A value on the heap stays as long as some part of the program still uses it. Cleaning it up is the job of the garbage collector, which costs some work.

| | Stack | Heap |
|---|---|---|
| Who uses it | one function call | the whole program |
| How long a value lives | until the function returns | while something still refers to it |
| Who frees it | freed automatically on return | the garbage collector |
| Speed | very fast | slower: allocation plus clean-up |

You don't choose between them in Go. There is no keyword for "put this on the heap". The compiler decides for every value, as you'll see next.

### Escape analysis

In [Pointers](pointers) you returned a pointer to a local variable, and it worked. But a local variable lives on the stack, and the stack piece is thrown away when the function returns. So why is it safe?

Because the compiler checks each value before the program runs. If a value may still be used after its function returns, it **escapes**, and the compiler puts it on the heap instead. This check is called **escape analysis**.

You can ask the compiler to show its decisions. Take this program:

```go
package main

import "fmt"

func square(n int) int {
	result := n * n
	return result
}

func newCounter() *int {
	count := 0
	return &count
}

func main() {
	c := newCounter()
	*c += square(3)
	fmt.Println(*c) // 9
}
```

Build it with the flag `-gcflags=-m`, which tells the compiler to print what it decided:

```bash
go build -gcflags=-m
```

Output:

```text
# hello
./main.go:5:6: can inline square
./main.go:10:6: can inline newCounter
./main.go:16:17: inlining call to newCounter
./main.go:17:14: inlining call to square
./main.go:18:13: inlining call to fmt.Println
./main.go:11:2: moved to heap: count
./main.go:18:13: ... argument does not escape
./main.go:18:14: *c escapes to heap
```

Each line starts with the place in the code it talks about. Here's what they mean:

- **can inline** / **inlining call**: the functions are small, so the compiler copies their code into the caller. This saves the cost of a call. It's an optimization you get for free.
- **moved to heap: count**: `newCounter` returns `&count`, so `count` must outlive the call. The compiler put it on the heap. That's why the pointer stays valid.
- `result` in `square` is **not** in the list. It's only used inside the function, so it stays on the stack.
- The last two lines are about `fmt.Println`. Values you pass to it are copied to the heap. This is normal for printing, and nothing to fix.

```check
question: "A function creates a local variable `total` and returns `&total`. What does the compiler do?"
options: ["It stops with an error", "It moves `total` to the heap, so the pointer stays valid", "It returns a pointer to freed memory"]
answer: 1
explanation: "Escape analysis sees that `total` is used after the function returns, so it puts `total` on the heap. Returning the address of a local variable is safe in Go."
```

:::note
Very large values go to the heap too, even if they don't escape, because the stack of a function call is kept small. You'll see `escapes to heap` for something like `make([]int, 1_000_000)`.
:::

### Garbage collection

Values on the heap are freed by the **garbage collector** (GC). It runs in the background, together with your program, and finds values that nothing can reach any more: no variable, no pointer, no slice or map refers to them. Those values are **garbage**, and their memory is reused.

```go
package main

import "fmt"

func main() {
	data := make([]int, 1_000_000)
	data[0] = 42
	fmt.Println(len(data), data[0]) // 1000000 42

	data = nil
	fmt.Println(len(data)) // 0
}
```

After `data = nil`, no variable refers to the million numbers any more. You don't free them yourself. The next time the GC runs, it notices that they are unreachable and frees the memory.

```flow
- icon: code
  title: Allocate
  text: Your code creates values
- icon: layers
  title: Find what's in use
  text: The GC follows variables and pointers
- icon: wrench
  title: Free the rest
  text: Unreachable values are garbage
- icon: zap
  title: Reuse
  text: New values get that memory
```

The GC works while your program runs. It uses a little CPU time and stops your program only for very short moments, usually much less than a millisecond. In return, you can't forget to free memory, and you can't use memory that was already freed: two classic bugs in C.

:::note
`runtime.GC()` from the `runtime` package starts a collection by hand. Real programs almost never need it: the GC decides on its own when to run.
:::

### Putting it together

This program creates a few learners and awards them XP. Notice that it never frees anything:

```go
package main

import "fmt"

type Learner struct {
	Name string
	XP   int
}

func newLearner(name string) *Learner {
	return &Learner{Name: name}
}

func award(l *Learner, xp int, total *int) {
	l.XP += xp
	*total += xp
}

func main() {
	names := []string{"Ana", "Ben", "Chen"}

	learners := make([]*Learner, 0, len(names))
	byName := make(map[string]*Learner, len(names))
	for _, name := range names {
		l := newLearner(name)
		learners = append(learners, l)
		byName[name] = l
	}

	total := new(int)
	award(byName["Ben"], 50, total)
	award(byName["Ana"], 30, total)
	award(byName["Ben"], 20, total)

	for _, l := range learners {
		fmt.Println(l.Name, l.XP)
	}
	fmt.Println("total XP:", *total)
	fmt.Println("learners:", len(learners), "capacity:", cap(learners))
}
```

Output:

```text
Ana 30
Ben 70
Chen 0
total XP: 100
learners: 3 capacity: 3
```

- `newLearner` returns `&Learner{...}`. Escape analysis moves each struct to the heap, so the pointers stay valid after the function returns.
- `make` gets the size `len(names)`, so `append` never has to find a bigger backing array, and the map is prepared for three keys.
- The slice and the map hold the same pointers, so XP awarded through `byName` shows up when you print `learners`.
- `total := new(int)` gives a pointer to a zero `int`, which `award` can change.

When `main` ends, nothing frees the learners by hand. While a program runs, the GC frees values as soon as nothing refers to them; here the whole memory goes back to the system when the program exits.

:::tip
Write clear code first. Use pointers when you need to share or change a value, and give `make` a size when you know it. Don't twist your code to avoid the heap: the compiler and the GC handle most cases well. Measure first if a program is really too slow; you'll learn how in a later lesson.
:::

## 🛠 Try it

1. Create a pointer with `new(float64)`, set the value it points to to `2.5` and print it. Expected output: `2.5`
2. Write a function `newScore(points int) *int` that returns the address of a local variable holding `points`. Call it with `80` and print the value. Expected output: `80`
3. Create a slice with `make([]string, 0, 5)`, append `"go"` and `"rust"`, and print the slice, its length and capacity. Expected output: `[go rust] 2 5`
4. Put the program from exercise 2 in its own folder and run `go build -gcflags=-m`. Find the line that says your local variable was moved to the heap. Expected: a line ending with `moved to heap: score` (if you named the variable `score`).

:::solution
```go
package main

import "fmt"

func newScore(points int) *int {
	score := points
	return &score
}

func main() {
	// 1.
	price := new(float64)
	*price = 2.5
	fmt.Println(*price)

	// 2.
	s := newScore(80)
	fmt.Println(*s)

	// 3.
	langs := make([]string, 0, 5)
	langs = append(langs, "go", "rust")
	fmt.Println(langs, len(langs), cap(langs))

	// 4. Among other lines, go build -gcflags=-m prints:
	// ./main.go:6:2: moved to heap: score
}
```

Output:

```text
2.5
80
[go rust] 2 5
```
:::

## 🧾 Recap

- `new(T)` returns a pointer to a new zero `T`; `&T{...}` does the same with fields you choose and is more common for structs.
- `make` creates ready-to-use slices and maps (and channels), returns the value itself, and accepts a size hint.
- The stack holds a function's local values and is freed when it returns; the heap holds values that live longer and is cleaned by the garbage collector.
- Escape analysis decides where each value goes: a value used after its function returns is moved to the heap, so returning `&local` is safe.
- `go build -gcflags=-m` shows the compiler's decisions, such as `moved to heap` and `can inline`.
- The garbage collector frees heap values that nothing refers to any more; you never free memory by hand.

## ⚠️ Common mistakes

**Using `make` for a type that isn't a slice, map or channel.**

```go
package main

import "fmt"

func main() {
	count := make(int)
	fmt.Println(count)
}
```

You'll see an error like this:

```text
./main.go:6:16: invalid argument: cannot make int: type must be slice, map, or channel
```

`make` only builds slices, maps and channels. For a pointer to an `int`, use `new(int)`; for a plain `int`, write `count := 0`.

**Using `new` for a map and then writing to it.**

```go
package main

import "fmt"

func main() {
	scores := new(map[string]int)
	(*scores)["Ana"] = 90
	fmt.Println(*scores)
}
```

You'll see an error like this:

```text
panic: assignment to entry in nil map
```

`new` gives a pointer to the zero value of a map, and that's a nil map. Use `scores := make(map[string]int)` instead: `make` returns a map that is ready for writing.

**Looking for a way to free memory.**

```go
package main

import "fmt"

func main() {
	p := new(int)
	*p = 5
	fmt.Println(*p)
	free(p)
}
```

You'll see an error like this:

```text
./main.go:9:2: undefined: free
```

Go has no `free`. When nothing refers to a value any more, the garbage collector frees it. If a long-lived variable holds a big value you no longer need, set it to `nil` so the GC can collect it.

## ❓ Quiz

```quiz
- question: "What does `p := new(int)` give you?"
  options: ["An `int` with the value 0", "A `*int` that points to a new `int` with the value 0", "A nil pointer", "A compile error: `new` needs a struct"]
  answer: 1
  explanation: "`new(T)` creates a new zero value of type `T` and returns a pointer to it, so `*p` is 0."
- question: "Which types can `make` create?"
  options: ["Any type", "Only structs", "Slices, maps and channels", "Only pointers"]
  answer: 2
  explanation: "`make` builds slices, maps and channels, ready to use. For other types it is a compile error."
- question: "Why is it safe to return the address of a local variable in Go?"
  options: ["Escape analysis moves the variable to the heap", "Go copies the whole stack", "It's not safe; the program may crash", "The garbage collector stops while the function returns"]
  answer: 0
  explanation: "The compiler sees that the variable is used after the function returns, so it allocates it on the heap, where it lives as long as something refers to it."
- question: "When does the garbage collector free a value?"
  options: ["When the function that created it returns", "When you call `delete` on it", "After a fixed time", "When nothing in the program refers to it any more"]
  answer: 3
  explanation: "The GC frees values that can no longer be reached through any variable, pointer, slice or map."
- question: "What does `go build -gcflags=-m` show?"
  options: ["The memory used while the program runs", "The compiler's decisions, such as which values move to the heap", "All garbage collections", "Only compile errors"]
  answer: 1
  explanation: "`-m` asks the compiler to print its optimization decisions, including escape analysis (`moved to heap`, `escapes to heap`) and inlining."
```
