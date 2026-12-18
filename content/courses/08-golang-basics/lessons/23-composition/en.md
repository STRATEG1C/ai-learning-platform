---
title: Composition
summary: "Build types from small parts: embedding promotes methods, the outer type can replace them, and named fields with forwarding methods give you control."
---

## 🎯 Goal

Go has no classes and no inheritance. Instead, you build bigger types from small ones: a course has a logger, a user has an inbox. This is called **composition**, and it's how almost all Go code reuses behaviour.

In this lesson you will learn:

- use the methods of an embedded type through the outer type
- satisfy an interface with promoted methods
- replace a promoted method and still call the inner one
- explain why embedding is not inheritance
- choose between embedding and a named field with forwarding methods

## 📖 Explanation

As before, every example is a complete program: put it in `main.go` and run `go run .`.

### Embedding promotes methods

In [Structs](structs) you saw that embedding a struct promotes its **fields**. It promotes its **methods** too:

```go
package main

import "fmt"

type Logger struct{ Prefix string }

func (l Logger) Log(msg string) { fmt.Println(l.Prefix + msg) }

type Course struct {
	Logger
	Title string
}

type Loggable interface{ Log(msg string) }

func runTask(l Loggable, task string) {
	l.Log("start " + task)
}

func main() {
	c := Course{Logger: Logger{Prefix: "[course] "}, Title: "Go Basics"}
	c.Log("opened " + c.Title)  // [course] opened Go Basics
	c.Logger.Log("same method") // [course] same method

	runTask(c, "backup")                   // [course] start backup
	runTask(Logger{Prefix: "[app] "}, "x") // [app] start x
}
```

`Course` has no `Log` method of its own, but `c.Log(...)` works: Go turns it into `c.Logger.Log(...)`. A method you reach this way is a **promoted method**.

The receiver is still the inner `Logger`, not the `Course`. So `Log` sees `Prefix`, but it knows nothing about `Title`. That's why we put the title in the message.

Promoted methods count for interfaces ([Interfaces](interfaces)). `Course` has a `Log` method, so it satisfies `Loggable`, and `runTask` accepts it. This is the main power of embedding: write a behaviour once in a small type, embed it, and every outer type gets the method and fits the same interfaces.

:::note
If the inner method has a pointer receiver, `func (l *Logger) Log(...)`, the promoted method belongs only to `*Course` (the same rule as in [Interfaces](interfaces)). Then pass `&c`, not `c`, to `runTask`.
:::

### The outer method wins

Sometimes the outer type needs a slightly different version of a promoted method. Give the outer type its own method with the same name:

```go
package main

import "fmt"

type Logger struct{ Prefix string }

func (l Logger) Log(msg string) { fmt.Println(l.Prefix + msg) }

type Course struct {
	Logger
	Title string
}

func (c Course) Log(msg string) {
	c.Logger.Log(c.Title + ": " + msg)
}

func main() {
	c := Course{Logger: Logger{Prefix: "[course] "}, Title: "Go Basics"}
	c.Log("opened")        // [course] Go Basics: opened
	c.Logger.Log("opened") // [course] opened
}
```

Now `c.Log` means `Course.Log`. It **shadows** the promoted method, the same way an outer field hides an inner field with the same name ([Structs](structs)). The inner method is still there: you call it with the full path, `c.Logger.Log(...)`.

This is a common pattern. The outer method adds something small (here the title) and passes the real work on to the inner method.

:::warning
Inside `Course.Log`, write `c.Logger.Log(...)`, not `c.Log(...)`. `c.Log` is `Course.Log` itself, so the method would call itself forever until the program crashes.
:::

### Embedding is not inheritance

In Java or Python, a subclass "is a" kind of its parent, and you can use it wherever the parent is expected. In Go, a `Course` only **has** a `Logger` inside. It's not a kind of `Logger`:

```go
package main

import "fmt"

type Logger struct{ Prefix string }

type Course struct {
	Logger
	Title string
}

func showPrefix(l Logger) { fmt.Println(l.Prefix) }

func main() {
	c := Course{Logger: Logger{Prefix: "[course] "}, Title: "Go Basics"}
	showPrefix(c)
}
```

You'll see an error like this:

```text
./main.go:16:13: cannot use c (variable of struct type Course) as Logger value in argument to showPrefix
```

To pass the inner value, name it: `showPrefix(c.Logger)`. If a function should accept both a `Course` and a `Logger`, make it take an interface, as `runTask` did above. In Go, interfaces let one function work with many types; embedding only saves you from writing forwarding code.

### Delegation with a named field

Embedding exposes **all** methods of the inner type. Sometimes you don't want that. Then use a normal named field and write small **forwarding methods** for the parts you want to share:

```go
package main

import "fmt"

type Roster struct{ names []string }

func (r *Roster) Add(name string) { r.names = append(r.names, name) }
func (r *Roster) Clear()          { r.names = nil }
func (r *Roster) Len() int        { return len(r.names) }

type Class struct {
	Title  string
	roster Roster
}

func (c *Class) Enroll(name string) { c.roster.Add(name) }
func (c *Class) Size() int          { return c.roster.Len() }

func main() {
	c := Class{Title: "Go Basics"}
	c.Enroll("Ana")
	c.Enroll("Bo")
	fmt.Println(c.Title, c.Size()) // Go Basics 2
}
```

