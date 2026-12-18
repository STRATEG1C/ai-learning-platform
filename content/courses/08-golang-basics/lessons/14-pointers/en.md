---
title: Pointers
summary: "Use the address of a variable to read and change it from another place, avoid nil pointers, and let a function change the caller's variable."
---

## 🎯 Goal

In [Functions](functions) you saw that a function gets a **copy** of each argument, so it can't change the caller's variable. A **pointer** solves this: instead of the value, you pass the place where the value lives. Pointers are everywhere in Go code, so it's worth learning them well early.

In this lesson you will learn:

- get the address of a variable with `&` and store it in a pointer
- read and change a value through a pointer with `*`
- recognise a `nil` pointer and avoid the panic it causes
- let a function change the caller's variable by passing a pointer
- return a pointer from a function and compare pointers

## 📖 Explanation

### Addresses and the `&` operator

Every variable is stored somewhere in the computer's memory. The place where it's stored is its **address**, a number that points to it. The `&` operator gives you the address of a variable:

```go
package main

import "fmt"

func main() {
	score := 50
	p := &score

	fmt.Println(score)    // 50
	fmt.Println(p)        // an address, like 0xc000012080
	fmt.Printf("%T\n", p) // *int
}
```

`p` is a **pointer**: a variable that holds the address of another variable. We say "`p` points to `score`".

The type of `p` is `*int`, read as "pointer to int". A `*int` can only point to an `int`, a `*string` only to a `string`, and so on. The address itself is different on every run and every computer, so you'll rarely print it.

You can also declare a pointer with `var`:

```go
var p *int
```

### Reading and changing through a pointer

To get the value a pointer points to, put `*` in front of it. This is called **dereferencing**:

```go
package main

import "fmt"

func main() {
	score := 50
	p := &score

	fmt.Println(*p) // 50

	*p = 80
	fmt.Println(score) // 80

	*p += 5
	fmt.Println(score) // 85
}
```

`*p` means "the variable that `p` points to". Here that variable is `score`, so `*p = 80` changes `score` itself. `p` and `score` are two ways to reach the same value.

So `*` has two jobs, and the place tells you which one:

| Code | Where | Meaning |
|---|---|---|
| `*int` | in a type | "pointer to int" |
| `*p` | in an expression | "the value `p` points to" |
| `&score` | in an expression | "the address of `score`" |

:::note
Go has no **pointer arithmetic**: you can't write `p + 1` to move to the next place in memory, as you can in C. A pointer only points to one variable, which makes Go pointers much safer.
:::

```check
question: "`p := &x`. What does `*p = 7` do?"
options: ["It makes `p` point to the number 7", "It writes 7 into `x`, the variable `p` points to", "It stores the address 7 in `p`", "It doesn't compile"]
answer: 1
explanation: "`*p` is the variable that `p` points to. Assigning to `*p` changes `x` itself; `p` still holds the same address."
```

### The nil pointer

The zero value of a pointer is `nil`: it points to nothing.

```go
package main

import "fmt"

func main() {
	var p *int
	fmt.Println(p)        // <nil>
	fmt.Println(p == nil) // true
}
```

Reading or writing through a `nil` pointer has no variable to reach, so the program stops with a panic:

```go
package main

import "fmt"

func main() {
	var p *int
	fmt.Println(*p)
}
```

You'll see an error like this:

```text
panic: runtime error: invalid memory address or nil pointer dereference
```

It's the same panic you saw in [Functions as values](function-values) when calling a `nil` function. When a pointer may be `nil`, check it first:

```go
if p != nil {
	fmt.Println(*p)
}
```

### Passing a pointer to a function

Here is the example from [Functions](functions) again, but now the function takes a `*int`:

```go
package main

import "fmt"

func addBonus(score *int) {
	*score += 10
}

func main() {
	score := 50
	addBonus(&score)
	fmt.Println(score) // 60
}
```

The parameter is still a copy, but now it's a copy of the **address**. Both the copy and the original address point to the same variable, so `*score += 10` changes the caller's `score`.

