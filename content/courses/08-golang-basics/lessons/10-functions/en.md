---
title: Functions
summary: "Write your own functions: parameters, return values, several results at once, named results, and functions that take any number of arguments."
---

## 🎯 Goal

A **function** is a named piece of code you can run again and again. You've already called many, such as `fmt.Println` and `strconv.Atoi`, and in [The parts of a program](parts-of-a-program) you saw a first one of your own. Now you'll write them properly, so you can split a program into small parts that each do one job.

In this lesson you will learn:

- declare a function with parameters and a result
- return several values at once, and ignore the ones you don't need
- name the results of a function
- write a function that takes any number of arguments

## 📖 Explanation

### Declaring and calling a function

```go
package main

import "fmt"

func area(width, height int) int {
	return width * height
}

func main() {
	room := area(4, 5)
	fmt.Println(room)           // 20
	fmt.Println(area(2, 3) * 2) // 12
}
```

A function declaration has four parts:

- `func` and the function's **name**, `area`.
- The **parameters** in parentheses: the values the function needs. Each has a name and a type. When neighbours share a type, you can write it once: `width, height int` means `width int, height int`.
- The **result type** after the parentheses: `int`, the type of the value it gives back.
- The **body** in braces. `return` ends the function and hands the value back.

When you call `area(4, 5)`, the values `4` and `5` are the **arguments**: they go into `width` and `height`, in that order. A call is an expression, so you can use its result anywhere a value fits, like `area(2, 3) * 2`.

#### Parameters are copies

A parameter receives a **copy** of the argument. Changing it inside the function doesn't change the caller's variable:

```go
package main

import "fmt"

func addBonus(score int) {
	score += 10
	fmt.Println("inside:", score) // inside: 60
}

func main() {
	score := 50
	addBonus(score)
	fmt.Println("outside:", score) // outside: 50
}
```

`addBonus` has no result type, so it returns nothing; it only prints. To get the new value out, return it: `func addBonus(score int) int { return score + 10 }`, and then `score = addBonus(score)`.

### Returning several values

A function can return more than one value. List the result types in parentheses:

```go
package main

import "fmt"

func minMax(a, b int) (int, int) {
	if a < b {
		return a, b
	}
	return b, a
}

func main() {
	low, high := minMax(8, 3)
	fmt.Println(low, high) // 3 8

	_, biggest := minMax(15, 40)
	fmt.Println(biggest) // 40
}
```

- `return a, b` gives back two values, in the order of the result types.
- The caller receives them with two names: `low, high := minMax(8, 3)`.
- The blank name `_` throws away a result you don't need.

The most common use in Go is a result plus a sign of success. `strconv.Atoi` returns the number and an `error`. Your own functions can do the same with a `bool`:

```go
package main

import "fmt"

func percent(part, total int) (int, bool) {
	if total == 0 {
		return 0, false
	}
	return part * 100 / total, true
}

func main() {
	if p, ok := percent(18, 20); ok {
		fmt.Println(p, "%") // 90 %
	}
	_, ok := percent(5, 0)
	fmt.Println(ok) // false
}
```

The caller checks `ok` before it uses the result, so a division by zero never happens. The name `ok` for such a `bool` is a Go habit.

