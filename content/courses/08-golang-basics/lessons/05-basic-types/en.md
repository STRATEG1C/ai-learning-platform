---
title: Basic types
summary: Go's built-in types in depth, including booleans, integers, floating-point numbers, strings, bytes and runes, plus conversions between them and types of your own.
---

## 🎯 Goal

In the last lesson you stored values in variables, and every value had a type: `int`, `float64`, `string` or `bool`. Now you look at these types closely: what each one can hold, where its limits are, and the traps that catch beginners in every language.

In this lesson you will learn:

- combine `true` and `false` with comparisons and `&&`, `||`, `!`
- choose an integer type, know its range, and see what happens when a value doesn't fit
- understand why `0.1 + 0.2` isn't exactly `0.3`
- work with strings, bytes and runes, and count characters correctly
- convert between types, and between numbers and text
- define types of your own

## 📖 Explanation

### The basic types at a glance

Go has a small set of types built into the language. Pick a group to see its members:

```tabs
label: Groups of basic types
tabs:
  - title: Booleans
    body: |
      `bool`: `true` or `false`. Comparisons such as `age >= 18` give a `bool`.
  - title: Integers
    body: |
      Whole numbers.

      - `int`: the one to use by default
      - `int8`, `int16`, `int32`, `int64`: a fixed size, with negative numbers
      - `uint`, `uint8`, `uint16`, `uint32`, `uint64`: no negative numbers
  - title: Floating-point
    body: |
      Numbers with a fraction.

      - `float64`: the one to use by default
      - `float32`: half the size, less precise
      - `complex64`, `complex128`: complex numbers, for maths and science
  - title: Text
    body: |
      - `string`: text, stored as UTF-8 bytes
      - `byte`: another name for `uint8`, one byte
      - `rune`: another name for `int32`, one character
```

Each group gets its own section below.

### Booleans

A `bool` holds `true` or `false`. You rarely write them by hand: most of them come from **comparisons**, which compare two values and give a `bool`. The comparison operators are `==` (equal), `!=` (not equal), `<`, `<=`, `>` and `>=`.

You combine booleans with `&&` (and: both are true), `||` (or: at least one is true) and `!` (not: the opposite):

```go
package main

import "fmt"

func main() {
	age := 20
	hasTicket := false

	adult := age >= 18
	fmt.Println(adult)              // true
	fmt.Println(adult && hasTicket) // false
	fmt.Println(adult || hasTicket) // true
	fmt.Println(!hasTicket)         // true
}
```

In some languages, `0` or an empty text counts as false. Not in Go: only a `bool` is true or false. You will use booleans in `if` and `for` in later lessons.

### Integers

An **integer** is a whole number, without a fraction. Each integer type has a fixed size in **bits**, and the size decides which numbers fit:

| Type | Size | Smallest | Largest |
|---|---|---|---|
| `int8` | 8 bits | −128 | 127 |
| `int16` | 16 bits | −32,768 | 32,767 |
| `int32` | 32 bits | about −2.1 billion | about 2.1 billion |
| `int64` | 64 bits | about −9.2 quintillion | about 9.2 quintillion |
| `uint8` | 8 bits | 0 | 255 |
| `uint16` | 16 bits | 0 | 65,535 |
| `uint32` | 32 bits | 0 | about 4.3 billion |
| `uint64` | 64 bits | 0 | about 18.4 quintillion |

`int` and `uint` have 64 bits on today's computers (32 bits on old ones). The **unsigned** types, starting with `u`, have no negative numbers, so their largest number is about twice as big.

You don't need to remember the limits. The `math` package has them as constants:

```go
package main

import (
	"fmt"
	"math"
)

func main() {
	fmt.Println(math.MinInt8, math.MaxInt8) // -128 127
	fmt.Println(math.MaxUint8)              // 255
	fmt.Println(math.MaxInt)                // 9223372036854775807
}
```

:::tip
Use `int` for whole numbers. Pick another size only when you have a reason, for example a file format that needs exactly 8 bits.
:::

#### Writing numbers

Long numbers are easier to read with `_` between the digits; Go ignores it. You can also write numbers in other bases: `0x` for hexadecimal, `0b` for binary and `0o` for octal:

