---
title: Functions as values
summary: "Store functions in variables, write functions without a name, pass them to other functions, and let them remember values with closures."
---

## 🎯 Goal

In Go, a function is a value, like a number or a string. You can store it in a variable, pass it to another function, and return it from one. This lets you write code that is flexible: one function that sorts, filters or retries can work with any rule you hand it.

In this lesson you will learn:

- store a function in a variable, and describe it with a function type
- write an anonymous function, a function without a name
- pass a function to another function as a callback
- write a function that returns a function
- use closures, functions that remember variables

## 📖 Explanation

### A function in a variable

Write a function's name without `()`, and you get the function itself instead of calling it:

```go
package main

import "fmt"

func double(n int) int {
	return n * 2
}

func square(n int) int {
	return n * n
}

func main() {
	change := double
	fmt.Println(change(5)) // 10

	change = square
	fmt.Println(change(5)) // 25

	fmt.Printf("%T\n", change) // func(int) int
}
```

`change := double` stores the function, and `change(5)` calls whatever function `change` holds right now.

`%T` shows the variable's **function type**: `func(int) int`, "a function that takes an `int` and returns an `int`". The type lists only the parameter and result types, not the names. Any function with the same types fits into `change`; a function with other types doesn't.

You can give a function type a name, like any other type:

```go
type Rule func(int) int
```

Now `Rule` can be used wherever `func(int) int` is meant, which keeps long types readable.

### Anonymous functions

A function doesn't need a name. A **function literal**, also called an **anonymous function**, is `func` with parameters and a body, written where you need it:

```go
package main

import "fmt"

func main() {
	half := func(n int) int {
		return n / 2
	}
	fmt.Println(half(10)) // 5

	func() {
		fmt.Println("runs right away")
	}()
}
```

- `half` holds a function that is written right there, inside `main`.
- The second literal has `()` right after its closing brace, so it's called immediately. This is useful for a few lines that belong together.

### Passing a function to a function

A parameter can have a function type. The function you pass is often called a **callback**: the other function calls it back when it needs it.

```go
package main

import "fmt"

func applyTwice(n int, f func(int) int) int {
	return f(f(n))
}

func double(n int) int {
	return n * 2
}

func main() {
	fmt.Println(applyTwice(3, double)) // 12

	fmt.Println(applyTwice(3, func(n int) int {
		return n + 10
	})) // 23
}
```

`applyTwice` doesn't know what `f` does; it only calls it twice. You decide the rule at the call: `double` gives `3 → 6 → 12`, and the anonymous function gives `3 → 13 → 23`.

A function that takes or returns other functions is called a **higher-order function**. The standard library has many. `strings.Map` calls your function for every rune of a string and builds a new string from the results:

```go
package main

import (
	"fmt"
	"strings"
)

func main() {
	hidden := strings.Map(func(r rune) rune {
		if r >= '0' && r <= '9' {
			return '*'
		}
		return r
	}, "PIN 4821, room 12")
	fmt.Println(hidden) // PIN ****, room **
}
```

Your function decides what happens to each character; `strings.Map` does the looping.

```check
question: "`func run(f func(string) int)`. Which function can you pass to `run`?"
options: ["`func(n int) string`", "`func(s string) int`", "`func(s string)`"]
answer: 1
explanation: "The parameter's type is `func(string) int`: one `string` in, one `int` out. Only the second function has exactly those types."
```

### Returning a function

A function can also create and return a function:

```go
package main

import "fmt"

func multiplier(factor int) func(int) int {
	return func(n int) int {
		return n * factor
	}
}

func main() {
	triple := multiplier(3)
	tenTimes := multiplier(10)
	fmt.Println(triple(5), tenTimes(5)) // 15 50
}
```

`multiplier(3)` returns a new function that multiplies by 3. Each call to `multiplier` makes a different function, with its own `factor`.

### Closures: functions that remember

The function returned by `multiplier` still uses `factor`, even after `multiplier` has returned. A function that uses variables from around it is a **closure**: it keeps those variables alive, and it can change them too:

```go
package main

import "fmt"

func counter() func() int {
	count := 0
	return func() int {
		count++
		return count
	}
}

func main() {
	nextID := counter()
	fmt.Println(nextID(), nextID(), nextID()) // 1 2 3

	other := counter()
	fmt.Println(other(), nextID()) // 1 4
}
```

- Each call of `nextID` adds 1 to the same `count`, so the numbers keep growing.
- `other` comes from a new call to `counter`, so it has its own `count`, starting from 0. The two counters don't affect each other.

Closures let a function keep a little state between calls, without a variable that the whole program can see.

### Putting it together

This program checks a list of scores with rules that you pass in:

```go
package main

import "fmt"

type Rule func(int) bool

func countMatching(rule Rule, scores ...int) int {
	count := 0
	for _, s := range scores {
		if rule(s) {
			count++
		}
	}
	return count
}

func atLeast(limit int) Rule {
	return func(score int) bool {
		return score >= limit
	}
}

func main() {
	passed := countMatching(atLeast(50), 72, 45, 90, 50, 31)
	excellent := countMatching(atLeast(90), 72, 45, 90, 50, 31)
	even := countMatching(func(s int) bool { return s%2 == 0 }, 72, 45, 90, 50, 31)
	fmt.Println(passed, excellent, even)
}
```

Output:

```text
3 1 3
```

