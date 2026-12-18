---
title: Error handling
summary: "Return errors as values, pass them up with context, and check them with errors.Is and errors.As: sentinel errors, custom error types and wrapping."
---

## 🎯 Goal

Things go wrong in every real program: a file is missing, a user types letters instead of a number. Go has no exceptions. A function that can fail returns an **error value**, and the caller decides what to do with it.

In this lesson you will learn:

- create errors with `errors.New` and `fmt.Errorf`
- check and pass errors up with `if err != nil`
- compare errors with sentinel values and `errors.Is`
- add context by wrapping errors with `%w`
- define your own error types and get them back with `errors.As`

## 📖 Explanation

### Errors are values

In [Interfaces](interfaces) you saw that `error` is an interface with one method, `Error() string`. Any type with that method is an error. A function that can fail returns an `error` as its **last result**. `nil` means "no error":

```go
package main

import (
	"errors"
	"fmt"
	"strconv"
)

func parseAge(s string) (int, error) {
	age, err := strconv.Atoi(s)
	if err != nil {
		return 0, err
	}
	if age < 0 {
		return 0, errors.New("age is negative")
	}
	return age, nil
}

func main() {
	for _, input := range []string{"30", "-5", "thirty"} {
		age, err := parseAge(input)
		if err != nil {
			fmt.Println("error:", err)
			continue
		}
		fmt.Println("age:", age)
	}
}
```

Output:

```text
age: 30
error: age is negative
error: strconv.Atoi: parsing "thirty": invalid syntax
```

- `errors.New` creates an error with a fixed message. When the message needs values, use `fmt.Errorf`, which works like `fmt.Sprintf` but returns an error: `fmt.Errorf("age %d is too big", age)`.
- When there's an error, the other results are zero values, and the caller shouldn't use them.
- `fmt.Println` calls `Error()` for you, so the message is printed.

### Passing errors up

When `strconv.Atoi` fails, `parseAge` can't fix the problem, so it returns the error to its caller, `main`. In bigger programs an error may travel up through several functions this way. This is **error propagation**.

The `if err != nil { return ..., err }` lines look repetitive, and that's on purpose: every place that can fail is visible in the code. Only `main`, at the top, decides what to do: print the error and move on.

Follow one rule: **handle an error once**. Either handle it (print it, use a default, try again) or return it. If every function prints the error and also returns it, the same problem shows up in the output several times.

:::note
Error messages start with a lowercase letter and have no period at the end. They often end up inside other messages, like `load config: open app.conf: not found`, and that only reads well when every part follows this style.
:::

### Sentinel errors and `errors.Is`

Sometimes the caller needs to know *which* error happened. A **sentinel error** is a package-level variable that a function returns and callers compare against:

```go
var ErrNotFound = errors.New("not found")

func findUser(id int) (string, error) {
	name, ok := users[id]
	if !ok {
		return "", ErrNotFound
	}
	return name, nil
}
```

The caller checks it with `errors.Is(err, ErrNotFound)`, which reports whether `err` is that error. By convention, sentinel names start with `Err`. The standard library has many, like `io.EOF` ("end of file"). Here `err == ErrNotFound` would also work, but the next section shows why `errors.Is` is the better habit.

### Wrapping errors with `%w`

An error like `not found` doesn't say much. Not found where? Each function on the way up can add **context** by wrapping the error with the `%w` verb:

```go
package main

import (
	"errors"
	"fmt"
)

var ErrNotFound = errors.New("not found")

func openFile(name string) error {
	return fmt.Errorf("open %s: %w", name, ErrNotFound)
}

func loadConfig() error {
	if err := openFile("app.conf"); err != nil {
		return fmt.Errorf("load config: %w", err)
	}
	return nil
}

func main() {
	err := loadConfig()
	fmt.Println(err)                         // load config: open app.conf: not found
	fmt.Println(err == ErrNotFound)          // false
	fmt.Println(errors.Is(err, ErrNotFound)) // true
}
```

`%w` builds a new error that prints the full message and also keeps the original error inside it. Wrapped errors form a chain: `load config` → `open app.conf` → `not found`.

- `==` compares only the outer error, which is a new value, so it's `false`.
- `errors.Is` looks through the whole chain, finds `ErrNotFound`, and returns `true`.

With `%v` instead of `%w`, the message looks the same, but the original error is lost and `errors.Is` returns `false`.

```check
question: "`err` wraps `ErrNotFound` with `%w`. Which check reports that `ErrNotFound` is inside `err`?"
options: ["`err == ErrNotFound`", "`errors.Is(err, ErrNotFound)`", "Both", "Neither"]
answer: 1
explanation: "`fmt.Errorf` makes a new error, so `==` is `false`. `%w` keeps `ErrNotFound` inside, and `errors.Is` finds it."
```

### Custom error types and `errors.As`

A sentinel says only *what* happened. When the caller needs details, define your own error type: a struct with an `Error() string` method.