```check
question: "`func pair() (string, int) { return \"Ana\", 7 }`. Which line stores only the number?"
options: ["`n := pair()`", "`_, n := pair()`", "`n, _ := pair()`"]
answer: 1
explanation: "The results come in order: the string first, then the number. `_` throws away the string, and `n` gets `7`. `n := pair()` doesn't compile, because `pair` returns two values."
```

### Named results

You can give the results names, like parameters. They start at their zero value, and a `return` without values returns them as they are:

```go
package main

import "fmt"

func split(total, people int) (each, left int) {
	each = total / people
	left = total % people
	return
}

func main() {
	each, left := split(20, 3)
	fmt.Println(each, left) // 6 2
}
```

`each` and `left` are declared by the function's first line, so the body only assigns them. The bare `return` hands back their current values.

Named results are most useful as **documentation**: `(each, left int)` tells the reader what the two `int` values mean, which `(int, int)` doesn't. A bare `return` saves a little typing, but in a long function the reader has to search for what's returned.

:::tip
Name results when the names explain them. Still write `return each, left` in full, unless the function is only a few lines long.
:::

### Any number of arguments

A **variadic** function accepts any number of arguments of one type. Write `...` before the type of the last parameter:

```go
package main

import "fmt"

func sum(numbers ...int) int {
	total := 0
	for _, n := range numbers {
		total += n
	}
	return total
}

func main() {
	fmt.Println(sum(1, 2, 3)) // 6
	fmt.Println(sum(10))      // 10
	fmt.Println(sum())        // 0
}
```

Inside the function, `numbers` holds all the arguments as a list, which Go calls a **slice**. `range` goes through it, giving the position and the value of each item, like the characters of a string. You'll learn slices properly in a later lesson.

Only the **last** parameter can be variadic, so other parameters come first: `func greet(greeting string, names ...string)`. You've been using such a function all along: `fmt.Println` accepts any number of values.

```check
question: "Which declaration is NOT allowed?"
options: ["`func f(nums ...int)`", "`func f(label string, nums ...int)`", "`func f(nums ...int, label string)`"]
answer: 2
explanation: "Only the last parameter can be variadic. In the third one, `label` comes after `nums ...int`, so it doesn't compile."
```

### Putting it together

This program summarises a learner's quiz scores:

```go
package main

import "fmt"

func average(scores ...int) (avg int, ok bool) {
	if len(scores) == 0 {
		return 0, false
	}
	total := 0
	for _, s := range scores {
		total += s
	}
	return total / len(scores), true
}

func grade(score int) string {
	switch {
	case score >= 90:
		return "A"
	case score >= 75:
		return "B"
	default:
		return "C"
	}
}

func main() {
	if avg, ok := average(80, 95, 72, 100); ok {
		fmt.Println("average:", avg, "grade:", grade(avg))
	}
	if _, ok := average(); !ok {
		fmt.Println("no scores yet")
	}
}
```

Output:

```text
average: 86 grade: B
no scores yet
```

- `average` is variadic, so it takes any number of scores. `len(scores)` gives how many there are.
- Its named results, `avg` and `ok`, document what it returns. It still returns them explicitly.
- `grade` has one parameter and one result, and returns from inside the `switch`.

## 🛠 Try it

1. Write `func double(n int) int` and print `double(21)`. Expected output: `42`
2. Write `func divide(a, b int) (int, bool)` that returns `false` when `b` is 0. Print the results of `divide(10, 3)` and then of `divide(1, 0)`. Expected output: `3 true` and then `0 false` on the next line.
3. Write a variadic `func longest(words ...string) int` that returns the length of the longest word. Print `longest("go", "gopher", "map")`. Expected output: `6`

:::solution
```go
package main

import "fmt"

func double(n int) int {
	return n * 2
}

func divide(a, b int) (int, bool) {
	if b == 0 {
		return 0, false
	}
	return a / b, true
}

func longest(words ...string) int {
	best := 0
	for _, w := range words {
		if len(w) > best {
			best = len(w)
		}
	}
	return best
}

func main() {
	// 1.
	fmt.Println(double(21))

	// 2.
	fmt.Println(divide(10, 3))
	fmt.Println(divide(1, 0))

	// 3.
	fmt.Println(longest("go", "gopher", "map"))
}
```

Output:

```text
42
3 true
0 false
6
```

`fmt.Println(divide(10, 3))` passes both results straight to `Println`, which accepts any number of values.
:::

## 🧾 Recap

- `func area(width, height int) int { return width * height }` declares a function; neighbours of the same type share it: `width, height int`.
- Parameters are copies: changing one doesn't change the caller's variable, so return the new value instead.
- `(int, bool)` returns two values; receive them with `a, b := f()`, and skip one with `_`.
- Named results, `(each, left int)`, start at their zero value and document what the function returns.
- `func sum(numbers ...int)` takes any number of arguments as a slice; only the last parameter can be variadic.

## ⚠️ Common mistakes

**Forgetting a `return` on one path.**

```go
package main

import "fmt"

func sign(n int) string {
	if n >= 0 {
		return "positive"
	}
}

func main() {
	fmt.Println(sign(5))
}
```

You'll see an error like this:

```text
./main.go:9:1: missing return
```

When `n` is negative, the function reaches its end without returning a value. Every path must end with a `return`: add `return "negative"` after the `if`.

**Calling a function with the wrong number of arguments.**

```go
package main

import "fmt"

func area(width, height int) int {
	return width * height
}

func main() {
	fmt.Println(area(4))
}
```

You'll see an error like this:

```text
./main.go:10:19: not enough arguments in call to area
	have (number)
	want (int, int)
```

`area` needs two arguments, and they must match the parameters in order and type. Write `area(4, 5)`.

**Receiving one value from a function that returns two.**

```go
package main

import "fmt"

func minMax(a, b int) (int, int) {
	if a < b {
		return a, b
	}
	return b, a
}

func main() {
	low := minMax(8, 3)
	fmt.Println(low)
}
```

You'll see an error like this:

```text
./main.go:13:9: assignment mismatch: 1 variable but minMax returns 2 values
```

You must receive every result. Use `_` for the one you don't need: `low, _ := minMax(8, 3)`.

## ❓ Quiz

```quiz
- question: "You pass an `int` variable to a function, and the function assigns a new value to its parameter. What happens to your variable?"
  options: ["It gets the new value too", "It stays the same: the parameter is a copy", "It doesn't compile: parameters are read-only", "It gets the new value when the function returns"]
  answer: 1
  explanation: "Go passes arguments by value: the parameter is a copy of your variable. Changing the copy doesn't change the original."
- question: "Which is a correct way to call `func greet(greeting string, names ...string)`?"
  options: ["`greet(5, \"Ana\")`", "`greet()`", "`greet(\"Hi\", 1, 2)`", "`greet(\"Hi\", \"Ana\", \"Bo\")`"]
  answer: 3
  explanation: "The first argument is the greeting string; after it, any number of strings, including none. `greet()` lacks the greeting, and `5`, `1` and `2` aren't strings."
- question: "In a function with named results, what does a bare `return` give back?"
  options: ["The current values of the named results", "Zero values, whatever the body assigned", "Nothing: the caller gets no values", "It doesn't compile: `return` needs values"]
  answer: 0
  explanation: "Named results are variables of the function. A bare `return` hands back their current values; any result never assigned keeps its zero value."
- question: "Can you call `func sum(nums ...int) int` with no arguments, as `sum()`?"
  options: ["No, a variadic parameter needs at least one argument", "Yes, and `nums` simply has no items", "Yes, and `nums` holds one `0`", "Only if you write `sum(nil)`"]
  answer: 1
  explanation: "A variadic parameter accepts any number of arguments, including none. With none, `nums` has no items: `len(nums)` is `0`."
- question: "Why does `low := minMax(8, 3)` not compile when `minMax` returns two values?"
  options: ["Because `:=` can't be used with functions", "Because the arguments are in the wrong order", "Because every result must be received; use `low, _ :=`", "Because `minMax` needs named results"]
  answer: 2
  explanation: "A function with two results gives back two values, and you need a name (or `_`) for each of them."
```
