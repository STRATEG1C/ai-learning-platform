---
title: Strings, bytes and runes
summary: "Work with text in Go: Unicode code points, the unicode and strings packages, read-only strings, byte-based slicing, and converting to bytes and runes."
---

## 🎯 Goal

Almost every program handles text: names, messages, search terms. In [Basic types](basic-types) you saw that a string is UTF-8 bytes and that a rune is one character. Now you learn to work with that text: check and change characters, cut and search strings, and do it safely with any language.

In this lesson you will learn:

- write any Unicode character with `\u` and `\U` escapes
- check and change single characters with the `unicode` package
- understand why strings can't be changed, and slice them by byte positions
- search and transform text with the `strings` package
- convert strings to `[]byte` and `[]rune`, for example to reverse text

## 📖 Explanation

### Code points and Unicode escapes

**Unicode** is a big table that gives every character in the world a number, its **code point**. `A` is 65, `é` is 233, and 🚀 is 128640. A rune holds one code point; UTF-8 is only the way those numbers are stored as bytes.

Code points are usually written in hexadecimal with `U+` in front, like `U+00E9` for `é`. The verb `%U` prints a rune this way. You can also write any character by its code point with an escape:

```go
package main

import "fmt"

func main() {
	fmt.Println("caf\u00e9")     // café
	fmt.Println("go \U0001F680") // go 🚀

	r := 'é'
	fmt.Printf("%c %d %U\n", r, r, r) // é 233 U+00E9
	fmt.Println(r == '\u00e9')        // true
}
```

- `\u` is followed by exactly **4** hex digits, for code points up to `U+FFFF`.
- `\U` is followed by exactly **8** hex digits, for everything above, like most emoji.

Escapes are useful for characters that are hard to type or hard to see, such as a non-breaking space (`\u00a0`). Both forms work in double-quoted strings and in single-quoted runes, but not in raw strings.

### The unicode package

The package `unicode` answers questions about one rune, for every language, not only English:

```go
package main

import (
	"fmt"
	"unicode"
)

func main() {
	fmt.Println(unicode.IsLetter('é')) // true
	fmt.Println(unicode.IsDigit('7'))  // true
	fmt.Println(unicode.IsUpper('Ж'))  // true
	fmt.Println(unicode.IsSpace('\t')) // true

	fmt.Printf("%c\n", unicode.ToUpper('é')) // É
	fmt.Printf("%c\n", unicode.ToLower('Q')) // q
}
```

| Function | Returns |
|---|---|
| `unicode.IsLetter(r)` | `true` for a letter in any alphabet |
| `unicode.IsDigit(r)` | `true` for a decimal digit |
| `unicode.IsUpper(r)`, `IsLower(r)` | `true` for an upper or lower case letter |
| `unicode.IsSpace(r)` | `true` for a space, tab, new line and similar |
| `unicode.ToUpper(r)`, `ToLower(r)` | the rune in the other case (a `rune`, so print it with `%c`) |

To check a whole string, combine these functions with `for _, r := range s`, which gives you one rune at a time. You'll do that in "Putting it together".

:::tip
Don't write checks like `r >= 'a' && r <= 'z'` to find letters. They miss `é`, `ß`, `Ж` and every other non-English letter. `unicode.IsLetter` handles them all.
:::

### Indexing and slicing work with bytes

You saw in [Basic types](basic-types) that `s[i]` gives a **byte**. **Slicing** `s[a:b]` gives a new string with the bytes from position `a` up to, but not including, `b`. Leave out `a` to start at 0, or `b` to go to the end.

The positions are **byte** positions, not character positions. Here is how `"héllo"` is stored:

| Position | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| Byte | `h` | `é` (part 1) | `é` (part 2) | `l` | `l` | `o` |

```go
package main

import "fmt"

func main() {
	word := "héllo"
	fmt.Println(word[3:])  // llo
	fmt.Println(word[1:3]) // é
	fmt.Printf("%q\n", word[:2])
}
```

Output:

```text
llo
é
"h\xc3"
```

