---
title: Methods
summary: "Attach functions to your own types with methods: receivers, value vs pointer receivers, method values and method expressions."
---

## 🎯 Goal

So far, a struct holds data and separate functions work on it: `levelUp(&ana)`. A **method** puts the behaviour right on the type, so you write `ana.LevelUp()`. Methods make code easier to read, and they are the base for interfaces in the next lesson.

In this lesson you will learn:

- declare a method with a receiver and call it with a dot
- add methods to any type you define, not only to structs
- choose between a value receiver and a pointer receiver
- use a method as a value, and call it through its type

## 📖 Explanation

### Your first method

```go
package main

import "fmt"

type Learner struct {
	Name  string
	Level int
}

func (l Learner) Greeting() string {
	return "Hi, " + l.Name + "!"
}

func main() {
	ana := Learner{Name: "Ana", Level: 3}
	fmt.Println(ana.Greeting()) // Hi, Ana!
}
```

A method is a function with one extra part: the **receiver**, `(l Learner)`, written between `func` and the name. The receiver is the value the method is called on. Inside the method, `l` works like a normal parameter. By convention its name is one or two letters from the type name, not `this` or `self`.

You call a method with a dot: `ana.Greeting()`. Go passes `ana` as the receiver `l`. Compare it with a plain function:

| Function | Method |
|---|---|
| `func greeting(l Learner) string` | `func (l Learner) Greeting() string` |
| `greeting(ana)` | `ana.Greeting()` |

Both do the same work. The method belongs to the type, so it's easy to find (`go doc` lists it under `Learner`), and two types can each have their own `Greeting` without a name clash.

### Methods on any type you define

A receiver doesn't have to be a struct. Any type you define in your package can have methods, for example `Celsius` from [Basic types](basic-types):

```go
package main

import "fmt"

type Celsius float64

func (c Celsius) ToF() float64 {
	return float64(c)*9/5 + 32
}

func main() {
	temp := Celsius(25)
	fmt.Println(temp.ToF())         // 77
	fmt.Println(Celsius(-40).ToF()) // -40
}
```

Inside `ToF`, `c` is a `Celsius`, so you convert it with `float64(c)` to do the math.

There is one limit: the type must be defined in the **same package** as the method. You can't add methods to `int`, `string` or a type from another package. If you need that, define your own type first: `type Celsius float64` is exactly that trick.

```check
question: "Which method declaration compiles in your `main` package?"
options: ["`func (s string) Shout() string`", "`func (n Score) Double() Score` with `type Score int`", "`func (d time.Duration) Days() int`"]
answer: 1
explanation: "You can only add methods to types defined in your own package. `string` is built in and `time.Duration` belongs to the `time` package; `Score` is yours."
```

### Value receivers get a copy

A receiver is a parameter, and parameters are copies ([Functions](functions)). So a method with a **value receiver** works on a copy of the value, just like a function that takes a struct ([Structs](structs)):

```go
package main

import "fmt"

type Counter struct {
	N int
}

func (c Counter) Add(n int) {
	c.N += n
	fmt.Println("inside:", c.N)
}

func main() {
	var c Counter
	c.Add(5)
	fmt.Println("outside:", c.N)
}
```

Output:

```text
inside: 5
outside: 0
```

`Add` changed its own copy, and the copy disappeared when the method returned. A value receiver is right for methods that only **read** the value, like `Greeting` and `ToF`.

### Pointer receivers change the original

To change the value, use a **pointer receiver**: `(c *Counter)`. The method then gets the address of the value, as functions do in [Pointers](pointers):

```go
package main

import "fmt"

type Counter struct {
	N int
}

func (c *Counter) Add(n int) {
	c.N += n
}

func (c *Counter) Show() {
	fmt.Println("count:", c.N)
}

func main() {
	var c Counter
	c.Add(5)
	c.Add(2)
	c.Show() // count: 7

	p := &Counter{N: 10}
	p.Add(1)
	p.Show() // count: 11
}
```

Look at `c.Add(5)`. `c` is a `Counter`, not a pointer, yet you didn't write `(&c).Add(5)`. Go takes the address **for you**, because `c` is a variable and has an address. The other way also works: on a pointer `p`, you can call a value-receiver method, and Go reads `*p` for you.

:::warning
Go can take the address only of something that has one, like a variable, a struct field or a slice element. A map element or a value returned by a function has no address, so `Counter{}.Add(1)` doesn't compile. You'll see this in Common mistakes.
:::

