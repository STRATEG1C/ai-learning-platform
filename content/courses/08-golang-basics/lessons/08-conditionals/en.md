---
title: "Conditions: if and switch"
summary: "Let your program make decisions with if, else and switch, keep helper variables short-lived, and see what fallthrough does."
---

## 🎯 Goal

So far, every program ran every line, from top to bottom. Real programs make decisions: show "passed" or "try again", accept the input or ask again. In Go, you make these decisions with `if` and `switch`.

In this lesson you will learn:

- run code only when a condition is true, with `if` and `else`
- choose between several cases with `else if` and `switch`
- declare a short-lived variable right inside an `if` or `switch`
- use `fallthrough`, and know why you rarely need it

## 📖 Explanation

### if

`if` runs a block of code only when its **condition** is `true`:

```go
package main

import "fmt"

func main() {
	score := 72
	if score >= 50 {
		fmt.Println("passed")
	}
	fmt.Println("done")
}
```

Output:

```text
passed
done
```

The condition must be a `bool`, such as a comparison. There are no parentheses around it, but the braces `{ }` are always required, even for one line.

### else and else if

`else` runs when the condition is `false`. With `else if`, you can check more conditions, one after another:

```go
package main

import "fmt"

func main() {
	score := 72
	if score >= 90 {
		fmt.Println("excellent")
	} else if score >= 50 {
		fmt.Println("passed")
	} else {
		fmt.Println("try again")
	}
}
```

Output:

```text
passed
```

Go checks the conditions from top to bottom and runs **only the first** block whose condition is `true`. `72` isn't `>= 90`, but it is `>= 50`, so "passed" is printed and the rest is skipped. The last `else` runs only when nothing above it matched.

Order matters: if `score >= 50` came first, a score of 95 would print "passed", never "excellent". Put the strictest condition first.

```check
question: "In an `if` / `else if` chain, which block runs when more than one condition is true?"
options: ["Only the first true one, from the top", "Every true one, from the top", "Only the last true one"]
answer: 0
explanation: "Go checks the conditions from top to bottom and runs only the first block whose condition is true. The rest is skipped, so put the strictest condition first."
```

### A short statement before the condition

An `if` can start with a short statement, separated from the condition by `;`. A variable you declare there exists only inside the `if` and its `else` blocks:

```go
package main

import (
	"fmt"
	"strconv"
)

func main() {
	text := "42"
	if n, err := strconv.Atoi(text); err != nil {
		fmt.Println("not a number:", text)
	} else {
		fmt.Println("double is", n*2)
	}
}
```

Output:

```text
double is 84
```

`strconv.Atoi` returns a number and an error, as you saw in [Basic types](basic-types). `err != nil` means "there is an error". With `text := "forty"`, the program would print `not a number: forty`.

Why declare `n` and `err` here, and not on the line above? Because they are only needed for this decision. After the `if` they disappear, so they can't be used by mistake later, and the names are free again. You'll see this pattern in almost every Go program.

### switch

When you compare one value against several possible values, `switch` is shorter than a chain of `else if`:

```go
package main

import "fmt"

func main() {
	day := "Sat"
	switch day {
	case "Sat", "Sun":
		fmt.Println("weekend")
	case "Fri":
		fmt.Println("almost weekend")
	default:
		fmt.Println("workday")
	}
}
```

Output:

```text
weekend
```

- Go compares `day` with each `case`, from top to bottom, and runs the first one that matches.
- One `case` can list several values, separated by commas.
- `default` runs when no case matches. It's optional.
- After a case runs, the `switch` ends. You don't need `break`, unlike in C, Java or JavaScript.

#### switch without a value

A `switch` with no value checks a condition in each `case`. It's a tidy way to write a long `if`–`else if` chain:

```go
package main

import "fmt"

func main() {
	score := 72
	switch {
	case score >= 90:
		fmt.Println("excellent")
	case score >= 50:
		fmt.Println("passed")
	default:
		fmt.Println("try again")
	}
}
```

This works exactly like the `else if` example above: the first case that is `true` runs. A `switch` can also start with a short statement, like `if`: `switch n := len(word); { ... }`.

```check
question: "In a Go `switch`, what happens after a matching case runs?"
options: ["The next case runs too, unless you write `break`", "The `switch` ends", "Go checks the remaining cases as well"]
answer: 1
explanation: "Go stops after the first matching case, so you don't need `break`. To continue into the next case, you would write `fallthrough`."
```

### fallthrough

`fallthrough`, as the last line of a case, makes Go also run the **next** case's block, **without checking** its condition:

```go
package main

import "fmt"

func main() {
	level := 2
	switch level {
	case 3:
		fmt.Println("unlocked: boss room")
		fallthrough
	case 2:
		fmt.Println("unlocked: map")
		fallthrough
	case 1:
		fmt.Println("unlocked: first lesson")
	}
}
```

Output:

```text
unlocked: map
unlocked: first lesson
```

Level 2 matches `case 2`, which prints and falls through into `case 1`. A higher level unlocks everything that lower levels unlock. `fallthrough` can't be used in the last case, because there is no next case.

:::note
`fallthrough` is rare in real Go code. Most of the time, listing several values in one `case` (`case "Sat", "Sun":`) says what you mean more clearly.
:::

### Putting it together

This program turns quiz answers, which arrive as text, into a grade:

```go
package main

import (
	"fmt"
	"strconv"
)

func grade(score int) string {
	switch {
	case score >= 90:
		return "A"
	case score >= 75:
		return "B"
	case score >= 50:
		return "C"
	default:
		return "F"
	}
}

func main() {
	answers := "18"
	total := 20

	if correct, err := strconv.Atoi(answers); err != nil {
		fmt.Println("can't read the answers:", answers)
	} else if correct > total {
		fmt.Println("more answers than questions")
	} else {
		score := correct * 100 / total
		fmt.Println("score:", score, "grade:", grade(score))
	}
}
```

