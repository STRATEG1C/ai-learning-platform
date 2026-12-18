---
title: The parts of a program
summary: How a Go program is made of packages and files, how to build it, the standard packages you will use most, where to find their documentation, and a tour of Go's syntax.
---

## 🎯 Goal

You have installed Go and run a tiny program. Now it's time to understand every line of it, and to see how real programs grow from one file into many files and packages.

In this lesson you will learn:

- read every part of a Go program: `package`, `import` and `func main`
- build a program file with `go build`
- split a program into several files and into packages of your own
- find the right standard package, and its documentation
- recognise Go's syntax, especially the parts that differ from other languages

## 📖 Explanation

### Every line of a program

In the last lesson you ran a program that prints one line. Here is a slightly longer one, with every part explained:

```go
// file: main.go
// Package main is a program you can run.
package main

import (
	"fmt"
	"strings"
)

func main() {
	name := "gopher"
	fmt.Println("Hello,", strings.ToUpper(name)) // Hello, GOPHER
}
```

- **Comments.** `//` starts a comment that runs to the end of the line; `/* ... */` can span several lines. Go ignores comments. In this course, a comment after a print shows what it prints.
- **`package main`.** Every Go file starts by naming its **package**: a group of files that work together. A package called `main` is special: it builds into a program you can run, and it must have a function `main`.
- **`import`.** This brings in other packages. With one package you write `import "fmt"`; with several you put them in parentheses, one per line. Here `fmt` (short for "format") prints text, and `strings` works with text.
- **`func main() { ... }`.** A **function** is a named block of code. The program starts by running `main`, and it ends when `main` ends. The code goes between the curly braces `{` and `}`.
- **`strings.ToUpper(name)`.** To use something from another package, you write the package name, a dot, and the name of the function. `name := "gopher"` stores a value in a variable; you will learn all about variables in the next lesson.

```check
question: "Where does a Go program start running?"
options: ["At the first line of `main.go`", "In the function `main` of `package main`", "In the first package it imports"]
answer: 1
explanation: "The program starts by running `main` in `package main`, and it ends when `main` ends."
```

### Running and building

You have used `go run .`, which compiles the program into a temporary file and runs it straight away. To get a real program file, use `go build`:

```bash
go build
./hello
```

Windows:

```bash
go build
.\hello.exe
```

Output:

```text
Hello, GOPHER
```

`go build` names the program after the module, here `hello` (`hello.exe` on Windows). Which one should you use?

```tabs
label: Compare the commands
tabs:
  - title: go run .
    body: |
      Use it **while you work**.

      - Compiles the program into a temporary file
      - Runs it straight away
      - Keeps no program file
  - title: go build
    body: |
      Use it for a program to **keep, copy or give to someone else**.

      - Compiles the program into a file named after the module: `hello` (`hello.exe` on Windows)
      - Doesn't run it: you start the file yourself
      - The file runs on computers without Go
```

### A program in several files

A program soon grows too big for one file. All `.go` files in the same folder belong to the **same package**, and they can use each other's functions without any import:

```go
// file: greeting.go
package main

func greeting(name string) string {
	return "Welcome, " + name + "!"
}
```

```go
// file: main.go
package main

import "fmt"

func main() {
	fmt.Println(greeting("Ana")) // Welcome, Ana!
}
```

Put both files in the `hello` folder and run `go run .`: the `.` means "the whole package in this folder", so Go compiles both files together.

`greeting` is a small function of your own. `(name string)` says it takes one value, a `string` called `name`, and the `string` after the parentheses says it gives back a `string`. `return` hands that value back to the caller. You'll write many functions in later lessons.

:::warning
All files in one folder must have the same `package` line. If `greeting.go` said `package greet`, Go would stop with an error like `found packages greet (greeting.go) and main (main.go) in …`.
:::

### Packages of your own

For a bigger program, you group related code into packages of your own. A package is a **folder**: its files sit in that folder and start with the folder's name as their `package` line.

```text
hello/
├── go.mod          module hello
├── main.go         package main
└── greet/
    └── greet.go    package greet
```

