---
title: More about interfaces
summary: "Hold any value with any, get the concrete type back with type assertions and type switches, embed interfaces, and avoid the typed-nil trap."
---

## 🎯 Goal

In [Interfaces](interfaces) you used interfaces to work with any type that has the right methods. Sometimes you need the opposite: you have an interface value and want to know what is really inside it. This lesson shows how to look inside, and how to avoid one famous interface trap.

In this lesson you will learn:

- store values of any type in `any`
- get the concrete value back with a type assertion
- handle several possible types with a type switch
- build bigger interfaces from small ones with embedding
- recognise and avoid an interface that holds a nil pointer

## 📖 Explanation

### The empty interface and `any`

An interface lists the methods a type must have. The **empty interface**, `interface{}`, lists no methods at all, so every type satisfies it. Go has a shorter name for it: `any`.

```go
package main

import "fmt"

func main() {
	var v any
	fmt.Printf("%T %v\n", v, v) // <nil> <nil>

	v = 42
	fmt.Printf("%T %v\n", v, v) // int 42

	v = "hello"
	fmt.Printf("%T %v\n", v, v) // string hello
}
```

`any` is an alias ([Basic types](basic-types)), so `any` and `interface{}` are the same type. Prefer `any`; it's easier to read. Like every interface value, `v` holds a dynamic type and a dynamic value ([Interfaces](interfaces)), so it can hold an `int` first and a `string` later. You've used `any` all along: `fmt.Println` is declared as `func Println(a ...any) (n int, err error)`. That's why it accepts values of every type.

The price: you can't do much with an `any` directly. `v + 1` doesn't compile, even when `v` holds an `int`, because the compiler only knows that `v` is an `any`. To use the value, you need to get it back out.

### Type assertions

A **type assertion** `v.(T)` says: "I believe `v` holds a `T`, give it to me as a `T`."

```go
package main

import "fmt"

func main() {
	var v any = 42

	n := v.(int)
	fmt.Println(n + 1) // 43

	s, ok := v.(string)
	fmt.Println(s == "", ok) // true false
}
```

- `n := v.(int)` gives you a real `int`, so `n + 1` works.
- If you're wrong, the one-value form **panics**. `v.(string)` alone would stop the program with `panic: interface conversion: interface {} is int, not string`.
- The **comma-ok** form `s, ok := v.(string)` never panics. When the type is wrong, `ok` is `false` and `s` is the zero value of `string`. It's the same comma-ok idea you know from maps ([Maps](maps)).

`T` can also be an interface. Then the question is "does the value inside `v` have these methods?":

```go
if s, ok := v.(fmt.Stringer); ok {
	fmt.Println(s.String())
}
```

If the value has a `String()` method, `s` is a `fmt.Stringer` you can call it on. This is how `fmt.Println` itself finds out whether to use your `String()` method.

```check
question: "`v` is an `any` that holds a `float64`. What does the comma-ok form `n, ok := v.(int)` do?"
options: ["It converts the value to `int`", "`ok` is `false`, `n` is the zero value of `int`", "It panics: the type is wrong", "`ok` is `false`, `n` is `nil`"]
answer: 1
explanation: "`v` holds a `float64`, not an `int`. The comma-ok form doesn't panic: `ok` is `false` and `n` is the zero value of `int`."
```

### Type switches

When a value can be one of several types, a chain of assertions gets long. A **type switch** checks them all in one statement:

```go
package main

import "fmt"

func describe(v any) {
	switch x := v.(type) {
	case nil:
		fmt.Println("nothing")
	case int:
		fmt.Println("int, doubled:", x*2)
	case float64, float32:
		fmt.Printf("a float: %v (%T)\n", x, x)
	default:
		fmt.Printf("other type: %T\n", x)
	}
}

func main() {
	describe(21)
	describe(2.5)
	describe(nil)
	describe("Go")
}
```

Output:

```text
int, doubled: 42
a float: 2.5 (float64)
nothing
other type: string
```

`v.(type)` works only in a `switch`. In each case, `x` already has that case's type: in `case int`, `x` is an `int`, so `x*2` works.

- **Several types in one case**, like `case float64, float32`: `x` can't be both, so it stays an `any`. You can print it, but not do math with it.
- **`case nil`** matches an interface that holds nothing at all.
- **`default`** catches every other type. Here `x` is also an `any`.

Cases are checked from top to bottom, and the first match wins, as in a normal `switch` ([Conditions: if and switch](conditionals)).

### Embedding interfaces

An interface can include other interfaces. The new interface has all their methods:

