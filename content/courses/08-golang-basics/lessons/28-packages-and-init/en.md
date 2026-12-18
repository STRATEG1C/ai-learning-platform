---
title: Packages and initialization
summary: "Share names across the files of a package, import packages in different ways, avoid import cycles, and know exactly what runs before main."
---

## 🎯 Goal

In [The parts of a program](parts-of-a-program) you split a program into files and packages. Now you'll see what a package shares between its files, other ways to import a package, and what Go runs before `main` starts.

In this lesson you will learn:

- use package-level names from every file of a package
- rename an import, and recognise blank and dot imports
- explain why Go forbids import cycles
- predict the order of package variables, `init` functions and `main`
- read command-line arguments with `os.Args` and set an exit code with `os.Exit`

## 📖 Explanation

Some examples are one file of a bigger program; their first line names the file, as in [The parts of a program](parts-of-a-program). The others are complete programs: put them in `main.go` and run `go run .`.

### Package scope

A name declared outside any function is a **package-level** name. It belongs to the whole package, so every file of the package can use it:

```go
// file: counter.go
package main

var visits int

func visit(page string) {
	visits++
	lastPage = page
}
```

```go
// file: main.go
package main

import "fmt"

var lastPage string

func main() {
	visit("/home")
	visit("/about")
	fmt.Println(visits, lastPage) // 2 /about
}
```

`counter.go` uses `lastPage` from `main.go`, and `main.go` uses `visits` and `visit` from `counter.go`, in any file order. This is the outer level of the scopes from [Scope and defer](scope-and-defer): local variables stay inside their function, but package-level names are seen in the whole package. Lowercase names like `visits` are shared by all files of the package, but other packages can't see them ([The parts of a program](parts-of-a-program)). Only imports are different: each file has its own.

