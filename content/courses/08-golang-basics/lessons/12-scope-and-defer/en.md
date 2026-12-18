---
title: Scope and defer
summary: "Know where a name can be used, avoid accidentally hiding a variable, and run clean-up code at the end of a function with defer."
---

## 🎯 Goal

You've seen that a variable from an `if` short statement disappears after the `if`, and that a closure can still use variables around it. Both follow one rule: **scope**, the part of the code where a name can be used. In this lesson you learn that rule, a trap it creates, and `defer`, which runs code when a function ends.

In this lesson you will learn:

- tell which block a name belongs to, and where you can use it
- spot shadowing, when an inner variable hides an outer one
- run clean-up code at the end of a function with `defer`
- predict when the arguments of a deferred call are evaluated

## 📖 Explanation

### Blocks

A **block** is the code between `{` and `}`. Blocks sit inside each other, like boxes inside boxes:

```go
package main

import "fmt"

var visits = 0 // package block: the whole package can use it

func main() {
	name := "Ana" // function block: all of main
	for i := range 2 {
		bonus := i * 10 // loop block: only inside the loop
		visits++
		fmt.Println(name, i, bonus)
	}
	fmt.Println("visits:", visits)
}
```

Output:

```text
Ana 0 0
Ana 1 10
visits: 2
```

| Name | Declared in | Can be used in |
|---|---|---|
| `visits` | the package, outside every function | every function of the package |
| `name` | the body of `main` | the rest of `main`, including the loop |
| `i` | the `for` statement | only the loop |
| `bonus` | the loop body | only the loop body |

`if`, `else`, `switch` cases and `for` loops all create their own blocks. So do names declared in their short statements, like `i` here or `err` in `if n, err := ...; err != nil`. Above everything there is the **universe block**: the predeclared names like `int`, `true` and `len`, which work everywhere.

### Lexical scope

A name can be used from the point where it's declared to the end of its block, **including all blocks inside it**. That's why the loop can use `name`, but code after the loop can't use `bonus`. This is called **lexical scope**: you can tell where a name works by reading the code, without running it.

It's also why closures work, as you saw in the last lesson: a function literal is a block inside the outer function, so it can use the outer function's variables.

```check
question: "A variable `total` is declared inside the body of a `for` loop. Where can you use it?"
options: ["Anywhere in the function", "Only inside the loop body, after its declaration", "Only after the loop"]
answer: 1
explanation: "A name's scope ends with the block it's declared in. The loop body is that block, so `total` is gone after the loop."
```

### Shadowing

An inner block may declare a name that already exists outside. The inner name then **shadows** the outer one: inside the block, the name means the new variable, and the outer one is hidden.

```go
package main

import "fmt"

func main() {
	level := 1
	if level < 5 {
		level := 10
		fmt.Println("inside:", level) // inside: 10
	}
	fmt.Println("outside:", level) // outside: 1
}
```

`level := 10` uses `:=`, so it declares a **new** variable called `level`, which lives only in the `if` block. The outer `level` is never changed. When the block ends, the name means the outer variable again.

To change the outer variable, assign with `=` instead: `level = 10`.

:::warning
Shadowing is legal, so the compiler doesn't stop you. It's a common source of bugs: one `:` too many, and your change disappears at the end of the block. When a value "doesn't stick", look for a `:=` that should be `=`.
:::

### defer

`defer` schedules a function call to run **when the surrounding function ends**, no matter which `return` ends it:

```go
package main

import "fmt"

func lesson(name string) {
	fmt.Println("open", name)
	defer fmt.Println("close", name)

	if name == "" {
		fmt.Println("no name")
		return
	}
	fmt.Println("study", name)
}

func main() {
	lesson("loops")
	lesson("")
}
```

Output:

```text
open loops
study loops
close loops
open 
no name
close 
```

`defer fmt.Println("close", name)` doesn't print right away. It prints as `lesson` ends, after "study", and also after the early `return` in the second call.

This makes `defer` ideal for **clean-up**: write the closing step right after the opening step, and Go makes sure it runs. You'll use it later to close files and network connections, and to unlock shared data.

#### Several defers run in reverse order

When a function defers several calls, they run **last in, first out**, like a stack of plates:

```go
package main

import "fmt"

func main() {
	defer fmt.Println("first deferred")
	defer fmt.Println("second deferred")
	fmt.Println("body")
}
```

Output:

```text
body
second deferred
first deferred
```

The reverse order makes sense for clean-up: what was opened last is closed first.

### When the arguments are evaluated

The arguments of a deferred call are evaluated **when the `defer` line runs**, not when the call happens later:

```go
package main

import "fmt"

func main() {
	score := 10
	defer fmt.Println("deferred:", score)

	score = 99
	fmt.Println("now:", score)
}
```

Output:

```text
now: 99
deferred: 10
```

At the `defer` line, `score` is `10`, so `10` is stored for later. Changing `score` afterwards doesn't affect the deferred call.

If you want the value at the end, defer a **closure** instead. It reads the variable when it runs:

```go
package main

import "fmt"

func main() {
	score := 10
	defer func() {
		fmt.Println("deferred:", score)
	}()

	score = 99
}
```

Output:

```text
deferred: 99
```

```check
question: "When are the arguments of a deferred call like `defer fmt.Println(x)` evaluated?"
options: ["When the function ends", "At the `defer` line", "Each time `x` changes"]
answer: 1
explanation: "Go evaluates the arguments right away, at the `defer` line, and keeps them. Later changes to `x` don't matter; only a deferred closure reads the new value."
```