```go
package main

import "fmt"

type Reader interface {
	Read() string
}

type Writer interface {
	Write(text string)
}

type ReadWriter interface {
	Reader
	Writer
}

type Notebook struct{ notes []string }

func (n *Notebook) Write(text string) { n.notes = append(n.notes, text) }
func (n *Notebook) Read() string      { return fmt.Sprint(n.notes) }

func main() {
	var rw ReadWriter = &Notebook{}
	rw.Write("interfaces")
	rw.Write("embedding")

	var r Reader = rw
	fmt.Println(r.Read()) // [interfaces embedding]
}
```

`ReadWriter` means "has `Read()` and has `Write()`". `*Notebook` has both, so it satisfies all three interfaces. A `ReadWriter` can be assigned to a `Reader` directly, because it surely has `Read()`. The standard library is built this way: `io.Reader` and `io.Writer` have one method each, and `io.ReadWriter` embeds both. Write small interfaces first, then combine them when a function really needs more.

### The typed-nil trap

An interface value is `nil` only when it holds **no type and no value**. If it holds a nil pointer, it has a type, so it is not `nil`:

```go
package main

import "fmt"

type Course struct{ Title string }

func (c *Course) Describe() string { return "course " + c.Title }

type Describer interface{ Describe() string }

func find(title string) Describer {
	var c *Course
	if title == "Go" {
		c = &Course{Title: "Go"}
	}
	return c
}

func main() {
	d := find("Rust")
	fmt.Println(d == nil)       // false
	fmt.Printf("%T %v\n", d, d) // *main.Course <nil>
}
```

`find("Rust")` returns a `*Course` that is `nil`. Putting it into the `Describer` result gives an interface with dynamic type `*main.Course` and dynamic value `nil`. The type is there, so `d == nil` is `false`. A caller that checks `if d != nil` and then calls `d.Describe()` still crashes with a nil pointer panic.

The fix: when there is nothing to return, return a plain `nil`, not a nil pointer. Then `find("Rust") == nil` is `true`:

```go
func find(title string) Describer {
	if title == "Go" {
		return &Course{Title: "Go"}
	}
	return nil
}
```

:::warning
You'll meet this trap most often with errors: `error` is an interface with one method, `Error() string`, and you'll learn to create errors in later lessons. The rule is the same: return a plain `nil`, never a nil pointer of your own type.
:::

### Putting it together

Settings often come from a file as a map of mixed values. This program prints them with a type switch:

```go
package main

import (
	"fmt"
	"slices"
)

type Level int

func (l Level) String() string { return fmt.Sprint("level ", int(l)) }

func show(v any) string {
	switch x := v.(type) {
	case nil:
		return "(not set)"
	case int:
		return fmt.Sprint(x, " (number)")
	case string:
		return "\"" + x + "\""
	case fmt.Stringer:
		return x.String()
	default:
		return fmt.Sprintf("unsupported %T", x)
	}
}

func main() {
	settings := map[string]any{
		"title":   "Go Basics",
		"lessons": 25,
		"level":   Level(2),
		"mentor":  nil,
		"rating":  4.8,
	}

	keys := make([]string, 0, len(settings))
	for k := range settings {
		keys = append(keys, k)
	}
	slices.Sort(keys)

	for _, k := range keys {
		fmt.Printf("%-8s %s\n", k, show(settings[k]))
	}
}
```

Output:

```text
lessons  25 (number)
level    level 2
mentor   (not set)
rating   unsupported float64
title    "Go Basics"
```

- `map[string]any` lets one map hold values of different types, like a config file or decoded JSON.
- In each case, `show` uses `x` with its real type: `x` is an `int` in `case int` and a `string` in `case string`.
- `Level` isn't listed as a type, but it has `String()`, so the `fmt.Stringer` case catches it.
- `4.8` is a `float64`, which no case lists, so `default` reports it instead of guessing.

:::tip
`any` throws away the type checks the compiler does for you. Prefer concrete types and small interfaces whenever you know what you need, and keep `any` for really mixed data like the map above. For code that works with many types in a type-safe way, Go has generics ([Generics](generics)).
:::

## 🛠 Try it

1. Create `var v any = "gopher"`. Use the comma-ok form to get it as a `string` and print the string and its length. Expected output: `gopher 6`
2. Write `func kind(v any) string` with a type switch: `"number"` for `int` and `float64` (in one case), `"text"` for `string`, `"empty"` for `nil`, and `"other"` for everything else. Print `kind(3)`, `kind(1.5)`, `kind("hi")`, `kind(nil)` and `kind(true)`, one per line. Expected output: `number`, `number`, `text`, `empty`, `other` on five lines.

