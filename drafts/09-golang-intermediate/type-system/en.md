---
title: The type system
summary: "The rules behind Go's type checks: underlying types, type identity, assignability, representability and which conversions are allowed."
---

## 🎯 Goal

You already know how to work with types: you defined `type Celsius float64`, converted values with `T(x)`, and saw that an untyped constant adapts to a type only if it fits. This lesson explains the rules behind those behaviours, so you can predict what the compiler accepts, and understand its error messages, before you run the code.

The rules come from the official [Go language specification](https://go.dev/ref/spec), the document that defines the language. You don't need to read it now; this lesson covers the parts you need.

In this lesson you will learn:

- tell named types from type literals, and defined types from aliases
- find the underlying type of any type
- decide whether two types are identical
- predict whether a value may be assigned, passed or compared
- check whether a constant is representable by a type, and which conversions are allowed

## 📖 Explanation

As before, every example is a complete program: put it in `main.go` and run `go run .`. Some examples are meant to fail; they show the error the compiler gives.

### Named types and type literals

The rules in this lesson depend on how a type is written. There are two ways:

- A **type name**, such as `int`, `string` or `Celsius`. A type with a name is a **named type**. The names built into Go (`int`, `float64`, `string` and the others) are **predeclared types**; `Celsius` is named by your own declaration.
- A **type literal**, which builds a type from other types without giving it a name. `[]string`, "a list of strings", is a type literal. These lists are called **slices**, and you'll learn them in a later lesson. In this lesson only their type matters.

You'll see that named types are strict, while a type literal can mix with named types that are built the same way.

### Defined types and aliases, more closely

In the last lesson you wrote `type Celsius float64`, a **type definition**, and read that `type Text = string`, with `=`, is only an **alias**. Two more details about each.

A defined type can be made from another defined type, and several definitions can share one `type ( ... )` group:

```go
package main

import "fmt"

type Celsius float64

type (
	Indoor  Celsius
	Outdoor Celsius
)

func main() {
	var room Indoor = 22
	fmt.Println(room + 1)    // 23
	fmt.Printf("%T\n", room) // main.Indoor
}
```

`Indoor` is a new type again: different from `Celsius`, from `Outdoor` and from `float64`. It keeps the operations of the type it's made from, so `room + 1` works.

:::note
Later you'll learn to attach functions called **methods** to a defined type. A new type doesn't take over the methods of the type it's made from: it starts with none of its own.
:::

An alias, on the other hand, doesn't exist as a separate type at all. `%T` shows the type it names:

```go
package main

import "fmt"

type Score = int

func main() {
	var points Score = 40
	var total int = points     // no conversion needed: Score is int
	fmt.Println(total + 2)     // 42
	fmt.Printf("%T\n", points) // int

	var b byte = 'G'
	fmt.Printf("%T\n", b) // uint8
}
```

The same goes for the two aliases built into Go: `%T` prints `uint8` for a `byte`, and `int32` for a `rune`.

```tabs
label: Defined types and aliases
tabs:
  - title: "type Celsius float64"
    body: |
      A **type definition**: a new, separate type.

      - `%T` prints `main.Celsius`.
      - Mixing it with `float64` needs a conversion.
      - Use it to give a value a meaning: temperatures, IDs, money in cents.
  - title: "type Score = int"
    body: |
      An **alias declaration**: one type, two names.

      - `%T` prints `int`.
      - It mixes with `int` freely: it is `int`.
      - Use it rarely: mostly to rename a type step by step while you move code around, so the old name keeps working.
```

:::tip
In your own code you almost always want a definition, without `=`. An alias gives you a second name, but no protection at all.
:::

### Underlying types

Every type has an **underlying type**: the type it's built on, all the way down. The rule has two parts:

- For a predeclared type such as `int` or `string`, and for a type literal such as `[]string`, the underlying type is the type itself.
- For any other type, it's the underlying type of the type in its declaration.

Follow the second rule until you reach the first one:

```go
type Celsius float64 // underlying type: float64
type Indoor Celsius  // Celsius → float64, so: float64
type Names []string  // underlying type: []string
type Label = Celsius // an alias: Label is Celsius, so: float64
```

For `Indoor`, the steps look like this:

```flow
- icon: package
  title: "`Indoor`"
  text: "Declared as `Celsius`, a defined type, so keep going"
- icon: layers
  title: "`Celsius`"
  text: "Declared as `float64`, a predeclared type"
- icon: cpu
  title: "`float64`"
  text: "A predeclared type is its own underlying type: stop here"
```

The same rule for every type above:

| Type | Declared as | Underlying type |
|---|---|---|
| `float64` | predeclared | `float64` |
| `Celsius` | `float64` | `float64` |
| `Indoor` | `Celsius` | `float64` |
| `Names` | `[]string` | `[]string` |
| `Label` | alias of `Celsius` | `float64` |

The underlying type is where a type gets its operations: `Indoor` values can be added because `float64` values can. It also decides which conversions are allowed, as you'll see at the end of this lesson.

### When are two types the same?

Before Go lets a value go somewhere, it often asks: "Are these two types **identical**?" The rule:

- A **named type** is different from every other type. Two definitions always give two different types, even when they're written the same way.
- An alias is the type it names, so it's identical to it.
- Two **type literals** are identical when they're built the same way from identical types: `[]string` in one place and `[]string` in another are the same type.

| Types | Same type? | Why |
|---|---|---|
| `Indoor` and `Outdoor` | no | two separate definitions, although both are made from `Celsius` |
| `Celsius` and `float64` | no | a defined type is never the type it's made from |
| `Score` and `int` | yes | `Score` is an alias, a second name for `int` |
| `[]string` and `[]string` | yes | two type literals with the same structure |
| `Names` and `[]string` | no | `Names` is a named type, so it differs from every other type |

Notice that the underlying type doesn't decide identity. `Indoor` and `Outdoor` have the same underlying type, `float64`, but they are different types.

```check
question: "`type A int` and `type B int`. Are `A` and `B` the same type?"
options: ["Yes, because both are made from `int`", "Only if they are in the same package", "No, because each definition creates its own type"]
answer: 2
explanation: "A named type is different from every other type. Two definitions give two types, even with the same underlying type."
```

### Assignability: what may go where

A value is **assignable** to a type when Go lets you use it as a value of that type without a conversion. For the types you know so far, a value of type `V` is assignable to type `T` when one of these is true:

1. `V` and `T` are **identical**.
2. `V` and `T` have the **same underlying type**, and at least one of them is **not a named type**.
3. The value is an **untyped constant** that is representable by `T`: it fits (see the next section).

Go's specification lists a few more cases, for kinds of types you'll meet in later lessons. These three cover everything in this course so far.

Rule 1 is the everyday case: an `int` goes into an `int`. Rule 3 is why `var outside Celsius = 21.5` works: `21.5` is an untyped constant, and it fits into `Celsius`.

A typed value of a different named type isn't assignable, even with the same underlying type:

```go
package main

import "fmt"

type Celsius float64

func main() {
	var outside Celsius = 21.5
	var reading float64 = outside
	fmt.Println(reading)
}
```

You'll see an error like this:

```text
./main.go:9:24: cannot use outside (variable of float64 type Celsius) as float64 value in variable declaration
```

`Celsius` and `float64` aren't identical (rule 1), and both are named types, so rule 2 doesn't apply. Note how the message says "of float64 type Celsius": it names the underlying type first, then the type itself.

Rule 2 is for type literals. `Names` and `[]string` aren't identical, but they have the same underlying type, and `[]string` has no name, so values move between them in both directions:

```go
package main

import "fmt"

type Names []string

func main() {
	list := []string{"Ana", "Bo"} // a slice: a list of two strings
	var team Names = list         // allowed: []string is not a named type
	var back []string = team      // allowed the other way, too
	fmt.Println(team, back)       // [Ana Bo] [Ana Bo]
}
```

#### Where assignability applies

The same rules decide much more than `=`:

- **Assigning** a variable: `x = value`.
- **Passing an argument** to a function: the argument must be assignable to the parameter's type.
- **Returning a value**: it must be assignable to the function's result type.
- **Comparing** with `==`, `<` and the others: one side must be assignable to the type of the other.

```go
package main

import "fmt"

type Celsius float64

func isWarm(t Celsius) bool {
	return t > 20 // 20 is an untyped constant: it fits into Celsius
}

func main() {
	fmt.Println(isWarm(25)) // true: the constant 25 fits into Celsius
	var today Celsius = 18
	fmt.Println(isWarm(today)) // false
	fmt.Println(today == 18)   // true
}
```

`isWarm(25)` works by rule 3, and `isWarm(today)` by rule 1. A `float64` variable would be refused, just like in the assignment above.

```check
question: "`type ID int`, `var n int = 7`. Does `var id ID = n` compile?"
options: ["Yes: both have the underlying type `int`", "No: `ID` and `int` are both named types, so a conversion is needed", "Yes, but only because `7` is small"]
answer: 1
explanation: "Rule 2 needs at least one side to be unnamed, and both `ID` and `int` are named. Write `var id ID = ID(n)`."
```

### Representability: when a constant fits

In lesson 8.04 you saw that an untyped constant adapts to a type only if its value fits. The specification calls this **representable**. A constant is representable by a type when:

- its value is one of the values of that type, or
- the type is a floating-point type, and the value can be rounded to its precision without becoming too big.

| Constant | Type | Representable? | Why |
|---|---|---|---|
| `'a'` | `byte` | yes | `'a'` is 97, which is between 0 and 255 |
| `42.0` | `int` | yes | 42.0 has no fraction, so its value is the whole number 42 |
| `1e3` | `int16` | yes | `1e3` is 1000, within the `int16` range |
| `0.1` | `float32` | yes | it's rounded to the nearest `float32` value |
| `1024` | `byte` | no | a `byte` holds only 0 to 255 |
| `-1` | `uint` | no | unsigned types have no negative numbers |
| `2.5` | `int` | no | an `int` has no fraction |
| `1e400` | `float64` | no | too big even for a `float64` |
| `0` | `bool` | no | a `bool` is `true` or `false`, never a number |

Representability is about the **value**, not about how you wrote it. `42.0` looks like a floating-point number, but its value is a whole number, so it's representable by an `int`:

```go
package main

import "fmt"

func main() {
	var count int = 42.0
	var letter byte = 'a'
	var small float32 = 0.1
	fmt.Println(count, letter, small) // 42 97 0.1
}
```

When a constant isn't representable, the compiler says why, in parentheses at the end of the message:

```go
package main

import "fmt"

func main() {
	var half int = 2.5
	var below uint = -1
	fmt.Println(half, below)
}
```

You'll see an error like this:

```text
./main.go:6:17: cannot use 2.5 (untyped float constant) as int value in variable declaration (truncated)
./main.go:7:19: cannot use -1 (untyped int constant) as uint value in variable declaration (overflows)
```

**Truncated** means the fraction would be lost; **overflows** means the value is outside the type's range.

A **typed constant** must be representable by its own type from the start: `const level int8 = 200` doesn't compile, with the error `cannot use 200 (untyped int constant) as int8 value in constant declaration (overflows)`.

### Which conversions are allowed

`T(x)` doesn't work for every pair of types. Go allows a conversion in these cases (leaving out kinds of types you haven't met yet):