Which receiver should you pick? Use a pointer receiver when the method changes the value, or when the struct is big and copying it would be wasteful. And a simple rule of thumb: **if one method of a type needs a pointer receiver, give all methods of that type pointer receivers.** That's why `Show` above takes `*Counter`, even though it only reads. Mixed receivers work, but they are confusing, and you'll see in [Interfaces](interfaces) that they also matter for interfaces.

```check
question: "A method with a value receiver, `func (c Counter) Reset()`, sets `c.N = 0`. What happens to the caller's `Counter`?"
options: ["Its `N` becomes 0", "Nothing: the method changed a copy", "It doesn't compile: value receivers are read-only"]
answer: 1
explanation: "A value receiver gets a copy of the value, so changes are lost when the method returns. Use a pointer receiver, `(c *Counter)`, to change the original."
```

### Method values and method expressions

A method can be used without calling it right away. There are two forms:

```go
package main

import "fmt"

type Counter struct {
	N int
}

func (c *Counter) Add(n int) {
	c.N += n
}

func (c *Counter) Show() {
	fmt.Println("count:", c.N)
}

func main() {
	var c Counter

	add := c.Add // method value
	add(3)
	add(4)
	c.Show() // count: 7

	show := (*Counter).Show // method expression
	show(&c)                // count: 7
	(*Counter).Add(&c, 1)
	c.Show() // count: 8
}
```

- A **method value** like `c.Add` is a function that **remembers its receiver**. `add(3)` means `c.Add(3)`. Its type is `func(int)`, so you can pass it as a callback ([Functions as values](function-values)).
- A **method expression** like `(*Counter).Show` is written with the type, not a value. It turns the method into a plain function that takes the receiver as its **first argument**: `show(&c)`. For a value receiver, you write the type without `*`, for example `Celsius.ToF`. Method expressions are rare; it's enough to recognise them.

### Putting it together

This program tracks a learner's progress in two courses. It uses a method on a small defined type and pointer-receiver methods on a struct:

```go
package main

import "fmt"

type Minutes int

func (m Minutes) Hours() float64 {
	return float64(m) / 60
}

type Progress struct {
	Course string
	Done   int
	Total  int
	Spent  Minutes
}

func (p *Progress) Finish(lessons int, spent Minutes) {
	p.Done += lessons
	if p.Done > p.Total {
		p.Done = p.Total
	}
	p.Spent += spent
}

func (p *Progress) Percent() int {
	return p.Done * 100 / p.Total
}

func (p *Progress) Report() string {
	return fmt.Sprintf("%s: %d/%d lessons (%d%%), %.1f h",
		p.Course, p.Done, p.Total, p.Percent(), p.Spent.Hours())
}

func main() {
	goCourse := Progress{Course: "Go Basics", Total: 25}
	goCourse.Finish(5, 150)
	goCourse.Finish(3, 120)
	fmt.Println(goCourse.Report())

	sql := &Progress{Course: "SQL", Total: 10}
	finishSQL := sql.Finish
	finishSQL(8, 240)
	finishSQL(4, 90)
	fmt.Println(sql.Report())
}
```

Output:

```text
Go Basics: 8/25 lessons (32%), 4.5 h
SQL: 10/10 lessons (100%), 5.5 h
```

- `Finish` changes the progress, so it has a pointer receiver. By the rule of thumb, `Percent` and `Report` take `*Progress` too.
- `goCourse.Finish(5, 150)` works on a plain variable: Go takes `&goCourse` for you.
- `p.Spent.Hours()` calls a value-receiver method on a field of type `Minutes`. `fmt.Sprintf` works like `Printf`, but returns the text instead of printing it.
- `finishSQL` is a method value: it remembers `sql`, so both calls update the same progress. `Finish` caps `Done` at `Total`, so the SQL course shows 10/10.

## 🛠 Try it

1. Define `type Rect struct { W, H int }` and a method `Area() int` with a pointer receiver (the type will get a pointer method next, so follow the rule of thumb). Print the area of `Rect{W: 3, H: 4}`. Expected output: `12`
2. Add a pointer-receiver method `Scale(k int)` that multiplies `W` and `H` by `k`. Call `r.Scale(2)` on the rect from exercise 1 and print `r`. Expected output: `{6 8}`
3. Define `type Meters float64` with a method `Km() float64` that returns the value divided by 1000. Print `Meters(2500).Km()`. Expected output: `2.5`
4. Store the method value `r.Scale` in a variable `grow`, call `grow(10)`, and print `r.Area()`. Expected output: `4800`

