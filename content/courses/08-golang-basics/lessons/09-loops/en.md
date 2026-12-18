---
title: Loops
summary: "Repeat code with for and range, leave or skip a round with break and continue, and control nested loops with labels."
---

## 🎯 Goal

Programs repeat work all the time: go through every character of a text, retry until something works, count from 1 to 100. Go has only one loop keyword, `for`, but it covers every kind of loop you need.

In this lesson you will learn:

- repeat code with the three forms of `for`
- go through numbers and strings with `range`
- leave a loop with `break` and skip a round with `continue`
- control an outer loop from an inner one with labels
- recognise `goto`, and know why you rarely use it

## 📖 Explanation

### Counting with for

The classic `for` loop has three parts, separated by `;`:

```go
package main

import "fmt"

func main() {
	for i := 1; i <= 3; i++ {
		fmt.Println("round", i)
	}
	fmt.Println("done")
}
```

Output:

```text
round 1
round 2
round 3
done
```

```flow
- icon: rocket
  title: "`i := 1`"
  text: "Runs once, before the loop starts"
- icon: shield
  title: "`i <= 3`"
  text: "Checked before every round: the loop stops when it's false"
- icon: code
  title: "The body"
  text: "The code between `{ }` runs"
- icon: zap
  title: "`i++`"
  text: "Runs after every round, then the condition is checked again"
```

`i` exists only inside the loop, like a variable in the short statement of an `if`. As with `if`, there are no parentheses, and the braces are required.

### A loop with only a condition

Leave out the first and last part, and `for` repeats while its condition is true. Other languages call this a `while` loop; Go uses `for` for it too:

```go
package main

import "fmt"

func main() {
	savings := 100
	years := 0
	for savings < 200 {
		savings += savings / 10
		years++
	}
	fmt.Println(years, savings) // 8 212
}
```

Use this form when you don't know in advance how many rounds you need: here, how many years it takes to double the savings with 10% a year.

### A loop that runs until you stop it

A `for` with nothing at all runs forever. You leave it with `break`, which ends the loop immediately:

```go
package main

import "fmt"

func main() {
	n := 27
	steps := 0
	for {
		if n == 1 {
			break
		}
		if n%2 == 0 {
			n /= 2
		} else {
			n = 3*n + 1
		}
		steps++
	}
	fmt.Println("steps:", steps) // steps: 111
}
```

Use this form when the exit is easiest to check in the middle of the loop. Make sure some path really reaches `break`: if none does, the program never ends. Press `Ctrl+C` in the terminal to stop such a program.

### Going through numbers and strings with range

`range` hands you the items of something, one per round. Over a number `n`, it gives `0`, `1`, … up to `n-1`:

```go
package main

import "fmt"

func main() {
	for i := range 3 {
		fmt.Println(i)
	}

	for i, r := range "héllo" {
		fmt.Printf("%d:%c ", i, r)
	}
	fmt.Println()

	for _, r := range "Go!" {
		fmt.Printf("%c.", r)
	}
	fmt.Println()
}
```

Output:

```text
0
1
2
0:h 1:é 3:l 4:l 5:o 
G.o.!.
```

- `range 3` counts `0`, `1`, `2`: three rounds, starting at 0.
- Over a string, `range` gives the byte position and the rune of each character, as you saw in [Basic types](basic-types).
- When you don't need the position, write `_` instead of a name. Go doesn't allow unused variables, and `_` throws the value away.

You'll use `range` with lists and other collections in later lessons.

### Skipping a round with continue

`continue` ends the **current round** and goes on with the next one. `break` ends the **whole loop**:

```go
package main

import "fmt"

func main() {
	text := "Go is fun. More later"
	letters := 0
	for _, r := range text {
		if r == ' ' {
			continue
		}
		if r == '.' {
			break
		}
		letters++
	}
	fmt.Println("letters:", letters) // letters: 7
}
```

Spaces are skipped with `continue`, and the first `.` stops the loop with `break`, so only `Go is fun` is counted: 7 letters.