- The value is **assignable** to `T`. The conversion isn't needed then, but it's allowed.
- The two types have the **same underlying type**.
- Both are **numeric types**: integers or floating-point numbers.
- From an **integer**, a slice of bytes or a slice of runes **to a string**.
- From a **string to a slice** of bytes or runes.

Everything else is refused. For example, `int(true)` and `bool(1)` don't compile: a `bool` can't be converted to or from a number.

#### Same underlying type: only the type changes

```go
package main

import "fmt"

type Celsius float64
type Fahrenheit float64

func main() {
	reading := 21.5 // a float64, for example from a sensor
	inside := Celsius(reading)
	fmt.Println(inside, float64(inside)) // 21.5 21.5

	label := Fahrenheit(inside)
	fmt.Println(label) // 21.5
}
```

`Celsius(reading)` and `Fahrenheit(inside)` are allowed because all three types have the underlying type `float64`. Such a conversion changes only the **type**, never the value: `Fahrenheit(inside)` is still `21.5`, because Go knows nothing about temperature scales. To convert the temperature itself, calculate it: `Fahrenheit(inside*9/5 + 32)`.

#### Constants and variables convert differently

In the last lesson, `int8(big)` with `big := 300` gave `44`, while `int8(200)` didn't compile. Now you can name the rule behind it:

- Converting a **constant** needs the value to be **representable** by the new type. The result is a constant of that type, checked when the program compiles.
- Converting a **variable** between numeric types always works while the program runs: an integer keeps only the bits that fit, and a floating-point number loses its fraction.

| Conversion | With a constant | With a variable holding the same value |
|---|---|---|
| `uint8(300)` | doesn't compile | `44` |
| `uint8(-1)` | doesn't compile | `255` |
| `int(2.5)` | doesn't compile | `2` |
| `float32(0.49999999)` | `0.5`: rounded, because floating-point types allow rounding | `0.5` |

```go
package main

import "fmt"

func main() {
	minus := -1
	fmt.Println(uint8(minus)) // 255

	tiny := 0.49999999
	fmt.Println(float32(tiny), float32(0.49999999)) // 0.5 0.5
}
```

`-1` in a `uint8` wraps around to the largest `uint8`, `255`. The compiler can't see variable values in advance, so it doesn't stop you. A floating-point value too big for the integer type, such as `int8(f)` with `f := 1e10`, is even worse: the result depends on the computer. Check the range yourself before such a conversion.

```check
question: "Which of these lines does NOT compile?"
options: ["`x := 300` and then `uint8(x)`", "`uint8(300)`", "`float32(0.1)`"]
answer: 1
explanation: "`300` is a constant, and a constant conversion needs the value to be representable: `uint8` holds 0 to 255. With the variable `x`, the conversion compiles and gives `44`; `0.1` can be rounded to a `float32`."
```

