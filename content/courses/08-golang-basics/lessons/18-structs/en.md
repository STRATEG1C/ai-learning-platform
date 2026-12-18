---
title: Structs
summary: "Group related values into one type with a struct: fields, literals, copies, pointers, anonymous structs, embedding and JSON tags."
---

## 🎯 Goal

A learner on a platform has a name, an email and a level. You could keep three separate variables, but they belong together. A **struct** groups related values into one type, so you can pass a whole learner around as a single value.

In this lesson you will learn:

- define a struct type and create values with struct literals
- read and change fields, directly and through a pointer
- predict when a struct is copied, and compare two structs
- reuse fields with embedding, and use anonymous structs for one-off data
- control the JSON names of fields with struct tags

## 📖 Explanation

### Defining a struct

```go
package main

import "fmt"

type Learner struct {
	Name  string
	Email string
	Level int
}

func main() {
	ana := Learner{Name: "Ana", Email: "ana@example.com", Level: 3}
	fmt.Println(ana.Name)  // Ana
	fmt.Println(ana.Level) // 3

	ana.Level = 4
	fmt.Println(ana)         // {Ana ana@example.com 4}
	fmt.Printf("%+v\n", ana) // {Name:Ana Email:ana@example.com Level:4}
}
```

`type Learner struct { ... }` defines a new type, the same way `type Celsius float64` did in [Basic types](basic-types). Each line inside is a **field**: a name and a type. Fields of the same type can share a line: `Name, Email string`.

`Learner{...}` is a **struct literal**: it creates a value of the type. You read a field with a dot, `ana.Name`, and change it with `=`, like any variable.

`%v` prints only the values; `%+v` also prints the field names, which is easier to read when you debug.

:::note
Field names follow the same rule as other names ([The parts of a program](parts-of-a-program)): `Name` with a capital letter is exported and visible to other packages, `name` is not. This matters for JSON later in this lesson.
:::

### Literals and the zero value

You can leave fields out of a literal. A missing field gets its zero value, and a struct with no fields set is the **zero value** of the type:

```go
package main

import "fmt"

type Learner struct {
	Name  string
	Email string
	Level int
}

func main() {
	bo := Learner{Name: "Bo"}
	fmt.Printf("%+v\n", bo) // {Name:Bo Email: Level:0}

	var empty Learner
	fmt.Printf("%+v\n", empty) // {Name: Email: Level:0}
}
```

You can also write a literal **without field names**, giving every value in order: `Learner{"Bo", "bo@example.com", 1}`. Then you must list all fields, in the exact order of the type. If someone adds a field or swaps two fields later, the code breaks, or worse, quietly puts a value in the wrong field. Use field names; they are clearer and survive changes.

```check
question: "What happens to a field you leave out of a struct literal with field names, like `Point{Y: 5}`?"
options: ["It doesn't compile: every field must be set", "It has no value until you assign one", "It gets the zero value of its type"]
answer: 2
explanation: "In a literal with field names you may leave fields out. Every missing field gets its zero value, like 0 for `int`."
```

### Copies, comparison and pointers

A struct is a value, like an `int` or an array. Assigning it or passing it to a function makes a **copy** of all its fields:

```go
package main

import "fmt"

type Learner struct {
	Name  string
	Level int
}

func levelUp(l *Learner) {
	l.Level++
}

func main() {
	a := Learner{Name: "Ana", Level: 1}
	b := a // b is a full copy
	b.Level = 5
	fmt.Println(a.Level, b.Level) // 1 5

	b.Level = 1
	fmt.Println(a == b) // true

	levelUp(&a)
	fmt.Println(a.Level) // 2
}
```

- `b := a` copies every field. Changing `b` doesn't touch `a`.
- `==` compares two structs field by field. It works when all fields can be compared, like strings and numbers. A struct with a slice or map field can't be compared with `==`.
- To let a function change the caller's struct, pass a pointer, as you did with other variables in [Pointers](pointers).

