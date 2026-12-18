---
title: Generics
summary: "Write one function or type that works with many types: type parameters, constraints, type inference, instantiation and generic types like Stack[T]."
---

## 🎯 Goal

Sometimes you write the same function twice, once for `int` and once for `float64`, and only the types differ. **Generics** let you write it once, with the type as a parameter, and Go still checks every type at compile time.

In this lesson you will learn:

- write a generic function with type parameters
- limit the allowed types with constraints like `any` and `cmp.Ordered`
- call a generic function with type inference or explicit types
- define a generic type like `Stack[T]` with methods
- decide when generics help and when they don't

## 📖 Explanation

### The problem: one function per type

```go
func SumInts(nums []int) int {
	total := 0
	for _, n := range nums {
		total += n
	}
	return total
}

func SumFloats(nums []float64) float64 {
	total := 0.0
	for _, n := range nums {
		total += n
	}
	return total
}
```

The two bodies are the same; only the types differ. Add `int64` and `float32`, and you have four copies to keep in sync.

You could take `[]any` ([More about interfaces](advanced-interfaces)), but then the compiler no longer knows the type. You need type switches inside, and you get `any` back, not an `int`. Generics solve this without losing the type.

### Type parameters

A **type parameter** is a placeholder for a type. You write type parameters in square brackets after the function name:

```go
package main

import (
	"fmt"
	"strings"
)

func Map[T, U any](s []T, f func(T) U) []U {
	result := make([]U, 0, len(s))
	for _, v := range s {
		result = append(result, f(v))
	}
	return result
}

func main() {
	lengths := Map([]string{"go", "rust", "c"}, func(s string) int {
		return len(s)
	})
	fmt.Println(lengths) // [2 4 1]

	upper := Map([]string{"go", "sql"}, strings.ToUpper)
	fmt.Println(upper) // [GO SQL]
}
```

`Map` has two type parameters, `T` and `U`. It takes a slice of `T`, calls `f` on each item, and returns a slice of `U`. The word `any` after them is the **constraint**: it says which types are allowed. `any` allows every type.

In the first call, `T` is `string` and `U` is `int`. In the second, both are `string`. One function, checked by the compiler for each use. Short capital letters like `T`, `U`, `K` and `V` are the usual names for type parameters.

### Constraints: `any`, `comparable` and `cmp.Ordered`

Inside a generic function, you may only do what **every** allowed type supports. With `any`, that is very little: you can store, copy and pass values, but you can't use `<`, `+` or `==`.

To compare values with `<` and `>`, use the constraint `cmp.Ordered` from the standard library. It allows integers, floats and strings:

```go
package main

import (
	"cmp"
	"fmt"
)

func Max[T cmp.Ordered](a, b T) T {
	if a > b {
		return a
	}
	return b
}

func main() {
	fmt.Println(Max(3, 7))          // 7
	fmt.Println(Max(2.5, 1.5))      // 2.5
	fmt.Println(Max("kiwi", "fig")) // kiwi
}
```

| Constraint | Allowed types | What you can do |
|---|---|---|
| `any` | every type | store, copy, pass |
| `comparable` | types you can use with `==` | also `==` and `!=` |
| `cmp.Ordered` | integers, floats, strings | also `<`, `>`, `<=`, `>=` |

And `SumInts` from the start? `+` needs a constraint that allows only numbers. You'll write that kind of constraint yourself in [More about generics](advanced-generics).

```check
question: "`func First[T any](s []T) T`. Which line inside `First` doesn't compile?"
options: ["`return s[0]`", "`if s[0] == s[1] { }`", "`x := s[0]`"]
answer: 1
explanation: "With `any`, `T` may be a type that can't be compared, like a slice. To use `==`, the constraint must be `comparable`."
```

### Type inference and instantiation

In the calls so far, Go worked out `T` from the arguments. This is **type inference**. You can also give the type yourself, in square brackets. With `Max` from the last example, inside `main`:

```go
fmt.Println(Max[float64](1, 2.5)) // 2.5
maxInt := Max[int]
fmt.Printf("%T\n", maxInt) // func(int, int) int
fmt.Println(maxInt(10, 3)) // 10
```

Giving the type, `Max[float64]`, is called **instantiation**: Go creates a normal function from the generic one, with `T` replaced by `float64`.

You need it when Go can't infer the type, for example when a type parameter is used only in the result, and when you want a function value ([Functions as values](function-values)): `maxInt := Max[int]` is a plain `func(int, int) int`, but `maxInt := Max` doesn't compile.

### Generic types

Types can have type parameters too. Here is a stack: a list where you add and remove items at the end:

```go
package main

import "fmt"

type Stack[T any] struct {
	items []T
}

func (s *Stack[T]) Push(v T) {
	s.items = append(s.items, v)
}

func (s *Stack[T]) Pop() (T, bool) {
	var zero T
	if len(s.items) == 0 {
		return zero, false
	}
	last := s.items[len(s.items)-1]
	s.items = s.items[:len(s.items)-1]
	return last, true
}

func main() {
	var words Stack[string]
	words.Push("hello")
	words.Push("world")
	w, ok := words.Pop()
	fmt.Println(w, ok) // world true
	nums := Stack[int]{}
	n, ok := nums.Pop()
	fmt.Println(n, ok) // 0 false
}
```

- `Stack[T any]` declares the type with a type parameter. `Stack[string]` and `Stack[int]` are two different types.
- In a method, the receiver repeats the parameter: `func (s *Stack[T]) Push(v T)`. Methods use the pointer receiver from [Methods](methods), because they change the stack.
- To use the type, you must give `T`: `var words Stack[string]`. A plain `Stack` doesn't compile.

`Pop` must return something when the stack is empty, but it doesn't know what `T` is. `var zero T` gives the **zero value** of whatever `T` is: `""` for strings, `0` for ints, `nil` for pointers. Together with `ok`, the caller can tell "empty" from a real value.

```check
question: "Why does the generic `Pop` return `ok` next to the item?"
options: ["Methods of generic types must return two values", "The zero value of `T` alone can't tell \"empty\" from a real item", "`ok` converts the item to `T`"]
answer: 1
explanation: "On an empty stack `Pop` returns the zero value of `T`, which could also be a real item, like `0` or `false`. `ok` tells the two cases apart."
```

### Generics in the standard library

You already used one generic package: `slices` ([Maps](maps) used `slices.Sort`). Most of its functions are generic. `slices.Contains(langs, "go")` reports whether a slice has a value, and `slices.Index(langs, "go")` returns its position or `-1`. They work for `[]string`, `[]int` and slices of your own types. Before you write a generic helper, look in `slices` and `maps` first.

:::warning
Don't make everything generic. If a function works with only one type, write it for that type. If the types share behaviour through methods, an interface ([Interfaces](interfaces)) is often simpler. Use generics when the code is the same for many types and only the type changes, like containers and slice helpers.
:::

### Putting it together

This program uses one `Stack` type for two jobs: an undo history of edits, and the pages a reader visited:

```go
package main

import (
	"fmt"
	"slices"
)

type Stack[T any] struct {
	items []T
}

func (s *Stack[T]) Push(v T) {
	s.items = append(s.items, v)
}

func (s *Stack[T]) Pop() (T, bool) {
	var zero T
	if len(s.items) == 0 {
		return zero, false
	}
	last := s.items[len(s.items)-1]
	s.items = s.items[:len(s.items)-1]
	return last, true
}

func main() {
	var history Stack[string]
	history.Push("add title")
	history.Push("fix typo")
	for {
		edit, ok := history.Pop()
		if !ok {
			break
		}
		fmt.Println("undo:", edit)
	}

	var pages Stack[int]
	pages.Push(3)
	pages.Push(7)
	fmt.Println("visited 7:", slices.Contains(pages.items, 7))
	page, _ := pages.Pop()
	fmt.Println("back from page", page)
}
```

Output:

```text
undo: fix typo
undo: add title
visited 7: true
back from page 7
```

- `history` is a `Stack[string]`; the loop pops until `Pop` returns `ok == false` on the empty stack.
- `pages` is a `Stack[int]`, made from the same code without a single new line.
- `slices.Contains` is generic too, so it works on the `[]int` inside the stack.

## 🛠 Try it

1. Write `func Min[T cmp.Ordered](a, b T) T` and print `Min(3, 8)` and `Min[float64](2, 0.5)`. Expected output: `3` and `0.5`, on two lines.
2. Write `func Filter[T any](s []T, keep func(T) bool) []T` that returns only the items for which `keep` returns `true`. Keep the even numbers of `[]int{1, 2, 3, 4, 5, 6}`. Expected output: `[2 4 6]`
3. Define `type Pair[K comparable, V any] struct { Key K; Value V }`, create `Pair[string, int]{"go", 2009}`, and print it with `%+v`. Expected output: `{Key:go Value:2009}`

:::solution
```go
package main

import (
	"cmp"
	"fmt"
)

// 1.
func Min[T cmp.Ordered](a, b T) T {
	if a < b {
		return a
	}
	return b
}

// 2.
func Filter[T any](s []T, keep func(T) bool) []T {
	var result []T
	for _, v := range s {
		if keep(v) {
			result = append(result, v)
		}
	}
	return result
}

// 3.
type Pair[K comparable, V any] struct {
	Key   K
	Value V
}

func main() {
	// 1.
	fmt.Println(Min(3, 8))
	fmt.Println(Min[float64](2, 0.5))

	// 2.
	even := Filter([]int{1, 2, 3, 4, 5, 6}, func(n int) bool {
		return n%2 == 0
	})
	fmt.Println(even)

	// 3.
	p := Pair[string, int]{"go", 2009}
	fmt.Printf("%+v\n", p)
}
```