```flow
- icon: code
  title: "main: score := 50"
  text: "The variable lives at some address."
- icon: zap
  title: "addBonus(&score)"
  text: "The function gets a copy of the address, not of 50."
- icon: wrench
  title: "*score += 10"
  text: "It writes through the address into main's variable."
- icon: flag
  title: "main prints 60"
  text: "The change is visible after the call."
```

The `&` at the call is a useful signal for the reader: "this function may change my variable".

This is also how a function can change **two** variables at once, like swapping them:

```go
package main

import "fmt"

func swap(a, b *int) {
	*a, *b = *b, *a
}

func main() {
	x, y := 1, 2
	swap(&x, &y)
	fmt.Println(x, y) // 2 1
}
```

:::tip
Don't reach for a pointer by default. If a function only computes a new value, return it: `score = withBonus(score)` is often clearer than `addBonus(&score)`. Use a pointer when the function really needs to change the caller's variable. Later you'll also pass pointers to avoid copying large structs ([Structs](structs)).
:::

### Returning a pointer and comparing pointers

A function can return a pointer to its own local variable:

```go
package main

import "fmt"

func newCounter(start int) *int {
	count := start
	return &count
}

func main() {
	c := newCounter(10)
	*c++
	fmt.Println(*c) // 11
}
```

In some languages this is a bug, because the local variable is gone when the function ends. In Go it's **safe**: Go sees that the variable is still used and keeps it alive as long as a pointer points to it. You'll see how this works in [Memory management](memory).

Two pointers are equal with `==` when they point to the **same variable**, not when the values are equal:

```go
package main

import "fmt"

func main() {
	a, b := 5, 5
	p, q := &a, &b
	r := &a

	fmt.Println(p == q)   // false
	fmt.Println(p == r)   // true
	fmt.Println(*p == *q) // true
}
```

`p` and `q` point to two different variables that happen to hold the same value. To compare the values, dereference both: `*p == *q`.

```check
question: "When are two pointers equal with `==`?"
options: ["When the values they point to are equal", "When they point to the same variable", "Never: `==` doesn't work on pointers"]
answer: 1
explanation: "`==` on pointers compares addresses. Two different variables have different addresses, even when they hold the same value."
```

### Putting it together

This program tracks the XP of two learners and gives a bonus to the leader:

```go
package main

import "fmt"

func addXP(xp *int, amount int) {
	if xp == nil {
		fmt.Println("no learner")
		return
	}
	*xp += amount
}

func leader(a, b *int) *int {
	if *b > *a {
		return b
	}
	return a
}

func main() {
	ana, bo := 120, 90
	addXP(&ana, 30)
	addXP(&bo, 80)
	addXP(nil, 10)
	fmt.Println("ana:", ana, "bo:", bo)

	best := leader(&ana, &bo)
	fmt.Println("leader has", *best, "XP")
	fmt.Println("leader is bo:", best == &bo)

	*best += 5
	fmt.Println("bo now:", bo)
}
```

Output:

```text
no learner
ana: 150 bo: 170
leader has 170 XP
leader is bo: true
bo now: 175
```

- `addXP` takes a `*int`, so it changes `ana` and `bo` in `main`. It checks for `nil` first, so `addXP(nil, 10)` prints a message instead of panicking.
- `leader` returns one of the two pointers it received, so `best` points to `bo` itself, not to a copy.
- `best == &bo` is `true` because both point to the same variable, and `*best += 5` changes `bo`.

## 🛠 Try it

1. Declare `lives := 3` and a pointer `p := &lives`. Set `*p = 5` and print `lives`. Expected output: `5`
2. Write a function `double(n *int)` that doubles the value `n` points to. Call it on `x := 21` and print `x`. Expected output: `42`
3. Write a function `safeValue(p *int) int` that returns `*p`, or `0` when `p` is `nil`. Print `safeValue(nil)` and `safeValue(&x)` on one line. Expected output: `0 42`
4. Write a function `bigger(a, b *int) *int` that returns the pointer to the larger value. With `m, n := 4, 9`, add `1` through the returned pointer and print `m` and `n`. Expected output: `4 10`