```go
package main

import "fmt"

func main() {
	population := 8_100_000_000
	fmt.Println(population)         // 8100000000
	fmt.Println(0xFF, 0b1010, 0o17) // 255 10 15
}
```

#### Integer arithmetic

Integers use `+`, `-`, `*`, `/` and `%`. Dividing one integer by another gives an integer: the fraction is cut off. `%` gives the **remainder** of the division:

```go
package main

import "fmt"

func main() {
	fmt.Println(7 / 2)   // 3
	fmt.Println(7 % 2)   // 1
	fmt.Println(-7 / 2)  // -3
	fmt.Println(7.0 / 2) // 3.5
}
```

`7 / 2` is `3`, not `3.5`, because both numbers are integers. With `7.0`, the division works with fractions. Dividing an integer by a variable that is `0` stops the program with `panic: runtime error: integer divide by zero`.

#### When a number doesn't fit

For a fixed number that doesn't fit, such as `int8(200)`, Go stops you when it compiles (see "Common mistakes"). But when a calculation goes past the limit while the program runs, the value **wraps around**, without any warning:

```go
package main

import "fmt"

func main() {
	var level uint8 = 255
	level = level + 1
	fmt.Println(level) // 0
}
```

A `uint8` holds 0 to 255. One more than 255 starts again at `0`, like a car's odometer rolling over.

```check
question: "What happens when a `uint8` value goes past 255 while the program runs?"
options: ["The program stops with an overflow error", "It wraps around and counts on from 0, with no warning", "It stays at 255"]
answer: 1
explanation: "Go doesn't check for overflow at run time: the value wraps around. The compiler can't catch it, because the calculation happens while the program runs."
```

### Floating-point numbers

A **floating-point** number has a fraction: `4.5`, `-0.25`, `3.0`. Use `float64` by default. `float32` takes half the memory but keeps only about 7 significant digits, while `float64` keeps about 15 to 16. You can write very big or very small numbers with `e`: `1e6` is 1,000,000, and `2.5e-3` is 0.0025.

#### Not every fraction is exact

Computers store fractions in binary. Many decimal fractions, such as `0.1`, have no exact binary form, just as 1/3 has no exact decimal form (0.333…). So the stored value is very close, but not exact:

```go
package main

import "fmt"

func main() {
	a := 0.1
	b := 0.2
	fmt.Println(a + b)        // 0.30000000000000004
	fmt.Println(a+b == 0.3)   // false
	fmt.Printf("%.2f\n", a+b) // 0.30
}
```

This isn't a Go bug: every language that uses these numbers, from Python to JavaScript, prints the same. Two things follow from it:

- Don't compare floating-point results with `==`. Check that they are close enough instead (see "Common mistakes").
- Don't store money as `float64`. Count it in cents with an `int`: `1999` instead of `19.99`.

`float32` shows the problem even sooner: `var x float32 = 0.1` is really `0.10000000149011612`.

#### Printing numbers

`fmt.Printf` has verbs for numbers: `%d` prints a whole number, `%f` a floating-point number, and `%.2f` one with 2 digits after the dot. `%s` prints a string, and `%v` prints any value the way `Println` would:

```go
package main

import "fmt"

func main() {
	fmt.Printf("%d items cost %.2f\n", 3, 13.5) // 3 items cost 13.50
	fmt.Printf("%s has %v XP\n", "Ana", 350)    // Ana has 350 XP
}
```

#### The `math` package

`math` has the usual functions for floating-point numbers:

```go
package main

import (
	"fmt"
	"math"
)

func main() {
	fmt.Println(math.Round(2.5))  // 3
	fmt.Println(math.Floor(2.7))  // 2
	fmt.Println(math.Sqrt(2))     // 1.4142135623730951
	fmt.Printf("%.3f\n", math.Pi) // 3.142

	zero := 0.0
	fmt.Println(1 / zero) // +Inf
}
```

`math.Round` rounds to the nearest whole number, and `math.Floor` rounds down. Dividing a floating-point number by `0` doesn't stop the program, unlike with integers: it gives `+Inf`, "infinity".

