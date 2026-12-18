---
title: More about generics
summary: "Write your own constraints with unions and ~, use comparable for sets and counters, put methods in constraints, and define generic interfaces."
---

## 🎯 Goal

In [Generics](generics) you used ready-made constraints: `any`, `comparable` and `cmp.Ordered`. Sometimes none of them fits. You want "any kind of number", or "any type with a `String` method". In this lesson you write your own constraints, and you finally see what `cmp.Ordered` is made of.

In this lesson you will learn:

- write a constraint as a set of types with a union like `int | float64`
- accept your own defined types with `~`
- use `comparable` for generic counters and sets
- combine allowed types and methods in one constraint
- define a generic interface and implement it with a generic type

## 📖 Explanation

As before, every example is a complete program: put it in `main.go` and run `go run .`.

### Constraints are sets of types

Here is a `Sum` that works for `int` and for `float64`, written once:

```go
package main

import "fmt"

type Number interface {
	int | float64
}

func Sum[T Number](nums []T) T {
	var total T
	for _, n := range nums {
		total += n
	}
	return total
}

func main() {
	fmt.Println(Sum([]int{1, 2, 3}))      // 6
	fmt.Println(Sum([]float64{1.5, 2.5})) // 4
}
```

`Number` is an interface, but it doesn't list methods like the interfaces in [Interfaces](interfaces). It lists **types**. `int | float64` is a **union**: "`int` or `float64`".

Think of every constraint as a **type set**: the set of types that `T` may be. The type set of `any` is every type. The type set of `Number` is exactly two types.

Why does `total += n` compile here, when it doesn't compile with `T any`? Go checks the whole type set: every type in it supports `+`, so `+` is allowed for `T`. With `any`, some types (like `bool`) have no `+`, so Go rejects it.

:::tip
For a one-off constraint you can skip the name and write the union in the brackets: `func Sum[T int | float64](nums []T) T`. Give it a name when you use it in more than one place.
:::

