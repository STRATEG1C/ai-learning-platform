---
title: Arrays
summary: "Store a fixed number of values of one type in an array: create it, read and change items by index, copy and compare arrays, and build a grid."
---

## 🎯 Goal

Sometimes you need a fixed number of values of the same kind: the 7 days of a week, the 3 scores of a test, the 9 cells of a game board. An **array** keeps them together in one variable, in order, and lets you reach each one by its position.

In this lesson you will learn:

- declare an array and read and change its items by index
- create an array with a literal, and let Go count its length
- go through an array with `range`, and avoid indexes that don't exist
- predict when an array is copied, and compare two arrays with `==`
- build a grid with an array of arrays

## 📖 Explanation

### Declaring an array

```go
package main

import "fmt"

func main() {
	var scores [3]int
	fmt.Println(scores) // [0 0 0]

	scores[0] = 80
	scores[2] = 95
	fmt.Println(scores)      // [80 0 95]
	fmt.Println(scores[2])   // 95
	fmt.Println(len(scores)) // 3
}
```

`[3]int` means "an array of 3 `int` values". The number in brackets is the **length**, and the type after it is the type of every item.

- A new array is filled with the **zero value** of its item type: `0` for numbers, `""` for strings, `false` for `bool`.
- Each item has an **index**, its position. Indexes start at `0`, so the items of `[3]int` are `scores[0]`, `scores[1]` and `scores[2]`.
- `scores[0] = 80` changes one item; `scores[2]` reads one.
- `len(scores)` gives the length, here `3`.

#### The length is part of the type

`[3]int` and `[4]int` are **different types**, like `int` and `string`. The length is fixed when you write the code and can never change: an array can't grow or shrink. You also can't use a variable as the length; it must be a constant, such as `3` or a `const` name.

```check
question: "What does a new array `var days [7]string` hold before you set any item?"
options: ["Nothing: reading an item panics", "Seven empty strings `\"\"`", "Seven `nil` values"]
answer: 1
explanation: "A new array is filled with the zero value of its item type. The zero value of `string` is `\"\"`."
```

### Array literals

To create an array with values, write them in braces after the type:

```go
package main

import "fmt"

func main() {
	primes := [4]int{2, 3, 5, 7}
	fmt.Println(primes) // [2 3 5 7]

	langs := [...]string{"Go", "Python", "Rust"}
	fmt.Println(len(langs))   // 3
	fmt.Printf("%T\n", langs) // [3]string

	short := [5]int{1, 2}
	fmt.Println(short) // [1 2 0 0 0]
}
```

- `[4]int{2, 3, 5, 7}` gives all four items.
- `[...]string{...}` lets Go **count** the items for you. The result is a normal array; its type is `[3]string`.
- If you give fewer values than the length, the rest keep their zero value.

You can't give **more** values than the length: `[2]int{1, 2, 3}` doesn't compile.

### Indexes and range

The index can be any integer expression, such as a variable. This makes a classic `for` loop over an array easy:

```go
package main

import "fmt"

func main() {
	temps := [5]float64{21.5, 23.0, 19.5, 24.5, 22.0}

	for i := 0; i < len(temps); i++ {
		temps[i] += 1
	}

	total := 0.0
	for i, t := range temps {
		fmt.Println("day", i+1, t)
		total += t
	}
	fmt.Printf("average: %.1f\n", total/float64(len(temps)))
}
```

Output:

```text
day 1 22.5
day 2 24
day 3 20.5
day 4 25.5
day 5 23
average: 23.1
```

`range` over an array works like `range` over a string ([Loops](loops)): it gives the index and a **copy** of the item. Use `_` when you only need one of them. To change the items, write to `temps[i]`, as the first loop does; changing `t` would only change the copy.

#### Indexes that don't exist

What if you use an index outside `0` to `len-1`? When the index is a **constant**, the compiler catches it:

```go
package main

import "fmt"

func main() {
	scores := [3]int{80, 72, 95}
	fmt.Println(scores[3])
}
```

You'll see an error like this:

```text
./main.go:7:21: invalid argument: index 3 out of bounds [0:3]
```

When the index is a **variable**, like `i := 3` and then `scores[i]`, the compiler can't know its value. The program compiles, and stops while it runs with a **panic**: `index out of range [3] with length 3`. You'll see one in ⚠️ Common mistakes.

Go checks every index, so a wrong one never reads random memory, as it can in C. Loop with `range`, or with `i < len(scores)`, and you stay inside the array.

### Arrays are values

An array variable holds **all its items**, not a reference to them. So assigning an array, or passing it to a function, **copies every item**:

```go
package main

import "fmt"

func addBonus(scores [3]int) {
	scores[0] += 10
}

func addBonusPtr(scores *[3]int) {
	scores[0] += 10
}

