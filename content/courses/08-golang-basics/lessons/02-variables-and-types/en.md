---
title: Variables, constants and types
summary: Store values in variables and constants, meet Go's basic types and zero values, convert between types, and number constants with iota.
---

## 🎯 Goal

Every program keeps data while it runs: a name, a price, a score. In Go, each value has a **type**, and the compiler checks the types before the program runs, so many mistakes never reach your users.

In this lesson you will learn:

- read the parts of a Go program: `package`, `import` and `func main`
- declare variables with `var` and `:=`, and know their zero values
- choose between Go's basic types: numbers, text and true/false
- convert a value from one type to another
- declare constants, number them with `iota`, and define your own types

## 📖 Explanation

### How a Go program is built

In the last lesson you ran this program. Here is what each line means:

```go
package main

import "fmt"

func main() {
	fmt.Println("Hello from Go!") // Hello from Go!
	fmt.Println("Go has types.")  // Go has types.
}
```

- `package main`: every Go file belongs to a **package**, a group of files that work together. The package `main` is special: it is a program you can run.
- `import "fmt"`: this loads the `fmt` package (short for "format") from the standard library. It has the functions that print text.
- `func main() { ... }`: a **function** is a named block of code. The function `main` is where the program starts. Its code goes between the curly braces `{` and `}`.
- `fmt.Println(...)`: calls the `Println` function from the `fmt` package. It prints its values and then a new line.

A `//` starts a **comment**: text for people that Go ignores. In this course, a comment after a print shows what it prints.

Every example in this lesson is a complete program. To try one, put it in `main.go` in your `hello` module and run `go run .`.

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

`age = 13` puts a new value into a variable that already exists. This is an **assignment**. The new value must have the same type: `age = "old"` doesn't compile, because `age` holds whole numbers.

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

A whole number such as `3` gives an `int`, a number with a dot such as `4.5` gives a `float64`, and `true` or `false` gives a `bool`.

:::tip
Use `:=` when you have a value to start with. Use `var` with a type when you want to start from the default value (see the next section), or when the type Go would pick isn't the one you want: `var price float64 = 5`.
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

### Go's basic types

These are the types you will use most:

| Type | Holds | Example | Zero value |
|---|---|---|---|
| `bool` | `true` or `false` | `done := false` | `false` |
| `string` | text | `name := "Ana"` | `""` |
| `int` | whole numbers | `count := 42` | `0` |
| `float64` | numbers with a fraction | `price := 9.99` | `0` |
| `rune` | one character | `letter := 'G'` | `0` |
| `byte` | one byte, 0 to 255 | `var b byte = 65` | `0` |

On today's computers, an `int` has 64 bits, so it holds numbers up to about 9 quintillion (9 with 18 zeros). That is enough for nearly everything.

Go also has integer types with a fixed size: `int8`, `int16`, `int32` and `int64`, and the **unsigned** ones (no negative numbers) `uint8`, `uint16`, `uint32`, `uint64` and `uint`. `byte` is another name for `uint8`, and `rune` is another name for `int32`. There are also `float32` (less precise than `float64`) and the rarely used `complex64` and `complex128`.

:::tip
Use `int` for whole numbers, `float64` for fractions, `string` for text and `bool` for yes/no. Pick another size only when you have a reason, for example a file format that needs exactly 8 bits.
:::

A value that doesn't fit is a problem. For a fixed number like `300` in a `uint8`, Go stops you at compile time. But when a calculation goes past the limit while the program runs, the value **wraps around** without any warning:

```go
package main

import "fmt"

func main() {
	var level uint8 = 255
	level = level + 1
	fmt.Println(level) // 0
}
```

A `uint8` holds 0 to 255, so `255 + 1` wraps to `0`.

A `rune` is written in single quotes, a string in double quotes. A rune is stored as a number, its Unicode **code point**. The verb `%c` prints it as a character:

```go
package main

import "fmt"

func main() {
	letter := 'G'
	fmt.Println(letter)        // 71
	fmt.Printf("%c\n", letter) // G

	word := "héllo"
	fmt.Println(len(word)) // 6
}
```

