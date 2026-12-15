---
title: What Go is
summary: Where Go comes from, who made it and why, what makes it different from other languages, and how to try it in your browser.
---

## 🎯 Goal

Before you install anything, it helps to know what Go is and why it looks the way it does. Almost every rule in Go, from its strict compiler to its single code style, comes from the problems it was made to solve.

In this lesson you will learn:

- explain who made Go, when, and why
- name the problems Go solves and what makes it different
- compare Go with other popular languages, including its trade-offs
- run your first Go code in the browser, without installing anything

## 📖 Explanation

### Where Go comes from

Go, often called **Golang** (which is also easier to search for), is a programming language. It was designed at Google, starting in 2007, by three engineers: **Robert Griesemer**, **Rob Pike** and **Ken Thompson**. Decades before, Ken Thompson had co-created Unix and created the B language; Rob Pike and Ken Thompson had also designed UTF-8, the encoding most text uses today. Robert Griesemer had worked on the V8 JavaScript engine and on Java's HotSpot virtual machine.

Google released Go as an open-source project in November 2009. **Go 1.0** followed in March 2012, together with a promise: code written for Go 1 keeps compiling and working with every later Go 1 version. That promise still holds, and it's why lessons written for Go 1.26 will work on newer versions.

Today Go is developed in the open, by the Go team at Google and many contributors. A new version comes out every six months.

Here is Go's story at a glance:

```timeline
- when: 2007
  icon: flag
  title: The design starts
  text: Griesemer, Pike and Thompson sketch a new language at Google.
- when: Nov 2009
  icon: globe
  title: Go goes open source
  text: Anyone can read the code, try Go and help build it.
- when: Mar 2012
  icon: shield
  title: Go 1.0 and the compatibility promise
  text: Code written for Go 1 keeps working with every later Go 1 version.
- when: Aug 2015
  icon: wrench
  title: Go 1.5 is built with Go
  text: The compiler, first written in C, is now written in Go itself.
- when: Aug 2018
  icon: package
  title: Go 1.11 adds modules
  text: A built-in way to download and version the libraries a project uses.
- when: Mar 2022
  icon: layers
  title: Go 1.18 adds generics
  text: Code that works with many types, the biggest change since Go 1.0.
- when: Feb 2026
  icon: rocket
  title: Go 1.26
  text: The version this course uses. Two new versions come out every year.
```

```check
question: "Before Go, Ken Thompson co-created a famous operating system. Which one?"
options: ["Windows", "Unix", "Android"]
answer: 1
explanation: "Ken Thompson co-created Unix in 1969. Linux and macOS are both based on its ideas."
```

### Why Go was made

At Google, the three designers saw the same problems every day:

- **Slow builds.** Large C++ programs took many minutes, sometimes close to an hour, to compile. Programmers spent much of their day waiting.
- **Complex languages.** C++ and Java had grown so many features that every team used a different subset, and code was hard to read for anyone else.
- **New hardware.** Computers had gained many processor cores, and programs ran as networked servers. Older languages made it hard to use all the cores safely.
- **Hard deployment.** Programs needed the right libraries or runtime installed on every server.

Go was designed as an answer to each one. The goal was a language that a large team can read, build and run with as little friction as possible.

### What makes Go different

A few numbers say a lot about Go:

```facts
- value: 25
  label: keywords in the whole language
  icon: book
- value: 1
  label: program file to copy to a server
  icon: file
- value: 6 months
  label: between new Go versions
  icon: calendar
- value: Seconds
  label: to build most programs
  icon: timer
```