func main() {
	a := [3]int{80, 72, 95}
	b := a // b is a full copy
	b[0] = 0
	fmt.Println(a, b) // [80 72 95] [0 72 95]

	addBonus(a)
	fmt.Println(a) // [80 72 95]

	addBonusPtr(&a)
	fmt.Println(a) // [90 72 95]
}
```

- `b := a` copies the three numbers, so changing `b` leaves `a` alone.
- `addBonus` gets a copy too, like any parameter ([Functions](functions)). Its change is lost.
- `addBonusPtr` gets a **pointer** to `a`, as in [Pointers](pointers), so it changes the caller's array. With a pointer to an array, Go lets you write `scores[0]` instead of `(*scores)[0]`.

Copying is cheap for a small array, but a function that takes `[10000]int` copies 10,000 numbers on every call. That's one reason Go programs usually use **slices** instead, which you'll learn in [Slices](slices).

#### Comparing arrays

Because an array is a plain value, you can compare two arrays of the **same type** with `==` and `!=`. They are equal when all their items are equal:

```go
package main

import "fmt"

func main() {
	answer := [3]string{"A", "C", "B"}
	guess := [3]string{"A", "C", "B"}
	fmt.Println(answer == guess) // true

	guess[2] = "D"
	fmt.Println(answer == guess) // false
}
```

Comparing `[3]string` with `[4]string` doesn't compile: they are different types.

```check
question: "What happens when you assign an array to another variable, `b := a`?"
options: ["`b` refers to the same array as `a`", "All items are copied; `b` is a separate array", "It doesn't compile: arrays can't be assigned"]
answer: 1
explanation: "An array is a value, so assigning it copies every item. Changing `b` later doesn't change `a`."
```

### Multidimensional arrays

The items of an array can be arrays themselves. `[3][3]rune` is an array of 3 rows, and each row is an array of 3 runes. That's a natural fit for a tic-tac-toe board:

```go
package main

import "fmt"

func main() {
	var board [3][3]rune
	for row := range board {
		for col := range board[row] {
			board[row][col] = '.'
		}
	}

	board[1][1] = 'X'
	board[0][2] = 'O'

	for _, line := range board {
		fmt.Println(string(line[:]))
	}
}
```

Output:

```text
..O
.X.
...
```

- `board[1][1]` means "row 1, then column 1 inside that row".
- `range board` gives the row indexes, and `range board[row]` the column indexes of that row.
- `string(line[:])` turns a row of runes into text. `line[:]` makes a slice of the whole array, which `string` can convert; you'll see why in [Slices](slices).

Every row has the same length, and the whole board is one value: `saved := board` copies all 9 cells.

:::note
In everyday Go code you'll use slices much more often than arrays, because their length can change. Arrays are still useful when the size really is fixed, like a board, an RGB color `[3]uint8`, or the days of a week. And they are what slices are built on.
:::

### Putting it together

This program counts how many lessons a learner finished on each day of a week:

```go
package main

import "fmt"

const days = 7

func busiest(counts [days]int) (day, count int) {
	for i, c := range counts {
		if c > count {
			day, count = i, c
		}
	}
	return day, count
}

func main() {
	names := [days]string{"Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"}
	var done [days]int

	log := [...]int{0, 2, 2, 4, 5, 5, 5, 6}
	for _, d := range log {
		done[d]++
	}

	for i, n := range done {
		fmt.Printf("%s %d\n", names[i], n)
	}
	day, count := busiest(done)
	fmt.Println("busiest:", names[day], count)
}
```

Output:

```text
Mon 1
Tue 0
Wed 2
Thu 0
Fri 1
Sat 3
Sun 1
busiest: Sat 3
```

- The constant `days` gives the length, so both arrays and the function's parameter share one type, `[7]int`.
- `log` lists the day index of every finished lesson; `done[d]++` counts them, starting from the zero values.
- `busiest` receives a copy of `done`. That's fine here: it only reads the items.

## 🛠 Try it

1. Create `colors := [...]string{"red", "green", "blue"}` and print its length and its last item. Expected output: `3 blue`
2. Create `var squares [5]int` and fill it in a loop so that each item is its index squared. Print the array. Expected output: `[0 1 4 9 16]`
3. Write `func double(nums *[3]int)` that doubles every item of the caller's array. Call it on `[3]int{1, 2, 3}` and print the array. Expected output: `[2 4 6]`
4. Create a `[2][3]int` with the rows `{1, 2, 3}` and `{4, 5, 6}`, and print the sum of all its items. Expected output: `21`

:::solution
```go
package main

import "fmt"

func double(nums *[3]int) {
	for i := range nums {
		nums[i] *= 2
	}
}