#### Strings, bytes and runes

A string converts to a slice of bytes or a slice of runes, and back. This gives you the bytes of the UTF-8 text, or its characters:

```go
package main

import "fmt"

func main() {
	word := "héllo"
	bytes := []byte(word)
	runes := []rune(word)
	fmt.Println(len(bytes), len(runes)) // 6 5
	fmt.Println(string(runes[1]))       // é
	fmt.Println(string(bytes))          // héllo
}
```

`[]rune(word)` splits the text into characters, so `len` counts 5, and `runes[1]` is the second character, `é`. `string(...)` turns a slice of bytes or runes, or a single rune, back into text. An integer converts to a string too, but as a character: `string(65)` is `"A"`, as you saw in the last lesson.

### Putting it together

This program keeps temperatures and user IDs apart with defined types, and uses every rule from this lesson:

```go
package main

import "fmt"

type Celsius float64
type Fahrenheit float64

type UserID int

const freezing Celsius = 0

func toFahrenheit(c Celsius) Fahrenheit {
	return Fahrenheit(c*9/5 + 32)
}

func main() {
	var today Celsius = 21.5 // an untyped constant that fits
	sensor := 19.25          // a float64
	inside := Celsius(sensor)

	fmt.Printf("%.1f°C is %.1f°F\n", today, toFahrenheit(today))
	fmt.Println(inside > freezing, today == 21.5)

	var owner UserID = 42
	next := owner + 1
	fmt.Println(next, int(next)*2)
	fmt.Printf("%T %T %T\n", inside, toFahrenheit(inside), next)
}
```

