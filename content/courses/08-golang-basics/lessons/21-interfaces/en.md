---
title: Interfaces
summary: "Describe behaviour with an interface: a set of methods that any type can satisfy without saying so, plus Stringer, method sets and nil interfaces."
---

## 🎯 Goal

A function that prints the area of a rectangle doesn't really care that it's a rectangle. It only needs something with an `Area()` method. An **interface** lets you say exactly that, so one function works with many types.

In this lesson you will learn:

- define an interface type as a set of methods
- write functions that accept any type with those methods
- make your types print nicely with `fmt.Stringer`
- predict when a pointer receiver stops a value from satisfying an interface
- explain what an interface value holds, and why a nil interface panics

## 📖 Explanation

### An interface is a set of methods


```go
package main

import (
	"fmt"
	"math"
)

type Shape interface {
	Area() float64
}

type Rect struct {
	Width, Height float64
}

func (r Rect) Area() float64 { return r.Width * r.Height }

type Circle struct {
	Radius float64
}

func (c Circle) Area() float64 { return math.Pi * c.Radius * c.Radius }

func printArea(s Shape) {
	fmt.Printf("area: %.2f\n", s.Area())
}

func main() {
	printArea(Rect{Width: 3, Height: 4}) // area: 12.00
	printArea(Circle{Radius: 1})         // area: 3.14
}
```

`type Shape interface { ... }` defines an **interface type**. It lists methods, here only one: `Area() float64`. It says nothing about fields or how the area is computed.

A type **satisfies** (or **implements**) an interface when it has all its methods, with the same names, parameters and results. `Rect` and `Circle` both have `Area() float64`, so both are `Shape`s.

`printArea` takes a `Shape`. Inside, it can only call the methods of `Shape`. It can't read `s.Width`, because not every shape has a width.

### No `implements` keyword

Look at `Rect` again: nowhere does it say "I am a Shape". In Go, implementation is **implicit**: if the methods are there, the type satisfies the interface. The compiler checks this when you use the value as a `Shape`.

This has a nice effect. You can write an interface for types that already exist, even types from another package you can't change. The types don't need to know about your interface.

An interface is a normal type, so you can also use it for variables, struct fields and slices. One slice can hold a `Rect` and a `Circle`, because both are `Shape`s:

```go
var s Shape = Rect{Width: 2, Height: 5}
shapes := []Shape{s, Circle{Radius: 1}}
```

If a type is missing a method, or the method has a different signature (for example `Area() int`), it doesn't satisfy the interface, and the compiler stops you when you use it as one. You'll see that error in Common mistakes.

```check
question: "`type Namer interface { Name() string }`. Which type satisfies `Namer`?"
options: ["`type A struct { Name string }`", "`type B struct{}` with `func (b B) Name() string`", "`type C struct{}` with `func (c C) Name(full bool) string`"]
answer: 1
explanation: "An interface needs methods, not fields, and the signature must match exactly. Only `B` has `Name() string`."
```

### `fmt.Stringer`: control how a value prints

The `fmt` package defines a small interface:

```go
type Stringer interface {
	String() string
}
```

When you print a value with `fmt.Println` or `%v`, `fmt` checks whether it satisfies `fmt.Stringer`. If it does, `fmt` calls `String()` and prints the result:

```go
package main

import "fmt"

type Learner struct {
	Name  string
	Level int
}

func (l Learner) String() string {
	return fmt.Sprintf("%s (level %d)", l.Name, l.Level)
}

func main() {
	ana := Learner{Name: "Ana", Level: 3}
	fmt.Println(ana)                     // Ana (level 3)
	fmt.Printf("%v and %+v\n", ana, ana) // Ana (level 3) and Ana (level 3)
}
```

`fmt.Sprintf` works like `Printf`, but returns the text instead of printing it. You didn't write "implements Stringer" anywhere: defining the method was enough. Even `%+v` now uses your method instead of printing the fields.

:::tip
Keep interfaces small. Most useful Go interfaces have one or two methods: `fmt.Stringer` has `String()`, and `io.Writer` has only `Write`. A small interface is easy to satisfy, so many types can use it. The built-in `error` type is also an interface with one method, `Error() string`; errors get their own lessons later.
:::

### Pointer receivers and method sets

The **method set** of a type is the list of its methods that count for interfaces. The rule that matters:

- methods with a value receiver `(t T)` belong to both `T` and `*T`
- methods with a pointer receiver `(t *T)` belong only to `*T`

So if a method has a pointer receiver, a plain `T` value doesn't satisfy the interface:

```go
package main

import "fmt"

type Counter interface {
	Add()
	Count() int
}

type Clicks struct{ n int }

func (c *Clicks) Add()       { c.n++ }
func (c *Clicks) Count() int { return c.n }

func main() {
	var c Counter = Clicks{}
	c.Add()
	fmt.Println(c.Count())
}
```