```go
package main

import (
	"errors"
	"fmt"
)

type ValidationError struct {
	Field  string
	Reason string
}

func (e *ValidationError) Error() string {
	return e.Field + ": " + e.Reason
}

func checkName(name string) error {
	if name == "" {
		return &ValidationError{Field: "name", Reason: "is empty"}
	}
	return nil
}

func main() {
	err := fmt.Errorf("sign up: %w", checkName(""))
	fmt.Println(err) // sign up: name: is empty

	var ve *ValidationError
	if errors.As(err, &ve) {
		fmt.Println(ve.Field) // name
	}
}
```

`errors.As(err, &ve)` walks the chain like `errors.Is`. When it finds an error of the type of `ve` (here `*ValidationError`), it stores it in `ve` and returns `true`. Then you can read its fields. Always pass a **pointer** to your variable: `&ve`.

You could also use a type assertion, `err.(*ValidationError)` ([More about interfaces](advanced-interfaces)), but it only checks the outer error. With wrapping, it fails, while `errors.As` still works.

:::warning
`checkName` returns a plain `nil` when everything is fine, not a nil `*ValidationError`. A nil pointer inside an `error` is not a nil error: it's the typed-nil trap from [More about interfaces](advanced-interfaces).
:::

| You want to know… | Use |
|---|---|
| Did any error happen? | `err != nil` |
| Is it this specific error value? | `errors.Is(err, ErrNotFound)` |
| Is it an error of this type, and what are its fields? | `errors.As(err, &ve)` |

### Putting it together

This program loads a port number from a few "files" (a map stands in for the disk) and reacts differently to each kind of error:

```go
package main

import (
	"errors"
	"fmt"
	"strconv"
)

var ErrNotFound = errors.New("not found")

type ValidationError struct {
	Field  string
	Reason string
}

func (e *ValidationError) Error() string {
	return e.Field + ": " + e.Reason
}

var files = map[string]string{"app.conf": "8080", "bad.conf": "abc"}

func loadPort(name string) (int, error) {
	text, ok := files[name]
	if !ok {
		return 0, fmt.Errorf("open %s: %w", name, ErrNotFound)
	}
	port, err := strconv.Atoi(text)
	if err != nil {
		ve := &ValidationError{Field: "port", Reason: "not a number"}
		return 0, fmt.Errorf("load %s: %w", name, ve)
	}
	return port, nil
}

func main() {
	for _, name := range []string{"app.conf", "new.conf", "bad.conf"} {
		port, err := loadPort(name)
		var ve *ValidationError
		switch {
		case err == nil:
			fmt.Println(name, "→ port", port)
		case errors.Is(err, ErrNotFound):
			fmt.Println(name, "→ missing, using port 80")
		case errors.As(err, &ve):
			fmt.Println(name, "→ please fix", ve.Field+":", err)
		}
	}
}
```

Output:

```text
app.conf → port 8080
new.conf → missing, using port 80
bad.conf → please fix port: load bad.conf: port: not a number
```

- `loadPort` returns a sentinel or a `*ValidationError`, each wrapped with the file name.
- Only `main` handles the errors, once, and picks a reaction for each kind.
- `errors.Is` finds the sentinel and `errors.As` finds the custom type, even though both are wrapped. A real program would add a `default` case for errors nobody planned for.

:::tip
Go also has `errors.Join(err1, err2)`, which combines several errors into one. `errors.Is` and `errors.As` look inside it too.
:::

## 🛠 Try it

1. Write `func safeSqrt(x float64) (float64, error)` that returns the error `negative number: -4` (use `fmt.Errorf` with `%v`) when `x < 0`, and `math.Sqrt(x)` otherwise. Print `safeSqrt(9)` and `safeSqrt(-4)`. Expected output: `3 <nil>` and `0 negative number: -4` on two lines.
2. Declare `var ErrEmpty = errors.New("empty list")`. Write `func first(items []string) (string, error)` that returns `fmt.Errorf("first: %w", ErrEmpty)` for an empty slice. Call it with an empty slice, then print the error and `errors.Is(err, ErrEmpty)`. Expected output: `first: empty list` and `true` on two lines.
3. Create `type AgeError struct{ Age int }` with a pointer-receiver `Error()` that returns `invalid age -3` (for `Age: -3`). Write `func register(age int) error` that wraps the `*AgeError` with `"register: %w"` when `age < 0`. Call `register(-3)`, print the error, then get the `*AgeError` back with `errors.As` and print `bad age: -3`. Expected output: `register: invalid age -3` and `bad age: -3` on two lines.