Output:

```text
21.5°C is 70.7°F
true true
43 86
main.Celsius main.Fahrenheit main.UserID
```

Line by line:

- `var today Celsius = 21.5` is allowed by assignability rule 3: `21.5` is representable by `Celsius`.
- `Celsius(sensor)` converts a `float64` variable; it's allowed because both types have the underlying type `float64`.
- In `c*9/5 + 32`, the constants `9`, `5` and `32` become `Celsius`, so the result is a `Celsius`. `Fahrenheit(...)` then only changes the type, after the calculation has changed the value.
- `inside > freezing` compares two identical types, and `today == 21.5` compares a `Celsius` with a constant that fits.
- `owner + 1` is a `UserID`. To use it as a plain `int`, convert it: `int(next)`.

## 🛠 Try it

1. Define the alias `type Count = int`. Store `var c Count = 5` in a variable `var n int`, without a conversion, and print `n * 2` and the type of `c` with `fmt.Println(n*2)` and `fmt.Printf("%T\n", c)`. Expected output: `10` and then `int` on the next line.
2. Define `type Names []string`. Create `list := []string{"Ana", "Bo", "Cy"}`, store it in `var team Names` without a conversion, and print `team`. Expected output: `[Ana Bo Cy]`
3. Define `type Kilograms float64`. Create `weight := 70.4`, a `float64`, store it in a `Kilograms` variable called `mine` (you need a conversion), then print `mine > 70`. Expected output: `true`
4. Write `fmt.Println(uint8(1000))` and run it: read the error. Then store `1000` in a variable `big` first and print `uint8(big)`. Expected output: `232`
5. Define `type Pounds float64` and a function `toPounds(k Kilograms) Pounds` that returns `Pounds(k * 2.2)`. Print `toPounds(10)`. Expected output: `22`

:::solution
```go
package main

import "fmt"

type Count = int

type Names []string

type Kilograms float64

type Pounds float64

func toPounds(k Kilograms) Pounds {
	return Pounds(k * 2.2)
}

func main() {
	// 1.
	var c Count = 5
	var n int = c
	fmt.Println(n * 2)
	fmt.Printf("%T\n", c)

	// 2.
	list := []string{"Ana", "Bo", "Cy"}
	var team Names = list
	fmt.Println(team)

	// 3.
	weight := 70.4
	mine := Kilograms(weight)
	fmt.Println(mine > 70)

	// 4. fmt.Println(uint8(1000)) gives: constant 1000 overflows uint8
	big := 1000
	fmt.Println(uint8(big))

	// 5.
	fmt.Println(toPounds(10))
}
```

Output:

```text
10
int
[Ana Bo Cy]
true
232
22
```
:::

## 🧾 Recap

- A type is written as a type name (a named type, such as `int` or `Celsius`) or as a type literal (such as `[]string`); `type T U` defines a new type, and `type T = U` is only an alias.
- The underlying type is the type all the way down: `float64` for `Celsius`, and for a type defined from `Celsius`.
- A named type is different from every other type; type literals are identical when they're built the same way.
- A value is assignable when the types are identical, when they share an underlying type and one isn't named, or when it's an untyped constant that fits; the same rules apply to arguments, results and comparisons.
- A constant is representable by a type when its value fits it, so `var n int = 42.0` works and `var n int = 2.5` doesn't.
- `T(x)` works between types with the same underlying type, between numeric types, and between strings and bytes or runes; a constant conversion must be representable, while a variable conversion wraps around or cuts off the fraction.

## ⚠️ Common mistakes

**Passing a plain number where a defined type is expected.**

```go
package main

import "fmt"

type Celsius float64

func isWarm(t Celsius) bool {
	return t > 20
}

func main() {
	reading := 25.0
	fmt.Println(isWarm(reading))
}
```

You'll see an error like this:

```text
./main.go:13:21: cannot use reading (variable of type float64) as Celsius value in argument to isWarm
```

