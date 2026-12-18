---
title: Slices
summary: "Work with Go's everyday list type: slice it, grow it with append, copy it, and understand the backing array that it shares."
---

## 🎯 Goal

Arrays have a fixed length, but most real lists grow and shrink: the tasks in a to-do app, the lines of a file, the users who are online. In Go you keep such lists in a **slice**. It's the list type you'll use most often, so it's worth knowing how it works inside.

In this lesson you will learn:

- create slices and read, change and loop over their items
- take part of a slice or array, and see why both share memory
- grow a slice with `append` and create one with `make`
- copy items with `copy`, and limit sharing with a full slice expression
- pass a slice to a variadic function with `...`

## 📖 Explanation

### Creating a slice

A slice literal looks like an array literal without the length:

```go
package main

import "fmt"

func main() {
	tasks := []string{"read", "code", "test"}

	fmt.Println(tasks)      // [read code test]
	fmt.Println(len(tasks)) // 3
	fmt.Println(tasks[0])   // read

	tasks[2] = "review"
	for i, t := range tasks {
		fmt.Println(i, t)
	}
}
```

Output:

```text
[read code test]
3
read
0 read
1 code
2 review
```

The type `[]string` means "a slice of strings". The length isn't part of the type, so a `[]string` can hold 3 items now and 300 later. Indexing, `len` and `range` work the same way as with arrays in [Arrays](arrays).

### Slicing: a window on an array

A slice doesn't store its items itself. It's a small **view** of an array, called the **backing array**. Under the hood, a slice is three things:

| Part | Meaning |
|---|---|
| pointer | where in the backing array the slice starts |
| length | how many items the slice shows: `len(s)` |
| capacity | how many items there are from the start to the end of the backing array: `cap(s)` |

You make a new view with a **slice expression** `s[low:high]`. It takes the items from index `low` up to, but **not including**, `high`. This works on arrays and on slices:

```go
package main

import "fmt"

func main() {
	days := [5]string{"Mon", "Tue", "Wed", "Thu", "Fri"}
	mid := days[1:4]

	fmt.Println(mid)                // [Tue Wed Thu]
	fmt.Println(len(mid), cap(mid)) // 3 4

	mid[0] = "TUE"
	fmt.Println(days) // [Mon TUE Wed Thu Fri]
}
```

`mid` copies nothing. It points into `days`, so changing `mid[0]` changes `days[1]`:

| Index in `days` | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| Item | Mon | **TUE** | **Wed** | **Thu** | Fri |
| Index in `mid` | | 0 | 1 | 2 | (capacity) |

`mid` shows 3 items, so its length is 3. Its capacity is 4, because the backing array has 4 items from `Tue` to the end: `Fri` is hidden, but the slice could grow into it.

You can leave out either bound: `s[:2]` means `s[0:2]`, `s[2:]` means "from 2 to the end", and `s[:]` is the whole thing.

:::warning
Every slice taken from the same array shares that array. A function that receives a slice can change the caller's items, even though the slice itself is passed as a copy ([Functions](functions)): the copy still points to the same backing array.
:::

```check
question: "What does a slice expression like `b := a[2:]` create?"
options: ["A new slice with copies of the items", "A new view of the same backing array", "A pointer to the single item `a[2]`"]
answer: 1
explanation: "Slicing copies no items. `b` shares the backing array with `a`, so changing `b[0]` also changes `a[2]`."
```

### Growing with append

`append` adds items to the end and returns the **new** slice. You always store the result, usually in the same variable:

```go
package main

import "fmt"

func main() {
	var names []string
	names = append(names, "Ana")
	names = append(names, "Ben", "Cleo")
	fmt.Println(names, len(names)) // [Ana Ben Cleo] 3

	more := []string{"Dan", "Eve"}
	names = append(names, more...)
	fmt.Println(names) // [Ana Ben Cleo Dan Eve]
}
```

`append` is a variadic function, so it takes any number of items. To append a whole slice, put `...` after it: `more...` passes its items one by one.

Why must you store the result? If the backing array has room (length < capacity), `append` writes into it. If it's full, `append` **allocates a new, bigger array**, copies the items there and returns a slice of that new array:

```go
package main

import "fmt"

func main() {
	a := []int{1, 2, 3}
	fmt.Println(len(a), cap(a)) // 3 3

	b := append(a, 4) // no room: b gets a new array
	b[0] = 100

	fmt.Println(a) // [1 2 3]
	fmt.Println(b) // [100 2 3 4]
}
```

`a` was full, so `b` lives in a new backing array, and changing `b` no longer changes `a`. If `a` had spare capacity, `b` would share its array, and `b[0] = 100` would change `a` too. That's the tricky part of slices: after `append`, two slices may or may not share memory.

:::tip
Treat the old slice as out of date after `append`. Write `s = append(s, x)` and keep using `s`.
:::

### Creating slices with make and copying them