Inside `levelUp`, `l` is a `*Learner`, yet you write `l.Level`, not `(*l).Level`. Go follows the pointer for you when you use a dot. You'll often create the pointer right away: `p := &Learner{Name: "Bo"}`.

:::tip
Passing a pointer is also cheaper for big structs, because only the address is copied. For small structs like `Learner`, pass the value unless the function needs to change it.
:::

### Anonymous structs

Sometimes you need a struct only once. Then you can skip the `type` declaration and write the struct type right in the literal:

```go
package main

import "fmt"

func main() {
	tests := []struct {
		input string
		want  int
	}{
		{"go", 2},
		{"café", 5},
	}
	for _, t := range tests {
		fmt.Println(t.input, len(t.input) == t.want)
	}
}
```

Output:

```text
go true
café true
```

This is an **anonymous struct**: it has fields but no type name. The pattern above, a slice of small anonymous structs, is very common for tables of test cases or settings. Here, positional literals like `{"go", 2}` are fine, because the type is defined right above them. If you need the same shape in more than one place, give it a name with `type`.

### Embedding and field promotion

A struct can include another struct type **without a field name**. This is called **embedding**:

```go
package main

import "fmt"

type Contact struct {
	Name  string
	Email string
}

type Mentor struct {
	Contact
	Topic string
}

func main() {
	m := Mentor{
		Contact: Contact{Name: "Lee", Email: "lee@example.com"},
		Topic:   "Go",
	}
	fmt.Println(m.Name)         // Lee
	fmt.Println(m.Contact.Name) // Lee
	m.Email = "lee@go.dev"
	fmt.Printf("%+v\n", m) // {Contact:{Name:Lee Email:lee@go.dev} Topic:Go}
}
```