`reading` is a `float64` variable, and `float64` and `Celsius` are different named types. Convert it, `isWarm(Celsius(reading))`, or declare it with the right type: `var reading Celsius = 25`.

**Comparing values of two different defined types.**

```go
package main

import "fmt"

type Celsius float64
type Fahrenheit float64

func main() {
	var today Celsius = 30
	var limit Fahrenheit = 86
	fmt.Println(today == limit)
}
```

You'll see an error like this:

```text
./main.go:11:23: invalid operation: today == limit (mismatched types Celsius and Fahrenheit)
```

In a comparison, one side must be assignable to the type of the other, and these are two different named types. Convert one side with a calculation, so you compare the same kind of value: `Fahrenheit(today*9/5+32) == limit` gives `true`.

**Expecting a conversion to change the units.**

```go
package main

import "fmt"

type Celsius float64
type Fahrenheit float64

func main() {
	var today Celsius = 30
	fmt.Println(Fahrenheit(today)) // 30
}
```

There's no error, but `30°C` is `86°F`, not `30°F`. A conversion between types with the same underlying type changes only the type. Calculate the new value yourself: `Fahrenheit(today*9/5 + 32)`.

**Using an alias where you wanted protection.**

```go
package main

import "fmt"

type UserID = int
type OrderID = int

func main() {
	var user UserID = 7
	var order OrderID = user // compiles: both are int
	fmt.Println(order)       // 7
}
```

The program compiles and prints `7`, so nothing warns you that a user ID became an order ID. Both aliases are other names for `int`. Remove the `=` (`type UserID int`) and the compiler refuses the mix-up.

**Converting a negative constant to an unsigned type.**

```go
package main

import "fmt"

func main() {
	fmt.Println(uint8(-1))
}
```

You'll see an error like this:

```text
./main.go:6:20: constant -1 overflows uint8
```

`-1` isn't representable by `uint8`, which has no negative numbers. With a variable, `x := -1` and then `uint8(x)`, the program compiles and gives `255`; make sure that's really what you want.

## ❓ Quiz

```quiz
- question: "`type Meters float64` and `type Feet float64`. What does `var m Meters = Feet(3)` give?"
  options: ["`m` is 3 meters", "A compile error: `Feet` and `Meters` are different named types", "`m` is 0.9144 meters", "A compile error: `3` doesn't fit into `Feet`"]
  answer: 1
  explanation: "Both are named types, so a `Feet` value isn't assignable to `Meters`, even with the same underlying type. You would need the conversion `Meters(...)`."
- question: "`type Temp = float64`. What does `fmt.Printf(\"%T\", Temp(1.5))` print?"
  options: ["`float64`", "`main.Temp`", "`untyped float`"]
  answer: 0
  explanation: "`Temp` is an alias, so it's the same type as `float64`. There is no separate `Temp` type for `%T` to print."
- question: "`type A int` and `type B A`. What is the underlying type of `B`?"
  options: ["`A`", "`B`", "`int`", "It has none"]
  answer: 2
  explanation: "The underlying type of `B` is the underlying type of `A`, which is `int`. You follow the declarations until you reach a predeclared type."
- question: "Which of these lines does NOT compile?"
  options: ["`var b byte = 'z'`", "`var n int = 1e3`", "`var f float32 = 0.1`", "`var u uint = -5`"]
  answer: 3
  explanation: "`-5` isn't representable by `uint`, which has no negative numbers. `'z'` is 122, `1e3` is 1000, and `0.1` can be rounded to a `float32`."
- question: "`type Names []string` and `list := []string{\"a\"}`. Why does `var n Names = list` compile without a conversion?"
  options: ["Because slices never need conversions", "Because `Names` is an alias of `[]string`", "Because the types share an underlying type and `[]string` is not a named type", "It doesn't compile"]
  answer: 2
  explanation: "`Names` and `[]string` are different types, but they have the same underlying type, and `[]string` is a type literal without a name. That makes the value assignable."
```
