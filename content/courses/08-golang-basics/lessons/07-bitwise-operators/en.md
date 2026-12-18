---
title: Bits and bitwise operators
summary: "See integers as bits, combine and shift them with &, |, ^, &^, << and >>, and keep several on/off settings in one number."
---

## 🎯 Goal

Inside the computer, every integer is a row of **bits**: zeros and ones. Most of the time you don't need to think about them. But some tasks work directly with bits: file permissions, settings that are on or off, network addresses, and compact data formats. Go has a small set of operators for this.

In this lesson you will learn:

- print an integer as bits with `%b`
- combine bits with `&`, `|`, `^` and `&^`
- move bits with `<<` and `>>`
- keep several on/off settings in one number
- explain why an integer wraps around when it overflows

## 📖 Explanation

As before, every example is a complete program: put it in `main.go` and run `go run .`.

### Numbers as bits

In binary, each position is worth twice as much as the one to its right: 1, 2, 4, 8, 16, and so on. The number 13 is `1101`: one 8, one 4, no 2, and one 1.

| Position value | 8 | 4 | 2 | 1 |
|---|---|---|---|---|
| Bits of 13 | 1 | 1 | 0 | 1 |

The verb `%b` prints a number in binary. `%08b` pads it with zeros to 8 digits, which is handy for comparing numbers:

```go
package main

import "fmt"

func main() {
	fmt.Printf("%b\n", 13)   // 1101
	fmt.Printf("%08b\n", 13) // 00001101
	fmt.Println(0b1101)      // 13
}
```

As you saw in [Basic types](basic-types), `0b` writes a number in binary in your code.

### Combining bits

Four operators compare two numbers **bit by bit**, position by position:

```go
package main

import "fmt"

func main() {
	a := 0b1100                // 12
	b := 0b1010                // 10
	fmt.Printf("%04b\n", a&b)  // 1000
	fmt.Printf("%04b\n", a|b)  // 1110
	fmt.Printf("%04b\n", a^b)  // 0110
	fmt.Printf("%04b\n", a&^b) // 0100
}
```

Pick an operator to see its rule:

```tabs
label: Bitwise operators
tabs:
  - title: "& (AND)"
    body: |
      A bit is `1` only where **both** numbers have `1`.

      `1100 & 1010` is `1000`.
  - title: "| (OR)"
    body: |
      A bit is `1` where **at least one** number has `1`.

      `1100 | 1010` is `1110`.
  - title: "^ (XOR)"
    body: |
      A bit is `1` where the numbers are **different**.

      `1100 ^ 1010` is `0110`.
  - title: "&^ (AND NOT)"
    body: |
      Takes the first number and **clears** every bit that is `1` in the second.

      `1100 &^ 1010` is `0100`.
```

`^` with only one operand flips every bit: `^x` turns each `0` into `1` and each `1` into `0`. For example, `^uint8(0b00001111)` is `0b11110000`.

:::warning
`&` and `|` are not the same as `&&` and `||`. The single forms work on the bits of integers; the double forms work on `bool` values.
:::

```check
question: "What does `^x` do when `^` has only one operand?"
options: ["Raises `x` to a power", "Flips every bit of `x`", "Clears every bit of `x`"]
answer: 1
explanation: "With one operand, `^` flips each bit: every `0` becomes `1` and every `1` becomes `0`. With two operands it's XOR. Go has no power operator at all."
```

### Moving bits

`<<` moves all bits to the left, and `>>` to the right. The number on the right says by how many positions:

```go
package main

import "fmt"

func main() {
	fmt.Println(1 << 3)  // 8
	fmt.Println(5 << 1)  // 10
	fmt.Println(40 >> 2) // 10

	var x uint8 = 0b11000001
	fmt.Printf("%08b\n", x<<1) // 10000010
}
```

- Moving one position left doubles a number: `5 << 1` is `10`. `1 << n` gives the value of position `n`: 1, 2, 4, 8, …
- Moving one position right halves it, dropping the remainder: `40 >> 2` is `40 / 4`, which is `10`.
- Bits that move out of the type are lost: in the `uint8` above, the leftmost `1` falls off.