- **Fast compiling.** Go is a **compiled** language: a tool called the **compiler** turns your code into a program file that the computer runs directly. Go's design (for example, how packages are imported) lets even large programs compile in seconds.
- **One file to deploy.** `go build` produces a single program file with everything inside. You copy it to a server and run it, with no runtime to install. Go can also build for another system: from a Mac, you can build a program for Linux or Windows.
- **A small language.** Go has only 25 keywords. A new team member can learn all of it, and code written by others looks familiar.
- **Concurrency built in.** **Goroutines** (very light, independent tasks) and **channels** (pipes to pass values between them) are part of the language. A server can run thousands of goroutines at once. You will learn them later in the course.
- **Safety without extra work.** A **garbage collector** frees memory you no longer use, so you don't manage memory by hand as in C. The compiler checks every type before the program runs.
- **Tools included.** The `go` command formats code (`gofmt`), runs tests (`go test`), finds suspicious code (`go vet`) and downloads libraries. Every Go project uses the same tools.
- **A rich standard library.** It includes a production-ready web server, JSON, cryptography and much more.

This is the trip your code takes from your editor to a server:

```flow
- icon: code
  title: Your code
  text: One or more `.go` files
- icon: cpu
  title: The compiler
  text: "`go build` checks every type and compiles"
- icon: file
  title: One program file
  text: Everything inside, nothing to install
- icon: server
  title: It runs
  text: On Linux, macOS or Windows
```

```check
question: "Your server has no Go installed. What do you need to copy to it to run your Go program?"
options: ["The Go compiler and all .go files", "Only the program file made by go build", "A virtual machine and the program file"]
answer: 1
explanation: "The program file from go build has everything inside, so the server needs nothing else."
```

How does Go compare with a language you may already know? Pick one:

```tabs
label: Compare Go with
tabs:
  - title: Python
    body: |
      **Python** is quicker to write short scripts in, but Go programs usually run many times faster, catch type mistakes before running, and ship as one file.

      - Python: run with an interpreter, types checked while running
      - Go: compiled, types checked before running
  - title: Java and C#
    body: |
      **Java** and **C#** run on a virtual machine that must be installed; a Go program is a single file and starts at once.

      - Java and C#: classes, inheritance and many features
      - Go: no classes, a small language that is quick to learn
  - title: C and C++
    body: |
      **C** and **C++** give more control over memory and hardware, but Go is much safer and simpler, and compiles far faster.

      - C and C++: you free memory yourself
      - Go: the garbage collector frees it for you
  - title: Rust
    body: |
      **Rust** also compiles to fast single files and has no garbage collector, which gives it more control; Go is much easier to learn and to read.

      - Rust: the most control and speed, a steep learning curve
      - Go: fast enough for most servers, quick to learn
```

Go also has trade-offs. Its error handling is explicit, so you write `if err != nil` checks often. It has fewer features on purpose: generics, for example, only arrived in Go 1.18 (2022). And it is not the usual choice for phone apps, desktop interfaces or data science.

Where Go shines is servers, web APIs, command-line tools and cloud infrastructure. **Docker**, **Kubernetes**, **Terraform**, **Prometheus** and **Hugo** are all written in Go.

```check
question: "Which of these is a real trade-off of Go?"
options: ["Programs need a virtual machine to run", "Large programs take close to an hour to build", "You write if err != nil checks often"]
answer: 2
explanation: "Go handles errors explicitly, so error checks are common. Builds are fast, and no virtual machine is needed."
```

### Trying Go in your browser

You can try Go before you install it. The **Go Playground** at `go.dev/play` runs Go code on Go's servers and shows the result in your browser.

It opens with a small program, similar to this one:

```go
package main

import "fmt"

func main() {
	fmt.Println("Hello, 世界")
}
```

Press **Run**, and the result appears below the code:

```text
Hello, 世界
```

`世界` is Chinese for "world": Go handles text in any language. You don't need to understand every line yet. For now, remember that the text between the quotes in `fmt.Println("...")` is printed, and each `fmt.Println` prints one line. In the next lesson you install Go on your computer, and in the lesson after it you learn what each line means.

:::tip
The Playground is great for trying out a few lines quickly. Its **Share** button gives you a link to your code, which is handy when you ask someone for help.
:::

## 🛠 Try it

Do these exercises in the Go Playground (`go.dev/play`).