`Class` uses a `Roster`, but its users see only `Enroll` and `Size`. They can't call `Clear` on a class by accident. The field `roster` is lowercase, so other packages can't reach it either. Each forwarding method is one line that passes the call on: this is called **delegation**.

How to choose:

| | Embedding (`Roster`) | Named field (`roster Roster`) |
|---|---|---|
| Methods of the inner type | all promoted automatically | only the ones you forward |
| Code you write | none | one small method per call |
| Good when | the outer type should offer the whole inner API | you want to show only some of it, or rename it |

```check
question: "`Shop` must let callers add items to its `Cart`, but never empty it. `Cart` has `Add` and `Empty`. What fits best?"
options: ["Embed `Cart` in `Shop`", "Use a named field `cart Cart` and forward only `Add`", "Copy the code of `Add` into `Shop`"]
answer: 1
explanation: "Embedding would promote `Empty` too. A named field with one forwarding method exposes exactly what you want."
```

### Putting it together

This program builds two types from the same small parts: a `Course` that logs and keeps a roster, and a `Mentor` that only logs. Both work with the same interface:

```go
package main

import "fmt"

type Logger struct{ Prefix string }

func (l Logger) Log(msg string) { fmt.Println(l.Prefix + msg) }

type Roster struct{ names []string }

func (r *Roster) Add(name string) { r.names = append(r.names, name) }
func (r *Roster) Len() int        { return len(r.names) }

type Course struct {
	Logger
	Title  string
	roster Roster
}

func (c *Course) Enroll(name string) {
	c.roster.Add(name)
	c.Log(name + " enrolled in " + c.Title)
}

func (c *Course) Size() int { return c.roster.Len() }

type Mentor struct {
	Logger
	Name string
}

type Loggable interface{ Log(msg string) }

func main() {
	course := Course{Logger: Logger{Prefix: "[course] "}, Title: "Go Basics"}
	course.Enroll("Ana")
	course.Enroll("Bo")
	fmt.Println("learners:", course.Size())

	lee := Mentor{Logger: Logger{Prefix: "[mentor] "}, Name: "Lee"}
	for _, l := range []Loggable{course, lee} {
		l.Log("day starts")
	}
}
```

Output:

```text
[course] Ana enrolled in Go Basics
[course] Bo enrolled in Go Basics
learners: 2
[course] day starts
[mentor] day starts
```

- `Logger` is embedded in both types, so both get `Log` without extra code, and both satisfy `Loggable`.
- `roster` is a named field: `Course` shows only `Enroll` and `Size`, and the slice inside stays private.
- `Enroll` calls the promoted `c.Log` like its own method.
- Each part is small and does one job, so you can reuse it in other types.

## 🛠 Try it

1. Define `type Greeter struct { Greeting string }` with `func (g Greeter) Greet(name string) string` that returns `g.Greeting + ", " + name + "!"`. Embed it in `type Bot struct { Greeter }`, create a bot with the greeting `"Hi"`, and print `b.Greet("Ana")`. Expected output: `Hi, Ana!`
2. Define `type LoudBot struct { Greeter }` with its own `Greet` method that returns the inner greeting in upper case (`strings.ToUpper`). For a loud bot with the greeting `"Hey"`, print `lb.Greet("Bo")` and `lb.Greeter.Greet("Bo")`. Expected output: `HEY, BO!` and `Hey, Bo!`
3. Define `type Welcomer interface { Greet(name string) string }` and `func welcome(w Welcomer)` that prints `w.Greet("team")`. Call it with the bot and the loud bot. Expected output: `Hi, team!` and `HEY, TEAM!`
4. Define `type Inbox struct { msgs []string }` with the methods `Add(m string)` and `Count() int` (pointer receivers). In `type User struct { Name string; inbox Inbox }`, forward only `Receive(m string)` and `Unread() int`. Receive two messages and print `Unread()`. Expected output: `2`

:::solution
```go
package main

import (
	"fmt"
	"strings"
)

// 1.
type Greeter struct{ Greeting string }

func (g Greeter) Greet(name string) string { return g.Greeting + ", " + name + "!" }

type Bot struct{ Greeter }

// 2.
type LoudBot struct{ Greeter }

func (lb LoudBot) Greet(name string) string { return strings.ToUpper(lb.Greeter.Greet(name)) }

// 3.
type Welcomer interface{ Greet(name string) string }

func welcome(w Welcomer) { fmt.Println(w.Greet("team")) }

// 4.
type Inbox struct{ msgs []string }

func (in *Inbox) Add(m string) { in.msgs = append(in.msgs, m) }
func (in *Inbox) Count() int   { return len(in.msgs) }

type User struct {
	Name  string
	inbox Inbox
}

func (u *User) Receive(m string) { u.inbox.Add(m) }
func (u *User) Unread() int      { return u.inbox.Count() }

func main() {
	// 1.
	b := Bot{Greeter: Greeter{Greeting: "Hi"}}
	fmt.Println(b.Greet("Ana"))

	// 2.
	lb := LoudBot{Greeter: Greeter{Greeting: "Hey"}}
	fmt.Println(lb.Greet("Bo"))
	fmt.Println(lb.Greeter.Greet("Bo"))

	// 3.
	welcome(b)
	welcome(lb)

	// 4.
	u := User{Name: "Ana"}
	u.Receive("welcome")
	u.Receive("new lesson")
	fmt.Println(u.Unread())
}
```