:::solution
```go
package main

import "fmt"

// 2.
func kind(v any) string {
	switch v.(type) {
	case int, float64:
		return "number"
	case string:
		return "text"
	case nil:
		return "empty"
	default:
		return "other"
	}
}

func main() {
	// 1.
	var v any = "gopher"
	if s, ok := v.(string); ok {
		fmt.Println(s, len(s))
	}

	// 2.
	fmt.Println(kind(3))
	fmt.Println(kind(1.5))
	fmt.Println(kind("hi"))
	fmt.Println(kind(nil))
	fmt.Println(kind(true))
}
```

Output:

```text
gopher 6
number
number
text
empty
other
```
:::

## 🧾 Recap

- `any` is another name for `interface{}`, the interface with no methods, so it can hold a value of every type.
- A type assertion `v.(T)` gets the value back as a `T`; it panics when wrong, while `t, ok := v.(T)` sets `ok` to `false` instead.
- `v.(fmt.Stringer)` asks whether the value has the methods of another interface.
- A type switch `switch x := v.(type)` picks a case by the dynamic type; with several types in one case, or in `default`, `x` stays the interface type.
- An interface can embed other interfaces, like `ReadWriter` with `Reader` and `Writer`, and gets all their methods.
- An interface holding a nil pointer is not `nil`; return a plain `nil` when there is nothing to return.

## ⚠️ Common mistakes

**Using a value from `any` without getting it out first.**

```go
package main

import "fmt"

func main() {
	var v any = "Go"
	fmt.Println(len(v))
}
```

You'll see an error like this:

```text
./main.go:7:18: invalid argument: v (variable of interface type any) for built-in len
```

The compiler only knows that `v` is an `any`. Get the `string` out first, `s, ok := v.(string)`, then use `len(s)`.

**Asserting without comma-ok when you're not sure.**

```go
package main

import "fmt"

func main() {
	values := []any{"Go", 2}
	for _, v := range values {
		s := v.(string)
		fmt.Println(s)
	}
}
```

You'll see an error like this:

```text
Go
panic: interface conversion: interface {} is int, not string
```

The second value is an `int`, so the assertion panics. Use `s, ok := v.(string)` and skip the value when `ok` is `false`, or use a type switch.

**Expecting a real type in a case with several types.**

```go
package main

import "fmt"

func main() {
	var v any = 4
	switch x := v.(type) {
	case int, int64:
		fmt.Println(x * 2)
	}
}
```

You'll see an error like this:

```text
./main.go:9:15: invalid operation: x * 2 (mismatched types any and untyped int)
```

With two types in one case, `x` stays an `any`. Give each type its own case, `case int:` and `case int64:`, so `x` gets the real type.

## ❓ Quiz

```quiz
- question: "Which statement about `any` is true?"
  options: ["It's a new type that only holds basic values", "It's another name for `interface{}`", "It turns off type checking at run time", "It can't hold `nil`"]
  answer: 1
  explanation: "`any` is an alias for the empty interface `interface{}`. Every type satisfies it, because it requires no methods."
- question: "What happens when a one-value type assertion like `n := v.(int)` fails?"
  options: ["`n` gets the zero value of `int`", "It doesn't compile", "Go converts the value to `int`", "The program panics"]
  answer: 3
  explanation: "The one-value form panics when the type is wrong: `interface conversion: interface {} is string, not int`. Use the comma-ok form to avoid it."
- question: "`type Named interface { Name() string }` and `type Person interface { Named; Age() int }`. What must a type have to satisfy `Person`?"
  options: ["Both `Name()` and `Age()`", "Only `Age()`", "Only `Name()`", "A field of type `Named`"]
  answer: 0
  explanation: "An embedded interface adds its methods, so `Person` requires `Name() string` and `Age() int`."
- question: "When is an interface value equal to `nil`?"
  options: ["When the value inside is a nil pointer", "When it holds the zero value of any type", "Only when it holds no type and no value", "When its dynamic type has no methods"]
  answer: 2
  explanation: "An interface that holds a nil `*Course` still holds a type, so it isn't `nil`. Return a plain `nil` to get a nil interface."
- question: "When should you prefer `any` over a concrete type or a small interface?"
  options: ["Always, it's more flexible", "When the data is really mixed and you can't know the types in advance", "Whenever a function has more than one parameter", "Never, `any` is deprecated"]
  answer: 1
  explanation: "`any` loses the compiler's type checks, so use it only for really mixed data. Otherwise use concrete types, small interfaces or generics (“Generics”)."
```