:::solution
```go
package main

import "fmt"

// 1.
type Rect struct {
	W, H int
}

func (r *Rect) Area() int {
	return r.W * r.H
}

// 2.
func (r *Rect) Scale(k int) {
	r.W *= k
	r.H *= k
}

// 3.
type Meters float64

func (m Meters) Km() float64 {
	return float64(m) / 1000
}

func main() {
	// 1.
	r := Rect{W: 3, H: 4}
	fmt.Println(r.Area())

	// 2.
	r.Scale(2)
	fmt.Println(r)

	// 3.
	fmt.Println(Meters(2500).Km())

	// 4.
	grow := r.Scale
	grow(10)
	fmt.Println(r.Area())
}
```

Output:

```text
12
{6 8}
2.5
4800
```
:::

## 🧾 Recap

- A method is a function with a receiver: `func (l Learner) Greeting() string`, called as `ana.Greeting()`.
- You can add methods to any type defined in your own package, like `type Celsius float64`, but not to `int` or types from other packages.
- A value receiver gets a copy, so it can't change the original; a pointer receiver `(c *Counter)` can.
- Go takes `&` for you when you call a pointer method on a variable; if one method needs a pointer receiver, give all methods of the type pointer receivers.
- A method value `c.Add` remembers its receiver; a method expression `(*Counter).Add` takes the receiver as the first argument.

## ⚠️ Common mistakes

**Changing the value in a value-receiver method.**

```go
package main

import "fmt"

type Learner struct {
	Name  string
	Level int
}

func (l Learner) LevelUp() {
	l.Level++
}

func main() {
	ana := Learner{Name: "Ana", Level: 1}
	ana.LevelUp()
	fmt.Println(ana.Level) // 1
}
```

There's no error, but `ana.Level` is still `1`: `LevelUp` changed a copy. Use a pointer receiver, `func (l *Learner) LevelUp()`, and the call `ana.LevelUp()` stays the same.

**Adding a method to a type from another package.**

```go
package main

import "fmt"

func (n int) Double() int {
	return n * 2
}

func main() {
	fmt.Println(3)
}
```

You'll see an error like this:

```text
./main.go:5:9: cannot define new methods on non-local type int
```

Define your own type, `type Number int`, and add the method to it: `func (n Number) Double() Number`.

**Calling a pointer method on a map element.**

```go
package main

import "fmt"

type Counter struct {
	N int
}

func (c *Counter) Add(n int) {
	c.N += n
}

func main() {
	counters := map[string]Counter{"go": {}}
	counters["go"].Add(1)
	fmt.Println(counters)
}
```

You'll see an error like this:

```text
./main.go:15:17: cannot call pointer method Add on Counter
```

A map element has no address, so Go can't take `&` for you. Store pointers in the map, `map[string]*Counter{"go": {}}`, or copy the element to a variable, call the method, and write it back.

## ❓ Quiz

```quiz
- question: "In `func (c Celsius) ToF() float64`, what is `(c Celsius)`?"
  options: ["A parameter list for `ToF`", "The receiver", "The result type", "A type conversion"]
  answer: 1
  explanation: "The part between `func` and the method name is the receiver: the value the method is called on."
- question: "`var c Counter` and `Add` has a pointer receiver. What does `c.Add(1)` do?"
  options: ["It doesn't compile; you must write `(&c).Add(1)`", "It changes a copy of `c`", "It panics, because `c` is not a pointer", "Go takes `&c` for you and changes `c`"]
  answer: 3
  explanation: "`c` is a variable, so it has an address. Go turns `c.Add(1)` into `(&c).Add(1)` for you."
- question: "A type has five methods. One of them must change the value. What is the usual advice?"
  options: ["Give all five methods pointer receivers", "Use a pointer receiver only for that one method", "Use value receivers and return the new value", "Make the type a pointer type"]
  answer: 0
  explanation: "If one method needs a pointer receiver, give all methods of the type pointer receivers, so the type behaves the same way everywhere."
- question: "`add := c.Add`, then `add(5)`. What happens?"
  options: ["It doesn't compile without parentheses", "It calls `Add` on `c` with 5", "It calls `Add` on a new zero `Counter`", "It needs the receiver: `add(c, 5)`"]
  answer: 1
  explanation: "`c.Add` without parentheses is a method value. It remembers the receiver `c`, so `add(5)` means `c.Add(5)`."
- question: "Which call uses a method expression?"
  options: ["`c.Show()`", "`show := c.Show`", "`(*Counter).Show(&c)`"]
  answer: 2
  explanation: "A method expression is written with the type, `(*Counter).Show`, and takes the receiver as its first argument."
```