:::solution
```go
package main

import "fmt"

func double(n *int) {
	*n *= 2
}

func safeValue(p *int) int {
	if p == nil {
		return 0
	}
	return *p
}

func bigger(a, b *int) *int {
	if *a > *b {
		return a
	}
	return b
}

func main() {
	// 1.
	lives := 3
	p := &lives
	*p = 5
	fmt.Println(lives)

	// 2.
	x := 21
	double(&x)
	fmt.Println(x)

	// 3.
	fmt.Println(safeValue(nil), safeValue(&x))

	// 4.
	m, n := 4, 9
	*bigger(&m, &n) += 1
	fmt.Println(m, n)
}
```

Output:

```text
5
42
0 42
4 10
```
:::

## 🧾 Recap

- `&x` gives the address of `x`; a variable that holds it is a pointer, of type `*int` for an `int`.
- `*p` reads or changes the variable that `p` points to; Go has no pointer arithmetic.
- The zero value of a pointer is `nil`; dereferencing a `nil` pointer panics, so check `p != nil` when it may be `nil`.
- Passing `&x` to a function lets it change the caller's variable, because the copy of an address still points to the same variable.
- Returning a pointer to a local variable is safe, and two pointers are `==` only when they point to the same variable.

## ⚠️ Common mistakes

**Forgetting `&` when calling the function.**

```go
package main

import "fmt"

func addBonus(score *int) {
	*score += 10
}

func main() {
	score := 50
	addBonus(score)
	fmt.Println(score)
}
```

You'll see an error like this:

```text
./main.go:11:11: cannot use score (variable of type int) as *int value in argument to addBonus
```

The function wants an address, but `score` is an `int`. Pass its address: `addBonus(&score)`.

**Forgetting `*` when changing the value.**

```go
package main

import "fmt"

func reset(score *int) {
	score = 0
}

func main() {
	score := 50
	reset(&score)
	fmt.Println(score)
}
```

You'll see an error like this:

```text
./main.go:6:10: cannot use 0 (untyped int constant) as *int value in assignment
```

`score = 0` tries to change the pointer itself, not the value it points to. Write `*score = 0`.

**Dereferencing a pointer that is still `nil`.**

```go
package main

import "fmt"

func main() {
	var best *int
	*best = 100
	fmt.Println(*best)
}
```

You'll see an error like this:

```text
panic: runtime error: invalid memory address or nil pointer dereference
```

`best` points to nothing, so there is no variable to write 100 into. Make it point to a variable first (`score := 0`, `best = &score`), or check `best != nil` before using it.

## ❓ Quiz

```quiz
- question: "What is the type of `p` in `name := \"Ana\"; p := &name`?"
  options: ["`string`", "`*string`", "`&string`", "`*int`"]
  answer: 1
  explanation: "`&name` is the address of a `string` variable, so `p` is a pointer to string: `*string`."
- question: "`func inc(n int) { n++ }` and `func incP(n *int) { *n++ }`. Why can only `incP` change the caller's variable?"
  options: ["`incP` gets the variable's address; `inc` gets a copy of its value", "`inc` is missing a `return`", "A pointer parameter makes the variable global", "`n++` only works on pointers"]
  answer: 0
  explanation: "Arguments are copied. A copy of an `int` is a separate number, but a copy of an address still points to the caller's variable."
- question: "What happens when you run `var p *int; fmt.Println(*p)`?"
  options: ["It prints `0`", "It prints `<nil>`", "It doesn't compile", "The program stops with a panic"]
  answer: 3
  explanation: "`p` is `nil` and points to no variable, so reading `*p` causes a nil pointer dereference panic at run time."
- question: "For two pointers `p` and `q`, what is the difference between `p == q` and `*p == *q`?"
  options: ["There is none: both compare the values", "`p == q` compares values; `*p == *q` compares addresses", "`p == q` compares addresses; `*p == *q` compares the values", "`*p == *q` doesn't compile"]
  answer: 2
  explanation: "`p == q` is true only if both point to the same variable. `*p == *q` reads the two values and compares them."
- question: "Is it safe for a function to return `&count`, where `count` is its own local variable?"
  options: ["No, `count` is gone after the function ends", "Yes, Go keeps `count` alive while a pointer points to it", "Only if `count` is a constant", "It doesn't compile"]
  answer: 1
  explanation: "Go sees that the variable is still used through the pointer and keeps it alive, so the returned pointer is safe to use."
```