### On/off settings in one number

Each bit can store one yes/no setting. Give each setting its own bit with `1 << iota`, so the values are 1, 2, 4, …:

```go
package main

import "fmt"

const (
	Read  = 1 << iota // 001
	Write             // 010
	Run               // 100
)

func main() {
	perms := Read | Write
	fmt.Printf("%03b\n", perms) // 011

	fmt.Println(perms&Write != 0) // true
	fmt.Println(perms&Run != 0)   // false

	perms |= Run
	perms &^= Write
	fmt.Printf("%03b\n", perms) // 101
}
```

These four patterns are all you need:

| To | Write | Why it works |
|---|---|---|
| combine settings | `Read \| Write` | `\|` keeps the bits of both |
| check a setting | `perms&Write != 0` | `&` keeps only that bit; it's not `0` if the setting is on |
| turn a setting on | `perms \|= Run` | the same as `perms = perms \| Run` |
| turn a setting off | `perms &^= Write` | clears that bit, and leaves the others alone |

In Go, `&` has a higher precedence than `!=`, like `*` (see the table in the last lesson). So `perms&Write != 0` means `(perms&Write) != 0`, without extra parentheses.

You'll meet this idea again with file permissions: `0o644`, an octal number, is three groups of read, write and run bits.

### Why integers wrap around

In [Basic types](basic-types), `uint8` 255 plus 1 gave `0`. Now you can see why:

```go
package main

import "fmt"

func main() {
	var u uint8 = 255
	fmt.Printf("%08b\n", u) // 11111111
	u++
	fmt.Println(u) // 0

	var s int8 = 127
	fmt.Printf("%08b\n", s) // 01111111
	s++
	fmt.Println(s) // -128
}
```

- `255` in a `uint8` is all eight bits set. Adding 1 needs a ninth bit, which doesn't exist, so it's lost and `00000000` is left.
- In a signed type like `int8`, the leftmost bit counts as **negative**: it's worth −128 instead of +128. `127` is `01111111`. Adding 1 gives `10000000`, which an `int8` reads as −128.

Go doesn't stop or warn you when a variable overflows like this. When a value might get close to the limit, use a bigger type, such as `int` instead of `int8`.

### Putting it together

This program tracks which badges a learner has earned, one bit per badge:

```go
package main

import "fmt"

type Badge uint8

const (
	FirstLesson Badge = 1 << iota
	WeekStreak
	QuizMaster
	NightOwl
)

func main() {
	var earned Badge
	earned |= FirstLesson
	earned |= QuizMaster
	fmt.Printf("%04b\n", earned)

	fmt.Println("quiz master:", earned&QuizMaster != 0)
	fmt.Println("week streak:", earned&WeekStreak != 0)

	earned &^= FirstLesson
	fmt.Printf("%04b\n", earned)
}
```

Output:

```text
0101
quiz master: true
week streak: false
0100
```

`Badge` is a type of its own, as in [Basic types](basic-types), so a badge can't be mixed up with a plain number. A `uint8` has room for eight badges; for more, use a bigger type like `uint32`.

## 🛠 Try it

1. Print `42` in binary. Expected output: `101010`
2. Print `6 & 3`, `6 | 3` and `6 ^ 3` on one line. Expected output: `2 7 5`
3. Create the constants `Bold`, `Italic` and `Underline` with `1 << iota`. Set `style := Bold | Underline`, print it with `%03b`, then print whether `Italic` is on. Expected output: `101` and then `false` on the next line.

:::solution
```go
package main

import "fmt"

const (
	Bold = 1 << iota
	Italic
	Underline
)

func main() {
	// 1.
	fmt.Printf("%b\n", 42)

	// 2.
	fmt.Println(6&3, 6|3, 6^3)

	// 3.
	style := Bold | Underline
	fmt.Printf("%03b\n", style)
	fmt.Println(style&Italic != 0)
}
```

Output:

```text
101010
2 7 5
101
false
```
:::