`word[:2]` cuts `é` in half. The result isn't valid UTF-8 any more. The verb `%q` prints a string in quotes and shows such broken bytes as `\x` escapes; `Println` would print a strange symbol like `�` instead.

Slicing is safe when you know the positions are at character borders: positions from `strings.Index` (below), from `range`, or text you know is plain ASCII. To take "the first 3 characters" of any text, convert it to runes first (see the last section).

```check
question: "What do the positions in a string slice `s[i:j]` count?"
options: ["Characters", "Bytes", "Characters for ASCII, bytes for other text"]
answer: 1
explanation: "Slicing always uses byte positions. A character like `ñ` takes 2 bytes, so a slice can cut it in half."
```

### Strings can't be changed

A string is **immutable**: once it exists, its bytes can't be changed. A line like `name[0] = 'G'` doesn't compile; the compiler says `cannot assign to name[0]`.

Instead, **build a new string** and assign it to the variable. The variable can change; the old string stays the same:

```go
package main

import "fmt"

func main() {
	name := "gopher"
	name = "G" + name[1:]
	fmt.Println(name) // Gopher
}
```

Why make strings read-only? Because then copying a string is cheap and safe. Two variables, or a string and a slice of it, can share the same bytes, and nobody can change them behind your back.

:::note
Every `+` creates a new string. That's fine for a few joins. When you build a long text from many pieces in a loop, `strings.Builder` is faster; you'll meet it when you need it.
:::

### The strings package

The package `strings` has ready-made functions for the most common jobs. None of them changes the original string: those that "change" text return a **new** string.

```go
package main

import (
	"fmt"
	"strings"
)

func main() {
	title := strings.TrimSpace("   Learn Go: strings  ")
	fmt.Println(title) // Learn Go: strings

	fmt.Println(strings.Contains(title, "Go"))       // true
	fmt.Println(strings.HasPrefix(title, "Learn"))   // true
	fmt.Println(strings.HasSuffix(title, ".txt"))    // false
	fmt.Println(strings.Index(title, "Go"))          // 6
	fmt.Println(strings.Index(title, "Rust"))        // -1
	fmt.Println(strings.ToUpper(title))              // LEARN GO: STRINGS
	fmt.Println(strings.ReplaceAll(title, "s", "$")) // Learn Go: $tring$
	fmt.Println(strings.Repeat("=-", 5))             // =-=-=-=-=-
}
```

| Function | What it does |
|---|---|
| `TrimSpace(s)` | removes spaces, tabs and new lines at both ends |
| `Contains(s, sub)` | reports whether `sub` is anywhere in `s` |
| `HasPrefix(s, p)`, `HasSuffix(s, p)` | reports whether `s` starts or ends with `p` |
| `Index(s, sub)` | the **byte** position of the first `sub`, or `-1` if there is none |
| `ToUpper(s)`, `ToLower(s)` | a copy in upper or lower case, in any language |
| `ReplaceAll(s, old, new)` | a copy with every `old` replaced by `new` |
| `Repeat(s, n)` | `s` joined to itself `n` times |

`Index` returns a byte position, so you can use it directly for slicing: `title[strings.Index(title, "Go"):]` gives `"Go: strings"`. Check for `-1` first, because `title[-1:]` panics.

There are many more functions, such as `Count`, `Fields` and `Split`; see `go doc strings` or pkg.go.dev.

```check
question: "What does `strings.ToUpper(s)` do with `s`?"
options: ["It changes `s` in place", "It returns a new string and leaves `s` as it was", "It changes `s` and also returns it"]
answer: 1
explanation: "Strings are immutable, so `strings` functions return new strings. To keep the result, write `s = strings.ToUpper(s)`."
```

### Converting to bytes and runes

You can convert a string to a list of its bytes, `[]byte`, or to a list of its characters, `[]rune`. Such a list is called a **slice**; you'll learn slices in [Slices](slices). For now, you need only three things: `len` gives its length, `x[i]` reads or **changes** one element, and `string(x)` turns it back into a string.

