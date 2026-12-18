---
title: Variables and constants
summary: Store values in variables and constants, learn var and :=, zero values, untyped constants, and how iota numbers constants for you.
---

## 🎯 Goal

Every program keeps data while it runs: a name, a price, a score. In Go, you keep it in **variables**, and values that never change in **constants**. Each one has a **type**, and the compiler checks the types before the program runs, so many mistakes never reach your users.

In this lesson you will learn:

- declare variables with `var` and `:=`, and know when to use each
- know the zero value a variable starts with
- declare constants, and use untyped constants
- number constants with `iota`

## 📖 Explanation

Every example in this lesson is a complete program, built as you learned in the last lesson. To try one, put it in `main.go` in your `hello` module and run `go run .`. A comment after a print shows what it prints.

### Declaring a variable with `var`

A **variable** is a named place that holds a value. You create it with a **declaration**:

```go
package main

import "fmt"

func main() {
	var name string = "Gopher"
	var age int = 12
	fmt.Println(name, age) // Gopher 12

	age = 13
	fmt.Println(name, age) // Gopher 13
}
```

`var name string = "Gopher"` reads as: create a variable called `name`, of type `string` (text), with the value `"Gopher"`. In Go, the type comes **after** the name.

`age = 13` puts a new value into a variable that already exists. This is an **assignment**.

`fmt.Println` accepts several values and prints them with a space between them.

### Letting Go infer the type, and `:=`

When you give a value, Go can work out the type itself. This is called **type inference**:

```go
package main

import "fmt"

func main() {
	var city = "Lima"
	count := 3
	price := 4.5
	ok := true

	fmt.Println(city, count, price, ok)        // Lima 3 4.5 true
	fmt.Printf("%T %T %T\n", count, price, ok) // int float64 bool
}
```

`count := 3` is a **short variable declaration**. It means the same as `var count = 3`, but it's shorter, so Go programmers use it most of the time.