```go
// file: greet/greet.go
// Package greet makes friendly messages.
package greet

// Hello returns a greeting for name.
func Hello(name string) string {
	return "Hello, " + name + "!"
}
```

```go
// file: main.go
package main

import (
	"fmt"

	"hello/greet"
)

func main() {
	fmt.Println(greet.Hello("Ana")) // Hello, Ana!
}
```

This is how `main.go` finds the package:

```flow
- icon: file
  title: "`go.mod`"
  text: "Names the module: `module hello`"
- icon: layers
  title: "Folder `greet`"
  text: "Holds `greet.go`, which starts with `package greet`"
- icon: package
  title: "`import \"hello/greet\"`"
  text: Module name, a slash, then the folder
- icon: code
  title: "`greet.Hello()`"
  text: Package name, a dot, an exported name
```

Three things make this work:

1. **The import path** is the module name from `go.mod` (`hello`) followed by the folder: `"hello/greet"`. A package in a deeper folder, such as `hello/store/db`, is imported as `"hello/store/db"`, and you use it by its last part: `db.Save(...)`.
2. **The capital letter.** Only names that start with a capital letter are **exported**: visible to other packages. `Hello` can be used from `main`; a function called `hello` could only be used inside `greet`. Go has no `public` or `private` keywords; the first letter decides.
3. **The blank line** between `"fmt"` and `"hello/greet"` is a convention: standard packages first, then your own. `gofmt` keeps each group sorted.

```check
question: "Your module `hello` has a package in the folder `store/db`. After `import \"hello/store/db\"`, how do you call its function `Save`?"
options: ["`store.db.Save()`", "`db.Save()`", "`hello.store.db.Save()`"]
answer: 1
explanation: "You use a package by the last part of its import path: `db`."
```

:::tip
A folder called `internal` is special: packages inside it can only be imported by code in the folder that contains `internal`. Use it, for example `hello/internal/store`, for code that other projects shouldn't depend on.
:::

### Packages you will use often

Go's **standard library** comes with Go, so you can import these packages without downloading anything:

| Package | What it does |
|---|---|
| `fmt` | prints and formats text |
| `strings` | searches, splits and changes text |
| `strconv` | converts between text and numbers |
| `math` | square roots, rounding, constants such as `math.Pi` |
| `os` | files, command-line arguments, environment |
| `time` | dates, times and durations |
| `errors` | creates and checks errors |
| `slices`, `maps` | sorting and searching lists and maps |
| `encoding/json` | reads and writes JSON |
| `net/http` | web servers and web requests |

Here three of them work together:

```go
package main

import (
	"fmt"
	"math"
	"strconv"
	"strings"
)

func main() {
	fmt.Println(strings.Repeat("Go", 3))          // GoGoGo
	fmt.Println(strings.Contains("gopher", "ph")) // true
	fmt.Println(math.Sqrt(16))                    // 4
	fmt.Println(strconv.Itoa(2009) + "!")         // 2009!
}
```

`strconv.Itoa` turns the number `2009` into the text `"2009"`, so it can be joined with `"!"`.

### Finding documentation

You don't need to remember every function. Go has good documentation in three places:

- **`pkg.go.dev`**: the documentation of every standard package (start at `pkg.go.dev/std`), and a search for packages from other people. Each function has a description and often an example.
- **`go doc`** in the terminal shows the same documentation without a browser:

```bash
go doc strings.Repeat
```

Output (shortened):

```text
package strings // import "strings"

func Repeat(s string, count int) string
    Repeat returns a new string consisting of count copies of the string s.
```

- **`go.dev/doc`**: guides and tutorials, including the interactive **Tour of Go** (`go.dev/tour`), **Effective Go**, and the full **language specification** (`go.dev/ref/spec`) for exact rules.

The text you see in `go doc` comes from comments in the code: a comment right before a function or package, like `// Hello returns a greeting for name.` above, becomes its documentation. That's why exported names usually have such a comment.

Packages from other people (outside the standard library) are added with `go get`, for example `go get github.com/google/uuid`. Go downloads the package and writes it into `go.mod`. You will use this later in the course.

### A quick tour of the syntax