1. Open the Playground and press **Run**. Expected output: `Hello, 世界`
2. Change the text between the quotes to `Hello, gopher!` and run it again. Expected output: `Hello, gopher!`
3. Add a second line below the first: `fmt.Println("Go was released in 2009")`. Expected output: `Hello, gopher!` and then `Go was released in 2009` on the next line.
4. Go can calculate, too. Add the line `fmt.Println(2026 - 2009)` to print how many years ago Go was released. Expected output: a third line, `17`.

:::solution
```go
// 2., 3. and 4.
package main

import "fmt"

func main() {
	fmt.Println("Hello, gopher!")
	fmt.Println("Go was released in 2009")
	fmt.Println(2026 - 2009)
}
```

Output:

```text
Hello, gopher!
Go was released in 2009
17
```
:::

## 🧾 Recap

- Go (Golang) was designed at Google from 2007 by Robert Griesemer, Rob Pike and Ken Thompson, released as open source in 2009, and has kept the Go 1 compatibility promise since 2012.
- It was made to fix slow builds, complex languages, hard-to-use many-core servers and hard deployment.
- Go compiles fast to a single program file, is a small language, has concurrency built in, frees memory for you, and comes with its own tools and a rich standard library.
- Compared with other languages, Go trades some features and control for simplicity; it shines in servers, web APIs, command-line tools and cloud software.
- The Go Playground at `go.dev/play` runs Go in the browser; `fmt.Println("...")` prints one line.

## ⚠️ Common mistakes

**Writing code outside `func main`.**

```go
package main

import "fmt"

fmt.Println("Hello")

func main() {
}
```

You'll see an error like this:

```text
syntax error: non-declaration statement outside function body
```

The lines that do the work go between the braces of `func main() { ... }`. Move `fmt.Println("Hello")` inside.

**Deleting the `import "fmt"` line.**

```go
package main

func main() {
	fmt.Println("Hello")
}
```

You'll see an error like this:

```text
undefined: fmt
```

`fmt.Println` comes from the package `fmt`, and a program can only use packages it imports. Put `import "fmt"` back. In the Playground, the **Format** button also adds missing imports for you.

**Putting text in single quotes.**

```go
package main

import "fmt"

func main() {
	fmt.Println('Hello')
}
```

You'll see an error like this:

```text
more than one character in rune literal
```

In Go, text goes in double quotes: `"Hello"`. Single quotes hold exactly one character, which you'll meet in a later lesson.

## ❓ Quiz

```quiz
- question: "Who designed Go?"
  options: ["Guido van Rossum, the creator of Python", "A team at Microsoft led by Anders Hejlsberg", "Robert Griesemer, Rob Pike and Ken Thompson at Google", "Linus Torvalds, the creator of Linux"]
  answer: 2
  explanation: "Go was designed at Google from 2007 by Robert Griesemer, Rob Pike and Ken Thompson."
- question: "Which problem was Go NOT designed to solve?"
  options: ["Slow builds of large programs", "Making phone apps with rich interfaces", "Using many processor cores in servers", "Hard deployment of programs to servers"]
  answer: 1
  explanation: "Go was made for slow builds, complex code, many-core servers and deployment. Phone and desktop interfaces are not its usual job."
- question: "What does the Go 1 compatibility promise mean?"
  options: ["Code written for Go 1 keeps working with every later Go 1 version", "Go 1 programs also run as Python programs", "Every Go program runs on Go 1.0", "Go will never get new features"]
  answer: 0
  explanation: "Since Go 1.0 (2012), new Go 1 versions keep compiling and running older Go 1 code. New features are still added."
- question: "How do you usually deploy a Go program to a server?"
  options: ["Install the Go runtime on the server, then copy the code", "Copy the source code and run it with an interpreter", "Install a virtual machine first, like for Java", "Copy the single program file made by `go build` and run it"]
  answer: 3
  explanation: "`go build` makes one program file with everything inside, so there is no runtime or virtual machine to install."
- question: "Compared with Python, what is true about Go?"
  options: ["Go needs no compiler", "Go has more keywords and features than Python", "Go checks types before the program runs and usually runs faster", "Go is better for data science"]
  answer: 2
  explanation: "Go is compiled and checks types at compile time, so many mistakes are caught early and programs usually run faster."
```