You'll see an error like this:

```text
./main.go:16:18: cannot use Clicks{} (value of struct type Clicks) as Counter value in variable declaration: Clicks does not implement Counter (method Add has pointer receiver)
```

Use a pointer instead: `var c Counter = &Clicks{}`. Then `c.Add()` changes the `Clicks` that the interface points to, and `c.Count()` returns `1`.

Why the rule? An interface holds a **copy** of the value you put in. If Go let `Add` run on that hidden copy, the change would be lost, like with a value receiver in [Methods](methods). With a pointer in the interface, the method changes the real thing.

:::note
When you call `clicks.Add()` on a variable directly, Go takes `&clicks` for you ([Methods](methods)). Interfaces don't do this: put `&clicks` in yourself.
:::

### What an interface value holds

An interface variable holds two things: a **dynamic type** (the concrete type stored in it) and a **dynamic value** (the value of that type). `%T` shows the type, `%v` the value:

```go
package main

import "fmt"

type Shape interface{ Area() float64 }

type Rect struct{ Width, Height float64 }

func (r Rect) Area() float64 { return r.Width * r.Height }

type Square struct{ Side float64 }

func (s Square) Area() float64 { return s.Side * s.Side }

func main() {
	var s Shape
	fmt.Printf("%T %v\n", s, s) // <nil> <nil>
	fmt.Println(s == nil)       // true

	s = Rect{Width: 2, Height: 3}
	fmt.Printf("%T %v\n", s, s) // main.Rect {2 3}

	s = Square{Side: 4}
	fmt.Printf("%T %v\n", s, s) // main.Square {4}
}
```

The same variable `s` holds a `Rect` first and a `Square` later. Its own type is always `Shape`, but the type inside changes.

The zero value of an interface is `nil`: no type and no value. Calling a method on a nil interface has nothing to call, so `s.Area()` on the empty `s` above would stop the program with a panic. You'll see it in Common mistakes. If an interface may be empty, check `s != nil` first.

```check
question: "What does the `%T` verb show for an interface variable that holds a value?"
options: ["The interface type, like `main.Shape`", "The concrete type stored in it", "Always the word `interface`", "The list of its methods"]
answer: 1
explanation: "`%T` shows the dynamic type, the concrete type stored in the interface, not the interface type itself."
```

### Putting it together

This program plans a study session from different kinds of activities and prints each one with its own `String()` method:

```go
package main

import "fmt"

type Activity interface{ Minutes() int }

type Video struct {
	Title  string
	Length int
}

func (v Video) Minutes() int   { return v.Length }
func (v Video) String() string { return "video: " + v.Title }

type Quiz struct{ Questions int }

func (q Quiz) Minutes() int   { return q.Questions * 2 }
func (q Quiz) String() string { return fmt.Sprintf("quiz: %d questions", q.Questions) }

type Plan struct{ items []Activity }

func (p *Plan) Add(a Activity) { p.items = append(p.items, a) }

func (p *Plan) Total() int {
	total := 0
	for _, a := range p.items {
		fmt.Printf("%-22v %3d min\n", a, a.Minutes())
		total += a.Minutes()
	}
	return total
}

func main() {
	var plan Plan
	plan.Add(Video{Title: "Interfaces", Length: 12})
	plan.Add(Quiz{Questions: 5})
	plan.Add(Video{Title: "Stringer", Length: 7})
	fmt.Println("total:", plan.Total(), "min")
}
```

Output:

```text
video: Interfaces       12 min
quiz: 5 questions       10 min
video: Stringer          7 min
total: 29 min
```

- `Plan` stores `[]Activity`, so it can hold videos, quizzes and any type you add later with a `Minutes()` method.
- `Total` calls `a.Minutes()` without knowing the concrete type; each type computes its own minutes.
- `%-22v` prints the activity left-aligned in 22 characters. Because `Video` and `Quiz` satisfy `fmt.Stringer`, `fmt` uses their `String()` methods.
- `Add` has a pointer receiver because it changes `plan.items`.

## 🛠 Try it

1. Define `type Animal interface { Sound() string }` and two types `Dog` and `Cat` (empty structs) whose `Sound()` returns `"woof"` and `"meow"`. Loop over `[]Animal{Dog{}, Cat{}}` and print each sound. Expected output: `woof` and `meow` on two lines.
2. Give `Dog` a `String()` method that returns `"a dog"`, then print `Dog{}` with `fmt.Println`. Expected output: `a dog`
3. Store a `Cat{}` in a variable `var a Animal` and print its dynamic type with `%T`. Expected output: `main.Cat`
4. Define `type Light struct{ on bool }` with `func (l *Light) Toggle()` that flips `on`, and `type Switch interface { Toggle() }`. Put `&Light{}` in a `Switch`, call `Toggle()` twice through it and print the light's `on` field. Expected output: `false`