You'll learn each of these in detail in later lessons. Here they are together, so they won't surprise you:

```go
package main

import (
	"fmt"
	"strconv"
)

// divide returns two values: the result and the remainder.
func divide(a, b int) (int, int) {
	return a / b, a % b
}

func main() {
	result, rest := divide(17, 5)
	fmt.Println(result, rest)

	for i := 1; i <= 3; i++ {
		fmt.Println("step", i)
	}

	n, err := strconv.Atoi("42x")
	if err != nil {
		fmt.Println("not a number:", err)
	} else {
		fmt.Println(n)
	}
}
```

Output:

```text
3 2
step 1
step 2
step 3
not a number: strconv.Atoi: parsing "42x": invalid syntax
```

Go's syntax in four numbers:

```facts
- value: 0
  label: semicolons to type at the end of lines
  icon: code
- value: 1
  label: "loop keyword: `for`, no `while`"
  icon: zap
- value: 0
  label: "exceptions: errors are ordinary values"
  icon: shield
- value: 1
  label: "code style for everyone, set by `gofmt`"
  icon: sparkles
```

What may look unusual if you know other languages:

- **No semicolons.** Go adds them at the end of lines by itself. That's why the opening `{` must stay on the same line as `func`, `if` or `for` (see "Common mistakes").
- **Types come after names:** `a, b int` means "a and b, both `int`". When several parameters share a type, you write it once.
- **Several return values.** `divide` returns two values, and `result, rest := divide(17, 5)` receives both.
- **Errors are values, not exceptions.** `strconv.Atoi` returns a number and an **error**. `err != nil` means "there is an error" (`nil` means "nothing"). You check it right after the call.
- **`if` and `for` have no parentheses**, but the braces `{ }` are always required, even for one line.
- **`for` is the only loop.** There is no `while`: `for` covers both.
- **Capital letters export**, as you saw with `greet.Hello`.
- **Unused imports and variables are errors**, not warnings.
- **One style for everyone.** `gofmt` decides indentation (tabs) and spacing, so there are no style debates.