### Putting it together

This program runs the steps of a task and reports how many it finished:

```go
package main

import "fmt"

var finished = 0

func step(name string) {
	fmt.Println("start", name)
	defer fmt.Println("end", name)

	if name == "deploy" {
		fmt.Println("skipped", name)
		return
	}
	finished++
}

func main() {
	defer func() {
		fmt.Println("finished steps:", finished)
	}()

	step("build")
	step("test")
	step("deploy")
}
```

Output:

```text
start build
end build
start test
end test
start deploy
skipped deploy
end deploy
finished steps: 2
```

- `finished` is in the package block, so both `step` and `main` can use it.
- Each `step` prints its "end" line through `defer`, even when it returns early.
- `main` defers a closure, so it reports the final value of `finished`, after all three steps.

## 🛠 Try it

1. Declare `color := "red"` in `main`. Inside an `if true { ... }` block, declare a new `color := "blue"` and print it. After the block, print `color` again. Expected output: `blue` and then `red` on the next line.
2. After that, add a second `if true { ... }` block that changes the outer `color` to `"green"` with `=`. Print `color` after the block. Expected output: `green`
3. Write a function `countdown()` that defers `fmt.Println("liftoff")` and then prints `3`, `2` and `1` with a loop. Expected output: `3`, `2`, `1` and `liftoff`, each on its own line.

:::solution
```go
package main

import "fmt"

func countdown() {
	defer fmt.Println("liftoff")
	for i := 3; i >= 1; i-- {
		fmt.Println(i)
	}
}

func main() {
	// 1.
	color := "red"
	if true {
		color := "blue"
		fmt.Println(color)
	}
	fmt.Println(color)

	// 2.
	if true {
		color = "green"
	}
	fmt.Println(color)

	// 3.
	countdown()
}
```

Output:

```text
blue
red
green
3
2
1
liftoff
```
:::

## 🧾 Recap

- A block is the code between `{` and `}`; names live in the package block, a function, or a smaller block such as an `if` or a loop.
- A name can be used from its declaration to the end of its block, including inner blocks: that's lexical scope.
- `:=` in an inner block declares a new variable that shadows the outer one; use `=` to change the outer variable.
- `defer f()` runs `f` when the surrounding function ends, even after an early `return`; several defers run last in, first out.
- A deferred call's arguments are evaluated at the `defer` line; a deferred closure reads variables when it runs.

## ⚠️ Common mistakes

**Changing a copy by accident with `:=`.**

```go
package main

import "fmt"

func main() {
	result := "unknown"
	score := 72
	if score >= 50 {
		result := "passed"
		fmt.Println("inside:", result) // inside: passed
	}
	fmt.Println("result:", result) // result: unknown
}
```

There's no error, but `result` is still `unknown` after the `if`. `result := "passed"` declares a new variable in the `if` block. Write `result = "passed"` to change the outer one.

**Using a variable after its block has ended.**

```go
package main

import "fmt"

func main() {
	for i := range 3 {
		last := i
		fmt.Println(last)
	}
	fmt.Println(last)
}
```

You'll see an error like this:

```text
./main.go:10:14: undefined: last
```

`last` lives only inside the loop body. To use it afterwards, declare it before the loop (`last := 0`) and assign it inside with `last = i`.

**Expecting a deferred call to see a later value.**

```go
package main

import "fmt"

func main() {
	total := 0
	defer fmt.Println("total:", total)
	for i := 1; i <= 3; i++ {
		total += i
	}
}
```

There's no error, but it prints `total: 0`, not `total: 6`. The argument is evaluated at the `defer` line. Defer a closure to print the final value: `defer func() { fmt.Println("total:", total) }()`.

## ❓ Quiz

```quiz
- question: "A function has a variable `x`. What does `x := 2` inside an `if` block of that function do?"
  options: ["It assigns 2 to the outer `x`", "It creates a new `x` that shadows the outer one inside the block", "It doesn't compile: `x` is already declared", "It replaces the outer `x` for the rest of the function"]
  answer: 1
  explanation: "`:=` in an inner block declares a new variable. It hides the outer `x` until the block ends; the outer `x` doesn't change."
- question: "A function defers several calls. In which order do they run?"
  options: ["Last in, first out: the last deferred call runs first", "In the order they were deferred", "In random order", "All at the same time"]
  answer: 0
  explanation: "Deferred calls are kept like a stack. When the function ends, the most recent one runs first."
- question: "When does a deferred call run?"
  options: ["Immediately", "At the end of the current block", "When the surrounding function ends, by any `return`", "Only when the program ends"]
  answer: 2
  explanation: "A deferred call runs as the function that deferred it returns, whether by reaching the end or by an early `return`."
- question: "`defer func() { fmt.Println(n) }()` and `n` changes later. Which value of `n` does the closure print?"
  options: ["The value at the `defer` line", "The value when the deferred call runs", "Always the zero value of `n`", "It doesn't compile: closures can't be deferred"]
  answer: 1
  explanation: "A deferred closure has no arguments to evaluate early. It reads `n` when it runs, so it sees the final value."
- question: "A variable is declared at package level, outside any function. Where can you use it?"
  options: ["Only in `main`", "Only in the function written right after it", "In every function of the package", "Only in the file's first function"]
  answer: 2
  explanation: "A name in the package block is visible to all functions of the package."
```