- `Rule` names the function type `func(int) bool`, so the signatures stay short.
- `countMatching` is a higher-order function: it calls the rule for every score.
- `atLeast` returns a closure that remembers its `limit`, so `atLeast(50)` and `atLeast(90)` are two different rules.
- The anonymous function for even scores is written right at the call.

## 🛠 Try it

1. Store `strings.ToUpper` in a variable `shout` and print `shout("go")`. Expected output: `GO`
2. Write `func apply(n int, f func(int) int) int` that returns `f(n)`. Call it with `7` and an anonymous function that adds 1. Expected output: `8`
3. Write `func adder(step int) func() int` that returns a closure: each call adds `step` to a total that starts at 0, and returns the total. Create `byFive := adder(5)` and print three calls on one line. Expected output: `5 10 15`

:::solution
```go
package main

import (
	"fmt"
	"strings"
)

func apply(n int, f func(int) int) int {
	return f(n)
}

func adder(step int) func() int {
	total := 0
	return func() int {
		total += step
		return total
	}
}

func main() {
	// 1.
	shout := strings.ToUpper
	fmt.Println(shout("go"))

	// 2.
	fmt.Println(apply(7, func(n int) int {
		return n + 1
	}))

	// 3.
	byFive := adder(5)
	fmt.Println(byFive(), byFive(), byFive())
}
```

Output:

```text
GO
8
5 10 15
```
:::

## 🧾 Recap

- A function is a value: `change := double` stores it, and `change(5)` calls it; its type, like `func(int) int`, lists only parameter and result types.
- `func(n int) int { return n / 2 }` is an anonymous function, written where it's needed; `func() { ... }()` runs one right away.
- A callback is a function passed to another function; a function that takes or returns functions is a higher-order function, like `strings.Map`.
- A function can return a new function, such as `multiplier(3)`.
- A closure uses and keeps variables from around it, so each `counter()` has its own count.

## ⚠️ Common mistakes

**Calling the function instead of passing it.**

```go
package main

import "fmt"

func double(n int) int {
	return n * 2
}

func applyTwice(n int, f func(int) int) int {
	return f(f(n))
}

func main() {
	fmt.Println(applyTwice(3, double()))
}
```

You'll see an error like this:

```text
./main.go:14:28: not enough arguments in call to double
	have ()
	want (int)
./main.go:14:28: cannot use double() (value of type int) as func(int) int value in argument to applyTwice
```

`double()` tries to call the function right away: it lacks an argument, and its result would be an `int`, not a function. To pass the function itself, write its name without parentheses: `applyTwice(3, double)`.

**Passing a function with other types.**

```go
package main

import "fmt"

func applyTwice(n int, f func(int) int) int {
	return f(f(n))
}

func describe(n int) string {
	return fmt.Sprint("number ", n)
}

func main() {
	fmt.Println(applyTwice(3, describe))
}
```

You'll see an error like this:

```text
./main.go:14:28: cannot use describe (value of type func(n int) string) as func(int) int value in argument to applyTwice
```

`applyTwice` needs a `func(int) int`, but `describe` returns a `string`. The parameter and result types must match exactly.

**Calling a function variable that holds nothing.**

```go
package main

import "fmt"

func main() {
	var rule func(int) bool
	fmt.Println(rule(5))
}
```

You'll see an error like this:

```text
panic: runtime error: invalid memory address or nil pointer dereference
```

The zero value of a function variable is `nil`: no function at all. Assign a function before you call it, or check first: `if rule != nil { ... }`.

## ❓ Quiz

```quiz
- question: "What is the type of a function value, such as `f := strings.ToUpper`?"
  options: ["A `func` type made of its parameter and result types", "`string`, the type of its result", "`func`, the same type for every function", "It has no type; only its calls have one"]
  answer: 0
  explanation: "A function value's type lists what goes in and what comes out. `strings.ToUpper` has the type `func(string) string`."
- question: "What do the `(4)` after `func(n int) int { return n * n }(4)` do?"
  options: ["They set the function's result type", "They call the anonymous function right away with `4`", "They make 4 copies of the function", "They don't compile: a function literal can't be called"]
  answer: 1
  explanation: "A function literal is a value, and `(...)` after it calls it at once, like any other function."
- question: "`next := counter()` and `other := counter()`, where `counter` returns a closure that counts. Do `next` and `other` share one count?"
  options: ["Yes, there is one count for the whole program", "Yes, but each closure reads a copy of it", "No, a closure can't change variables around it", "No, each call to `counter` creates its own count"]
  answer: 3
  explanation: "The count is a local variable of `counter`, so every call creates a new one. Each closure keeps its own count alive."
- question: "What is a callback?"
  options: ["A function that calls itself", "A function passed to another function, which calls it when needed", "A function that returns two values", "A function without parameters"]
  answer: 1
  explanation: "You hand the function to another function, which calls it back, for example once for every item."
- question: "`func multiplier(k int) func(int) int { return func(n int) int { return n * k } }`. Why can the returned function still use `k` after `multiplier` returns?"
  options: ["Because Go runs `multiplier` again on every call", "Because `k` becomes a package-level variable", "Because the returned closure keeps `k` alive", "It can't: using `k` there doesn't compile"]
  answer: 2
  explanation: "A function that uses variables from around it is a closure. It keeps those variables alive as long as the closure exists."
```