:::solution
```go
package main

import "fmt"

// 1.
type Animal interface{ Sound() string }

type Dog struct{}

func (d Dog) Sound() string { return "woof" }

type Cat struct{}

func (c Cat) Sound() string { return "meow" }

// 2.
func (d Dog) String() string { return "a dog" }

// 4.
type Light struct{ on bool }

func (l *Light) Toggle() { l.on = !l.on }

type Switch interface{ Toggle() }

func main() {
	// 1.
	for _, a := range []Animal{Dog{}, Cat{}} {
		fmt.Println(a.Sound())
	}

	// 2.
	fmt.Println(Dog{})

	// 3.
	var a Animal = Cat{}
	fmt.Printf("%T\n", a)

	// 4.
	light := &Light{}
	var s Switch = light
	s.Toggle()
	s.Toggle()
	fmt.Println(light.on)
}
```

Output:

```text
woof
meow
a dog
main.Cat
false
```
:::

## 🧾 Recap

- An interface type is a set of methods: `type Shape interface { Area() float64 }`.
- A type satisfies an interface implicitly, by having all its methods with the exact signatures; there is no `implements` keyword.
- A function or slice of an interface type works with any type that satisfies it.
- `fmt` uses your `String() string` method (the `fmt.Stringer` interface) when it prints a value.
- Methods with a pointer receiver belong only to `*T`, so put `&value` into the interface.
- An interface value holds a dynamic type and value (`%T`, `%v`); a nil interface has neither, and calling a method on it panics.

## ⚠️ Common mistakes

**A method signature that almost matches.**

```go
package main

import "fmt"

type Shape interface {
	Area() float64
}

type Square struct{ Side int }

func (s Square) Area() int { return s.Side * s.Side }

func main() {
	var s Shape = Square{Side: 2}
	fmt.Println(s.Area())
}
```

You'll see an error like this:

```text
./main.go:14:16: cannot use Square{…} (value of struct type Square) as Shape value in variable declaration: Square does not implement Shape (wrong type for method Area)
		have Area() int
		want Area() float64
```

The name matches, but the result type doesn't, so `Square` isn't a `Shape`. Change the method to return `float64`.

**A `String()` method with a pointer receiver.**

```go
package main

import "fmt"

type Learner struct{ Name string }

func (l *Learner) String() string { return "learner " + l.Name }

func main() {
	ana := Learner{Name: "Ana"}
	fmt.Println(ana) // {Ana}
}
```

There's no error, but `fmt` prints `{Ana}` and ignores your method. `String` belongs only to `*Learner`, and `ana` is a `Learner` value. Use a value receiver, `func (l Learner) String() string`, so it works for both.

**Calling a method on a nil interface.**

```go
package main

type Notifier interface{ Notify(msg string) }

type App struct{ notifier Notifier }

func main() {
	app := App{}
	app.notifier.Notify("welcome")
}
```

You'll see an error like this:

```text
panic: runtime error: invalid memory address or nil pointer dereference
```

The `notifier` field was never set, so it holds a nil interface. Set it when you create the `App`, or check `app.notifier != nil` before calling it.

## ❓ Quiz

```quiz
- question: "How does a type declare that it satisfies an interface in Go?"
  options: ["With the `implements` keyword", "By embedding the interface in the struct", "It doesn't: having the methods is enough", "By registering it with `fmt`"]
  answer: 2
  explanation: "Go uses implicit implementation. If a type has all the methods of the interface with the right signatures, it satisfies it."
- question: "A type has the method `String() string`. What does `fmt.Println` do with a value of this type?"
  options: ["Calls `String()` and prints its result", "Ignores the method and prints the raw value", "Prints the raw value and then the `String()` result", "Calls `String()` only with `Printf` and `%s`"]
  answer: 0
  explanation: "The type satisfies `fmt.Stringer`, and the `fmt` functions call `String()` for such values and print what it returns."
- question: "`Clicks` has only the method `func (c *Clicks) Add()`, and `type Adder interface { Add() }`. Which line compiles?"
  options: ["`var a Adder = Clicks{}`", "`var a Adder = &Clicks{}`", "Both lines", "Neither line"]
  answer: 1
  explanation: "A method with a pointer receiver belongs only to `*Clicks`, so only a pointer satisfies `Adder`."
- question: "What does an interface value hold?"
  options: ["Only a pointer to the value", "A list of the methods it requires", "A copy of the interface's method code", "A dynamic type and a dynamic value"]
  answer: 3
  explanation: "An interface value holds the concrete type stored in it and the value of that type. A nil interface holds neither."
- question: "What happens when you call a method on a nil interface, like `s.Area()` after `var s Shape`?"
  options: ["It prints `0`", "The program panics", "It doesn't compile", "It prints `<nil>`"]
  answer: 1
  explanation: "`s` is a nil interface: it holds no type and no value, so there is no `Area` method to call, and the program panics at run time."
```