`len` gives the length of a string in **bytes**, not in characters. Go stores text as UTF-8, where `é` takes 2 bytes, so `"héllo"` has 5 characters but 6 bytes.

:::note
Strings in Go can't be changed once created. `"Go" + "pher"` doesn't change either string: it makes a new one, `"Gopher"`.
:::

### Converting between types

Go never mixes types by itself. If you multiply a `float64` by an `int`, the program doesn't compile (see "Common mistakes"). You convert a value yourself, by writing the type name like a function: `T(x)`.

```go
package main

import "fmt"

func main() {
	count := 3
	price := 4.5
	total := price * float64(count)
	fmt.Println(total) // 13.5

	rating := 4.99
	fmt.Println(int(rating)) // 4

	debt := -4.99
	fmt.Println(int(debt)) // -4
}
```

`float64(count)` gives the value of `count` as a `float64`, so both sides of `*` have the same type. `count` itself stays an `int`.

Converting a `float64` to an `int` cuts off the fraction. It doesn't round: `4.99` becomes `4`, and `-4.99` becomes `-4`.

Why so strict? In languages that convert silently, a price can quietly lose its cents, or a number can turn into text. In Go, every conversion is visible in the code, where you can see it and check it.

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

You can also give a constant a type: `const factor int = 2`. Then it behaves like an `int` everywhere, and `price * factor` no longer compiles.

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

### Defining your own types

You can create a new type from an existing one with `type`:

```go
package main

import "fmt"

type Celsius float64

type Level int

const (
	Beginner Level = iota + 1
	Intermediate
	Advanced
)

func main() {
	var outside Celsius = 21.5
	fmt.Println(outside)        // 21.5
	fmt.Printf("%T\n", outside) // main.Celsius

	level := Intermediate
	fmt.Println(level)        // 2
	fmt.Printf("%T\n", level) // main.Level
}
```

`type Celsius float64` makes a **new type** that stores numbers like a `float64`. The `main.` in `main.Celsius` is the package where the type is defined.

A new type is different from the type it is made from. You can't put a `Celsius` into a `float64` variable without a conversion, `float64(outside)`. This protects you from mixing up values that are both numbers but mean different things, like degrees and prices.

In the `const` group, `Beginner Level = iota + 1` gives the first constant the type `Level`, and the lines below repeat both the type and the expression. So all three are `Level` values.

:::note
Go also has **aliases**, written with `=`: `type Text = string` is only a second name for `string`, not a new type. That's how `byte` and `rune` are defined. You will rarely write one yourself.
:::

### Putting it together

This program works out the XP for a learner in a course, using what you learned in this lesson:

```go
package main

import "fmt"

type Level int

const (
	Beginner Level = iota + 1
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
	hours := float64(lessons) * 0.75

	fmt.Printf("%s is at level %d\n", name, level)
	fmt.Printf("%d lessons give %d XP\n", lessons, xp)
	fmt.Printf("That takes about %.2f hours\n", hours)
	fmt.Printf("%T %T %T\n", level, xp, hours)
}
```

Output:

```text
Ana is at level 2
7 lessons give 350 XP
That takes about 5.25 hours
main.Level int float64
```

Three new `Printf` verbs appear here: `%s` prints a string, `%d` prints a whole number, and `%.2f` prints a `float64` with 2 digits after the dot. `lessons` is an `int`, so it's converted with `float64(lessons)` before it's multiplied by `0.75`.

## 🛠 Try it

1. Declare a variable `language` of type `string` with the value `"Go"`, and a variable `year` of type `int` with the value `2009`, using `var`. Print both with one `fmt.Println`. Expected output: `Go 2009`
2. Create `temperature := 21.5` and print its type with `fmt.Printf` and `%T`. Expected output: `float64`
3. Declare `var visits int` and `var label string` without values. Print `visits` with `fmt.Println`, then `label` with `%q`. Expected output: `0` and then `""` on the next line.
4. Create `minutes := 135`. Convert it to a `float64`, divide by `60`, store the result in `hours` and print it. Then print `int(hours)`. Expected output: `2.25` and then `2` on the next line.
5. Define a type `Medal int` and the constants `Bronze`, `Silver` and `Gold` of type `Medal`, numbered from 1 with `iota`. Print `Gold` and its type with `fmt.Printf("%d %T\n", Gold, Gold)`. Expected output: `3 main.Medal`