```go
package main

import "fmt"

func main() {
	word := "héllo"

	b := []byte(word)
	fmt.Println(b, len(b)) // [104 195 169 108 108 111] 6

	r := []rune(word)
	fmt.Println(r, len(r)) // [104 233 108 108 111] 5

	r[1] = 'e'
	fmt.Println(string(r)) // hello
	fmt.Println(word)      // héllo
}
```

- `[]byte` gives the raw UTF-8 bytes. You'll use it later for files and network data, which work with bytes.
- `[]rune` gives one element per character, so `r[1]` is the whole `é`. Here, positions are character positions.
- Converting **copies** the data. Changing `r` doesn't change `word`.

With `[]rune`, character-based work becomes easy. For example, reversing text:

```go
package main

import "fmt"

func reverse(s string) string {
	r := []rune(s)
	for i, j := 0, len(r)-1; i < j; i, j = i+1, j-1 {
		r[i], r[j] = r[j], r[i]
	}
	return string(r)
}

func main() {
	fmt.Println(reverse("Gopher")) // rehpoG
	fmt.Println(reverse("añejo"))  // ojeña
}
```

The loop swaps the first and last runes, then moves both positions inward. Reversing the **bytes** instead would split `ñ` into broken pieces.

:::warning
Converting costs time and memory, because Go copies the text. Don't convert inside a loop that runs for every character; convert once, before the loop.
:::

### Putting it together

This program cleans up names that users typed into a form:

```go
package main

import (
	"fmt"
	"strings"
	"unicode"
)

func displayName(raw string) (string, bool) {
	name := strings.TrimSpace(raw)
	if name == "" {
		return "", false
	}
	for _, r := range name {
		if !unicode.IsLetter(r) && r != '-' {
			return "", false
		}
	}
	r := []rune(strings.ToLower(name))
	r[0] = unicode.ToUpper(r[0])
	return string(r), true
}

func show(raw string) {
	if name, ok := displayName(raw); ok {
		fmt.Printf("%q -> %s\n", raw, name)
	} else {
		fmt.Printf("%q -> invalid\n", raw)
	}
}

func main() {
	show("  élodie ")
	show("ANNA-MARIA")
	show("r2d2")
	show("   ")
}
```

Output:

```text
"  élodie " -> Élodie
"ANNA-MARIA" -> Anna-maria
"r2d2" -> invalid
"   " -> invalid
```

- `strings.TrimSpace` removes the extra spaces, and `range` with `unicode.IsLetter` accepts letters in any language, plus `-`.
- `strings.ToLower` returns a new string, which is converted to `[]rune` so that the first **character** can be changed, even when it takes two bytes like `é`.
- `string(r)` builds the final, new string. The original `raw` is never changed.

## 🛠 Try it

1. Print the string `"\u00a1Hola!"` and then the code point of `'ñ'` with `%U`. Expected output: `¡Hola!` and then `U+00F1` on the next line.
2. Count the digits in `"Room 42B, floor 3"` with `range` and `unicode.IsDigit`. Expected output: `3`
3. Start with `s := "  go is fun  "`. Trim the spaces, turn it to upper case, and print it. Then print whether the result contains `"FUN"`. Expected output: `GO IS FUN` and then `true` on the next line.
4. Write `func reverse(s string) string` using `[]rune` and print `reverse("añejo")`. Expected output: `ojeña`

:::solution
```go
package main

import (
	"fmt"
	"strings"
	"unicode"
)

func reverse(s string) string {
	r := []rune(s)
	for i, j := 0, len(r)-1; i < j; i, j = i+1, j-1 {
		r[i], r[j] = r[j], r[i]
	}
	return string(r)
}

func main() {
	// 1.
	fmt.Println("\u00a1Hola!")
	fmt.Printf("%U\n", 'ñ')

	// 2.
	digits := 0
	for _, r := range "Room 42B, floor 3" {
		if unicode.IsDigit(r) {
			digits++
		}
	}
	fmt.Println(digits)

	// 3.
	s := "  go is fun  "
	s = strings.ToUpper(strings.TrimSpace(s))
	fmt.Println(s)
	fmt.Println(strings.Contains(s, "FUN"))

	// 4.
	fmt.Println(reverse("añejo"))
}
```

Output:

```text
¡Hola!
U+00F1
3
GO IS FUN
true
ojeña
```
:::

## 🧾 Recap

- Every character has a Unicode code point; write it in code as `\u00e9` (4 hex digits) or `\U0001F680` (8 hex digits), and print it with `%U`.
- The `unicode` package checks and changes single runes in any language: `IsLetter`, `IsDigit`, `IsUpper`, `ToUpper`.
- `s[i]` gives a byte and `s[a:b]` slices by byte positions, so cutting inside a multi-byte character gives broken text.
- Strings are immutable: `s[0] = 'x'` doesn't compile; build a new string and assign it instead.
- `strings` functions like `TrimSpace`, `Contains`, `Index`, `ToUpper` and `ReplaceAll` return new strings and never change the original.
- `[]byte(s)` and `[]rune(s)` copy the text into a list you can change; `string(...)` turns it back into a string.

## ⚠️ Common mistakes

**Trying to change one character of a string.**

```go
package main

import "fmt"

func main() {
	city := "paris"
	city[0] = 'P'
	fmt.Println(city)
}
```

You'll see an error like this:

```text
./main.go:7:2: cannot assign to city[0] (neither addressable nor a map index expression)
```

Strings are read-only. Build a new string, `city = "P" + city[1:]`, or convert to `[]rune`, change the rune, and convert back.

**Expecting a `strings` function to change the variable.**

```go
package main

import (
	"fmt"
	"strings"
)

func main() {
	email := "  Ana@Example.com "
	strings.TrimSpace(email)
	strings.ToLower(email)
	fmt.Printf("%q\n", email) // "  Ana@Example.com "
}
```

There's no error, but `email` hasn't changed. The functions return new strings, and here the results are thrown away. Assign them: `email = strings.ToLower(strings.TrimSpace(email))`.

**Going through a string byte by byte.**

```go
package main

import "fmt"

func main() {
	word := "héllo"
	for i := 0; i < len(word); i++ {
		fmt.Printf("%c", word[i])
	}
	fmt.Println()
}
```

There's no error, but it prints `hÃ©llo`. Each byte of `é` is printed as if it were a character. Use `for _, r := range word` to get whole runes, or `[]rune(word)` when you need positions.

## ❓ Quiz

```quiz
- question: "What does indexing a string, `s[i]`, give you?"
  options: ["The character at position `i`, as a `rune`", "The byte at byte position `i`, as a `byte`", "A one-character string", "The `i`-th word of `s`"]
  answer: 1
  explanation: "Indexing a string works with bytes. For a character that takes several bytes, `s[i]` gives only one of them."
- question: "What happens with `s := \"go\"` followed by `s[0] = 'G'`?"
  options: ["`s` becomes `\"Go\"`", "The program panics when it runs", "Nothing: the line is ignored", "The program doesn't compile"]
  answer: 3
  explanation: "Strings are immutable, so assigning to one byte is a compile error. Build a new string instead: `s = \"G\" + s[1:]`."
- question: "How do you count the characters, not the bytes, of a string `s`?"
  options: ["`len([]rune(s))`", "`len(s)`", "`len([]byte(s))`", "`len(s) / 2`"]
  answer: 0
  explanation: "`[]rune(s)` has one element per character. `len(s)` and `len([]byte(s))` count bytes, and a character like `ñ` takes 2 bytes."
- question: "Which check is `true` for the rune `'Ж'`?"
  options: ["`r >= 'A' && r <= 'Z'`", "`unicode.IsDigit(r)`", "`unicode.IsLetter(r)`", "`unicode.IsLower(r)`"]
  answer: 2
  explanation: "`Ж` is an upper case Cyrillic letter. `unicode.IsLetter` knows every alphabet; the range `'A'` to `'Z'` covers only English letters."
- question: "What does `strings.Index(s, sub)` return?"
  options: ["The character position of `sub`, or `-1`", "The byte position of `sub`, or `-1` if it isn't there", "`true` if `s` contains `sub`", "The number of times `sub` appears"]
  answer: 1
  explanation: "`Index` returns a byte position, so you can use it for slicing. When `sub` isn't found, it returns `-1`."
```