When you know the size in advance, create a slice with `make`:

```go
package main

import "fmt"

func main() {
	scores := make([]int, 3)
	fmt.Println(scores, len(scores), cap(scores)) // [0 0 0] 3 3

	buf := make([]int, 0, 10)
	buf = append(buf, 7)
	fmt.Println(buf, len(buf), cap(buf)) // [7] 1 10
}
```

`make([]int, 3)` creates a backing array of 3 zero values and a slice over all of it. The optional third argument sets the capacity: `make([]int, 0, 10)` is empty but has room for 10 items, so the next 10 calls to `append` don't need a new array.

To get an **independent** copy, use the built-in `copy(dst, src)`. It copies items from `src` into `dst` and returns how many it copied, which is the smaller of the two lengths:

```go
package main

import "fmt"

func main() {
	original := []string{"a", "b", "c"}

	backup := make([]string, len(original))
	n := copy(backup, original)
	backup[0] = "z"

	fmt.Println(n)        // 3
	fmt.Println(original) // [a b c]
	fmt.Println(backup)   // [z b c]
}
```

`copy` never grows `dst`. That's why `backup` is made with the same length as `original` first.

#### nil and empty slices

The zero value of a slice is `nil`: no backing array at all. A `nil` slice still works like an empty one: `len` is 0, `range` does nothing, and `append` works.

```go
package main

import "fmt"

func main() {
	var a []int  // nil slice
	b := []int{} // empty, but not nil

	fmt.Println(a == nil, len(a)) // true 0
	fmt.Println(b == nil, len(b)) // false 0
}
```

In everyday code you rarely need to tell them apart: check `len(s) == 0`, not `s == nil`. Slices can only be compared with `nil`; `a == b` doesn't compile.

```check
question: "In `make([]int, 2, 5)`, what do the second and third arguments set?"
options: ["The length, then the capacity", "The capacity, then the length", "The start index, then the end index"]
answer: 0
explanation: "The second argument of `make` is the length, the third is the capacity."
```

### Full slice expressions

Sharing can bite when you give someone part of a slice. They may `append` to it and overwrite your items:

```go
package main

import "fmt"

func main() {
	all := []int{1, 2, 3, 4}

	first := all[0:2]
	first = append(first, 99) // there's room, so it writes into all

	fmt.Println(all) // [1 2 99 4]
}
```

`first` has length 2 but capacity 4, so `append` writes `99` into `all[2]`.

A **full slice expression** `s[low:high:max]` also sets the capacity, to `max - low`:

```go
package main

import "fmt"

func main() {
	all := []int{1, 2, 3, 4}

	first := all[0:2:2] // length 2, capacity 2
	first = append(first, 99)

	fmt.Println(all)   // [1 2 3 4]
	fmt.Println(first) // [1 2 99]
}
```

Now `first` has no spare room, so `append` must create a new array, and `all` stays safe. Use this form when you hand out part of a slice that others may append to.

### Putting it together

This program keeps a learner's quiz scores, picks the passed ones and works with the latest results:

```go
package main

import "fmt"

func sum(nums ...int) int {
	total := 0
	for _, n := range nums {
		total += n
	}
	return total
}

func passed(scores []int) []int {
	var result []int
	for _, s := range scores {
		if s >= 50 {
			result = append(result, s)
		}
	}
	return result
}

func main() {
	scores := []int{72, 40, 95, 55, 30}
	scores = append(scores, 88)

	good := passed(scores)
	fmt.Println("passed:", good)
	fmt.Println("total:", sum(good...))

	last3 := scores[len(scores)-3:]
	fmt.Println("latest:", last3)

	saved := make([]int, len(scores))
	copy(saved, scores)
	scores[0] = 0
	fmt.Println("saved:", saved)
}
```

Output:

```text
passed: [72 95 55 88]
total: 310
latest: [55 30 88]
saved: [72 40 95 55 30 88]
```

- `passed` starts from a `nil` slice and builds a new one with `append`, so the caller's `scores` aren't touched.
- `sum` is variadic; `sum(good...)` passes the items of `good` as its arguments.
- `scores[len(scores)-3:]` takes the last three items without copying them.
- `saved` is a real copy made with `copy`, so changing `scores[0]` afterwards doesn't change it.

## 🛠 Try it

1. Create `colors := []string{"red", "green", "blue", "pink"}`. Print the middle two colors with a slice expression, then the length and capacity of that slice. Expected output: `[green blue]` and then `2 3` on the next line.
2. Start with `var evens []int` and use a loop with `append` to add the even numbers from 2 to 10. Print the slice. Expected output: `[2 4 6 8 10]`
3. Make a copy of `evens` with `make` and `copy`, set the copy's first item to `0`, and print both. Expected output: `[2 4 6 8 10]` and then `[0 4 6 8 10]` on the next line.
4. Take `first := evens[:2:2]`, append `100` to it, and print `first` and `evens`. Expected output: `[2 4 100]` and then `[2 4 6 8 10]` on the next line.