`fmt.Printf` prints a text with placeholders. Each placeholder, called a **verb**, starts with `%` and is replaced by the next value. The verb `%T` prints the type of a value, and `\n` starts a new line (`Printf` doesn't add one itself).

A whole number such as `3` gives an `int`, a number with a dot such as `4.5` gives a `float64`, and `true` or `false` gives a `bool`. These four types, with `string`, are the ones you will use most. The next lesson looks at all of Go's types in detail.

:::tip
Use `:=` when you have a value to start with. Use `var` with a type when you want to start from the default value (see "Zero values"), or when the type Go would pick isn't the one you want: `var price float64 = 5`.
:::

`:=` always **creates** a variable. To change an existing one, use `=`. You can also declare several variables at once:

```go
package main

import "fmt"

func main() {
	width, height := 1920, 1080
	fmt.Println(width, height) // 1920 1080

	width = 1280
	fmt.Println(width, height) // 1280 1080
}
```

`:=` works only inside a function. Outside functions, for example above `func main`, you must write `var`.

Here are the three ways side by side:

```tabs
label: Ways to declare a variable
tabs:
  - title: ":="
    body: |
      `count := 3`

      - Go infers the type: `int`
      - Only inside a function
      - The usual choice when you have a starting value
  - title: var with a value
    body: |
      `var count = 3`

      - Go infers the type: `int`
      - Works inside and outside functions
      - Use it outside functions, where `:=` isn't allowed
  - title: var with a type
    body: |
      `var count int` or `var price float64 = 5`

      - You choose the type yourself
      - Without a value, the variable starts at its zero value
      - Use it to start from zero, or when Go would pick another type
```

```check
question: "`score := 10` already exists. Which line changes it to 20?"
options: ["`score := 20`", "`score = 20`", "`var score = 20`"]
answer: 1
explanation: "`=` changes an existing variable. `:=` and `var` would try to create a second `score`, which Go doesn't allow in the same function."
```

### Zero values

A variable declared without a value isn't empty or undefined. Go gives it the **zero value** of its type:

```go
package main

import "fmt"

func main() {
	var count int
	var price float64
	var done bool
	var title string

	fmt.Println(count, price, done) // 0 0 false
	fmt.Printf("%q\n", title)       // ""
}
```

The zero value is `0` for numbers, `false` for `bool`, and `""` (the empty string) for `string`. The verb `%q` prints a string in quotes, so you can see that it is empty.

```facts
- value: 0
  label: "for numbers: `int`, `float64` and the others"
  icon: gauge
- value: "false"
  label: "for `bool`"
  icon: flag
- value: '""'
  label: "for `string`: the empty string"
  icon: book
```

Zero values mean a Go variable always holds a valid value. You can declare a counter with `var total int` and start adding to it at once.

### Every variable must be used

Go refuses to compile a program with a variable that is declared inside a function but never used:

```go
package main

import "fmt"

func main() {
	name := "Gopher"
	age := 12
	fmt.Println(name)
}
```

You'll see an error like this:

```text
./main.go:7:2: declared and not used: age
```

The error points to line 7, column 2 of `main.go`. An unused variable is often a sign of a bug: maybe you meant to print `age` too. Use the variable, or delete it.

### A variable keeps its type

Once a variable has a type, it keeps it for its whole life. You can put a new value into it, but only a value of the same type:

```go
package main

import "fmt"

func main() {
	age := 12
	age = "twelve"
	fmt.Println(age)
}
```

You'll see an error like this:

```text
cannot use "twelve" (untyped string constant) as int value in assignment
```

`age` holds whole numbers, so it can't hold text. If you need text, use another variable of type `string`. This is how Go catches mix-ups before the program even runs.

### Constants

A **constant** is a name for a value that never changes. You declare it with `const`:

```go
package main

import "fmt"

const appName = "Gopher Notes"

const (
	maxUsers  = 100
	taxRate   = 0.2
	isTesting = false
)

func main() {
	fmt.Println(appName)           // Gopher Notes
	fmt.Println(maxUsers, taxRate) // 100 0.2
	fmt.Println(isTesting)         // false
}
```

Constants can be declared inside a function or outside, at the top of the file. Several constants can share one `const ( ... )` group, one per line. The same grouping works for `var` too.

The value of a constant must be known when the program is compiled: a fixed number, text, `true` or `false`, or a calculation using only those. If you try to change a constant, the program doesn't compile:

```go
package main

import "fmt"

const maxUsers = 100

func main() {
	maxUsers = 200
	fmt.Println(maxUsers)
}
```

You'll see an error like this:

```text
cannot assign to maxUsers (neither addressable nor a map index expression)
```

Use a constant for values that are fixed by the rules of your program, like a limit or a tax rate. Giving them a name makes the code easier to read than a bare `100` in many places.

### Untyped constants

The constants above have no type of their own. They are **untyped**, so a constant like `2` can work with any kind of number:

```go
package main

import "fmt"

const factor = 2

func main() {
	price := 4.5
	count := 3
	fmt.Println(price * factor) // 9
	fmt.Println(count * factor) // 6

	size := factor
	fmt.Printf("%T\n", size) // int
}
```

`price * factor` works with a `float64`, and `count * factor` works with an `int`: the untyped `2` adapts to the other side. Only when you store it in a variable without a type does it get its **default type**: `int` for whole numbers, `float64` for numbers with a fraction, `string` for text, `bool` for `true` and `false`, and `rune` for a character in single quotes.

An untyped constant adapts only if its value fits. `2` can be an `int` or a `float64`, but `0.5` can't be an `int`, because an `int` has no fraction.

You can also give a constant a type: `const factor int = 2`. Then it behaves like an `int` everywhere, and `price * factor` no longer compiles.

```check
question: "You use an untyped constant together with an `int` variable. What does Go do with the constant?"
options: ["It turns the `int` variable into a `float64`", "It cuts the constant to a whole number without a warning", "It converts the constant to `int`, and stops with an error if the value doesn't fit, like `0.5`"]
answer: 2
explanation: "An untyped constant takes the type of the variable it's used with. If its value can't be stored exactly in that type, the program doesn't compile: `count * half` with `const half = 0.5` stops with `half (untyped float constant 0.5) truncated to int`."
```

:::note
Untyped number constants are exact and can be much bigger than any variable: `const huge = 1 << 100` is fine (`<<` shifts the bits left, so this is 2 to the power of 100). Only when you use it as a value of some type must it fit into that type.
:::

### Numbered constants with `iota`

Sometimes you need a set of related constants, such as sizes or levels, with different numbers. `iota` numbers them for you:

```go
package main

import "fmt"

const (
	Small = iota
	Medium
	Large
)

const (
	Bronze = iota + 1
	Silver
	Gold
)

func main() {
	fmt.Println(Small, Medium, Large) // 0 1 2
	fmt.Println(Bronze, Silver, Gold) // 1 2 3
}
```

Inside a `const ( ... )` group, `iota` is `0` on the first line, `1` on the second, and so on. When a line has no `=`, Go repeats the expression from the line above. So `Medium` means `Medium = iota`, which is `1` on the second line.

`iota + 1` starts the numbering at `1` instead of `0`. Each new `const` group starts `iota` at `0` again.

Step by step, this is how Go numbers the second group:

```flow
- icon: flag
  title: "`Bronze = iota + 1`"
  text: "`iota` is 0, so `Bronze` is 1"
- icon: layers
  title: "`Silver`"
  text: "Repeats `iota + 1`; `iota` is 1, so 2"
- icon: sparkles
  title: "`Gold`"
  text: "Repeats it again; `iota` is 2, so 3"
```

```check
question: "In a `const ( ... )` group, what does a line with only a name and no `=` get?"
options: ["The zero value of its type", "The expression from the line above, with this line's `iota`", "The same value as the line above"]
answer: 1
explanation: "Go repeats the expression from the line above, but `iota` has grown by one, so the value is usually different."
```

### Putting it together

This program works out the XP for a learner in a course, using what you learned in this lesson:

```go
package main

import "fmt"

const (
	Beginner = iota + 1
	Intermediate
	Advanced
)

const xpPerLesson = 50

func main() {
	name := "Ana"
	level := Intermediate
	lessons := 7
	var bonus int // no bonus yet, so 0

	xp := lessons*xpPerLesson + bonus

	fmt.Println(name, "is at level", level)
	fmt.Println(lessons, "lessons give", xp, "XP")
	fmt.Printf("%T %T %T\n", name, level, xp)
}
```

Output:

```text
Ana is at level 2
7 lessons give 350 XP
string int int
```

`level` gets the value of the untyped constant `Intermediate`, so its type is the default one, `int`. `bonus` starts at its zero value, `0`, so it doesn't change the result yet.

## 🛠 Try it

1. Declare a variable `language` of type `string` with the value `"Go"`, and a variable `year` of type `int` with the value `2009`, using `var`. Print both with one `fmt.Println`. Expected output: `Go 2009`
2. Create `temperature := 21.5` and print its type with `fmt.Printf` and `%T`. Expected output: `float64`
3. Declare `var visits int` and `var label string` without values. Print `visits` with `fmt.Println`, then `label` with `%q`. Expected output: `0` and then `""` on the next line.
4. Declare the constant `maxScore = 100` and the variable `score := 85`. Print how many points are missing: `maxScore - score`. Expected output: `15`
5. Declare the constants `North`, `East`, `South` and `West`, numbered from 0 with `iota`, and print `West`. Expected output: `3`

:::solution
```go
package main

import "fmt"

const maxScore = 100

const (
	North = iota
	East
	South
	West
)

func main() {
	// 1.
	var language string = "Go"
	var year int = 2009
	fmt.Println(language, year)

	// 2.
	temperature := 21.5
	fmt.Printf("%T\n", temperature)

	// 3.
	var visits int
	var label string
	fmt.Println(visits)
	fmt.Printf("%q\n", label)

	// 4.
	score := 85
	fmt.Println(maxScore - score)

	// 5.
	fmt.Println(West)
}
```

Output:

```text
Go 2009
float64
0
""
15
3
```
:::

## 🧾 Recap

- `var name string = "Ana"` declares a variable with a type; `name := "Ana"` lets Go infer it, and works only inside functions. `=` changes an existing variable.
- `fmt.Printf` prints a text with verbs: `%T` shows the type, `%q` a quoted string.
- A variable without a value gets its zero value (`0`, `false`, `""`), every variable inside a function must be used, and a variable keeps its type.
- `const` names a value that never changes and is known when the program is compiled.
- Untyped constants adapt to the other side when their value fits; `iota` numbers constants in a `const` group, from 0.

## ⚠️ Common mistakes

**Declaring a variable and never using it.**

```go
package main

import "fmt"

func main() {
	total := 0
	count := 5
	fmt.Println(count)
}
```

You'll see an error like this:

```text
./main.go:6:2: declared and not used: total
```

Go doesn't compile a function with an unused variable. Use `total`, or delete it if you don't need it.

**Using `:=` for a variable that already exists.**

```go
package main

import "fmt"

func main() {
	score := 10
	score := 20
	fmt.Println(score)
}
```

You'll see an error like this:

```text
./main.go:7:8: no new variables on left side of :=
```

`:=` creates a new variable, and `score` already exists. Use `score = 20` to change it.

**Using `:=` outside a function.**

```go
package main

import "fmt"

limit := 10

func main() {
	fmt.Println(limit)
}
```

You'll see an error like this:

```text
./main.go:5:1: syntax error: non-declaration statement outside function body
```

Outside functions, only declarations that start with a keyword are allowed. Write `var limit = 10`, or `const limit = 10` if it never changes.

**Using a constant for a value known only while the program runs.**

```go
package main

import (
	"fmt"
	"time"
)

const startedAt = time.Now()

func main() {
	fmt.Println(startedAt)
}
```

You'll see an error like this:

```text
./main.go:8:19: time.Now() (value of struct type time.Time) is not constant
```

`time.Now()` gives the current time, which is known only when the program runs. A constant must be known when it's compiled. Use a variable instead: `startedAt := time.Now()` inside `main`.

## ❓ Quiz

```quiz
- question: "What value does a variable get when you declare it with `var` and no value?"
  options: ["None: using it before you assign a value is an error", "`nil`, for every type", "The zero value of its type, like `0`, `false` or `\"\"`", "Whatever was left in that memory before"]
  answer: 2
  explanation: "A variable declared without a value gets the zero value of its type: `0` for numbers, `false` for `bool` and the empty string `\"\"` for `string`."