`Mentor` has a field called `Contact` (the name is the type's name) and a field `Topic`. The fields of `Contact` are **promoted**: you can write `m.Name` instead of `m.Contact.Name`. Both mean the same field.

In the literal, you still set the embedded struct as a whole: `Contact: Contact{...}`. Writing `Mentor{Name: "Lee"}` doesn't compile.

If `Mentor` had its own `Name` field, `m.Name` would mean that one, and you would reach the inner one with `m.Contact.Name`. The outer name wins.

:::note
Embedding is not inheritance like in Java or Python: a `Mentor` is not a `Contact`, and you can't pass a `Mentor` where a `Contact` is expected. It only saves typing by promoting fields. Embedding also promotes methods, which you'll meet in a later lesson.
:::

```check
question: "`type A struct { X int }` and `type B struct { A; Y int }`. Which line compiles?"
options: ["`b := B{X: 1, Y: 2}`", "`b := B{A: A{X: 1}, Y: 2}`", "`b := B{A.X: 1, Y: 2}`"]
answer: 1
explanation: "Promotion works for reading and assigning (`b.X = 1`), but in a literal you set the embedded struct as a whole, by its type name `A`."
```

### Struct tags and JSON

Programs often send structs to other programs as **JSON**, a text format used by almost every web API. The `encoding/json` package turns a struct into JSON with `json.Marshal`:

```go
package main

import (
	"encoding/json"
	"fmt"
)

type Learner struct {
	Name     string `json:"name"`
	Email    string `json:"email,omitempty"`
	Level    int    `json:"level"`
	password string
}

func main() {
	ana := Learner{Name: "Ana", Level: 3, password: "secret"}
	data, err := json.Marshal(ana)
	if err != nil {
		fmt.Println("error:", err)
		return
	}
	fmt.Println(string(data)) // {"name":"Ana","level":3}
}
```

The text in backticks after a field is a **struct tag**. Go itself ignores it; packages like `encoding/json` read it:

| Tag | Effect |
|---|---|
| `json:"name"` | use `name` as the key instead of `Name` |
| `json:"email,omitempty"` | leave the field out when it has its zero value (here `""`) |
| `json:"-"` | never put this field in the JSON |
| no tag | use the field name as it is: `"Name"` |

`json.Marshal` returns the JSON as a `[]byte` and an error, so you convert it with `string(data)` to print it. The unexported field `password` is not in the output: `encoding/json` lives in another package, so it can only see exported fields.

### Putting it together

This program keeps a small team of mentors, raises the level of one of them through a pointer, and prints the team as JSON:

```go
package main

import (
	"encoding/json"
	"fmt"
)

type Contact struct {
	Name  string `json:"name"`
	Email string `json:"email,omitempty"`
}

type Mentor struct {
	Contact
	Topic string `json:"topic"`
	Level int    `json:"level"`
}

func promote(m *Mentor) {
	m.Level++
	fmt.Println("promoted", m.Name, "to level", m.Level)
}

func main() {
	team := []Mentor{
		{Contact: Contact{Name: "Lee", Email: "lee@example.com"}, Topic: "Go", Level: 2},
		{Contact: Contact{Name: "Kim"}, Topic: "SQL", Level: 1},
	}

	promote(&team[1])

	for _, m := range team {
		data, err := json.Marshal(m)
		if err != nil {
			fmt.Println("error:", err)
			return
		}
		fmt.Println(string(data))
	}
}
```

Output:

```text
promoted Kim to level 2
{"name":"Lee","email":"lee@example.com","topic":"Go","level":2}
{"name":"Kim","topic":"SQL","level":2}
```

- `promote` gets a pointer to the second element of the slice, so the change stays in `team`.
- `m.Name` inside `promote` is a promoted field from `Contact`, read through a pointer without `*`.
- `encoding/json` also promotes the embedded fields: `name` and `email` appear at the top level of the JSON, not inside a `Contact` object.
- Kim has no email, so `omitempty` leaves the `email` key out.

## 🛠 Try it

1. Define `type Book struct` with the fields `Title string`, `Author string` and `Pages int`. Create a book with field names and print it with `%+v`. Expected output: `{Title:Go Basics Author:Ana Pages:120}`
2. Write `func addPages(b *Book, n int)` that adds `n` to the pages. Call it with `&book` and `30`, then print `book.Pages`. Expected output: `150`
3. Create an anonymous struct with the fields `city string` and `temp int`, set to `"Oslo"` and `-3`, and print both fields with `fmt.Println`. Expected output: `Oslo -3`
4. Add JSON tags to `Book` so the keys are `title`, `author` and `pages`, and print the book from exercise 2 as JSON. Expected output: `{"title":"Go Basics","author":"Ana","pages":150}`

:::solution
```go
package main

import (
	"encoding/json"
	"fmt"
)

// 1. (the tags are from exercise 4)
type Book struct {
	Title  string `json:"title"`
	Author string `json:"author"`
	Pages  int    `json:"pages"`
}

// 2.
func addPages(b *Book, n int) {
	b.Pages += n
}

func main() {
	// 1.
	book := Book{Title: "Go Basics", Author: "Ana", Pages: 120}
	fmt.Printf("%+v\n", book)

	// 2.
	addPages(&book, 30)
	fmt.Println(book.Pages)

	// 3.
	weather := struct {
		city string
		temp int
	}{city: "Oslo", temp: -3}
	fmt.Println(weather.city, weather.temp)

	// 4.
	data, err := json.Marshal(book)
	if err != nil {
		fmt.Println("error:", err)
		return
	}
	fmt.Println(string(data))
}
```

Output:

```text
{Title:Go Basics Author:Ana Pages:120}
150
Oslo -3
{"title":"Go Basics","author":"Ana","pages":150}
```
:::

## 🧾 Recap

- `type Learner struct { Name string; Level int }` defines a type with named fields; you read and change them with a dot: `l.Level = 2`.
- Write literals with field names, `Learner{Name: "Ana"}`; missing fields get their zero values.
- Structs are copied on assignment and when passed to a function; pass a pointer to change the caller's struct, and `p.Level` follows the pointer for you.
- `==` compares structs field by field, as long as all fields are comparable.
- An anonymous struct has no type name; an embedded struct promotes its fields, so `m.Name` means `m.Contact.Name`.
- Struct tags like `json:"name,omitempty"` tell `encoding/json` how to name fields; only exported fields go into the JSON.

## ⚠️ Common mistakes

**Changing a copy instead of the original.**

```go
package main

import "fmt"

type Learner struct {
	Name  string
	Level int
}

func levelUp(l Learner) {
	l.Level++
}

func main() {
	ana := Learner{Name: "Ana", Level: 1}
	levelUp(ana)
	fmt.Println(ana.Level) // 1
}
```

There's no error, but `ana.Level` is still `1`. `levelUp` changed its own copy. Take a pointer, `func levelUp(l *Learner)`, and call it with `levelUp(&ana)`.

**Using a positional literal that no longer fits the type.**

```go
package main

import "fmt"

type Learner struct {
	Name  string
	Email string
	Level int
}

func main() {
	ana := Learner{"Ana", 3}
	fmt.Println(ana)
}
```

You'll see an error like this:

```text
./main.go:12:24: cannot use 3 (untyped int constant) as string value in struct literal
./main.go:12:25: too few values in struct literal of type Learner
```

The literal was written before `Email` was added, so `3` now lands in `Email`, and `Level` has no value at all. Use field names, `Learner{Name: "Ana", Level: 3}`, and new fields won't break it.

**Expecting a lowercase field in the JSON.**

```go
package main

import (
	"encoding/json"
	"fmt"
)

type Learner struct {
	name  string
	level int
}

func main() {
	data, err := json.Marshal(Learner{name: "Ana", level: 3})
	if err != nil {
		fmt.Println("error:", err)
		return
	}
	fmt.Println(string(data)) // {}
}
```

There's no error, but the output is `{}`. `encoding/json` can't see unexported fields. Capitalize the fields and add tags for lowercase keys: ``Name string `json:"name"` ``.

## ❓ Quiz

```quiz
- question: "What does `b := a` do when `a` is a struct?"
  options: ["`b` refers to the same struct as `a`", "It copies all the fields into `b`", "It copies only the exported fields", "It doesn't compile without `&`"]
  answer: 1
  explanation: "Assigning a struct copies the whole value. Changing `b` later doesn't affect `a`."
- question: "`p := &Learner{Name: \"Ana\"}`. How do you read the name?"
  options: ["`p.Name`", "`p->Name`", "`*p.Name`", "`&p.Name`"]
  answer: 0
  explanation: "Go follows the pointer for you when you use a dot, so `p.Name` works. `(*p).Name` also works, but nobody writes it."
- question: "Why are literals with field names better than positional literals?"
  options: ["They run faster", "They can set unexported fields from other packages", "They keep working when fields are added or reordered", "Positional literals don't compile"]
  answer: 2
  explanation: "A positional literal must list every field in order, so it breaks or puts values in the wrong field when the type changes."
- question: "`type Mentor struct { Contact; Topic string }` and `Contact` has a field `Email`. Which expression reads the email of `m`?"
  options: ["Only `m.Contact.Email`", "Only `m.Email`", "`m.Contact().Email`", "Both `m.Email` and `m.Contact.Email`"]
  answer: 3
  explanation: "The fields of the embedded `Contact` are promoted, so `m.Email` and `m.Contact.Email` are the same field."
- question: "What does `omitempty` in the tag `json:\"email,omitempty\"` tell `json.Marshal`?"
  options: ["Write the field as `null` when it is empty", "Leave the field out when it has its zero value", "Return an error when the field is empty", "Use the name `email` only when it isn't empty"]
  answer: 1
  explanation: "`omitempty` skips a field that has its zero value, such as `\"\"` for a string, so the key doesn't appear in the JSON."
```
