---
title: Panic and recover
summary: "Understand what a panic does, how it travels up through your functions, how to stop it with recover, and when a panic is the right tool."
---

## 🎯 Goal

You've already seen programs stop with `panic: ...` on a nil map or a wrong index. In [Error handling](error-handling) you handled problems with error values. This lesson explains the other mechanism: what a panic really does, how to catch one, and why you should use it rarely.

In this lesson you will learn:

- explain what happens when a program panics
- call `panic` yourself for situations that should never happen
- follow a panic as it travels up through the calling functions
- stop a panic with `recover` and turn it into an error
- choose between a panic and an error

## 📖 Explanation

### What a panic is

A **panic** is Go's way to say "something went so wrong that this code can't go on". You've met several panics already. The Go runtime raises them itself:

| Cause | First line of the message | Lesson |
|---|---|---|
| Dividing an integer by `0` | `panic: runtime error: integer divide by zero` | 8.05 |
| Using a `nil` pointer | `panic: runtime error: invalid memory address or nil pointer dereference` | 8.14 |
| A wrong index | `panic: runtime error: index out of range [5] with length 3` | 8.15 |
| Writing to a `nil` map | `panic: assignment to entry in nil map` | 8.17 |
| A failed type assertion | `panic: interface conversion: interface {} is int, not string` | 8.22 |

All of them are **bugs** in the program, not problems with the outside world. A missing file or a wrong user input is normal; you handle those with errors ([Error handling](error-handling)). A panic means the code itself is wrong.

### Calling panic yourself

You can start a panic with the built-in function `panic`. It takes one value of any type, usually a string or an error:

```go
package main

import "fmt"

func level(n int) string {
	if n < 1 || n > 3 {
		panic(fmt.Sprintf("invalid level %d", n))
	}
	return []string{"easy", "medium", "hard"}[n-1]
}

func main() {
	fmt.Println(level(2))
	fmt.Println(level(5))
	fmt.Println("done")
}
```

The program prints `medium`, then stops. You'll see an error like this:

```text
panic: invalid level 5

goroutine 1 [running]:
```

- The first line is `panic:` followed by the value you passed.
- `goroutine 1 [running]:` starts the **stack trace**: the list of functions that were running, with file names and line numbers. Read it from the top to find where the panic happened. A **goroutine** is a function running on its own; `main` runs in goroutine 1.
- `done` is never printed. The program ends with exit status 2, and `go run` prints `exit status 2` at the end.

### How a panic travels

When a function panics, it stops right there. But it doesn't vanish without a trace: Go runs its **deferred calls** ([Scope and defer](scope-and-defer)), then returns to the caller, which also stops and runs its deferred calls, and so on up to `main`:

```go
package main

import "fmt"

func inner() {
	defer fmt.Println("inner: deferred")
	fmt.Println("inner: start")
	var scores map[string]int
	scores["ana"] = 10
	fmt.Println("inner: end")
}

func outer() {
	defer fmt.Println("outer: deferred")
	fmt.Println("outer: start")
	inner()
	fmt.Println("outer: end")
}

func main() {
	outer()
	fmt.Println("main: end")
}
```

You'll see an error like this:

```text
outer: start
inner: start
inner: deferred
outer: deferred
panic: assignment to entry in nil map

goroutine 1 [running]:
```

None of the "end" lines are printed, but every deferred call runs. This is called **unwinding**: the panic climbs up the call stack, one function at a time. When it leaves `main`, the program crashes. That's why deferred clean-up is safe: it runs even when something panics.

```check
question: "A function panics and nobody recovers. Which code still runs before the program crashes?"
options: ["The rest of the function after `panic`", "Nothing at all", "The deferred calls of that function and of each caller up to `main`", "Only the deferred calls in `main`"]
answer: 2
explanation: "A panic stops the function at once, but unwinding runs the deferred calls of every function on the way up to `main`. Code after `panic` never runs."
```

### Stopping a panic with recover

The built-in function `recover` stops a panic. It works only **inside a deferred function**, because during a panic deferred calls are the only code that still runs:

```go
package main

import "fmt"

func risky() {
	defer func() {
		if r := recover(); r != nil {
			fmt.Println("recovered:", r)
		}
	}()
	fmt.Println("start")
	panic("something broke")
}

func main() {
	risky()
	fmt.Println("main goes on")
}
```

Output:

```text
start
recovered: something broke
main goes on
```

- `recover()` returns the value that was passed to `panic`, here the string `"something broke"`. Its type is `any` ([More about interfaces](advanced-interfaces)), because `panic` accepts any value.
- After `recover`, the panic is over. `risky` returns normally to `main`, which goes on.
- When there is no panic, `recover()` returns `nil`. That's why the code checks `r != nil`.
- The rest of `risky` after the `panic` line never runs. `recover` saves the caller, not the function that panicked.