:::solution
```go
package main

import "fmt"

func main() {
	// 1.
	colors := []string{"red", "green", "blue", "pink"}
	middle := colors[1:3]
	fmt.Println(middle)
	fmt.Println(len(middle), cap(middle))

	// 2.
	var evens []int
	for i := 2; i <= 10; i += 2 {
		evens = append(evens, i)
	}
	fmt.Println(evens)

	// 3.
	clone := make([]int, len(evens))
	copy(clone, evens)
	clone[0] = 0
	fmt.Println(evens)
	fmt.Println(clone)

	// 4.
	first := evens[:2:2]
	first = append(first, 100)
	fmt.Println(first)
	fmt.Println(evens)
}
```

Output:

```text
[green blue]
2 3
[2 4 6 8 10]
[2 4 6 8 10]
[0 4 6 8 10]
[2 4 100]
[2 4 6 8 10]
```
:::

## 🧾 Recap

- A slice like `[]string{"a", "b"}` is a list whose length can change; indexing, `len` and `range` work like with arrays.
- A slice is a view of a backing array (pointer, length, capacity), and `s[low:high]` makes a new view that shares the same items.
- `s = append(s, x)` adds items; when the capacity is full, it moves them to a new array, and sharing stops.
- `make([]T, len, cap)` creates a slice of zero values, and `copy(dst, src)` makes an independent copy of the items.
- The zero value of a slice is `nil`, which works like an empty slice; check emptiness with `len(s) == 0`.
- `s[low:high:max]` limits the capacity, so an `append` can't overwrite the original; `f(s...)` passes a slice to a variadic function.

## ⚠️ Common mistakes

**Assigning to an index that doesn't exist yet.**

```go
package main

import "fmt"

func main() {
	var names []string
	names[0] = "Ana"
	fmt.Println(names)
}
```

You'll see an error like this:

```text
panic: runtime error: index out of range [0] with length 0
```

An index can only change items that already exist. Use `names = append(names, "Ana")` to add a new item.

**Using make with a length, then appending.**

```go
package main

import "fmt"

func main() {
	nums := make([]int, 3)
	for i := 1; i <= 3; i++ {
		nums = append(nums, i)
	}
	fmt.Println(nums) // [0 0 0 1 2 3]
}
```

There's no error, but the slice starts with three zeros. `make([]int, 3)` already has 3 items, and `append` adds after them. Use `make([]int, 0, 3)` when you plan to `append`, or assign with `nums[i-1] = i`.

**Ignoring the result of append.**

```go
package main

import "fmt"

func main() {
	nums := []int{1, 2}
	append(nums, 3)
	fmt.Println(nums)
}
```

You'll see an error like this:

```text
./main.go:7:2: append(nums, 3) (value of type []int) is not used
```

`append` returns the new slice and doesn't change `nums` itself. Write `nums = append(nums, 3)`.

## ❓ Quiz

```quiz
- question: "When does changing an item of one slice also change an item of another slice?"
  options: ["Never: each slice owns its items", "Only when both slices have the same length", "Only when both were made with `make`", "When both share the same backing array"]
  answer: 3
  explanation: "A slice is a view of a backing array. Slices made from the same array by slicing see the same items, until `append` moves one to a new array."
- question: "For `b := a[low:high]`, what is the capacity of `b`?"
  options: ["From `low` to the end of the backing array", "Always `high - low`", "The same as `cap(a)`", "From `high` to the end of the backing array"]
  answer: 0
  explanation: "The length is `high - low`, but the capacity counts every item from `low` to the end of the backing array, so `b` can grow into the hidden items."
- question: "How many items does `copy(dst, src)` copy?"
  options: ["`len(src)`, growing `dst` when needed", "The smaller of `len(dst)` and `len(src)`", "`cap(dst)`", "`len(dst) + len(src)`"]
  answer: 1
  explanation: "`copy` never grows `dst`. It copies as many items as fit in the shorter slice and returns that number."
- question: "Why should you write `s = append(s, x)` instead of only `append(s, x)`?"
  options: ["`append` changes `s` in place and returns nothing", "Without `=`, the program runs slower", "`append` returns the new slice, which may use a new backing array", "Assigning makes the new item the first one"]
  answer: 2
  explanation: "When the capacity is full, `append` creates a new array. Only the returned slice sees the new item, so you must keep it."
- question: "You give `part := all[0:2:2]` to other code that appends to it. What does the third index do?"
  options: ["Sets the capacity to 2, so `append` can't write into `all`", "Copies the first two items to a new array right away", "Sets the length to 2 and the capacity to 4", "Makes `part` read-only"]
  answer: 0
  explanation: "`all[0:2:2]` has capacity `2 - 0 = 2`. With no spare room, `append` must create a new array, so the items of `all` stay unchanged."
```
