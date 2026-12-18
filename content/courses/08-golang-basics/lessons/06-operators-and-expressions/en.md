---
title: Operators and expressions
summary: "Update variables with += and ++, write conditions that stop early, and know which operator Go applies first."
---

## 🎯 Goal

You already use `+`, `==` and `&&`. Real code combines them in one line, like `score += bonus * 2` or `count > 0 && total/count > 10`. This lesson shows how Go reads such lines, so you always know what they compute.

In this lesson you will learn:

- update a variable with `+=`, `++` and `--`
- use `&&` and `||` to skip a check that would fail
- know which operator Go applies first, and when to add parentheses
- predict the order in which the parts of an expression run

## 📖 Explanation

### Expressions and operators

An **expression** is any piece of code that gives a value: `42`, `price`, `price * count`. An **operator** is a symbol like `+` or `&&` that combines values into a new one. The values it works on are its **operands**.

Most operators take two operands: `a + b`, `x == y`. A few take one: `-x` makes a number negative, and `!ok` flips a `bool`.

### Updating a variable

Changing a variable based on its own value is so common that Go has a short form for it. `score += 5` means `score = score + 5`:

```go
package main

import "fmt"

func main() {
	score := 10
	score += 5         // 15
	score -= 3         // 12
	score *= 2         // 24
	score /= 4         // 6
	fmt.Println(score) // 6

	greeting := "Hi"
	greeting += ", Ana"
	fmt.Println(greeting) // Hi, Ana
}
```

Every arithmetic operator has such a form: `+=`, `-=`, `*=`, `/=` and `%=`. For strings, `+=` adds text to the end.

Adding or taking away exactly 1 has an even shorter form, `++` and `--`:

```go
package main

import "fmt"

func main() {
	lives := 3
	lives--
	level := 1
	level++
	fmt.Println(lives, level) // 2 2
}
```

`level++` is a **statement** on its own line, not an expression: it changes `level` but gives no value. So you can't write `next := level++` (see "Common mistakes"), and there's no `++level` form either.

### Conditions that stop early

`&&` and `||` look at their left side first, and check the right side **only when it can still change the result**:

- `a && b`: if `a` is `false`, the result is `false`, so `b` is skipped.
- `a || b`: if `a` is `true`, the result is `true`, so `b` is skipped.

This is called **short-circuit evaluation**. You can see it with a function that prints when it runs:

```go
package main

import "fmt"

func check(name string, result bool) bool {
	fmt.Println("checking", name)
	return result
}

func main() {
	fmt.Println(check("A", false) && check("B", true))
	fmt.Println(check("C", true) || check("D", true))
}
```

Output:

```text
checking A
false
checking C
true
```

`B` and `D` are never checked. This makes `&&` useful as a guard: put the safe check first, and the risky one after it.

```go
package main

import "fmt"

func main() {
	count := 0
	total := 50
	busy := count > 0 && total/count > 10
	fmt.Println(busy) // false
}
```

Dividing by a `count` of `0` would stop the program with a panic, as you saw in the last lesson. Here `count > 0` is `false`, so `total/count` never runs.

```check
question: "`ok := x > 5 || y < 3`. When does Go evaluate `y < 3`?"
options: ["Always", "Only when `x > 5` is `false`", "Only when `x > 5` is `true`"]
answer: 1
explanation: "If `x > 5` is `true`, the result of `||` is already `true`, so the right side is skipped. It runs only when the left side is `false`."
```

### Which operator goes first

In `2 + 3*4`, Go multiplies first, as in maths, and gets `14`. Each operator has a **precedence**, a priority. Go has five levels:

| Precedence | Operators |
|---|---|
| 5 (first) | `*` `/` `%` |
| 4 | `+` `-` |
| 3 | `==` `!=` `<` `<=` `>` `>=` |
| 2 | `&&` |
| 1 (last) | `\|\|` |

The operators that take one operand, like `-x` and `!ok`, go before all of these. In the next lesson you'll meet a few more operators for bits; they fit into levels 5 and 4.

Operators on the same level run **from left to right**:

```go
package main

import "fmt"

func main() {
	fmt.Println(2 + 3*4)      // 14
	fmt.Println((2 + 3) * 4)  // 20
	fmt.Println(100 / 10 * 2) // 20
	fmt.Println(20 - 5 - 3)   // 12

	age, hasTicket, isStaff := 16, true, true
	fmt.Println(age >= 18 && hasTicket || isStaff) // true
}
```

- `100 / 10 * 2` is `(100 / 10) * 2`, not `100 / 20`.
- The last line first compares (`age >= 18` is `false`), then does `&&` (`false && hasTicket` is `false`), and last `||` (`false || isStaff` is `true`).

Notice how `gofmt` writes `2 + 3*4`: it removes the spaces around the operator that runs first. The spacing shows you the order.

:::tip
When you aren't sure, add parentheses. `(age >= 18 && hasTicket) || isStaff` gives the same result, but nobody has to remember the table to read it.
:::

```check
question: "`gofmt` writes `10 - 4/2`, with no spaces around `/`. What does the spacing tell you?"
options: ["Nothing, it's only a style choice", "`/` runs first, because it has the higher precedence", "`-` runs first, because it comes first"]
answer: 1
explanation: "`gofmt` removes the spaces around the operator that runs first, so the layout shows the order: `10 - (4/2)`."
```

### The order things happen

Precedence decides how values are **combined**. It doesn't decide when function calls **run**: in one expression, they always run from left to right.

```go
package main

import "fmt"

func value(name string, n int) int {
	fmt.Println("getting", name)
	return n
}

func main() {
	total := value("a", 1) + value("b", 2)*value("c", 3)
	fmt.Println(total)
}
```

Output:

```text
getting a
getting b
getting c
7
```

Step by step:

```flow
- icon: code
  title: "Call `value(\"a\", 1)`"
  text: "Calls run from left to right, so `a` comes first, even though `*` goes before `+`"
- icon: code
  title: "Call `b`, then `c`"
  text: "They give `2` and `3`"
- icon: zap
  title: "Multiply"
  text: "`2*3` is `6`: precedence decides this step"
- icon: sparkles
  title: "Add"
  text: "`1 + 6` is `7`"
```

#### Assigning several variables at once

When you assign several variables in one line, Go works out **every value on the right first**, and only then assigns them. That's why this swaps two values without a helper variable:

```go
package main

import "fmt"

func main() {
	a, b := 1, 2
	a, b = b, a
	fmt.Println(a, b) // 2 1

	x, y := 1, 1
	x, y = y, x+y
	fmt.Println(x, y) // 1 2
}
```

In `x, y = y, x+y`, both `y` and `x+y` use the old values, so `y` becomes `1 + 1`. If Go assigned `x` first, the result would be different.

### Putting it together

This program updates a learner's score after a quiz:

```go
package main

import "fmt"

func bonus(streak int) int {
	fmt.Println("bonus for a streak of", streak)
	return streak * 5
}

func main() {
	score := 100
	streak := 3

	score += 10 * 2 // two correct answers
	streak++
	score += bonus(streak)

	hasBadge := streak >= 3 && score > 120
	canSkip := hasBadge || score >= 200
	average := (score + 90) / 2

	fmt.Println(score, streak, hasBadge, canSkip, average)
}
```

Output:

```text
bonus for a streak of 4
140 4 true true 115
```

- `score += 10 * 2` multiplies first, then adds `20`.
- `streak++` makes the streak `4` before `bonus` is called.
- `canSkip` is `true` without checking `score >= 200`, because `hasBadge` is already `true`.
- `(score + 90) / 2` needs the parentheses: without them, Go would divide `90` by `2` first.

## 🛠 Try it

1. Create `coins := 10`. Add `5` with `+=`, double the result with `*=`, then take away 1 with `--`. Print `coins`. Expected output: `29`
2. Print `8 - 2*3` and then `(8 - 2) * 3`. Expected output: `2` and then `18` on the next line.
3. Create `a := 7` and `b := 10`, and print their average as an `int`. Expected output: `8`
4. Create `items := 0` and `total := 30`. Print `items > 0 && total/items > 5` without the program stopping. Expected output: `false`

:::solution
```go
package main

import "fmt"

func main() {
	// 1.
	coins := 10
	coins += 5
	coins *= 2
	coins--
	fmt.Println(coins)

	// 2.
	fmt.Println(8 - 2*3)
	fmt.Println((8 - 2) * 3)

	// 3.
	a := 7
	b := 10
	fmt.Println((a + b) / 2)

	// 4.
	items := 0
	total := 30
	fmt.Println(items > 0 && total/items > 5)
}
```

Output:

```text
29
2
18
8
false
```
:::

## 🧾 Recap

- `x += y` is short for `x = x + y`; `-=`, `*=`, `/=` and `%=` work the same way, and `+=` also adds to a string.
- `x++` and `x--` add or take away 1; they are statements, so they can't be used as a value.
- `&&` skips its right side when the left is `false`, and `||` when the left is `true`: put the safe check first.
- `*`, `/` and `%` go before `+` and `-`, then comparisons, then `&&`, then `||`; the same level goes left to right.
- Function calls in an expression run left to right, and in `a, b = b, a` every value on the right is computed before any is assigned.

## ⚠️ Common mistakes

**Using `++` as a value.**

```go
package main

import "fmt"

func main() {
	level := 1
	next := level++
	fmt.Println(next)
}
```

You'll see an error like this:

```text
./main.go:7:15: syntax error: unexpected ++ at end of statement
```

`level++` is a statement and gives no value. Write it on its own line, then use the variable: `level++` and then `next := level`.

**Forgetting parentheses in an average.**

```go
package main

import "fmt"

func main() {
	a := 7
	b := 9
	fmt.Println(a + b/2) // 11
}
```

There's no error, but the average of 7 and 9 is 8. `/` goes before `+`, so Go computes `7 + 4`. Write `(a + b) / 2`.

**Putting the risky check first.**

```go
package main

import "fmt"

func main() {
	count := 0
	total := 50
	fmt.Println(total/count > 10 && count > 0)
}
```

You'll see an error like this:

```text
panic: runtime error: integer divide by zero
```

`&&` checks its left side first, so the division runs before `count > 0` can stop it. Swap the two sides: `count > 0 && total/count > 10`.

## ❓ Quiz

```quiz
- question: "How does Go group `age >= 18 && hasTicket || isStaff`?"
  options: ["`age >= 18 && (hasTicket || isStaff)`", "It doesn't compile: mixing `&&` and `||` needs parentheses", "`(age >= 18 && hasTicket) || isStaff`", "`age >= (18 && hasTicket) || isStaff`"]
  answer: 2
  explanation: "Comparisons go first, then `&&`, and `||` comes last. When you mix them, parentheses make your intent clear to readers."
- question: "Does precedence decide the order in which the function calls of one expression run?"
  options: ["No: calls run from left to right, and precedence only combines results", "Yes: calls next to `*` run before calls next to `+`", "No: calls run from right to left", "No: the order can change from run to run"]
  answer: 0
  explanation: "Precedence only decides how the results are combined. The calls themselves run from left to right."
- question: "Which line does NOT compile?"
  options: ["`n++`", "`n += 1`", "`n = n + 1`", "`m := n++`"]
  answer: 3
  explanation: "`n++` is a statement and gives no value, so it can't be used on the right side of `:=`."
- question: "When does `&&` skip its right side?"
  options: ["When the left side is `true`", "When the left side is `false`", "Never: both sides always run", "When the right side would stop the program"]
  answer: 1
  explanation: "If the left side is `false`, the result is already `false`, so the right side never runs. That's why you put the safe check first."
- question: "How does Go run an assignment like `a, b = b, a+b`?"
  options: ["It assigns `a` first, then uses the new `a` to compute `b`", "It assigns from right to left", "It computes every value on the right first, then assigns them", "It doesn't compile, because `a` is on both sides"]
  answer: 2
  explanation: "Go works out all the values on the right with the old values, and only then assigns them. That's how `a, b = b, a` swaps two variables."
```