:::solution
```go
package main

import (
	"errors"
	"fmt"
	"math"
)

// 1.
func safeSqrt(x float64) (float64, error) {
	if x < 0 {
		return 0, fmt.Errorf("negative number: %v", x)
	}
	return math.Sqrt(x), nil
}

// 2.
var ErrEmpty = errors.New("empty list")

func first(items []string) (string, error) {
	if len(items) == 0 {
		return "", fmt.Errorf("first: %w", ErrEmpty)
	}
	return items[0], nil
}

// 3.
type AgeError struct{ Age int }

func (e *AgeError) Error() string {
	return fmt.Sprintf("invalid age %d", e.Age)
}

func register(age int) error {
	if age < 0 {
		return fmt.Errorf("register: %w", &AgeError{Age: age})
	}
	return nil
}

func main() {
	// 1.
	fmt.Println(safeSqrt(9))
	fmt.Println(safeSqrt(-4))

	// 2.
	_, err := first(nil)
	fmt.Println(err)
	fmt.Println(errors.Is(err, ErrEmpty))

	// 3.
	err = register(-3)
	fmt.Println(err)
	var ae *AgeError
	if errors.As(err, &ae) {
		fmt.Println("bad age:", ae.Age)
	}
}
```

Output:

```text
3 <nil>
0 negative number: -4
first: empty list
true
register: invalid age -3
bad age: -3
```
:::

## 🧾 Recap

- `error` is an interface with one method, `Error() string`; a function that can fail returns it as its last result, and `nil` means success.
- Create errors with `errors.New` or `fmt.Errorf`, with lowercase messages and no final period.
- Check with `if err != nil`, and either handle the error or return it, never both.
- A sentinel error like `ErrNotFound` is checked with `errors.Is`; a custom error type is found and read with `errors.As(err, &target)`.
- `fmt.Errorf` with `%w` wraps an error with context; `errors.Is` and `errors.As` look through the wrapping, `==` doesn't.

## ⚠️ Common mistakes

**Forgetting the error result.**

```go
package main

import "strconv"

func main() {
	n := strconv.Atoi("42")
	_ = n
}
```

You'll see an error like this:

```text
./main.go:6:7: assignment mismatch: 1 variable but strconv.Atoi returns 2 values
```

`strconv.Atoi` returns a number and an error. Receive both, `n, err := strconv.Atoi("42")`, and check `err`.

**Wrapping with `%v` instead of `%w`.**

```go
package main

import (
	"errors"
	"fmt"
)

var ErrNotFound = errors.New("not found")

func main() {
	err := fmt.Errorf("load user: %v", ErrNotFound)
	fmt.Println(errors.Is(err, ErrNotFound)) // false
}
```

There's no error, but `errors.Is` returns `false`. `%v` copies only the message text, so the original error is gone. Use `%w` when callers may need to check the error.

**Printing an error and also returning it.**

```go
package main

import (
	"errors"
	"fmt"
)

func save() error {
	err := errors.New("disk full")
	fmt.Println("error:", err)
	return err
}

func main() {
	if err := save(); err != nil {
		fmt.Println("error:", err)
	}
}
```

There's no error, but the output shows `error: disk full` twice. In a big program, one problem fills the log with copies. Handle the error once: here `save` should only return it, maybe with context like `fmt.Errorf("save: %w", err)`.

## ❓ Quiz

```quiz
- question: "What is `error` in Go?"
  options: ["A special keyword for exceptions", "An interface with one method, `Error() string`", "A struct from the `errors` package", "A string type"]
  answer: 1
  explanation: "`error` is a built-in interface. Any type with an `Error() string` method satisfies it."
- question: "A function returns `(int, error)` and something goes wrong. What should it return?"
  options: ["A zero value and a non-nil error", "`-1` and `nil`", "It should call `fmt.Println` and return `0, nil`", "Any number and `nil`"]
  answer: 0
  explanation: "By convention the error is the last result. On failure, return zero values for the rest and a non-nil error; callers check `err != nil` first."
- question: "What is the difference between `%w` and `%v` when you wrap an error with `fmt.Errorf`?"
  options: ["`%v` keeps the original error; `%w` copies only its text", "There is none; both keep the original error", "`%w` hides the original message; `%v` shows it", "`%w` keeps the original error in the chain; `%v` copies only its text"]
  answer: 3
  explanation: "Both produce the same message, but only `%w` keeps the original error, so `errors.Is` and `errors.As` can find it. With `%v` it is lost."
- question: "You need the `Field` value of a `*ValidationError` that may be wrapped. What do you write?"
  options: ["`errors.Is(err, ValidationError)`", "`var ve *ValidationError; errors.As(err, &ve)`", "`ve := err.Error()`", "`err == &ValidationError{}`"]
  answer: 1
  explanation: "`errors.As` searches the chain for an error of the type of `ve`, stores it in `ve`, and returns `true`. Then you can read `ve.Field`."
- question: "Which error message follows Go style?"
  options: ["`\"Could not open file.\"`", "`\"ERROR: open failed\"`", "`\"open config.json: not found\"`", "`\"Open failed!\"`"]
  answer: 2
  explanation: "Messages start lowercase, have no final punctuation, and often add context before a colon, so they read well when wrapped."
```