:::note
`recover` must be called **directly** by the deferred function. Called anywhere else, for example at the top of `main`, it returns `nil` and does nothing. Also, `recover` only catches panics in its own goroutine.
:::

### Turning a panic into an error

Often you want the caller to get a normal error instead of a crash. You can do it with a deferred `recover` and a **named result** ([Functions](functions)):

```go
package main

import "fmt"

func divide(a, b int) (result int, err error) {
	defer func() {
		if r := recover(); r != nil {
			err = fmt.Errorf("divide %d by %d: %v", a, b, r)
		}
	}()
	return a / b, nil
}

func main() {
	fmt.Println(divide(10, 2))
	fmt.Println(divide(1, 0))
}
```

Output:

```text
5 <nil>
0 divide 1 by 0: runtime error: integer divide by zero
```

The trick is the name `err`. The deferred function runs after the `return` line, but before the caller gets the results. Because the result has a name, the deferred closure can change it, and the caller receives the new `err`. `a / b` panicked, so `result` was never set and stays `0`. `%v` prints the panic value; runtime panics print as text like `runtime error: integer divide by zero`.

:::warning
In real code, check `b == 0` and return an error before dividing. Use this pattern at a **boundary**: around code you don't control, or so that one broken task doesn't stop a whole program. Don't use it to hide your own bugs.
:::

### Panic or error?

Use an **error** for everything that can normally go wrong: bad input, a missing file, a network problem. The caller can react to it, as you saw in [Error handling](error-handling). Use a **panic** only when continuing makes no sense:

- **A programmer's bug:** a value that "can't happen", like `level(5)` when the code only ever creates levels 1 to 3.
- **Setup that must work:** a `Must...` function. It returns the result directly and panics instead of returning an error.

The standard library has several `Must` functions. `regexp.MustCompile` compiles a pattern for checking text, and panics if the pattern itself is invalid. You'll see it in the next program. The pattern is written in the code, so if it's wrong, it's a bug that you'll see the first time you run the program. A `Must` function saves you an `if err != nil` that could only ever fail because of a typo. Never call it with patterns that come from users: use `regexp.Compile`, which returns an error.

`os.Exit(1)` stops the program at once with the given exit code, and it **skips deferred calls**. Even `defer fmt.Println("bye")` in `main` doesn't print. A panic runs deferred calls; `os.Exit` doesn't.

### Putting it together

A small program describes course codes. `describe` has a bug, but a deferred `recover` turns its panic into an error, so the other codes are still handled:

```go
package main

import (
	"fmt"
	"regexp"
)

var codeRE = regexp.MustCompile(`^[A-Z]{2}-\d{3}$`)

func describe(code string) string {
	status := "invalid"
	if codeRE.MatchString(code) {
		status = "valid"
	}
	return code[:2] + " " + status
}

func safeDescribe(code string) (out string, err error) {
	defer func() {
		if r := recover(); r != nil {
			err = fmt.Errorf("describe %q: %v", code, r)
		}
	}()
	return describe(code), nil
}

func main() {
	for _, code := range []string{"GO-101", "go-1", "G"} {
		out, err := safeDescribe(code)
		if err != nil {
			fmt.Println("error:", err)
			continue
		}
		fmt.Println(out)
	}
}
```

Output:

```text
GO valid
go invalid
error: describe "G": runtime error: slice bounds out of range [:2] with length 1
```

- `regexp.MustCompile` runs once at start-up. Its pattern is fixed, so a panic there could only mean a typo.
- `describe` has a bug: `code[:2]` panics for a code shorter than 2 bytes.
- `safeDescribe` recovers and sets the named result `err`, so `main` gets an ordinary error and goes on with the next code.
- The bug is still there. The error message tells you where to look; the real fix is to check `len(code)` in `describe`.

## 🛠 Try it

1. Write `func mustPositive(n int) int` that returns `n`, or panics with `fmt.Sprintf("not positive: %d", n)` when `n <= 0`. Write `func demo()` with a deferred `recover` that prints `recovered:` and the value. In `demo`, print `mustPositive(5)` and then `mustPositive(-3)`. Call `demo()` from `main`. Expected output: `5`, then `recovered: not positive: -3`.
2. Write `func safeIndex(s []string, i int) (v string, err error)` that returns `s[i]`, and turns a panic into the error `index <i>: <panic value>`. With `names := []string{"Ana", "Bo", "Cy"}`, print the result for `1` and for `5`: the value, or `error:` and the error. Expected output: `Bo`, then `error: index 5: runtime error: index out of range [5] with length 3`.
3. In `demo`, before the `recover` defer, add `defer fmt.Println("demo: clean-up")`. Run it and check the order. Expected output: `5`, `recovered: not positive: -3`, then `demo: clean-up`.