### Strings, bytes and runes

A **string** is text, written in double quotes. Inside the quotes, a backslash starts an **escape sequence**: `\n` is a new line, `\t` a tab, `\"` a double quote and `\\` a backslash. A **raw string**, in backticks, has no escapes and can span several lines:

```go
package main

import "fmt"

func main() {
	fmt.Println("She said \"hi\"")

	path := `C:\new\folder`
	fmt.Println(path)

	poem := `Roses are red,
Go is fast.`
	fmt.Println(poem)
}
```

Output:

```text
She said "hi"
C:\new\folder
Roses are red,
Go is fast.
```

`+` joins strings, and `==` and `<` compare them. Strings can't be changed once created: `"Go" + "pher"` doesn't change either string, it makes a new one, `"Gopher"`.

#### Bytes and UTF-8

Go stores the text of a string as **UTF-8**: every character becomes 1 to 4 **bytes**. Plain English letters take one byte, other characters take more:

```facts
- value: 1 byte
  label: "`a`, `Z`, `7` and other ASCII characters"
  icon: file
- value: 2 bytes
  label: "`é`, `ñ`, `ü`, and Greek or Cyrillic letters"
  icon: globe
- value: 3 bytes
  label: "`€`, `世` and most other characters"
  icon: layers
- value: 4 bytes
  label: "emoji such as 🚀"
  icon: rocket
```

`len` counts bytes, not characters. To count characters, use `utf8.RuneCountInString` from the package `unicode/utf8`:

```go
package main

import (
	"fmt"
	"unicode/utf8"
)

func main() {
	word := "héllo"
	fmt.Println(len(word))                    // 6
	fmt.Println(utf8.RuneCountInString(word)) // 5
	fmt.Println(word[0])                      // 104
}
```

This is how Go sees `"héllo"`:

```flow
- icon: book
  title: "`\"héllo\"`"
  text: The text you write
- icon: sparkles
  title: 5 characters
  text: "`h`, `é`, `l`, `l`, `o`"
- icon: layers
  title: 6 bytes
  text: "`é` takes 2 bytes in UTF-8"
- icon: gauge
  title: "`len` gives 6"
  text: It counts the bytes
```

`word[0]` gives the first **byte**, not the first character: `104` is the code of `h`. With a character that takes several bytes, one byte is only a part of it.

#### Runes

A **rune** is one character. It's written in single quotes and stored as a number, its Unicode **code point**. The verb `%c` prints it as a character:

```go
package main

import "fmt"

func main() {
	letter := 'G'
	fmt.Println(letter)        // 71
	fmt.Printf("%c\n", letter) // G

	for i, r := range "héllo" {
		fmt.Printf("%d %c\n", i, r)
	}
}
```

Output:

```text
71
G
0 h
1 é
3 l
4 l
5 o
```

`for ... range` over a string gives you one rune at a time, with the byte position where it starts. You'll learn `for` loops in detail later; for now, notice that `é` starts at position 1 and the next `l` at position 3, because `é` takes two bytes.

`byte` and `rune` aren't new types: `byte` is another name for `uint8`, and `rune` another name for `int32`. Use `byte` when you mean raw data, and `rune` when you mean a character.

```check
question: "What does `len` count for a string?"
options: ["Characters", "Bytes", "Runes"]
answer: 1
explanation: "A string is stored as UTF-8 bytes, and `len` counts bytes. A letter like `é` takes 2 bytes, so `len` can be bigger than the number of characters."
```

### Converting between types

Go never mixes types by itself. If you multiply a `float64` by an `int`, the program doesn't compile. Even `int` and `int64` are different types. You convert a value yourself, by writing the type name like a function: `T(x)`.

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

	big := 300
	fmt.Println(int8(big)) // 44
}
```

`float64(count)` gives the value of `count` as a `float64`, so both sides of `*` have the same type. `count` itself stays an `int`.

Converting a `float64` to an `int` cuts off the fraction. It doesn't round: `4.99` becomes `4`, and `-4.99` becomes `-4`. Converting to a smaller integer type keeps only the bits that fit: `300` in an `int8` wraps around to `44`. This happens only with a variable: a constant must fit, so `int8(300)` doesn't compile at all.