```check
question: "What does `continue` do inside a loop?"
options: ["It ends the whole loop", "It skips the rest of this round and starts the next one", "It starts the loop again from the first round"]
answer: 1
explanation: "`continue` ends only the current round. The loop goes on with its next round, so the rounds after it still run."
```

### Labels for nested loops

A loop inside a loop is a **nested** loop. `break` and `continue` always act on the **innermost** loop around them. To act on an outer loop, give it a **label**, a name followed by `:`, and use it after `break` or `continue`:

```go
package main

import "fmt"

func main() {
search:
	for a := 1; a <= 9; a++ {
		for b := a; b <= 9; b++ {
			if a*b == 24 && a+b == 10 {
				fmt.Println("found:", a, b)
				break search
			}
		}
	}
	fmt.Println("done")
}
```

Output:

```text
found: 4 6
done
```

`break search` ends both loops at once. Without the label, `break` would end only the inner loop, and the outer loop would keep searching. In the same way, `continue search` would go straight to the next round of the outer loop.

```check
question: "In a loop inside another loop, which loop does a plain `break` end?"
options: ["Both loops", "The outer loop", "The inner loop"]
answer: 2
explanation: "`break` without a label ends the innermost loop around it. To end the outer one, label it and write `break label`."
```

### goto

`goto label` jumps to a labelled line in the same function:

```go
package main

import "fmt"

func main() {
	tries := 0
retry:
	tries++
	if tries < 3 {
		fmt.Println("trying again")
		goto retry
	}
	fmt.Println("tries:", tries)
}
```

Output:

```text
trying again
trying again
tries: 3
```

It works, but a `for` loop says the same thing more clearly. Code with many `goto` jumps is hard to follow, so Go programmers almost never use it. You should know it exists, to recognise it in older code.

:::tip
When you need to leave nested loops, reach for a labelled `break`. When you need to repeat, write a `for`. Neither needs `goto`.
:::

### Putting it together

This program checks whether a password is strong enough:

```go
package main

import "fmt"

func main() {
	password := "gopher2026"
	letters, digits := 0, 0
	valid := true

	for _, r := range password {
		if r == ' ' {
			valid = false
			break
		}
		if r >= '0' && r <= '9' {
			digits++
			continue
		}
		letters++
	}

	switch {
	case !valid:
		fmt.Println("no spaces allowed")
	case len(password) < 8:
		fmt.Println("too short")
	case digits == 0:
		fmt.Println("add a digit")
	default:
		fmt.Println("ok:", letters, "letters,", digits, "digits")
	}
}
```

Output:

```text
ok: 6 letters, 4 digits
```

- `range` goes through the password one character at a time.
- A space makes the password invalid, so `break` stops checking right away.
- A digit is counted, and `continue` skips the line that counts letters.
- The `switch` from the last lesson then picks the message. `'0'` and `'9'` are runes, so `r >= '0' && r <= '9'` checks whether `r` is a digit.

## 🛠 Try it

1. Print the numbers from 1 to 5 on one line with a classic `for` loop and `fmt.Print(i, " ")`. Expected output: `1 2 3 4 5 `
2. With `range`, count the characters `a` in `"banana"`. Expected output: `3`
3. With a `for` that has only a condition, find how many times you can halve `100` (with `/= 2`) before it becomes `1` or less. Expected output: `6`
4. With two nested loops, find the first pair `a`, `b` (both from 1 to 9, `b` not smaller than `a`) with `a*b == 18` and `a+b == 9`. Print it and stop both loops with a labelled `break`. Expected output: `3 6`

:::solution
```go
package main

import "fmt"

func main() {
	// 1.
	for i := 1; i <= 5; i++ {
		fmt.Print(i, " ")
	}
	fmt.Println()

	// 2.
	count := 0
	for _, r := range "banana" {
		if r == 'a' {
			count++
		}
	}
	fmt.Println(count)

	// 3.
	n := 100
	halvings := 0
	for n > 1 {
		n /= 2
		halvings++
	}
	fmt.Println(halvings)

	// 4.
pairs:
	for a := 1; a <= 9; a++ {
		for b := a; b <= 9; b++ {
			if a*b == 18 && a+b == 9 {
				fmt.Println(a, b)
				break pairs
			}
		}
	}
}
```