```check
question: "In package `greet`, the file `words.go` declares `var words = []string{\"Hi\"}` outside any function. Where can you use `words`?"
options: ["Only in `words.go`", "In every file of package `greet`", "In every package of the module"]
answer: 1
explanation: "A package-level name is visible in all files of its package. It's lowercase, so other packages can't use it."
```

### Ways to import a package

**Renaming.** Two standard packages are both called `rand`: `math/rand` (fast random numbers) and `crypto/rand` (safe ones, for passwords and keys). To use both in one file, put a new name in front of one path:

```go
import (
	crand "crypto/rand"
	"math/rand"
)
```

In this file, `crypto/rand` is called `crand`: `crand.Text()` and `rand.Intn(6)` now both work. Rename only when names clash; renaming `strings` to `str` only makes code harder to read.

**Blank import.** `import _ "image/png"` imports a package only for its setup code (its `init` functions, which you'll meet below), without using any of its names. `image/png` uses this to register the PNG format, so `image.Decode` can read PNG files; database drivers register themselves the same way. Without the `_`, the unused import would be a compile error ([The parts of a program](parts-of-a-program)).

**Dot import.** `import . "strings"` lets you write `ToUpper(s)` instead of `strings.ToUpper(s)`. It exists, but avoid it: readers can no longer see where a name comes from.

### No import cycles

Packages can't import each other in a circle. Say `main` imports `greet`, `greet` imports `config`, and someone adds an import of `greet` to `config`. `go run .` refuses to build it:

```text
package hello
	imports hello/greet from main.go
	imports hello/config from greet.go
	imports hello/greet from config.go: import cycle not allowed
```

Go needs a clear order: a package is compiled and set up after the packages it imports. In a circle, there is no first package. The fix is a better split: move the code both packages need into a third package that imports neither, or merge the two packages if they really belong together.

### Initialization inside a package

Before `main` runs, Go **initializes** every package: it gives the package-level variables their values. It doesn't follow the order of the lines; a variable is set up after the variables it depends on:

```go
package main

import "fmt"

var total = price * count
var price = getPrice()
var count = 3

func getPrice() int {
	fmt.Println("getPrice runs")
	return 10
}

func init() {
	fmt.Println("init 1: total is", total)
}

func init() {
	fmt.Println("init 2")
}

func main() {
	fmt.Println("main: total is", total)
}
```

Output:

```text
getPrice runs
init 1: total is 30
init 2
main: total is 30
```

- `total` comes first in the file, but it needs `price` and `count`, so Go sets those up first. This works across files too.
- When all variables are ready, Go runs the **`init` functions**: `func init()` with no parameters and no results. A package can have several, even several per file. They run in the order Go sees them.
- You can't call `init` yourself; Go calls each one exactly once.
- `main` runs last.

### Imported packages come first

A package is initialized after all the packages it imports. Here `main` imports `config` and `greet`, and `greet` imports `config` too:

```go
// file: config/config.go
package config

import "fmt"

var Name = "Gopher"

func init() { fmt.Println("config: init") }
```

```go
// file: greet/greet.go
package greet

import (
	"fmt"

	"hello/config"
)

func init() { fmt.Println("greet: init") }

func Hello() string {
	return "Hello, " + config.Name + "!"
}
```

```go
// file: main.go
package main

import (
	"fmt"

	"hello/config"
	"hello/greet"
)

func main() {
	fmt.Println("main: name is", config.Name)
	fmt.Println(greet.Hello())
}
```

Output:

```text
config: init
greet: init
main: name is Gopher
Hello, Gopher!
```

`config` is imported twice, but it is initialized **only once**, before both packages that need it. The whole order:

```flow
- icon: package
  title: Imported packages
  text: Each one fully initialized first, and only once
- icon: layers
  title: Package variables
  text: In dependency order, not line order
- icon: wrench
  title: "`init` functions"
  text: In the order Go sees them in the files
- icon: rocket
  title: "`main()`"
  text: Runs last; the program ends when it returns
```

:::tip
Keep `init` small, or don't use it. It runs on every start, can't return an error, and is easy to miss when you read the program. Prefer a normal function that `main` calls on purpose, like `config.Load()`.
:::

### `main`, `os.Args` and `os.Exit`

`func main` exists only in `package main`, and it takes no arguments and returns nothing: `func main() int` gives `func main must have no arguments and no return values`. The `os` package covers both directions instead:

- **`os.Args`** is a `[]string` with the command-line arguments. `os.Args[0]` is the program itself, so your own arguments are `os.Args[1:]`.
- **`os.Exit(code)`** ends the program at once with an **exit code**: `0` means success, anything else means failure. When `main` returns normally, the code is `0`. Scripts and other tools check it, and `go run` prints `exit status 1` for a non-zero code.
- `os.Exit` skips deferred calls ([Scope and defer](scope-and-defer)), so call it only in `main`.

### Putting it together

A small greeting tool in the module `hello`. The package `greet` has two files, `greet/words.go` and `greet/greet.go`, and `main` sets things up explicitly from `os.Args`:

```go
// file: greet/words.go
package greet

var words = map[string]string{
	"en": "Hello",
	"es": "Hola",
	"de": "Hallo",
}
```

```go
// file: greet/greet.go
package greet

import (
	"maps"
	"slices"
)

// Languages lists the supported language codes, sorted.
var Languages = slices.Sorted(maps.Keys(words))

// Hello greets name in lang, and reports whether lang is known.
func Hello(lang, name string) (string, bool) {
	word, ok := words[lang]
	return word + ", " + name + "!", ok
}
```

```go
// file: main.go
package main

import (
	"fmt"
	"os"

	"hello/greet"
)

func main() {
	args := os.Args[1:]
	if len(args) != 2 {
		fmt.Println("usage: hello LANG NAME")
		os.Exit(1)
	}
	msg, ok := greet.Hello(args[0], args[1])
	if !ok {
		fmt.Println("unknown language, try one of", greet.Languages)
		os.Exit(2)
	}
	fmt.Println(msg)
}
```

```bash
go run . es Ana
go run . xx Ben
```

Output:

```text
Hola, Ana!
unknown language, try one of [de en es]
exit status 2
```

- `words` is unexported and lives in `words.go`, but `greet.go` uses it freely: both files are package `greet`.
- `Languages` needs `words` from the other file, so Go sets up `words` first. `slices.Sorted(maps.Keys(words))` gives the map's keys in sorted order.
- `main` reads its input from `os.Args[1:]`; no hidden `init` is needed.
- Each kind of failure gets its own exit code, so a script can tell what went wrong.

## 🛠 Try it

1. Declare package-level `var full = first + " " + last` first, then `var first = "Ada"` and `var last = "Lovelace"` below it. Print `full` in `main`. Expected output: `Ada Lovelace`
2. Add two `init` functions that print `init A` and `init B`. Expected output: `init A` and `init B`, before everything that `main` prints.
3. Print how many arguments the program got, without the program name: `fmt.Println("args:", len(os.Args[1:]))`. Expected output: `args: 0` with `go run .`, and `args: 2` with `go run . a b`.

:::solution
```go
package main

import (
	"fmt"
	"os"
)

// 1.
var full = first + " " + last

var first = "Ada"
var last = "Lovelace"

// 2.
func init() {
	fmt.Println("init A")
}

func init() {
	fmt.Println("init B")
}

func main() {
	// 1.
	fmt.Println(full)

	// 3.
	fmt.Println("args:", len(os.Args[1:]))
}
```

Output (with `go run .`):

```text
init A
init B
Ada Lovelace
args: 0
```
:::

## 🧾 Recap

- Package-level names are visible in every file of the package; lowercase ones stay inside it, and imports belong to each file.
- You can rename an import (`crand "crypto/rand"`), import only for setup (`_ "image/png"`), or dot-import, which you should avoid.
- Import cycles don't compile; move the shared code into a third package.
- Go initializes imported packages first, each only once, then package variables in dependency order, then `init` functions, and finally runs `main`.
- `main` takes no arguments and returns nothing; use `os.Args` for arguments and `os.Exit` for an exit code.

## ⚠️ Common mistakes

**Using a package that only another file imports.**

```go
// file: counter.go
package main

func visit() {
	fmt.Println("visit")
}
```

You'll see an error like this (when `main.go` imports `fmt`, but `counter.go` doesn't):

```text
./counter.go:5:2: undefined: fmt
```

Imports belong to one file. Add `import "fmt"` to `counter.go` too.

**Calling `init` yourself.**

```go
package main

import "fmt"

func init() { fmt.Println("setup") }

func main() { init() }
```

You'll see an error like this:

```text
./main.go:7:15: undefined: init
```

Go calls `init` once, before `main`. Put the code in a normal function, such as `setup()`, and call that.

**Importing two packages with the same name.**

```go
package main

import (
	"crypto/rand"
	"fmt"
	"math/rand"
)

func main() {
	fmt.Println(rand.Intn(6))
}
```

You'll see an error like this:

```text
./main.go:6:2: rand redeclared in this block
	./main.go:4:2: other declaration of rand
```

Both packages are called `rand`. Rename one of them, for example `crand "crypto/rand"`.

## ❓ Quiz

```quiz
- question: "A package has `var x = f()` and two `init` functions. In which order does this happen?"
  options: ["`init` functions, then `x`, then `main`", "`x`, then the `init` functions, then `main`", "`main` first, then `init` when needed", "Only one `init` is allowed, so it doesn't compile"]
  answer: 1
  explanation: "Package variables are set up first, then every `init` function runs, and `main` runs last. Several `init` functions are allowed."
- question: "`main` imports `greet` and `config`, and `greet` imports `config` too. How many times does `config` run its `init`?"
  options: ["Twice", "Never, because `main` imports it last", "Once for each file of `config`", "Once"]
  answer: 3
  explanation: "Every package is initialized only once, before the first package that needs it."
- question: "What does `import _ \"image/png\"` do?"
  options: ["Runs the package's setup code without using any of its names", "Imports the package under the name `_` so you can call `_.Decode`", "Imports it only in tests", "Nothing; Go removes the line"]
  answer: 0
  explanation: "A blank import runs the package's initialization. `image/png` uses it to register the PNG format with `image.Decode`."
- question: "Package `a` imports `b`, and `b` imports `a`. What happens?"
  options: ["It works, but `init` runs twice", "Go picks `a` to initialize first", "The build fails with `import cycle not allowed`", "It works only inside `internal`"]
  answer: 2
  explanation: "Go forbids import cycles. Move the code both packages need into a third package."
- question: "How does a Go program read its command-line arguments?"
  options: ["`func main(args []string)`", "From `os.Args`, where `os.Args[0]` is the program itself", "From the return value of `main`", "With an `init(args)` function"]
  answer: 1
  explanation: "`main` takes no arguments. `os.Args` holds them, and your own arguments start at `os.Args[1]`."
```