Why so strict? In languages that convert silently, a price can quietly lose its cents, or a number can turn into text. In Go, every conversion is visible in the code, where you can see it and check it.

```check
question: "What does converting a `float64` variable to `int` do with the fraction?"
options: ["Rounds it to the nearest whole number", "Cuts it off without rounding", "Nothing: it doesn't compile without `math.Round`"]
answer: 1
explanation: "`int(x)` drops the fraction and never rounds. Use `math.Round` first if you want the nearest whole number."
```

#### Numbers and text

A number and its text are different things: `42` is a number, `"42"` is two characters. To convert between them, use the package `strconv` ("string conversion"):

```go
package main

import (
	"fmt"
	"strconv"
)

func main() {
	text := strconv.Itoa(2026)
	fmt.Println(text + "!") // 2026!

	n, err := strconv.Atoi("42")
	fmt.Println(n+1, err) // 43 <nil>

	_, err = strconv.Atoi("forty")
	fmt.Println(err) // strconv.Atoi: parsing "forty": invalid syntax

	price, err := strconv.ParseFloat("4.75", 64)
	fmt.Println(price*2, err) // 9.5 <nil>
}
```

- `strconv.Itoa` ("integer to ASCII") turns an `int` into text.
- `strconv.Atoi` turns text into an `int`. Text may not be a number, so it also returns an **error**: `<nil>` means "no error". The blank name `_` throws away a value you don't need.
- `strconv.ParseFloat` turns text into a `float64`; the `64` asks for a `float64`.

`fmt.Sprint(42)` also gives `"42"`: it returns the text that `fmt.Println` would print.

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

:::warning
A conversion between two types made from the same type only changes the label, not the value. With `type Fahrenheit float64`, `Fahrenheit(outside)` is still `21.5`: Go knows nothing about temperature scales. To change the value, calculate it: `Fahrenheit(outside*9/5 + 32)`.
:::

In the `const` group, `Beginner Level = iota + 1` gives the first constant the type `Level`, and the lines below repeat both the type and the expression. So all three are `Level` values.

:::note
Go also has **aliases**, written with `=`: `type Text = string` is only a second name for `string`, not a new type. That's how `byte` and `rune` are defined. Because an alias is the same type, it doesn't protect you: with `type UserID = int`, any `int` goes where a `UserID` is expected. You will rarely write one yourself.
:::

### Putting it together

This program works out the XP for a learner in a course, using what you learned in this lesson and the last one:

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

`lessons` is an `int`, so it's converted with `float64(lessons)` before it's multiplied by `0.75`.

## 🛠 Try it

1. Print the smallest and the largest `int16` with `math.MinInt16` and `math.MaxInt16`. Expected output: `-32768 32767`
2. Create `a := 0.1` and `b := 0.2`. Print `a + b`, then print it with `%.2f`. Expected output: `0.30000000000000004` and then `0.30` on the next line.
3. Create `word := "naïve"`. Print its length in bytes, then its number of characters. Expected output: `6` and then `5` on the next line.
4. Create `minutes := 135`. Convert it to a `float64`, divide by `60`, store the result in `hours` and print it. Then print `int(hours)`. Expected output: `2.25` and then `2` on the next line.
5. Define a type `Medal int` and the constants `Bronze`, `Silver` and `Gold` of type `Medal`, numbered from 1 with `iota`. Print `Gold` and its type with `fmt.Printf("%d %T\n", Gold, Gold)`. Expected output: `3 main.Medal`

:::solution
```go
package main

import (
	"fmt"
	"math"
	"unicode/utf8"
)

type Medal int

const (
	Bronze Medal = iota + 1
	Silver
	Gold
)

func main() {
	// 1.
	fmt.Println(math.MinInt16, math.MaxInt16)

	// 2.
	a := 0.1
	b := 0.2
	fmt.Println(a + b)
	fmt.Printf("%.2f\n", a+b)

	// 3.
	word := "naïve"
	fmt.Println(len(word))
	fmt.Println(utf8.RuneCountInString(word))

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
-32768 32767
0.30000000000000004
0.30
6
5
2.25
2
3 main.Medal
```
:::