An interface with a union is a **constraint only**: it describes the allowed types for `T`, and it can't be the type of a variable. `var n Number` doesn't compile (you'll see the error in Common mistakes). Interfaces with only methods, like `fmt.Stringer`, work in both places.

### The tilde `~` and underlying types

In [Basic types](basic-types) you made a defined type: `type Celsius float64`. Its **underlying type** is `float64`. Let's try a generic function with it:

```go
package main

import "fmt"

type Celsius float64

func Double[T int | float64](x T) T {
	return x * 2
}

func main() {
	fmt.Println(Double(Celsius(20.5)))
}
```

You'll see an error like this:

```text
./main.go:12:20: Celsius does not satisfy int | float64 (possibly missing ~ for float64 in int | float64)
```

`Celsius` is a different type from `float64`, and the union lists only `float64`. The compiler even tells you the fix. Put a `~` (tilde) in front of each type:

```go
func Double[T ~int | ~float64](x T) T {
```

`~float64` means "`float64` **and every type whose underlying type is `float64`**". Now `Celsius` is in the type set, and the program prints `41`. `Double` returns a `Celsius`, not a `float64`, so the result keeps your type.

Most constraints you write should use `~`, so that people with their own types, like `Celsius` or `UserID`, can use your function.

Now you can also read how `cmp.Ordered` from [Generics](generics) is defined in the standard library:

```go
type Ordered interface {
	~int | ~int8 | ~int16 | ~int32 | ~int64 |
		~uint | ~uint8 | ~uint16 | ~uint32 | ~uint64 | ~uintptr |
		~float32 | ~float64 |
		~string
}
```

No magic: it's one big union of `~` types, all the types that support `<` and `>`. A long union can go over several lines; each line ends with `|`. Because of the `~`, `Max` from [Generics](generics) also works with `Celsius` values.

```check
question: "`type ID int` and `type Name string`. Which of them satisfy `interface{ ~int | string }`?"
options: ["Both", "Only `ID`", "Only `Name`", "Neither"]
answer: 1
explanation: "`~int` allows every type with the underlying type `int`, so `ID` is in. `string` has no `~`, so it allows only `string` itself, not `Name`."
```

### `comparable`: equality and map keys

[Generics](generics) described `comparable` in one line: types you can use with `==`. Those are numbers, strings, bools, pointers, and arrays and structs whose fields are all comparable. Slices, maps and functions are not comparable.

`comparable` matters most for maps, because a map key must be comparable ([Maps](maps)). This `Count` works for any key type:

```go
package main

import "fmt"

type Point struct {
	X, Y int
}

func Count[T comparable](items []T) map[T]int {
	counts := make(map[T]int)
	for _, item := range items {
		counts[item]++
	}
	return counts
}

func main() {
	words := Count([]string{"go", "web", "go"})
	fmt.Println(words["go"], words["web"]) // 2 1

	clicks := Count([]Point{{1, 2}, {3, 4}, {1, 2}})
	fmt.Println(clicks[Point{1, 2}]) // 2
}
```

`Point` works because both its fields are `int`. `map[T]int` compiles only because `T` is `comparable`: with `T any`, you get `invalid map key type T (missing comparable constraint)`.

```check
question: "Which type can NOT be used as `T` in `Count[T comparable]`?"
options: ["`[3]int`", "`*Point`", "`map[string]int`", "`struct{ Name string }`"]
answer: 2
explanation: "Maps can't be compared with `==`, so they are not `comparable`. Arrays, pointers and structs with comparable fields are."
```

### Constraints with methods

A constraint can also list methods, like the interfaces from [Interfaces](interfaces). `fmt.Stringer` works as a constraint as it is. You can also mix types and methods in one constraint:

```go
package main

import "fmt"

type Level int

func (l Level) String() string {
	return fmt.Sprintf("level %d", int(l))
}

type Ranked interface {
	~int
	String() string
}

func Best[T Ranked](a, b T) string {
	if a > b {
		return a.String()
	}
	return b.String()
}

func main() {
	fmt.Println(Best(Level(2), Level(5))) // level 5
}
```

`Ranked` allows a type only if **both** lines are true: its underlying type is `int`, and it has a `String() string` method. So inside `Best` you can use `>` (from `~int`) and call `.String()` (from the method). A plain `int` doesn't satisfy `Ranked`, because it has no `String` method.

### Generic interfaces

An interface can have type parameters too. This one describes any container of `T` values:

```go
type Container[T any] interface {
	Add(v T)
	All() []T
}
```

Once you give it a type, you get a normal interface: `Container[string]` has the methods `Add(v string)` and `All() []string`. It has only methods, so you can use it as a variable type, unlike `Number`. A generic type can satisfy it for every `T` at once, as the next program shows.

### Putting it together

This program tracks which lessons a learner finished. A generic `Set` keeps each lesson only once and satisfies `Container`, and `Sum` adds up the time spent in a defined type `Minutes`:

```go
package main

import "fmt"

type Container[T any] interface {
	Add(v T)
	All() []T
}

type Set[T comparable] struct {
	seen  map[T]bool
	order []T
}

func NewSet[T comparable]() *Set[T] {
	return &Set[T]{seen: make(map[T]bool)}
}

func (s *Set[T]) Add(v T) {
	if !s.seen[v] {
		s.seen[v] = true
		s.order = append(s.order, v)
	}
}

func (s *Set[T]) All() []T {
	return s.order
}

func Sum[T ~int | ~float64](nums []T) T {
	var total T
	for _, n := range nums {
		total += n
	}
	return total
}

type Minutes int

func main() {
	var done Container[string] = NewSet[string]()
	for _, id := range []string{"8.20", "8.21", "8.20", "8.22"} {
		done.Add(id)
	}
	fmt.Println("done:", done.All())

	duration := map[string]Minutes{"8.20": 35, "8.21": 40, "8.22": 35}
	var times []Minutes
	for _, id := range done.All() {
		times = append(times, duration[id])
	}
	total := Sum(times)
	fmt.Printf("time: %d min (%T)\n", total, total)
}
```

Output:

```text
done: [8.20 8.21 8.22]
time: 110 min (main.Minutes)
```

- `Set[T comparable]` needs `comparable` because it uses `T` as a map key. The `order` slice keeps the first-seen order, since map order is random.
- `*Set[string]` has `Add` and `All`, so it satisfies `Container[string]`; the second `"8.20"` is ignored.
- `Sum` writes its union right in the brackets. It accepts `[]Minutes` thanks to `~int`, and returns a `Minutes`, as `%T` shows.

## 🛠 Try it

1. Write `type Integer interface { ~int | ~int64 }` and `func Double[T Integer](x T) T`. Define `type Points int`, then print `Double(21)` and `Double(Points(5))` with one `fmt.Println`. Expected output: `42 10`
2. Write `func Unique[T comparable](items []T) []T` that returns the items without repeats, in their first order. Print `Unique([]string{"go", "web", "go", "sql", "web"})`. Expected output: `[go web sql]`
3. Give `type Level int` a method `String()` that returns `"level N"`. Write `func PrintAll[T fmt.Stringer](items []T)` that prints each item's `String()` on its own line, and call it with `[]Level{1, 2}`. Expected output: two lines, `level 1` and `level 2`

:::solution
```go
package main

import "fmt"

// 1.
type Integer interface {
	~int | ~int64
}

type Points int

func Double[T Integer](x T) T {
	return x * 2
}

// 2.
func Unique[T comparable](items []T) []T {
	seen := make(map[T]bool)
	var result []T
	for _, item := range items {
		if !seen[item] {
			seen[item] = true
			result = append(result, item)
		}
	}
	return result
}

// 3.
type Level int

func (l Level) String() string {
	return fmt.Sprintf("level %d", int(l))
}

func PrintAll[T fmt.Stringer](items []T) {
	for _, item := range items {
		fmt.Println(item.String())
	}
}

func main() {
	fmt.Println(Double(21), Double(Points(5)))
	fmt.Println(Unique([]string{"go", "web", "go", "sql", "web"}))
	PrintAll([]Level{1, 2})
}
```

Output:

```text
42 10
[go web sql]
level 1
level 2
```
:::

## 🧾 Recap

- A constraint is a type set; a union like `int | float64` lists the allowed types, and you can use an operator when every type in the set supports it.
- `~float64` also allows defined types like `Celsius` whose underlying type is `float64`; `cmp.Ordered` is a union of such `~` types.
- An interface with a union or `~` works only as a constraint, never as a variable type.
- `comparable` allows types that support `==`, which you need for map keys; slices, maps and functions are not comparable.
- A constraint can mix types and methods: `interface{ ~int; String() string }` needs both.
- A generic interface like `Container[T]` becomes a normal interface once you give it a type, such as `Container[string]`.

## ⚠️ Common mistakes

**Using a constraint as a variable type.**

```go
package main

import "fmt"

type Number interface {
	~int | ~float64
}

func main() {
	var n Number = 5
	fmt.Println(n)
}
```

You'll see an error like this:

```text
./main.go:10:8: cannot use type Number outside a type constraint: interface contains type constraints
```

`Number` can only go in square brackets. To hold "an `int` or a `float64`" in one variable, use `any` and a type switch ([More about interfaces](advanced-interfaces)), or make the function generic with `[T Number]`.

**Passing a type that isn't in the type set.**

```go
package main

import "fmt"

func Double[T ~int | ~float64](x T) T {
	return x * 2
}

func main() {
	fmt.Println(Double("go"))
}
```

You'll see an error like this:

```text
./main.go:10:20: string does not satisfy ~int | ~float64 (string missing in ~int | ~float64)
```

The union lists every allowed type, and `string` isn't one of them. Pass a number, or add `~string` to the union if that type really belongs there.

**Using an operator the constraint doesn't promise.**

```go
package main

import "fmt"

func Bigger[T comparable](a, b T) bool {
	return a > b
}

func main() {
	fmt.Println(Bigger(3, 7))
}
```

You'll see an error like this:

```text
./main.go:6:9: invalid operation: a > b (type parameter T cannot use operator >)
```

`comparable` gives you only `==` and `!=`. For `<` and `>`, use `cmp.Ordered`, or a union of types that all support them.

## ❓ Quiz

```quiz
- question: "What does `interface{ int | float64 }` mean when you use it as a constraint?"
  options: ["`T` must have both an `int` and a `float64` field", "`T` may be `int` or `float64`", "`T` may be any number type", "`T` must convert to `float64`"]
  answer: 1
  explanation: "`|` makes a union: the type set has exactly two types, `int` and `float64`. Other number types, and defined types like `Celsius`, are not in it."
- question: "`type Celsius float64`. Which constraint accepts `Celsius`?"
  options: ["`interface{ float64 }`", "`interface{ int | float64 }`", "`interface{ ~float64 }`", "`interface{ float64; Celsius() }`"]
  answer: 2
  explanation: "`~float64` allows every type whose underlying type is `float64`. Without `~`, only `float64` itself is allowed."
- question: "`type Number interface { ~int | ~float64 }`. What happens with `var n Number = 5`?"
  options: ["It doesn't compile: `Number` can only be used as a constraint", "`n` holds an `int`", "`n` holds a `float64`", "It compiles, but panics when run"]
  answer: 0
  explanation: "An interface that contains a union or `~` describes a set of types for a type parameter. It can't be the type of a variable."
- question: "`type Set[T comparable] struct{ seen map[T]bool }`. Which of these does NOT compile?"
  options: ["`Set[string]`", "`Set[[2]int]`", "`Set[*int]`", "`Set[[]int]`"]
  answer: 3
  explanation: "Slices can't be compared with `==`, so `[]int` is not `comparable`. Strings, arrays of ints and pointers are."
- question: "Which type satisfies `interface{ ~int; String() string }`?"
  options: ["`int`", "`type Level int` with a `String() string` method", "`type Name string` with a `String() string` method", "`fmt.Stringer`"]
  answer: 1
  explanation: "The type needs both an underlying type `int` and a `String` method. `int` has no method, and `Name` has the wrong underlying type."
```