Output:

```text
Hi, Ana!
HEY, BO!
Hey, Bo!
Hi, team!
HEY, TEAM!
2
```
:::

## 🧾 Recap

- Embedding a type promotes its methods: `c.Log(...)` means `c.Logger.Log(...)`, and the receiver is the inner value.
- Promoted methods count for interfaces, so an outer type satisfies the interfaces its embedded types satisfy.
- A method on the outer type with the same name shadows the promoted one; call the inner one with `c.Logger.Log(...)`.
- Embedding is not inheritance: a `Course` is not a `Logger`, so use an interface when a function must accept both.
- A named field with forwarding methods (delegation) exposes only the methods you choose; embedding exposes all of them.

## ⚠️ Common mistakes

**Expecting the inner type to call the outer method.**

```go
package main

import "fmt"

type Logger struct{}

func (l Logger) Name() string { return "logger" }
func (l Logger) Hello()       { fmt.Println("hello from", l.Name()) }

type Course struct{ Logger }

func (c Course) Name() string { return "course" }

func main() {
	c := Course{}
	c.Hello() // hello from logger
}
```

There's no error, but it prints `logger`, not `course`. `Hello` runs with a `Logger` receiver and has never heard of `Course`. If you need the course's name, move `Hello` to `Course`, or pass the name in as an argument.

**Embedding when you meant to hide methods.**

```go
package main

import "fmt"

type Roster struct{ names []string }

func (r *Roster) Add(name string) { r.names = append(r.names, name) }
func (r *Roster) Clear()          { r.names = nil }

type Class struct{ Roster }

func main() {
	c := Class{}
	c.Add("Ana")
	c.Clear()
	fmt.Println(len(c.names)) // 0
}
```

There's no error, but any code that has a `Class` can now empty it with `c.Clear()`. Use a named field, `roster Roster`, and forward only the methods callers should have.

**Embedding two types with the same method.**

```go
package main

type FileLog struct{}

func (FileLog) Log(msg string) {}

type ScreenLog struct{}

func (ScreenLog) Log(msg string) {}

type App struct {
	FileLog
	ScreenLog
}

func main() {
	a := App{}
	a.Log("start")
}
```

You'll see an error like this:

```text
./main.go:18:4: ambiguous selector a.Log
```

Both embedded types promote `Log` at the same level, so Go can't choose. Call one explicitly, `a.FileLog.Log(...)`, or give `App` its own `Log` method that decides.

## ❓ Quiz

```quiz
- question: "`Course` embeds `Logger`, which has `func (l Logger) Log(msg string)`. `Course` has no `Log` method. What does `c.Log(\"x\")` do?"
  options: ["It doesn't compile", "It calls `c.Logger.Log(\"x\")`", "It calls `Log` with `c` as the receiver", "It panics at run time"]
  answer: 1
  explanation: "`Log` is promoted from the embedded `Logger`, so `c.Log` is short for `c.Logger.Log`. The receiver is the inner `Logger`."
- question: "`Loggable` asks for `Log(msg string)`. `Course` gets `Log` only by embedding `Logger` (value receiver). Can you pass a `Course` value as a `Loggable`?"
  options: ["Yes, promoted methods count for interfaces", "No, only methods declared on `Course` count", "Only if you pass `c.Logger`", "Only with a type conversion"]
  answer: 0
  explanation: "Promoted methods are part of the outer type's method set, so `Course` satisfies `Loggable`."
- question: "`Course` embeds `Logger`, and both declare `Log`. How do you call the `Logger` version from a `Course` value `c`?"
  options: ["`c.Log()`", "`Logger.c.Log()`", "`super.Log()`", "`c.Logger.Log()`"]
  answer: 3
  explanation: "The outer `Log` shadows the promoted one, but the embedded field is still there under its type name: `c.Logger.Log()`."
- question: "`func show(l Logger)` and `Course` embeds `Logger`. What happens with `show(c)`?"
  options: ["It passes `c.Logger` automatically", "It compiles but panics", "It doesn't compile: a `Course` is not a `Logger`", "It works because `Course` inherits from `Logger`"]
  answer: 2
  explanation: "Embedding is not inheritance. Pass `c.Logger`, or make `show` take an interface that `Course` satisfies."
- question: "When is a named field with forwarding methods better than embedding?"
  options: ["When you want to expose only some methods of the inner type", "When the inner type has many useful methods to expose", "When you need the inner type's fields promoted", "Never, embedding is always better"]
  answer: 0
  explanation: "Embedding promotes every method. A named field lets you forward exactly the methods you choose."
```
