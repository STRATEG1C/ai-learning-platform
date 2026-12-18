---
title: Maps
summary: "Store values under keys with maps: create them, read with comma-ok, add, delete and clear entries, and loop over them in a stable order."
---

## 🎯 Goal

A slice finds a value by its position: item 0, item 1, item 2. Often you want to find a value by a **name** instead: a learner's score by their name, a price by a product code. That's what a **map** does.

In this lesson you will learn:

- create maps with a literal or with `make`
- read, add, change and delete entries
- tell a missing key from a zero value with comma-ok
- loop over a map, and print it in a stable order
- choose a key type the compiler accepts

## 📖 Explanation

### Creating a map

A **map** stores pairs: each **key** points to one **value**. Here the keys are names and the values are scores:

```go
package main

import "fmt"

func main() {
	scores := map[string]int{
		"Ana":  90,
		"Ben":  75,
		"Cleo": 82,
	}

	fmt.Println(scores["Ben"]) // 75
	fmt.Println(len(scores))   // 3
	fmt.Println(scores)        // map[Ana:90 Ben:75 Cleo:82]
}
```

- The type `map[string]int` means "keys are `string`, values are `int`". All keys have one type, and all values have one type.
- The **map literal** lists the entries as `key: value`, with a comma after each one, including the last.
- `scores["Ben"]` reads the value for the key `"Ben"`. `len` gives the number of entries.
- Each key appears at most once. A map is a lookup table, not a list.

### Adding, changing and deleting

You write to a map with the same `m[key]` syntax:

```go
package main

import "fmt"

func main() {
	stock := map[string]int{"apple": 5}

	stock["pear"] = 3   // new key: adds an entry
	stock["apple"] = 10 // existing key: replaces the value
	stock["apple"]++    // works like a variable
	fmt.Println(stock)  // map[apple:11 pear:3]

	delete(stock, "pear")
	delete(stock, "plum") // no such key: does nothing
	fmt.Println(stock)    // map[apple:11]

	clear(stock)
	fmt.Println(stock, len(stock)) // map[] 0
}
```

- Assigning to a key that doesn't exist **adds** it. Assigning to a key that exists **replaces** its value.
- `delete(m, key)` removes one entry. Deleting a missing key is fine: nothing happens.
- `clear(m)` removes all entries at once (it was added in Go 1.21). The map is empty but still usable.

### Missing keys and comma-ok

What happens if you read a key that isn't there? There's no error. You get the **zero value** of the value type: with `scores := map[string]int{"Ana": 90, "Dan": 0}`, both `scores["Zoe"]` and `scores["Dan"]` give `0`.