Output:

```text
score: 90 grade: A
```

- The `if` reads the text with `strconv.Atoi`; `correct` and `err` exist only inside the `if`, `else if` and `else`.
- The `else if` catches impossible input before the calculation.
- `grade` uses a `switch` without a value, with the strictest case first. `return` leaves the function, so each case gives its answer right away.

## 🛠 Try it

1. Create `age := 15`. Print `adult` if it's 18 or more, and `minor` otherwise. Expected output: `minor`
2. Create `month := 2`. With a `switch`, print `winter` for 12, 1 and 2, `spring` for 3, 4 and 5, and `other` for everything else. Expected output: `winter`
3. Create `input := "7"`. In an `if` with a short statement, convert it with `strconv.Atoi`. Print `even` or `odd`, or `not a number` if it can't be converted. Expected output: `odd`

:::solution
```go
package main

import (
	"fmt"
	"strconv"
)

func main() {
	// 1.
	age := 15
	if age >= 18 {
		fmt.Println("adult")
	} else {
		fmt.Println("minor")
	}

	// 2.
	month := 2
	switch month {
	case 12, 1, 2:
		fmt.Println("winter")
	case 3, 4, 5:
		fmt.Println("spring")
	default:
		fmt.Println("other")
	}

	// 3.
	input := "7"
	if n, err := strconv.Atoi(input); err != nil {
		fmt.Println("not a number")
	} else if n%2 == 0 {
		fmt.Println("even")
	} else {
		fmt.Println("odd")
	}
}
```

Output:

```text
minor
winter
odd
```
:::

## 🧾 Recap

- `if condition { ... }` runs its block only when the condition, a `bool`, is true; the braces are required.
- `else if` and `else` add more branches; only the first true one runs, so put the strictest condition first.
- `if v, err := f(); err != nil { ... }` declares variables that exist only inside that `if` and its `else` blocks.
- `switch` compares a value with each `case` and runs the first match, with no `break` needed; without a value, each `case` is a condition.
- `fallthrough` runs the next case's block without checking it; you rarely need it.

## ⚠️ Common mistakes

**Using a number as a condition.**

```go
package main

import "fmt"

func main() {
	count := 3
	if count {
		fmt.Println("not empty")
	}
}
```

You'll see an error like this:

```text
./main.go:7:5: non-boolean condition in if statement
```

Only a `bool` can be a condition. Write the comparison you mean: `if count > 0`.

**Using a variable from the short statement after the `if`.**

```go
package main

import (
	"fmt"
	"strconv"
)

func main() {
	if n, err := strconv.Atoi("5"); err == nil {
		fmt.Println("ok")
	}
	fmt.Println(n)
}
```

You'll see an error like this:

```text
./main.go:9:5: declared and not used: n
./main.go:12:14: undefined: n
```

`n` exists only inside the `if`, so the `n` on the last line is unknown, and the `n` in the `if` is never used. If you need it afterwards, declare it before the `if`: `n, err := strconv.Atoi("5")`, then `if err == nil { ... }`.

**Putting `else` on a new line.**

```go
package main

import "fmt"

func main() {
	score := 40
	if score >= 50 {
		fmt.Println("passed")
	}
	else {
		fmt.Println("try again")
	}
}
```

You'll see an error like this:

```text
./main.go:10:2: syntax error: unexpected keyword else, expected }
```

Go adds a semicolon after the `}` at the end of a line, so the `if` ends there. Keep `else` on the same line as the closing brace: `} else {`.

## ❓ Quiz

```quiz
- question: "Why must `else` stay on the same line as the `}` before it?"
  options: ["Go adds a semicolon after a `}` at the end of a line, so the `if` would end there", "It's only a style rule that `gofmt` fixes for you", "Because `else` can only follow a one-line `if`", "Because Go reads `else` on a new line as a new `if`"]
  answer: 0
  explanation: "Go inserts a semicolon after a `}` at the end of a line, which ends the `if`. A lone `else` on the next line is then a syntax error."
- question: "Where can you use `n` after `if n, err := strconv.Atoi(s); err != nil { ... } else { ... }`?"
  options: ["Everywhere in the function", "Only in the lines after the `if`", "Only inside the `if` and `else` blocks", "Only inside the `else` block"]
  answer: 2
  explanation: "A variable declared in the short statement of an `if` exists in the `if` and all its `else` blocks, and nowhere else."
- question: "How do you make one `case` match both `\"Sat\"` and `\"Sun\"`?"
  options: ["`case \"Sat\" || \"Sun\":`", "`case \"Sat\", \"Sun\":`", "`case [\"Sat\", \"Sun\"]:`"]
  answer: 1
  explanation: "List the values separated by commas. `||` works only on `bool` values, so `\"Sat\" || \"Sun\"` doesn't compile."
- question: "What does `fallthrough` do at the end of a case?"
  options: ["It stops the switch", "It checks the next case's condition, and runs it if it matches", "It jumps back to the first case", "It runs the next case's block without checking its condition"]
  answer: 3
  explanation: "`fallthrough` goes straight into the next case's block. Its condition isn't checked."
- question: "Why does `if count { ... }` with `count := 3` not compile?"
  options: ["`if` needs parentheses around the condition", "The condition must be a `bool`, and `count` is an `int`", "`count` must be declared inside the `if`", "Numbers must be compared with `switch`"]
  answer: 1
  explanation: "In Go, only a `bool` is true or false. Write a comparison, such as `count > 0`."
```