## 🧾 Recap

- Every integer is a row of bits; `%b` prints them, and `%08b` pads them to 8 digits.
- `&` keeps bits set in both numbers, `|` in either, `^` in only one, and `&^` clears the bits of the second number.
- `<<` moves bits left (doubling) and `>>` right (halving); bits that move out of the type are lost.
- With `1 << iota`, each setting gets its own bit: combine with `|`, check with `x&flag != 0`, turn off with `&^=`.
- A variable that goes past its type's limit wraps around, because the extra bit is lost; Go doesn't warn you.

## ⚠️ Common mistakes

**Using `^` for "to the power of".**

```go
package main

import "fmt"

func main() {
	fmt.Println(2 ^ 3) // 1
}
```

There's no error, but `2 ^ 3` isn't 8: `^` is XOR, and `10 ^ 11` is `01`. For powers of 2, use a shift: `1 << 3` is 8. For other powers, use `math.Pow(2, 3)`, which works with `float64`.

**Using `&` with `bool` values.**

```go
package main

import "fmt"

func main() {
	adult := true
	hasTicket := false
	fmt.Println(adult & hasTicket)
}
```

You'll see an error like this:

```text
./main.go:8:14: invalid operation: operator & not defined on adult (variable of type bool)
```

`&` works only on integers. For `bool` values, use `&&`: `adult && hasTicket`.

**Numbering settings with `iota` instead of `1 << iota`.**

```go
package main

import "fmt"

const (
	Read = iota
	Write
	Run
)

func main() {
	perms := Write | Run
	fmt.Println(perms&Read != 0) // false
	fmt.Println(perms)           // 3
}
```

There's no error, but the settings share bits: `Read` is `0`, so it can never be checked, and `Write | Run` is `1 | 2`, which is `3`, the same as a fourth setting would be. Use `1 << iota`, so each setting gets its own bit.

## ❓ Quiz

```quiz
- question: "`perms := Read | Write`. Why is `perms == Write` the wrong way to check whether `Write` is on?"
  options: ["`==` doesn't work on integers", "It's `false` whenever any other setting is on too, like `Read` here", "It only works after `perms |= Write`", "It's the right way; it works the same as `perms&Write != 0`"]
  answer: 1
  explanation: "`==` compares all bits at once. To look at one setting, keep only its bit with `&`: `perms&Write != 0`."
- question: "Why does `perms&Write != 0` work without parentheses?"
  options: ["Go always reads operators from left to right", "`!=` runs first, and then `&`", "Go adds parentheses around every `&` by itself", "`&` has a higher precedence than `!=`, so it means `(perms&Write) != 0`"]
  answer: 3
  explanation: "Like `*`, the `&` operator binds tighter than comparisons, so the bits are combined first and the result is compared with `0`."
- question: "What does `2 ^ 3` mean in Go?"
  options: ["XOR: a bit is `1` where 2 and 3 are different", "2 to the power of 3", "A compile error: Go wants `**` for powers", "2 AND 3, bit by bit"]
  answer: 0
  explanation: "`^` is XOR, not a power, and there's no error to warn you. For powers of 2, use a shift like `1 << 3`; for other powers, use `math.Pow`."
- question: "Which line turns the `Write` setting off and leaves the other settings alone?"
  options: ["`perms ^= Write`", "`perms &= Write`", "`perms &^= Write`", "`perms -= Write`"]
  answer: 2
  explanation: "`&^=` clears the `Write` bit and nothing else. `^=` flips it, so it turns `Write` back on if it was off; `&=` clears every other setting; `-=` breaks the number if `Write` was already off."
- question: "`var x int8 = 127`, then `x++`. What happens?"
  options: ["The program stops with an overflow error", "`x` wraps around to −128, with no warning", "`x` stays at its maximum, 127", "`x` silently becomes an `int16` that holds 128"]
  answer: 1
  explanation: "Go doesn't check for overflow at run time. The extra bit lands in the leftmost bit, which counts as negative in an `int8`. Use a bigger type when a value can reach the limit."
```