:::solution
```go
package main

import "fmt"

// 1.
func mustPositive(n int) int {
	if n <= 0 {
		panic(fmt.Sprintf("not positive: %d", n))
	}
	return n
}

func demo() {
	defer fmt.Println("demo: clean-up") // 3.
	defer func() {
		if r := recover(); r != nil {
			fmt.Println("recovered:", r)
		}
	}()
	fmt.Println(mustPositive(5))
	fmt.Println(mustPositive(-3))
}

// 2.
func safeIndex(s []string, i int) (v string, err error) {
	defer func() {
		if r := recover(); r != nil {
			err = fmt.Errorf("index %d: %v", i, r)
		}
	}()
	return s[i], nil
}

func main() {
	// 1.
	demo()

	// 2.
	names := []string{"Ana", "Bo", "Cy"}
	for _, i := range []int{1, 5} {
		v, err := safeIndex(names, i)
		if err != nil {
			fmt.Println("error:", err)
		} else {
			fmt.Println(v)
		}
	}
}
```

Output:

```text
5
recovered: not positive: -3
demo: clean-up
Bo
error: index 5: runtime error: index out of range [5] with length 3
```
:::

## 🧾 Recap

- A panic stops the program with `panic:`, the value, and a stack trace; the runtime panics on bugs, and `panic(value)` starts one yourself.
- A panic stops the current function, runs its deferred calls, and unwinds up through the callers until the program crashes.
- `recover()` inside a deferred function stops the panic and returns the panic value as an `any`; it returns `nil` when there is no panic.
- A deferred `recover` that sets a named `err` result turns a panic into an ordinary error.
- Return errors for things that can normally go wrong; panic only for bugs and `Must...` setup; `os.Exit` skips deferred calls.

## ⚠️ Common mistakes

**Calling recover outside a deferred function.**

```go
package main

import "fmt"

func main() {
	if r := recover(); r != nil {
		fmt.Println("recovered:", r)
	}
	panic("boom")
}
```

You'll see an error like this:

```text
panic: boom

goroutine 1 [running]:
```

When `recover` runs here, there is no panic yet, so it returns `nil`. Put it in a deferred function: `defer func() { if r := recover(); r != nil { ... } }()`.

**Setting an unnamed error in the deferred function.**

```go
package main

import "fmt"

func divide(a, b int) (int, error) {
	var err error
	defer func() {
		if r := recover(); r != nil {
			err = fmt.Errorf("%v", r)
		}
	}()
	return a / b, err
}

func main() {
	fmt.Println(divide(1, 0)) // 0 <nil>
}
```

There's no error, but the caller gets `0 <nil>`: the panic is hidden and no error comes back. The closure changes a local variable, not the result. Name the results, `(result int, err error)`, so the deferred function can change what the caller receives.

**Panicking on normal bad input.**

```go
package main

import (
	"fmt"
	"strconv"
)

func main() {
	age, err := strconv.Atoi("abc")
	if err != nil {
		panic(err)
	}
	fmt.Println(age)
}
```

You'll see an error like this:

```text
panic: strconv.Atoi: parsing "abc": invalid syntax

goroutine 1 [running]:
```

A user typing `abc` is normal, not a bug, and it shouldn't crash the program. Print a helpful message and ask again, or return the error to the caller.

## ❓ Quiz

```quiz
- question: "A function panics. What happens to the calls it deferred before the panic?"
  options: ["They are skipped", "They still run, in last-in, first-out order", "Only the first one runs", "They run after the program crashes"]
  answer: 1
  explanation: "During a panic, Go runs the deferred calls of each function it unwinds through, in the usual LIFO order. That's why deferred clean-up is safe."
- question: "Where does `recover()` stop a panic?"
  options: ["Anywhere in the function that panics", "Only in `main`", "Anywhere after the `panic` line", "Only when called directly in a deferred function"]
  answer: 3
  explanation: "During a panic, only deferred calls still run, so `recover` must be called directly by a deferred function. Anywhere else it returns `nil`."
- question: "What does `recover()` return when there is no panic?"
  options: ["`nil`", "An empty string", "An error", "It panics itself"]
  answer: 0
  explanation: "Without a panic, `recover` returns `nil`. That's why code checks `if r := recover(); r != nil`."
- question: "Which is a good place for a panic?"
  options: ["The user typed a wrong date", "A config file is missing", "`regexp.MustCompile` with a pattern written in the code", "A web server didn't answer"]
  answer: 2
  explanation: "A wrong fixed pattern is a programmer's bug, found on the first run. The other cases can normally go wrong, so they should be errors."
- question: "What happens to deferred calls when the program calls `os.Exit`?"
  options: ["They run first, then the program exits", "They are skipped", "Only the ones in `main` run", "They run like during a panic"]
  answer: 1
  explanation: "`os.Exit` stops the program at once and skips all deferred calls. A panic runs them; `os.Exit` doesn't."
```