Output:

```text
3
0.5
[2 4 6]
{Key:go Value:2009}
```
:::

## 🧾 Recap

- A type parameter is a placeholder for a type, written in square brackets: `func Map[T, U any](...)`.
- A constraint says which types are allowed: `any` allows all, `comparable` adds `==`, and `cmp.Ordered` adds `<` and `>`.
- Go usually infers the type from the arguments; `Max[float64](1, 2.5)` gives it explicitly, and `Max[int]` makes a normal function value.
- A generic type like `Stack[T any]` repeats the parameter in its methods, `func (s *Stack[T]) Push(v T)`, and needs a type when used: `Stack[string]`; `var zero T` gives the zero value of any type parameter.
- The `slices` package is generic; use generics for code that is the same for many types, not everywhere.

## ⚠️ Common mistakes

**Using `<` or `>` with the `any` constraint.**

```go
package main

import "fmt"

func Max[T any](a, b T) T {
	if a > b {
		return a
	}
	return b
}

func main() {
	fmt.Println(Max(3, 7))
}
```

You'll see an error like this:

```text
./main.go:6:5: invalid operation: a > b (type parameter T cannot use operator >)
```

`any` allows types like slices and structs, which have no `>`. Use `cmp.Ordered` as the constraint.

**Mixing two types for one type parameter.**

```go
package main

import (
	"cmp"
	"fmt"
)

func Max[T cmp.Ordered](a, b T) T {
	if a > b {
		return a
	}
	return b
}

func main() {
	count := 3
	price := 2.5
	fmt.Println(Max(count, price))
}
```

You'll see an error like this:

```text
./main.go:18:25: in call to Max, type float64 of price does not match inferred type int for T
```

`a` and `b` are both `T`, so they must have the same type. Convert one of them first: `Max(float64(count), price)`.

**Forgetting `[T]` in the receiver of a method.**

```go
package main

type Stack[T any] struct {
	items []T
}

func (s *Stack) Push(v T) {
	s.items = append(s.items, v)
}

func main() {
	var s Stack[int]
	s.Push(1)
}
```

You'll see an error like this:

```text
./main.go:7:10: cannot use generic type Stack[T any] without instantiation
./main.go:7:24: undefined: T
```

The receiver must name the type parameter too: `func (s *Stack[T]) Push(v T)`.

## ❓ Quiz

```quiz
- question: "What does a constraint like `cmp.Ordered` in `func Max[T cmp.Ordered](a, b T) T` do?"
  options: ["It converts the arguments to one type", "It lists which types `T` may be, and so which operators you can use", "It makes the function run faster", "It sorts the arguments"]
  answer: 1
  explanation: "A constraint limits the allowed types. Because every `cmp.Ordered` type supports `<` and `>`, the function body may use them."
- question: "You call a generic function without square brackets, like `Max(3, 7)`. How does Go choose `T`?"
  options: ["It infers `T` from the types of the arguments", "It uses `any` for `T`", "It picks `T` at run time from the values", "It doesn't: the call doesn't compile"]
  answer: 0
  explanation: "This is type inference: the compiler works out `T` from the argument types. You give it yourself, like `Max[float64]`, only when Go can't infer it or you want a function value."
- question: "Which line creates a normal function value from `func Max[T cmp.Ordered](a, b T) T`?"
  options: ["`f := Max`", "`f := Max(int)`", "`f := Max[T]`", "`f := Max[int]`"]
  answer: 3
  explanation: "`Max[int]` instantiates the generic function, giving a `func(int, int) int`. `Max` alone can't be used without instantiation."
- question: "Why does `Pop` on a generic `Stack[T]` use `var zero T`?"
  options: ["To clear the stack", "To make the stack comparable", "To return the zero value of `T` when the stack is empty", "To convert the item to `T`"]
  answer: 2
  explanation: "`Pop` doesn't know what `T` is, so it can't write `0` or `\"\"`. `var zero T` gives the right zero value for any type."
- question: "When is a generic function a good choice?"
  options: ["For every function, to make it reusable", "When the code is the same for many types and only the type changes", "When the function works with only one type", "Instead of every interface"]
  answer: 1
  explanation: "Generics remove copies of the same code for different types, like slice helpers and containers. For one type, a plain function is simpler."
```