```check
question: "Go has no `while`. How do you write a loop that runs while `x < 10`?"
options: ["`while x < 10 {`", "`for x < 10 {`", "`loop (x < 10) {`"]
answer: 1
explanation: "`for` is Go's only loop. With just a condition, it works like `while` in other languages."
```

## 🛠 Try it

1. Write a program that imports `fmt` and `strings` and prints `strings.ToUpper("go is fun")`. Expected output: `GO IS FUN`
2. In your `hello` module, add a file `greeting.go` in `package main` with the function `greeting` from this lesson, and call it from `main.go` with your name. Expected output: `Welcome, Ana!` (with your name).
3. Create the package `greet` in the folder `greet`, with the exported function `Hello`, and call `greet.Hello("Gopher")` from `main.go`. Expected output: `Hello, Gopher!`
4. Run `go doc strings.Repeat` in the terminal, then use `strings.Repeat` to print `"ab"` 4 times. Expected output: `abababab`
5. Build your program with `go build` and run the program file it creates. Expected output: the same as `go run .` gives, for example `Hello, Gopher!`

:::solution
```go
// file: main.go
// 1.
package main

import (
	"fmt"
	"strings"
)

func main() {
	fmt.Println(strings.ToUpper("go is fun"))
}
```

```go
// file: greeting.go
// 2.
package main

func greeting(name string) string {
	return "Welcome, " + name + "!"
}
```

```go
// file: main.go
// 2.
package main

import "fmt"

func main() {
	fmt.Println(greeting("Ana"))
}
```

```go
// file: greet/greet.go
// 3.
package greet

// Hello returns a greeting for name.
func Hello(name string) string {
	return "Hello, " + name + "!"
}
```

```go
// file: main.go
// 3. and 5.
package main

import (
	"fmt"

	"hello/greet"
)

func main() {
	fmt.Println(greet.Hello("Gopher"))
}
```

```go
// file: main.go
// 4.
package main

import (
	"fmt"
	"strings"
)

func main() {
	fmt.Println(strings.Repeat("ab", 4))
}
```

```bash
# 4.
go doc strings.Repeat

# 5. (Windows: .\hello.exe)
go build
./hello
```
:::

## 🧾 Recap

- A program is `package main` with a `func main()`; `import` brings in other packages.
- `go run .` compiles and runs at once; `go build` makes a program file named after the module.
- All files in one folder form one package; a subfolder is a new package, imported as `"module/folder"`, and only names with a capital letter are exported.
- The standard library (`fmt`, `strings`, `strconv`, `os`, `time`, `net/http` and more) is documented on `pkg.go.dev` and with `go doc`.
- Go has no semicolons, puts types after names, returns several values, treats errors as values and has only one loop, `for`.

## ⚠️ Common mistakes

**Putting the opening brace on its own line.**

```go
package main

import "fmt"

func main()
{
	fmt.Println("Hello")
}
```

You'll see an error like this:

```text
./main.go:6:1: syntax error: unexpected semicolon or newline before {
```

Go adds a semicolon at the end of `func main()`, so the `{` on the next line no longer belongs to it. Keep `{` on the same line: `func main() {`.

**Importing a package you don't use.**

```go
package main

import (
	"fmt"
	"os"
)

func main() {
	fmt.Println("Hello")
}
```

You'll see an error like this:

```text
./main.go:5:2: "os" imported and not used
```

Remove the import, or use the package. VS Code with the Go extension adds and removes imports for you when you save.

**Writing a function name in lowercase.**

```go
package main

import "fmt"

func main() {
	fmt.println("Hello")
}
```

You'll see an error like this:

```text
./main.go:6:6: undefined: fmt.println (but have Println)
```

Exported names start with a capital letter, so it's `fmt.Println`. The error even tells you the right name.

**Calling an unexported function from another package.**

```go
// file: greet/greet.go
package greet

func hello(name string) string {
	return "Hello, " + name + "!"
}
```

```go
// file: main.go
package main

import (
	"fmt"

	"hello/greet"
)

func main() {
	fmt.Println(greet.hello("Ana"))
}
```

You'll see an error like this:

```text
./main.go:11:20: undefined: greet.hello
```

`hello` starts with a lowercase letter, so only code inside `greet` can use it. Rename it to `Hello` to export it.

## ❓ Quiz

```quiz
- question: "A file starts with `package greet` and is in the folder `greet` of the module `hello`. How does `main.go` import it?"
  options: ["`import \"greet\"`", "`import \"./greet\"`", "`import \"hello/greet\"`", "`import greet from \"hello\"`"]
  answer: 2
  explanation: "The import path is the module name from `go.mod` followed by the folder: `hello/greet`."
- question: "The package `greet` has the functions `Hello` and `format`. Which of them can `main` call?"
  options: ["Only `Hello`, because it starts with a capital letter", "Both, because they are in the same module", "Only `format`, because it is lowercase", "Neither, without a `public` keyword"]
  answer: 0
  explanation: "Only names that start with a capital letter are exported. Go has no `public` keyword."
- question: "What does `go build` do in the module `hello`?"
  options: ["It runs the program once and deletes it", "It formats the code with `gofmt`", "It creates a program file named `hello` (`hello.exe` on Windows) that you can run and copy", "It downloads the packages listed in `go.mod`"]
  answer: 2
  explanation: "`go build` compiles the package into a program file named after the module. `go run .` compiles and runs it without keeping a file."
- question: "Why must the `{` stay on the same line as `func main()`?"
  options: ["Because `gofmt` would refuse to run", "Because a function can only have one line", "It's only a style rule; the code works either way", "Because Go adds a semicolon at the end of the line, which would end `func main()` there"]
  answer: 3
  explanation: "Go inserts semicolons at line ends. A `{` on the next line no longer belongs to `func main()`, so the code doesn't compile."
- question: "What does `n, err := strconv.Atoi(\"42x\")` show about Go?"
  options: ["Go throws an exception that stops the program", "A function can return several values, and errors are ordinary values to check", "`Atoi` always returns 0 for text", "You must wrap the call in `try`"]
  answer: 1
  explanation: "`Atoi` returns a number and an error. Go has no exceptions: you check `err != nil` right after the call."
```