This is handy for counting (you'll see it below), but here it hides something: Zoe has no score, while Dan scored 0. To tell them apart, use the **comma-ok** form. It's the same `(value, ok)` habit you saw for functions in [Functions](functions):

```go
package main

import "fmt"

func main() {
	scores := map[string]int{"Ana": 90, "Dan": 0}

	for _, name := range []string{"Dan", "Zoe"} {
		if score, ok := scores[name]; ok {
			fmt.Println(name, "scored", score)
		} else {
			fmt.Println(name, "has no score")
		}
	}
}
```

Output:

```text
Dan scored 0
Zoe has no score
```

`score, ok := scores[name]` gives two values: the value (or the zero value), and a `bool` that is `true` only if the key exists. If you only need to know whether the key exists, write `_, ok := scores[name]`.

```check
question: "In `v, ok := m[k]`, what are `v` and `ok` when the key `k` is not in the map?"
options: ["The last value stored and `false`", "The zero value of the value type and `false`", "It panics: the key is missing"]
answer: 1
explanation: "Reading a missing key never panics: it gives the zero value of the value type, and `ok` is `false` because the key isn't in the map."
```

### make and the nil map

You can also create an empty map with `make`, as you did for slices in [Slices](slices):

```go
package main

import "fmt"

func main() {
	counts := make(map[string]int)
	counts["go"]++
	counts["go"]++
	counts["rust"]++
	fmt.Println(counts) // map[go:2 rust:1]
}
```

`counts["go"]++` works even the first time: the missing key reads as `0`, and `0 + 1` is stored. That's the usual way to count things in Go.

`make(map[string]int)` and `map[string]int{}` both give you an empty map that is ready to use. A map declared with `var` and no value is different: its zero value is `nil`.

```go
package main

import "fmt"

func main() {
	var prices map[string]float64
	fmt.Println(prices == nil)    // true
	fmt.Println(prices["coffee"]) // 0
	fmt.Println(len(prices))      // 0

	prices["coffee"] = 2.5
}
```

You'll see an error like this:

```text
panic: assignment to entry in nil map
```

A **nil map** behaves like an empty map when you read from it, but it has no storage, so writing to it panics. Create the map with `make` or a literal before you write.

### Looping over a map

`range` gives you each key and its value:

```go
package main

import "fmt"

func main() {
	ages := map[string]int{"Ana": 31, "Ben": 25, "Cleo": 28}
	for name, age := range ages {
		fmt.Println(name, age)
	}
}
```

Run it a few times. You'll see the same three lines, but **not always in the same order**. Go chooses a random order for each loop over a map, on purpose, so that no program relies on an order that isn't promised.

When the order matters, collect the keys in a slice, sort it with `slices.Sort` from the `slices` package, and loop over the sorted keys:

```go
package main

import (
	"fmt"
	"slices"
)

func main() {
	ages := map[string]int{"Ana": 31, "Ben": 25, "Cleo": 28}

	names := make([]string, 0, len(ages))
	for name := range ages {
		names = append(names, name)
	}
	slices.Sort(names)

	for _, name := range names {
		fmt.Println(name, ages[name])
	}
}
```

Output:

```text
Ana 31
Ben 25
Cleo 28
```

`for name := range ages` gives only the keys. Now the output is always the same.

:::note
`fmt.Println(m)` sorts the keys before printing, so printing a whole map gives stable output. Only your own `range` loops are in random order.
:::

:::warning
Don't add keys to a map while you range over it: the new keys may or may not show up in the loop. Deleting keys during the loop is safe.
:::

### Which types can be keys

Go must be able to compare keys with `==` to find them. So the key type must be **comparable**: strings, numbers, `bool`, pointers and arrays are fine. Slices, maps and functions can't be compared with `==`, so they can't be keys:

```go
package main

func main() {
	visits := map[[]string]int{}
	_ = visits
}
```

You'll see an error like this:

```text
./main.go:4:16: invalid map key type []string
```

An array works, because arrays can be compared ([Arrays](arrays)). For example, a board position as `[2]int`:

```go
package main

import "fmt"

func main() {
	board := map[[2]int]string{
		{0, 0}: "X",
		{1, 2}: "O",
	}
	fmt.Println(board[[2]int{1, 2}]) // O
}
```

Values have no such limit. A value can be any type, even a slice or another map: `map[string][]string` maps a name to a list of strings.

```check
question: "Which of these map types does NOT compile?"
options: ["`map[int]string`", "`map[[3]int]bool`", "`map[[]int]bool`", "`map[string][]int`"]
answer: 2
explanation: "A slice can't be compared with `==`, so `[]int` can't be a key. Arrays can be keys, and slices are fine as values."
```

### Maps are shared, not copied

In [Functions](functions) you saw that parameters are copies. A map is different: the map variable only **refers** to the data. Assigning it or passing it to a function copies the reference, so both names see the same entries:

```go
package main

import "fmt"

func addXP(xp map[string]int, name string, points int) {
	xp[name] += points
}

func main() {
	xp := map[string]int{"Ana": 100}
	addXP(xp, "Ana", 50)
	addXP(xp, "Ben", 20)
	fmt.Println(xp) // map[Ana:150 Ben:20]

	copyOfXP := xp
	copyOfXP["Ana"] = 0
	fmt.Println(xp["Ana"]) // 0
}
```

`addXP` changes the caller's map, with no pointer needed. And `copyOfXP` isn't a copy at all: it's a second name for the same map. To get a real copy, make a new map and copy the entries in a `range` loop.

### Putting it together

This program counts the words in a sentence and prints them in alphabetical order:

```go
package main

import (
	"fmt"
	"slices"
	"strings"
)

func main() {
	text := "go is fun and go is fast and go is simple"

	counts := make(map[string]int)
	for _, word := range strings.Fields(text) {
		counts[word]++
	}

	words := make([]string, 0, len(counts))
	for word := range counts {
		words = append(words, word)
	}
	slices.Sort(words)

	for _, word := range words {
		fmt.Printf("%-7s %d\n", word, counts[word])
	}

	if n, ok := counts["rust"]; ok {
		fmt.Println("rust:", n)
	} else {
		fmt.Println("rust: not found")
	}
}
```

Output:

```text
and     2
fast    1
fun     1
go      3
is      3
simple  1
rust: not found
```

- `strings.Fields` splits the text at spaces and returns a slice of words.
- `counts[word]++` adds new words with the zero value `0` and then increases them.
- The keys go into a slice and are sorted, so the output is the same on every run. `%-7s` pads each word to 7 characters, so the numbers line up.
- The comma-ok form tells "not in the text" apart from a real count.

## 🛠 Try it

1. Create a map `capitals` with `"France": "Paris"` and `"Japan": "Tokyo"`. Add `"Peru": "Lima"`, then print `len(capitals)`. Expected output: `3`
2. Delete `"Japan"` from `capitals`, then use comma-ok to check for `"Japan"` and print `Japan: missing` if it's gone. Expected output: `Japan: missing`
3. Count the letters of the word `"banana"` in a `map[rune]int`, ranging over the string. Print the count for `'a'` and for `'n'`. Expected output: `3 2`
4. Print the entries of `capitals` sorted by country, one per line as `country -> capital`. Expected output: `France -> Paris` and then `Peru -> Lima`

:::solution
```go
package main

import (
	"fmt"
	"slices"
)

func main() {
	// 1.
	capitals := map[string]string{
		"France": "Paris",
		"Japan":  "Tokyo",
	}
	capitals["Peru"] = "Lima"
	fmt.Println(len(capitals))

	// 2.
	delete(capitals, "Japan")
	if _, ok := capitals["Japan"]; !ok {
		fmt.Println("Japan: missing")
	}

	// 3.
	letters := make(map[rune]int)
	for _, r := range "banana" {
		letters[r]++
	}
	fmt.Println(letters['a'], letters['n'])

	// 4.
	countries := make([]string, 0, len(capitals))
	for country := range capitals {
		countries = append(countries, country)
	}
	slices.Sort(countries)
	for _, country := range countries {
		fmt.Println(country, "->", capitals[country])
	}
}
```

Output:

```text
3
Japan: missing
3 2
France -> Paris
Peru -> Lima
```
:::

## 🧾 Recap

- A map stores values under unique keys; `map[K]V` is its type, and `m[k]` reads or writes one entry.
- Reading a missing key gives the zero value; `v, ok := m[k]` tells you whether the key really exists.
- `delete(m, k)` removes one entry, `clear(m)` removes all of them, and `len(m)` counts them.
- Create a map with a literal or `make` before writing to it: a `nil` map can be read but writing to it panics.
- `range` over a map runs in random order; collect the keys and sort them when you need a stable order.
- Keys must be comparable (no slices, maps or functions), and a map is shared, not copied, when you assign or pass it.

## ⚠️ Common mistakes

**Writing to a map you never created.**

```go
package main

func main() {
	var tags map[string]int
	tags["go"] = 1
}
```

You'll see an error like this:

```text
panic: assignment to entry in nil map
```

`var tags map[string]int` gives a `nil` map. Create it first: `tags := make(map[string]int)` or `tags := map[string]int{}`.

**Treating the zero value as "missing".**

```go
package main

import "fmt"

func main() {
	stock := map[string]int{"apple": 0}
	if stock["apple"] == 0 {
		fmt.Println("apple: not sold here")
	}
}
```

There's no error, but it prints `apple: not sold here`, although apples are on the list (with 0 in stock). A zero value doesn't mean the key is missing. Use comma-ok: `if _, ok := stock["apple"]; !ok { ... }`.

**Using a slice as a key.**

```go
package main

import "fmt"

func main() {
	routes := map[[]string]int{}
	fmt.Println(routes)
}
```

You'll see an error like this:

```text
./main.go:6:16: invalid map key type []string
```

Slices can't be compared with `==`, so they can't be keys. Use an array if the length is fixed (`[2]string`), or join the parts into one string with `strings.Join(parts, "/")`.

## ❓ Quiz

```quiz
- question: "`m` is a `map[string]int` without the key `k`. What does `m[k]++` do?"
  options: ["It panics: the key is missing", "It adds `k` with the value 1", "It does nothing", "It doesn't compile"]
  answer: 1
  explanation: "A missing key reads as the zero value 0, and `++` stores 0 + 1. That's why `m[k]++` is the usual way to count things."
- question: "What happens when you run `var m map[string]int` and then `m[\"x\"] = 1`?"
  options: ["The program panics", "`m` gets one entry", "It doesn't compile", "Nothing: the write is ignored"]
  answer: 0
  explanation: "A map declared with `var` and no value is `nil`. You can read from a nil map, but writing to it panics."
- question: "What does `delete(m, \"zzz\")` do if `m` has no key `\"zzz\"`?"
  options: ["It panics", "It returns `false`", "It adds `\"zzz\"` with the zero value", "Nothing"]
  answer: 3
  explanation: "Deleting a key that isn't there is allowed and does nothing. `delete` returns no value."
- question: "A program ranges over a map with three keys and prints them. What can you say about the order?"
  options: ["Alphabetical", "The order of the map literal", "It may be different on every run", "The order in which the keys were added"]
  answer: 2
  explanation: "Map iteration order is not specified and Go makes it random. Sort the keys when you need a fixed order."
- question: "What does `b := a` do when `a` is a map?"
  options: ["It copies all the entries into `b`", "It gives `b` a new empty map", "`a` and `b` become names for the same map", "It doesn't compile: maps can't be assigned"]
  answer: 2
  explanation: "Assigning a map doesn't copy the entries: `a` and `b` share one map, so a change through `b` is visible through `a`. To copy, make a new map and copy the entries."
```