## 🧾 Recap

- Comparisons give a `bool`; `&&`, `||` and `!` combine them. Only a `bool` is true or false.
- Integer types have fixed sizes and ranges (`math.MaxInt8` and friends). `int` is the default. Integer division cuts off the fraction, and a calculation past the limit wraps around.
- `float64` is the default for fractions. Many fractions aren't exact, so don't compare them with `==` and don't keep money in them.
- A string is UTF-8 bytes: `len` counts bytes, `utf8.RuneCountInString` counts characters, and `for ... range` gives runes. `byte` is `uint8`, `rune` is `int32`.
- Convert with `T(x)`: `float64(count)`, `int(price)` (cuts off the fraction). Between numbers and text, use `strconv.Itoa`, `strconv.Atoi` and `strconv.ParseFloat`.
- `type Celsius float64` defines a new type; `type Text = string` is only an alias.

## ⚠️ Common mistakes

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

**Mixing `int` and `int64`.**

```go
package main

import "fmt"

func main() {
	var total int64 = 100
	count := 3
	fmt.Println(total + count)
}
```

You'll see an error like this:

```text
invalid operation: total + count (mismatched types int64 and int)
```

`int` and `int64` both have 64 bits today, but they are still different types. Convert one of them: `total + int64(count)`.

**Putting a number that is too big into a small type.**

```go
package main

import "fmt"

func main() {
	small := int8(200)
	fmt.Println(small)
}
```

You'll see an error like this:

```text
./main.go:6:16: constant 200 overflows int8
```

An `int8` holds only −128 to 127. Use a bigger type, or simply `int`.

**Comparing floating-point results with `==`.**

```go
package main

import "fmt"

func main() {
	a := 0.1
	b := 0.2
	fmt.Println(a+b == 0.3) // false
}
```

There's no error, but the answer is `false`, because `a + b` is `0.30000000000000004`. Check that the difference is tiny instead: `math.Abs(a+b-0.3) < 1e-9` gives `true`.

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

`string(count)` doesn't give the digits `"65"`. It gives the character with the code point 65, `A`. VS Code warns about this line, but the program still runs. To get the digits, use `strconv.Itoa(count)` or `fmt.Sprint(count)`.

## ❓ Quiz

```quiz
- question: "Which numbers can an `int8` hold?"
  options: ["0 to 255", "−128 to 127", "−256 to 255", "Any whole number"]
  answer: 1
  explanation: "An `int8` has 8 bits and can be negative, so it holds −128 to 127. 0 to 255 is the range of a `uint8`."
- question: "What happens to the fraction when you divide two integers with `/`?"
  options: ["The result becomes a `float64` that keeps it", "It is rounded to the nearest whole number", "It is cut off, so the result is an integer", "Nothing: it doesn't compile without a conversion"]
  answer: 2
  explanation: "Dividing two integers gives an integer: the fraction is cut off. Convert to `float64` first if you need it."
- question: "How do you count the characters, not the bytes, in a string `s`?"
  options: ["`utf8.RuneCountInString(s)`", "`len(s)`", "`len([]byte(s))`", "`cap(s)`"]
  answer: 0
  explanation: "`len` counts bytes, and letters like `é` take more than one. `utf8.RuneCountInString` from `unicode/utf8` counts characters."
- question: "How do you turn the number `2026` into the text `\"2026\"`?"
  options: ["`string(2026)`", "`text(2026)`", "`int(\"2026\")`", "`strconv.Itoa(2026)`"]
  answer: 3
  explanation: "`strconv.Itoa` turns an `int` into its digits. `string(2026)` would give the character with the code point 2026, not the digits."
- question: "`a := 0.1` and `b := 0.2`. Why is `a+b == 0.3` false?"
  options: ["`==` doesn't work with numbers", "A `float64` stores most fractions as a very close binary value, not exactly", "Go rounds `0.1` down to `0`", "`a` and `b` are integers"]
  answer: 1
  explanation: "`0.1` and `0.2` have no exact binary form, so `a + b` is `0.30000000000000004`. Compare floating-point results with a small tolerance instead."
```