- question: "Inside `main`, which line creates a new variable `count` with the value 10 and lets Go choose the type?"
  options: ["`count := 10`", "`count = 10`", "`const count int`", "`var count int`"]
  answer: 0
  explanation: "`:=` declares a new variable and infers its type, here `int`. `=` only changes an existing variable, and `var count int` starts at the zero value 0."
- question: "`age := 12`. What happens with the line `age = \"twelve\"`?"
  options: ["`age` becomes a `string`", "`age` becomes `0`", "Go converts `\"twelve\"` to `12`", "The program doesn't compile: `age` is an `int`"]
  answer: 3
  explanation: "A variable keeps its type for its whole life. `age` is an `int`, so it can't hold text."
- question: "With `const factor = 2` (no type), `price := 4.5` and `count := 3`, what happens with `price * factor` and `count * factor`?"
  options: ["Only `count * factor` compiles", "Both compile: the untyped constant adapts to each side", "Only `price * factor` compiles", "Neither compiles without a conversion"]
  answer: 1
  explanation: "An untyped constant has no fixed type, so `2` works as a `float64` with `price` and as an `int` with `count`."
- question: "Where does `iota` start counting?"
  options: ["At 1, on the first line of the program", "At 0, on the first line of each `const` group", "At 0 once, and it keeps counting across all `const` groups", "At 1, on the first line of each `const` group"]
  answer: 1
  explanation: "`iota` is 0 on the first line of a `const ( ... )` group and grows by one on each line. Each new group starts it at 0 again."
```