:::solution
```go
package main

import "fmt"

type Medal int

const (
	Bronze Medal = iota + 1
	Silver
	Gold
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
	minutes := 135
	hours := float64(minutes) / 60
	fmt.Println(hours)
	fmt.Println(int(hours))

	// 5.
	fmt.Printf("%d %T\n", Gold, Gold)
}
```

Output:

```text
Go 2009
float64
0
""
2.25
2
3 main.Medal
```
:::

## 🧾 Recap

- A program is `package main` with a `func main()`; `import "fmt"` brings in `fmt.Println` and `fmt.Printf`.
- `var name string = "Ana"` declares a variable with a type; `name := "Ana"` lets Go infer it, and works only inside functions. `=` changes an existing variable.
- A variable without a value gets its zero value (`0`, `false`, `""`), and every variable inside a function must be used.
- Use `int`, `float64`, `string` and `bool` by default; `rune` is one character and `len` counts bytes.
- Go never mixes types by itself: convert with `float64(count)` or `int(price)`, which cuts off the fraction.
- `const` names a value that never changes; untyped constants adapt to the other side, `iota` numbers constants in a group, and `type Level int` defines a new type.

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

**Multiplying an `int` by a `float64`.**

```go
package main

import "fmt"

func main() {
	price := 4.5
	count := 3
	fmt.Println(price * count)
}
```

You'll see an error like this:

```text
invalid operation: price * count (mismatched types float64 and int)
```

Both sides of `*` must have the same type. Write `price * float64(count)` to convert the `int` first.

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

**Converting a number to text with `string(...)`.**

```go
package main

import "fmt"

func main() {
	count := 65
	text := string(count)
	fmt.Println(text) // A
}
```

`string(count)` doesn't give the digits `"65"`. It gives the character with the code point 65, `A`. VS Code warns about this line, but the program still runs. To get the digits, use `fmt.Sprint(count)`, which returns the text that `fmt.Println` would print: `"65"`.

## ❓ Quiz

```quiz
- question: "What does this print? `var n int` and `var s string`, then `fmt.Printf(\"%d %q\\n\", n, s)`"
  options: ["An error: the variables have no value", "`0 nil`", "`0 \"\"`", "`nil \"\"`"]
  answer: 2
  explanation: "A variable declared without a value gets the zero value of its type: `0` for an `int` and the empty string `\"\"` for a `string`."
- question: "Inside `main`, which line creates a new variable `count` with the value 10 and lets Go choose the type?"
  options: ["`count := 10`", "`count = 10`", "`const count int`", "`var count int`"]
  answer: 0
  explanation: "`:=` declares a new variable and infers its type, here `int`. `=` only changes an existing variable, and `var count int` starts at the zero value 0."
- question: "`price := 4.5` and `count := 3`. Which expression compiles?"
  options: ["`price * count`", "`int(price) * float64(count)`", "`price * string(count)`", "`price * float64(count)`"]
  answer: 3
  explanation: "Go doesn't mix types by itself. `float64(count)` converts the `int`, so both sides of `*` are `float64`."
- question: "With `const factor = 2` (no type), `price := 4.5` and `count := 3`, what happens with `price * factor` and `count * factor`?"
  options: ["Only `count * factor` compiles", "Both compile: the untyped constant adapts to each side", "Only `price * factor` compiles", "Neither compiles without a conversion"]
  answer: 1
  explanation: "An untyped constant has no fixed type, so `2` works as a `float64` with `price` and as an `int` with `count`."
- question: "What are the values of `Low`, `Mid` and `High` in `const ( Low = iota + 1; Mid; High )`?"
  options: ["0, 1, 2", "1, 1, 1", "1, 2, 3", "1, 2, 4"]
  answer: 2
  explanation: "`iota` counts the lines of the group from 0, and lines without `=` repeat `iota + 1`. So the values are 0+1, 1+1 and 2+1."
```