func main() {
	// 1.
	colors := [...]string{"red", "green", "blue"}
	fmt.Println(len(colors), colors[len(colors)-1])

	// 2.
	var squares [5]int
	for i := range squares {
		squares[i] = i * i
	}
	fmt.Println(squares)

	// 3.
	nums := [3]int{1, 2, 3}
	double(&nums)
	fmt.Println(nums)

	// 4.
	grid := [2][3]int{{1, 2, 3}, {4, 5, 6}}
	sum := 0
	for _, row := range grid {
		for _, n := range row {
			sum += n
		}
	}
	fmt.Println(sum)
}
```

Output:

```text
3 blue
[0 1 4 9 16]
[2 4 6]
21
```

`range` works on a pointer to an array too, so `for i := range nums` in `double` gives the indexes 0 to 2.
:::

## 🧾 Recap

- `[3]int` is an array of 3 `int` values; it starts filled with zero values, and its length is part of its type.
- `[4]int{2, 3, 5, 7}` creates an array with values; `[...]` lets Go count them, and missing values stay zero.
- Indexes run from `0` to `len(a)-1`; a wrong constant index doesn't compile, and a wrong variable index panics.
- Arrays are values: assigning or passing one copies every item, so pass a pointer like `*[3]int` to change the caller's array.
- Two arrays of the same type can be compared with `==`, and `[3][3]rune` is an array of arrays, such as a game board.

## ⚠️ Common mistakes

**Mixing arrays of different lengths.**

```go
package main

import "fmt"

func total(nums [3]int) int {
	return nums[0] + nums[1] + nums[2]
}

func main() {
	scores := [4]int{80, 72, 95, 60}
	fmt.Println(total(scores))
}
```

You'll see an error like this:

```text
./main.go:11:20: cannot use scores (variable of type [4]int) as [3]int value in argument to total
```

`[4]int` and `[3]int` are different types, so a function for one can't take the other. Use arrays of the same length, or a slice ([Slices](slices)) when the length can vary.

**Going one step too far in a loop.**

```go
package main

import "fmt"

func main() {
	scores := [3]int{80, 72, 95}
	for i := 0; i <= len(scores); i++ {
		fmt.Println(scores[i])
	}
}
```

You'll see an error like this:

```text
panic: runtime error: index out of range [3] with length 3
```

The last index is `len(scores)-1`, so the condition must be `i < len(scores)`. Or use `for i := range scores`, which can't go too far.

**Expecting a function to change the caller's array.**

```go
package main

import "fmt"

func reset(board [3]int) {
	for i := range board {
		board[i] = 0
	}
}

func main() {
	board := [3]int{1, 2, 3}
	reset(board)
	fmt.Println(board) // [1 2 3]
}
```

There's no error, but `board` is still `[1 2 3]`. `reset` cleared its own copy. Take a pointer, `func reset(board *[3]int)`, and call `reset(&board)`.

## ❓ Quiz

```quiz
- question: "An array literal lists fewer values than its length, like `[4]int{7, 8}`. What happens to the other items?"
  options: ["It doesn't compile: all 4 values are needed", "They get the zero value of the item type", "The array's length becomes 2", "They repeat the last value given"]
  answer: 1
  explanation: "The values fill the array from index 0. Items you don't give keep their zero value, here `0`."
- question: "What is the type of `x := [...]string{\"a\", \"b\", \"c\"}`?"
  options: ["`[3]string`", "`[...]string`", "`[]string`"]
  answer: 0
  explanation: "`[...]` asks Go to count the values. The result is an ordinary array of 3 strings, `[3]string`."
- question: "`a := [3]int{1, 2, 3}`, `i := 5`, then `fmt.Println(a[i])`. What happens?"
  options: ["It prints `0`", "It doesn't compile", "It prints `3`, the last item", "The program compiles, then stops with a panic"]
  answer: 3
  explanation: "The compiler can't know the value of the variable `i`, so it compiles. When it runs, Go checks the index and panics: `index out of range [5] with length 3`."
- question: "You pass an array to a function, and the function changes one of its items. What happens to the caller's array?"
  options: ["It changes too: arrays are passed by reference", "It doesn't compile: array parameters are read-only", "It stays the same: the function got a copy of all items", "Only the changed item is shared with the caller"]
  answer: 2
  explanation: "An array is a value, so the function gets a full copy. To change the caller's array, pass a pointer such as `*[2]int`."
- question: "What does `var g [2][3]int` declare?"
  options: ["An array of 2 rows, each an array of 3 `int`s", "An array of 3 rows, each with 2 `int`s", "A grid that can grow to 2 by 3", "One array with indexes from 2 to 3"]
  answer: 0
  explanation: "`[2][3]int` is an array of 2 items, and each item is a `[3]int`. So `g[i]` is a row and `g[i][j]` is one `int`."
```