Output:

```text
1 2 3 4 5 
3
6
3 6
```
:::

## 🧾 Recap

- `for i := 1; i <= 3; i++ { ... }` counts; `for condition { ... }` repeats while the condition is true; `for { ... }` repeats until `break`.
- `for i := range n` counts from 0 to `n-1`; over a string, `range` gives each position and rune, and `_` skips a value you don't need.
- `break` ends the loop; `continue` skips the rest of the current round.
- `break label` and `continue label` act on the labelled outer loop instead of the innermost one.
- `goto` jumps to a label; it's rarely used, because `for` and labelled `break` are clearer.

## ⚠️ Common mistakes

**Expecting `range n` to count from 1.**

```go
package main

import "fmt"

func main() {
	for i := range 3 {
		fmt.Print(i, " ")
	}
	fmt.Println()
}
```

There's no error, but it prints `0 1 2`, not `1 2 3`. `range n` starts at 0. To count from 1, use `for i := 1; i <= 3; i++`, or print `i + 1`.

**Using `break` inside a `switch` to leave a loop.**

```go
package main

import "fmt"

func main() {
	for i := 1; i <= 5; i++ {
		switch i {
		case 3:
			break
		}
		fmt.Print(i, " ")
	}
	fmt.Println()
}
```

There's no error, but it prints `1 2 3 4 5`: the loop didn't stop. Inside a `switch`, a plain `break` ends only the `switch`. Label the loop (`loop:` before `for`) and write `break loop`.

**Defining a label you don't use.**

```go
package main

import "fmt"

func main() {
outer:
	for i := range 3 {
		fmt.Println(i)
	}
}
```

You'll see an error like this:

```text
./main.go:6:1: label outer defined and not used
```

Like unused variables, unused labels aren't allowed. Remove the label, or use it with `break outer` or `continue outer`.

## ❓ Quiz

```quiz
- question: "In `for init; condition; post { ... }`, when is the condition checked?"
  options: ["Only once, before the first round", "Before every round, including the first", "After every round, before `post` runs", "Only from the second round on"]
  answer: 1
  explanation: "The condition is checked before each round, also the first. If it is false at the start, the body never runs."
- question: "Which values does `i` take in `for i := range n`, where `n` is an `int`?"
  options: ["From 1 up to `n`", "From 0 up to `n`", "From 0 up to `n-1`", "From `n-1` down to 0"]
  answer: 2
  explanation: "`range` over a number starts at 0 and stops before `n`, so the body runs `n` times."
- question: "What is the difference between `break` and `continue`?"
  options: ["`break` ends the whole loop; `continue` skips to the next round", "`break` skips to the next round; `continue` ends the loop", "Both end the loop, but `continue` runs the rest of the round first", "`continue` is only allowed in `for range` loops"]
  answer: 0
  explanation: "`break` leaves the loop completely. `continue` ends only the current round, and the loop goes on with the next one."
- question: "Two nested loops; the outer one has the label `rows:`. What does `continue rows` in the inner loop do?"
  options: ["It ends both loops", "It goes on with the next round of the inner loop", "It doesn't compile: `continue` can't take a label", "It goes on with the next round of the outer loop"]
  answer: 3
  explanation: "With a label, `continue` acts on the labelled loop: the inner loop is left, and the outer loop starts its next round."
- question: "Inside `for { switch x { case 1: break } }`, what does `break` end?"
  options: ["The `for` loop", "The `switch`", "Both", "The program"]
  answer: 1
  explanation: "A plain `break` ends the innermost `for` or `switch` around it, which is the `switch`. To leave the loop, use a labelled `break`."
```
