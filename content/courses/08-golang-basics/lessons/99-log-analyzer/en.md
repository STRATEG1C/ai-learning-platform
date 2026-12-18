---
title: "Boss: Build a log analyzer"
summary: "Build logstat, a command-line tool that reads log files concurrently, skips bad lines with clear warnings, and prints a report as text or JSON."
---

## 🎯 Goal

This is the final challenge of the course. You will build a real command-line tool: `logstat` reads the log files of a web server, all at the same time, and prints a short report about them.

In this level you will:

- split a program into packages with clear jobs ([The parts of a program](parts-of-a-program) and [Packages and initialization](packages-and-init))
- model data with structs, methods, an interface and a generic function
- handle bad input with a custom error type, `%w` and `errors.As`
- process files concurrently with goroutines and a channel, under a timeout
- set exit codes, and print the same data as text or as JSON

## 📖 Explanation

### The program

A web server writes one line per request into a log file. Each line has six fields, separated by spaces:

```text
2026-12-01T10:15:02Z INFO GET /lessons 200 35ms
```

The fields are the time (keep it as a string), the level (`DEBUG`, `INFO`, `WARN` or `ERROR`), the HTTP method, the path, the status code (a number) and the duration in milliseconds. Real logs are messy, so some lines will be broken.

Create a folder `logstat`, and put these two sample files in it. Copy them exactly: the broken lines and the empty lines are on purpose.

**`app.log`**

```text
2026-12-01T10:15:02Z INFO GET /lessons 200 35ms
2026-12-01T10:15:03Z ERROR POST /login 500 120ms
2026-12-01T10:15:05Z INFO GET /lessons 200 28ms
2026-12-01T10:15:09Z DEBUG GET /health 200 2ms
2026-12-01T10:15:12Z INFO GET /courses 200 41ms
2026-12-01T10:15:15Z WARN GET /lessons/7 404 12ms
2026-12-01T10:15:20Z INFO POST /login 200 95ms

2026-12-01T10:15:24Z INFO GET /lessons 200 30ms
2026-12-01T10:15:31Z INFO GET /courses 200 38ms
2026-12-01T10:15:40Z INFO GET /lessons
```

**`api.log`**

```text
2026-12-01T10:16:00Z INFO GET /api/progress 200 18ms
2026-12-01T10:16:02Z INFO POST /api/answers 201 64ms
2026-12-01T10:16:03Z WARN GET /api/progress 429 5ms
2026-12-01T10:16:07Z INFO GET /api/progress 200 21ms
2026-12-01T10:16:09Z ERROR POST /api/answers 500 310ms

2026-12-01T10:16:11Z INFO GET /api/progress abc 20ms
2026-12-01T10:16:14Z INFO GET /lessons 200 33ms
2026-12-01T10:16:15Z NOTICE GET /api/streak 200 9ms
2026-12-01T10:16:20Z INFO POST /api/answers 201 58ms
```

This is a sample session. Your program should print exactly the same. Warnings and errors go to the error output (stderr), the report goes to the normal output (stdout), and `go run` adds `exit status N` when the exit code isn't 0 ([Packages and initialization](packages-and-init)):

```text
$ go run . app.log api.log
warning: app.log:11: want 6 fields, got 4
warning: api.log:7: bad status "abc"
warning: api.log:9: bad level "NOTICE"
Lines parsed:  16
Lines skipped: 3
By level:      DEBUG 1 INFO 11 WARN 2 ERROR 2
Top paths:
    4  /lessons
    3  /api/answers
    3  /api/progress
Avg duration:  56ms
Slowest:       POST /api/answers 310ms at 2026-12-01T10:16:09Z
$ go run . app.log missing.log
warning: app.log:11: want 6 fields, got 4
error: missing.log: file not found
exit status 1
$ go run .
usage: logstat [-json] FILE...
exit status 2
```

With `-json`, the report has the same numbers as indented JSON; you will see it in step 4.

### Requirements

**Structure**

- [ ] A module `logstat` with four packages: `main`, `logline` (parse one line), `stats` (count) and `report` (print)
- [ ] Only standard packages; no `flag` package: read the arguments from `os.Args`

**Parsing**

- [ ] `logline.Parse(line)` returns an `Entry` or an error that says what is wrong: wrong number of fields, unknown level, bad status or bad duration
- [ ] Empty lines are skipped without a warning
- [ ] A bad line doesn't stop the program: it becomes a `*logline.ParseError` with the file name and line number, wrapping the cause
- [ ] `main` finds those errors with `errors.As`, prints each one as `warning: FILE:LINE: cause`, and counts them

**Report**

- [ ] Lines parsed, skipped bad lines, lines per level (always all four levels), the top 3 paths, the average duration and the slowest request
- [ ] Top paths are sorted by count, highest first; equal counts are sorted by path. A generic `TopN` function does it
- [ ] `-json` (or `--json`) prints the same numbers as indented JSON
- [ ] The output is exactly the same on every run, whatever goroutine finishes first

**Concurrency and errors**

- [ ] One goroutine per file; results come back on a channel, and only `main` merges them, so there is no data race
- [ ] The whole run has a 2-second timeout with `context.WithTimeout`. When it runs out: `error: timed out`, exit code 1
- [ ] A file that can't be read: `error: FILE: file not found` (or the system's message), and **no report**, exit code 1. A report about only some of the files would look complete but be wrong
- [ ] No valid lines at all: `error: no valid lines`, exit code 1
- [ ] No files or an unknown option: the usage line, exit code 2
- [ ] `gofmt`, `go vet ./...` and `go run -race .` are clean

## 🛠 Try it

Build the program in four steps. Each step ends with something you can run, so you always know that it works before you go on. Try each step yourself first, and open the solution only to check or if you are stuck. Solutions show complete files; the first line of each code block names the file, as in [The parts of a program](parts-of-a-program).

### Step 1: Parse lines and read one file

In the `logstat` folder, run `go mod init logstat` ([The parts of a program](parts-of-a-program)). Create the package `logline` in `logline/logline.go` with:

- `Levels`, a slice of the four levels in order
- an `Entry` struct with the six fields; `Duration` is an `int` (milliseconds)
- `Parse(line string) (Entry, error)`
- a `ParseError` struct with `File`, `Line` and `Err`, whose `Error()` returns `api.log:7: bad status "abc"`

Then write `main.go`: a function `analyze(name)` that reads the file, parses every non-empty line, and returns the entries and a list of errors. `main` prints a warning for each bad line, and the number of parsed and skipped lines. Run `go run . app.log` and `go run . api.log`.

:::tip
Hint: `strings.Fields` ([Maps](maps)) splits on any run of spaces. Read a whole file with `data, err := os.ReadFile(name)`: `data` is a `[]byte`, so `string(data)` gives the text, and `strings.Split(text, "\n")` gives the lines. `fmt.Fprintln(os.Stderr, ...)` works like `fmt.Println`, but writes to the error output.
:::

:::solution
```go
// file: logline/logline.go
// Package logline parses one line of a log file.
package logline

import (
	"fmt"
	"slices"
	"strconv"
	"strings"
)

// Levels lists the known log levels, from least to most serious.
var Levels = []string{"DEBUG", "INFO", "WARN", "ERROR"}

// Entry is one parsed log line.
type Entry struct {
	Time     string `json:"time"`
	Level    string `json:"level"`
	Method   string `json:"method"`
	Path     string `json:"path"`
	Status   int    `json:"status"`
	Duration int    `json:"duration_ms"`
}

// Parse turns a line like
// "2026-12-01T10:15:02Z INFO GET /lessons 200 35ms" into an Entry.
func Parse(line string) (Entry, error) {
	f := strings.Fields(line)
	if len(f) != 6 {
		return Entry{}, fmt.Errorf("want 6 fields, got %d", len(f))
	}
	if !slices.Contains(Levels, f[1]) {
		return Entry{}, fmt.Errorf("bad level %q", f[1])
	}
	status, err := strconv.Atoi(f[4])
	if err != nil {
		return Entry{}, fmt.Errorf("bad status %q", f[4])
	}
	num, ok := strings.CutSuffix(f[5], "ms")
	ms, err := strconv.Atoi(num)
	if !ok || err != nil {
		return Entry{}, fmt.Errorf("bad duration %q", f[5])
	}
	return Entry{
		Time:     f[0],
		Level:    f[1],
		Method:   f[2],
		Path:     f[3],
		Status:   status,
		Duration: ms,
	}, nil
}

// ParseError is a bad line: where it is, and what is wrong with it.
type ParseError struct {
	File string
	Line int
	Err  error
}

func (e *ParseError) Error() string {
	return fmt.Sprintf("%s:%d: %v", e.File, e.Line, e.Err)
}

// Unwrap returns the cause, so errors.Is and errors.As can look inside.
func (e *ParseError) Unwrap() error {
	return e.Err
}
```

- `strings.CutSuffix(s, "ms")` returns `s` without `ms` and `true`, or `s` unchanged and `false` when it doesn't end in `ms`. So `35`, `35s` and `fast` are all rejected.
- The struct tags ([Structs](structs)) are for the JSON report in step 4. Add them now, so you don't have to touch this file again.
- `Parse` doesn't know the file or the line number, so it returns a short error; the caller wraps it in a `ParseError`.
- An `Unwrap() error` method is what `%w` gives you for free: it lets `errors.Is` and `errors.As` see the cause inside a `ParseError` ([Error handling](error-handling)).

```go
// file: main.go
// Command logstat reads log files and prints a report.
package main

import (
	"errors"
	"fmt"
	"os"
	"strings"

	"logstat/logline"
)

func main() {
	entries, errs := analyze(os.Args[1])
	bad := 0
	for _, err := range errs {
		var pe *logline.ParseError
		if errors.As(err, &pe) {
			fmt.Fprintln(os.Stderr, "warning:", pe)
			bad++
		} else {
			fmt.Fprintln(os.Stderr, "error:", err)
			os.Exit(1)
		}
	}
	fmt.Printf("parsed: %d, skipped: %d\n", len(entries), bad)
}

// analyze parses one file. Each bad line adds a *logline.ParseError to
// errs. An error that stops the whole file comes last.
func analyze(name string) ([]logline.Entry, []error) {
	data, err := os.ReadFile(name)
	if err != nil {
		return nil, []error{err}
	}
	var entries []logline.Entry
	var errs []error
	for i, line := range strings.Split(string(data), "\n") {
		if strings.TrimSpace(line) == "" {
			continue
		}
		e, err := logline.Parse(line)
		if err != nil {
			errs = append(errs, &logline.ParseError{File: name, Line: i + 1, Err: err})
			continue
		}
		entries = append(entries, e)
	}
	return entries, errs
}
```

`analyze` puts every error in one list: bad lines first, and a read error, which stops the file, last. `main` uses `errors.As` to tell them apart: a `*ParseError` is only a warning, anything else ends the program. The line number is `i + 1`, because people count lines from 1. Empty lines still count, so the numbers match what an editor shows.

```bash
go run . app.log
```

Output:

```text
warning: app.log:11: want 6 fields, got 4
parsed: 9, skipped: 1
```

```bash
go run . api.log
```

Output:

```text
warning: api.log:7: bad status "abc"
warning: api.log:9: bad level "NOTICE"
parsed: 7, skipped: 2
```
:::

### Step 2: Count with the stats package

Create `stats/stats.go` with a `Stats` struct: the number of lines, a map of lines per level, a map of requests per path, the total duration and the slowest `Entry`. Give it a constructor `New()` and the methods `Add(e)`, `Merge(other)` and `AvgMs()`. Then write a generic `TopN(counts, n)` that returns the `n` biggest counts as a slice of `Pair` structs, with equal counts sorted by key.

In `main.go`, let `analyze` fill a `*stats.Stats` instead of a slice, and print the report with a function `printReport`. Run `go run . app.log`.

:::tip
Hint: a map has no order ([Maps](maps)), so copy it into a slice of pairs and sort that. `slices.SortFunc(s, cmp)` sorts with your own compare function: it returns a negative number when `a` comes first, a positive one when `b` does, and `0` when they're equal. `cmp.Compare(a, b)` does that for any `cmp.Ordered` value ([Generics](generics)).
:::

:::solution
```go
// file: stats/stats.go
// Package stats adds up parsed log entries.
package stats

import (
	"cmp"
	"slices"

	"logstat/logline"
)

// Stats holds the numbers for one or more log files.
type Stats struct {
	Lines   int
	Levels  map[string]int
	Paths   map[string]int
	TotalMs int
	Slowest logline.Entry
}

// New returns empty Stats, with every level at 0.
func New() *Stats {
	s := &Stats{Levels: map[string]int{}, Paths: map[string]int{}}
	for _, level := range logline.Levels {
		s.Levels[level] = 0
	}
	return s
}

// Add counts one entry.
func (s *Stats) Add(e logline.Entry) {
	s.Lines++
	s.Levels[e.Level]++
	s.Paths[e.Path]++
	s.TotalMs += e.Duration
	if e.Duration > s.Slowest.Duration {
		s.Slowest = e
	}
}

// Merge adds the numbers of other to s.
func (s *Stats) Merge(other *Stats) {
	s.Lines += other.Lines
	for level, n := range other.Levels {
		s.Levels[level] += n
	}
	for path, n := range other.Paths {
		s.Paths[path] += n
	}
	s.TotalMs += other.TotalMs
	if other.Slowest.Duration > s.Slowest.Duration {
		s.Slowest = other.Slowest
	}
}

// AvgMs returns the average duration in whole milliseconds.
func (s *Stats) AvgMs() int {
	if s.Lines == 0 {
		return 0
	}
	return s.TotalMs / s.Lines
}

// Pair is a key with its count.
type Pair[K cmp.Ordered] struct {
	Key   K   `json:"key"`
	Count int `json:"count"`
}

// TopN returns the n biggest counts: highest count first, and equal
// counts sorted by key.
func TopN[K cmp.Ordered](counts map[K]int, n int) []Pair[K] {
	pairs := make([]Pair[K], 0, len(counts))
	for k, c := range counts {
		pairs = append(pairs, Pair[K]{Key: k, Count: c})
	}
	slices.SortFunc(pairs, func(a, b Pair[K]) int {
		if a.Count != b.Count {
			return b.Count - a.Count
		}
		return cmp.Compare(a.Key, b.Key)
	})
	if len(pairs) > n {
		pairs = pairs[:n]
	}
	return pairs
}
```

- `New` puts all four levels in the map with `0`, so the report always shows all of them, in text and in JSON.
- `Merge` is for step 3: it adds the numbers of one file to the total.
- `TopN` needs `<` for the keys, so `K` is `cmp.Ordered`, not just `comparable`. Sorting by count and then by key makes the result the same on every run, although map order is random. `Pair[K]` is a generic struct ([Generics](generics)).
- `AvgMs` avoids dividing by zero, and rounds down to whole milliseconds.

```go
// file: main.go
// Command logstat reads log files and prints a report.
package main

import (
	"errors"
	"fmt"
	"os"
	"strings"

	"logstat/logline"
	"logstat/stats"
)

func main() {
	s, errs := analyze(os.Args[1])
	bad := 0
	for _, err := range errs {
		var pe *logline.ParseError
		if errors.As(err, &pe) {
			fmt.Fprintln(os.Stderr, "warning:", pe)
			bad++
		} else {
			fmt.Fprintln(os.Stderr, "error:", err)
			os.Exit(1)
		}
	}
	printReport(s, bad)
}

// analyze parses one file. Each bad line adds a *logline.ParseError to
// errs. An error that stops the whole file comes last.
func analyze(name string) (*stats.Stats, []error) {
	s := stats.New()
	data, err := os.ReadFile(name)
	if err != nil {
		return s, []error{err}
	}
	var errs []error
	for i, line := range strings.Split(string(data), "\n") {
		if strings.TrimSpace(line) == "" {
			continue
		}
		e, err := logline.Parse(line)
		if err != nil {
			errs = append(errs, &logline.ParseError{File: name, Line: i + 1, Err: err})
			continue
		}
		s.Add(e)
	}
	return s, errs
}

func printReport(s *stats.Stats, skipped int) {
	fmt.Printf("Lines parsed:  %d\n", s.Lines)
	fmt.Printf("Lines skipped: %d\n", skipped)
	fmt.Print("By level:     ")
	for _, level := range logline.Levels {
		fmt.Printf(" %s %d", level, s.Levels[level])
	}
	fmt.Println()
	fmt.Println("Top paths:")
	for _, p := range stats.TopN(s.Paths, 3) {
		fmt.Printf("  %3d  %s\n", p.Count, p.Key)
	}
	fmt.Printf("Avg duration:  %dms\n", s.AvgMs())
	e := s.Slowest
	fmt.Printf("Slowest:       %s %s %dms at %s\n", e.Method, e.Path, e.Duration, e.Time)
}
```

```bash
go run . app.log
```

Output:

```text
warning: app.log:11: want 6 fields, got 4
Lines parsed:  9
Lines skipped: 1
By level:      DEBUG 1 INFO 6 WARN 1 ERROR 1
Top paths:
    3  /lessons
    2  /courses
    2  /login
Avg duration:  44ms
Slowest:       POST /login 120ms at 2026-12-01T10:15:03Z
```

`/courses` and `/login` both have 2 requests, so they are sorted by path.
:::

### Step 3: Read all files at once, with a timeout

Now accept many files: `go run . app.log api.log`. Start one goroutine per file. Each goroutine runs `analyze` and sends a `result` (its index, its stats and its errors) on a channel. `main` receives one result per file, merges the stats into one total and prints all warnings. The output must be the same on every run.

Then handle the cases where things go wrong:

- No files: print `usage: logstat FILE...` and exit with code 2.
- A missing file: `error: missing.log: file not found`, no report, exit code 1. Other errors from `os.ReadFile` keep the system's message.
- No valid line at all: `error: no valid lines`, exit code 1.
- The whole run gets a 2-second timeout. `analyze` checks the context before each line and stops when it is done. Then `main` prints `error: timed out` and exits with code 1.

Move the work from `main` into `run(args []string) int`, which returns the exit code, and let `main` only call `os.Exit(run(os.Args[1:]))`.

:::tip
Hint: if `main` merges in the order the results arrive, the warnings come out in random order. Store each result at its index in a slice first, and go through the slice in order. A channel buffered for all results ([Channels](channels)) lets each goroutine send and finish, even before `main` receives. `errors.Is(err, os.ErrNotExist)` is true when a file doesn't exist, and `ctx.Err()` returns `nil` until the context is done ([Managing concurrency](concurrency-management)).
:::

:::solution
```go
// file: main.go
// Command logstat reads log files and prints a report.
package main

import (
	"context"
	"errors"
	"fmt"
	"os"
	"strings"
	"time"

	"logstat/logline"
	"logstat/stats"
)

const (
	usage   = "usage: logstat FILE..."
	timeout = 2 * time.Second
)

type result struct {
	index int
	stats *stats.Stats
	errs  []error
}

func main() {
	os.Exit(run(os.Args[1:]))
}

// run does the work and returns the exit code.
func run(files []string) int {
	if len(files) == 0 {
		fmt.Fprintln(os.Stderr, usage)
		return 2
	}

	ctx, cancel := context.WithTimeout(context.Background(), timeout)
	defer cancel()

	ch := make(chan result, len(files))
	for i, name := range files {
		go func() {
			s, errs := analyze(ctx, name)
			ch <- result{index: i, stats: s, errs: errs}
		}()
	}
	results := make([]result, len(files))
	for range files {
		r := <-ch
		results[r.index] = r
	}

	total := stats.New()
	bad, failed, timedOut := 0, false, false
	for _, r := range results {
		total.Merge(r.stats)
		for _, err := range r.errs {
			var pe *logline.ParseError
			switch {
			case errors.As(err, &pe):
				fmt.Fprintln(os.Stderr, "warning:", pe)
				bad++
			case errors.Is(err, context.DeadlineExceeded):
				timedOut = true
			default:
				fmt.Fprintln(os.Stderr, "error:", err)
				failed = true
			}
		}
	}
	switch {
	case timedOut:
		fmt.Fprintln(os.Stderr, "error: timed out")
		return 1
	case failed:
		return 1
	case total.Lines == 0:
		fmt.Fprintln(os.Stderr, "error: no valid lines")
		return 1
	}
	printReport(total, bad)
	return 0
}

// analyze parses one file. Each bad line adds a *logline.ParseError to
// errs. An error that stops the whole file comes last.
func analyze(ctx context.Context, name string) (*stats.Stats, []error) {
	s := stats.New()
	data, err := os.ReadFile(name)
	if errors.Is(err, os.ErrNotExist) {
		return s, []error{fmt.Errorf("%s: file not found", name)}
	}
	if err != nil {
		return s, []error{err}
	}
	var errs []error
	for i, line := range strings.Split(string(data), "\n") {
		if err := ctx.Err(); err != nil {
			return s, append(errs, err)
		}
		if strings.TrimSpace(line) == "" {
			continue
		}
		e, err := logline.Parse(line)
		if err != nil {
			errs = append(errs, &logline.ParseError{File: name, Line: i + 1, Err: err})
			continue
		}
		s.Add(e)
	}
	return s, errs
}

func printReport(s *stats.Stats, skipped int) {
	fmt.Printf("Lines parsed:  %d\n", s.Lines)
	fmt.Printf("Lines skipped: %d\n", skipped)
	fmt.Print("By level:     ")
	for _, level := range logline.Levels {
		fmt.Printf(" %s %d", level, s.Levels[level])
	}
	fmt.Println()
	fmt.Println("Top paths:")
	for _, p := range stats.TopN(s.Paths, 3) {
		fmt.Printf("  %3d  %s\n", p.Count, p.Key)
	}
	fmt.Printf("Avg duration:  %dms\n", s.AvgMs())
	e := s.Slowest
	fmt.Printf("Slowest:       %s %s %dms at %s\n", e.Method, e.Path, e.Duration, e.Time)
}
```

- Each goroutine fills its own `Stats` and shares nothing while it works. Only `main` touches `total`, so you need no `Mutex`: the channel hands each result over safely ([Managing concurrency](concurrency-management)).
- `main` receives exactly `len(files)` values, one per goroutine, so it needs no `WaitGroup` and no `close`.
- `results[r.index] = r` puts the results back in the order of the command line. The warnings and the merge follow that order, not the order in which goroutines finish.
- The `switch` sorts the errors as in [Error handling](error-handling): `errors.As` finds bad lines, and `errors.Is` finds the timeout that `analyze` returns from `ctx.Err()`. The timeout is checked first, so each failed run ends with one clear reason.
- `os.Exit` skips deferred calls ([Packages and initialization](packages-and-init)). Inside `run`, `defer cancel()` runs normally when `run` returns, and only then does `main` call `os.Exit`.
- The `file not found` message is the same on every system. Other read errors are rare, so the system's message is fine for them.

```bash
go run . app.log api.log
```

Output:

```text
warning: app.log:11: want 6 fields, got 4
warning: api.log:7: bad status "abc"
warning: api.log:9: bad level "NOTICE"
Lines parsed:  16
Lines skipped: 3
By level:      DEBUG 1 INFO 11 WARN 2 ERROR 2
Top paths:
    4  /lessons
    3  /api/answers
    3  /api/progress
Avg duration:  56ms
Slowest:       POST /api/answers 310ms at 2026-12-01T10:16:09Z
```

`/api/answers` and `/api/progress` both have 3 requests, so they are sorted by path. Run it a few times: the output never changes. If you have a C compiler ([Managing concurrency](concurrency-management)), `go run -race . app.log api.log` prints the same, with no race report.

Now the errors. Create an empty file `empty.log` too:

```bash
go run . app.log missing.log
```

Output:

```text
warning: app.log:11: want 6 fields, got 4
error: missing.log: file not found
exit status 1
```

```bash
go run .
```

Output:

```text
usage: logstat FILE...
exit status 2
```

```bash
go run . empty.log
```

Output:

```text
error: no valid lines
exit status 1
```

To see the timeout, change `timeout` to `time.Nanosecond` for a moment:

```bash
go run . app.log api.log
```

Output:

```text
error: timed out
exit status 1
```

Change it back to `2 * time.Second`.
:::

### Step 4: Text or JSON with the report package

Create `report/report.go` with an interface `Reporter` that has one method, `Print(s *stats.Stats, skipped int) error`, and two types that implement it: `Text` (the report from `printReport`) and `JSON`. In `run`, go through the arguments: `-json` or `--json` chooses `JSON`, any other argument that starts with `-` prints the usage and returns 2, and everything else is a file name.

Run `go run . -json app.log api.log`, then the commands of the sample session.

:::tip
Hint: `json.MarshalIndent(v, "", "  ")` works like `json.Marshal` ([Structs](structs)), but puts each field on its own line, indented by two spaces. The JSON report needs a few fields that `Stats` doesn't have, so build a small struct with tags just for it.
:::

:::solution
```go
// file: report/report.go
// Package report prints Stats as text or as JSON.
package report

import (
	"encoding/json"
	"fmt"

	"logstat/logline"
	"logstat/stats"
)

// Reporter prints the final numbers.
type Reporter interface {
	Print(s *stats.Stats, skipped int) error
}

// Text prints a report for people.
type Text struct{}

func (Text) Print(s *stats.Stats, skipped int) error {
	fmt.Printf("Lines parsed:  %d\n", s.Lines)
	fmt.Printf("Lines skipped: %d\n", skipped)
	fmt.Print("By level:     ")
	for _, level := range logline.Levels {
		fmt.Printf(" %s %d", level, s.Levels[level])
	}
	fmt.Println()
	fmt.Println("Top paths:")
	for _, p := range stats.TopN(s.Paths, 3) {
		fmt.Printf("  %3d  %s\n", p.Count, p.Key)
	}
	fmt.Printf("Avg duration:  %dms\n", s.AvgMs())
	e := s.Slowest
	fmt.Printf("Slowest:       %s %s %dms at %s\n", e.Method, e.Path, e.Duration, e.Time)
	return nil
}

// JSON prints the same numbers as indented JSON, for other programs.
type JSON struct{}

type jsonReport struct {
	Lines    int                  `json:"lines"`
	Skipped  int                  `json:"skipped"`
	Levels   map[string]int       `json:"levels"`
	TopPaths []stats.Pair[string] `json:"top_paths"`
	AvgMs    int                  `json:"avg_ms"`
	Slowest  logline.Entry        `json:"slowest"`
}

func (JSON) Print(s *stats.Stats, skipped int) error {
	data, err := json.MarshalIndent(jsonReport{
		Lines:    s.Lines,
		Skipped:  skipped,
		Levels:   s.Levels,
		TopPaths: stats.TopN(s.Paths, 3),
		AvgMs:    s.AvgMs(),
		Slowest:  s.Slowest,
	}, "", "  ")
	if err != nil {
		return err
	}
	fmt.Println(string(data))
	return nil
}
```

- `Text` and `JSON` are empty structs: they have no data, only a method. Both satisfy `Reporter` without saying so ([Interfaces](interfaces)).
- `Text.Print` can't fail, but it must still return `error` to match the interface.
- `encoding/json` sorts map keys, so the levels in the JSON are sorted by name. `TopPaths` uses `stats.Pair[string]`, a generic type instantiated with `string`.

In `main.go`, `printReport` is gone, and `run` reads the options:

```go
// file: main.go
// Command logstat reads log files and prints a report.
package main

import (
	"context"
	"errors"
	"fmt"
	"os"
	"strings"
	"time"

	"logstat/logline"
	"logstat/report"
	"logstat/stats"
)

const (
	usage   = "usage: logstat [-json] FILE..."
	timeout = 2 * time.Second
)

type result struct {
	index int
	stats *stats.Stats
	errs  []error
}

func main() {
	os.Exit(run(os.Args[1:]))
}

// run does the work and returns the exit code.
func run(args []string) int {
	var rep report.Reporter = report.Text{}
	var files []string
	for _, arg := range args {
		switch {
		case arg == "-json" || arg == "--json":
			rep = report.JSON{}
		case strings.HasPrefix(arg, "-"):
			fmt.Fprintln(os.Stderr, usage)
			return 2
		default:
			files = append(files, arg)
		}
	}
	if len(files) == 0 {
		fmt.Fprintln(os.Stderr, usage)
		return 2
	}

	ctx, cancel := context.WithTimeout(context.Background(), timeout)
	defer cancel()

	ch := make(chan result, len(files))
	for i, name := range files {
		go func() {
			s, errs := analyze(ctx, name)
			ch <- result{index: i, stats: s, errs: errs}
		}()
	}
	results := make([]result, len(files))
	for range files {
		r := <-ch
		results[r.index] = r
	}

	total := stats.New()
	bad, failed, timedOut := 0, false, false
	for _, r := range results {
		total.Merge(r.stats)
		for _, err := range r.errs {
			var pe *logline.ParseError
			switch {
			case errors.As(err, &pe):
				fmt.Fprintln(os.Stderr, "warning:", pe)
				bad++
			case errors.Is(err, context.DeadlineExceeded):
				timedOut = true
			default:
				fmt.Fprintln(os.Stderr, "error:", err)
				failed = true
			}
		}
	}
	switch {
	case timedOut:
		fmt.Fprintln(os.Stderr, "error: timed out")
		return 1
	case failed:
		return 1
	case total.Lines == 0:
		fmt.Fprintln(os.Stderr, "error: no valid lines")
		return 1
	}
	if err := rep.Print(total, bad); err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		return 1
	}
	return 0
}

// analyze parses one file. Each bad line adds a *logline.ParseError to
// errs. An error that stops the whole file comes last.
func analyze(ctx context.Context, name string) (*stats.Stats, []error) {
	s := stats.New()
	data, err := os.ReadFile(name)
	if errors.Is(err, os.ErrNotExist) {
		return s, []error{fmt.Errorf("%s: file not found", name)}
	}
	if err != nil {
		return s, []error{err}
	}
	var errs []error
	for i, line := range strings.Split(string(data), "\n") {
		if err := ctx.Err(); err != nil {
			return s, append(errs, err)
		}
		if strings.TrimSpace(line) == "" {
			continue
		}
		e, err := logline.Parse(line)
		if err != nil {
			errs = append(errs, &logline.ParseError{File: name, Line: i + 1, Err: err})
			continue
		}
		s.Add(e)
	}
	return s, errs
}
```

- `rep` has the interface type, so the rest of `run` doesn't care which report it prints.
- Options can come anywhere: `go run . app.log -json` works too.

```bash
go run . -json app.log api.log
```

Output:

```text
warning: app.log:11: want 6 fields, got 4
warning: api.log:7: bad status "abc"
warning: api.log:9: bad level "NOTICE"
{
  "lines": 16,
  "skipped": 3,
  "levels": {
    "DEBUG": 1,
    "ERROR": 2,
    "INFO": 11,
    "WARN": 2
  },
  "top_paths": [
    {
      "key": "/lessons",
      "count": 4
    },
    {
      "key": "/api/answers",
      "count": 3
    },
    {
      "key": "/api/progress",
      "count": 3
    }
  ],
  "avg_ms": 56,
  "slowest": {
    "time": "2026-12-01T10:16:09Z",
    "level": "ERROR",
    "method": "POST",
    "path": "/api/answers",
    "status": 500,
    "duration_ms": 310
  }
}
```

Then run the other commands of the sample session: the output is the same. Finally, check the code: `gofmt -l .` prints nothing, and `go vet ./...` reports no problems.
:::

### The complete program

The project has four Go files, plus `go.mod` from `go mod init logstat` and the sample logs:

```text
logstat/
├── go.mod
├── main.go
├── logline/logline.go
├── stats/stats.go
└── report/report.go
```

```go
// file: logline/logline.go
// Package logline parses one line of a log file.
package logline

import (
	"fmt"
	"slices"
	"strconv"
	"strings"
)

// Levels lists the known log levels, from least to most serious.
var Levels = []string{"DEBUG", "INFO", "WARN", "ERROR"}

// Entry is one parsed log line.
type Entry struct {
	Time     string `json:"time"`
	Level    string `json:"level"`
	Method   string `json:"method"`
	Path     string `json:"path"`
	Status   int    `json:"status"`
	Duration int    `json:"duration_ms"`
}

// Parse turns a line like
// "2026-12-01T10:15:02Z INFO GET /lessons 200 35ms" into an Entry.
func Parse(line string) (Entry, error) {
	f := strings.Fields(line)
	if len(f) != 6 {
		return Entry{}, fmt.Errorf("want 6 fields, got %d", len(f))
	}
	if !slices.Contains(Levels, f[1]) {
		return Entry{}, fmt.Errorf("bad level %q", f[1])
	}
	status, err := strconv.Atoi(f[4])
	if err != nil {
		return Entry{}, fmt.Errorf("bad status %q", f[4])
	}
	num, ok := strings.CutSuffix(f[5], "ms")
	ms, err := strconv.Atoi(num)
	if !ok || err != nil {
		return Entry{}, fmt.Errorf("bad duration %q", f[5])
	}
	return Entry{
		Time:     f[0],
		Level:    f[1],
		Method:   f[2],
		Path:     f[3],
		Status:   status,
		Duration: ms,
	}, nil
}

// ParseError is a bad line: where it is, and what is wrong with it.
type ParseError struct {
	File string
	Line int
	Err  error
}

func (e *ParseError) Error() string {
	return fmt.Sprintf("%s:%d: %v", e.File, e.Line, e.Err)
}

// Unwrap returns the cause, so errors.Is and errors.As can look inside.
func (e *ParseError) Unwrap() error {
	return e.Err
}
```

```go
// file: stats/stats.go
// Package stats adds up parsed log entries.
package stats

import (
	"cmp"
	"slices"

	"logstat/logline"
)

// Stats holds the numbers for one or more log files.
type Stats struct {
	Lines   int
	Levels  map[string]int
	Paths   map[string]int
	TotalMs int
	Slowest logline.Entry
}

// New returns empty Stats, with every level at 0.
func New() *Stats {
	s := &Stats{Levels: map[string]int{}, Paths: map[string]int{}}
	for _, level := range logline.Levels {
		s.Levels[level] = 0
	}
	return s
}

// Add counts one entry.
func (s *Stats) Add(e logline.Entry) {
	s.Lines++
	s.Levels[e.Level]++
	s.Paths[e.Path]++
	s.TotalMs += e.Duration
	if e.Duration > s.Slowest.Duration {
		s.Slowest = e
	}
}

// Merge adds the numbers of other to s.
func (s *Stats) Merge(other *Stats) {
	s.Lines += other.Lines
	for level, n := range other.Levels {
		s.Levels[level] += n
	}
	for path, n := range other.Paths {
		s.Paths[path] += n
	}
	s.TotalMs += other.TotalMs
	if other.Slowest.Duration > s.Slowest.Duration {
		s.Slowest = other.Slowest
	}
}

// AvgMs returns the average duration in whole milliseconds.
func (s *Stats) AvgMs() int {
	if s.Lines == 0 {
		return 0
	}
	return s.TotalMs / s.Lines
}

// Pair is a key with its count.
type Pair[K cmp.Ordered] struct {
	Key   K   `json:"key"`
	Count int `json:"count"`
}

// TopN returns the n biggest counts: highest count first, and equal
// counts sorted by key.
func TopN[K cmp.Ordered](counts map[K]int, n int) []Pair[K] {
	pairs := make([]Pair[K], 0, len(counts))
	for k, c := range counts {
		pairs = append(pairs, Pair[K]{Key: k, Count: c})
	}
	slices.SortFunc(pairs, func(a, b Pair[K]) int {
		if a.Count != b.Count {
			return b.Count - a.Count
		}
		return cmp.Compare(a.Key, b.Key)
	})
	if len(pairs) > n {
		pairs = pairs[:n]
	}
	return pairs
}
```

```go
// file: report/report.go
// Package report prints Stats as text or as JSON.
package report

import (
	"encoding/json"
	"fmt"

	"logstat/logline"
	"logstat/stats"
)

// Reporter prints the final numbers.
type Reporter interface {
	Print(s *stats.Stats, skipped int) error
}

// Text prints a report for people.
type Text struct{}

func (Text) Print(s *stats.Stats, skipped int) error {
	fmt.Printf("Lines parsed:  %d\n", s.Lines)
	fmt.Printf("Lines skipped: %d\n", skipped)
	fmt.Print("By level:     ")
	for _, level := range logline.Levels {
		fmt.Printf(" %s %d", level, s.Levels[level])
	}
	fmt.Println()
	fmt.Println("Top paths:")
	for _, p := range stats.TopN(s.Paths, 3) {
		fmt.Printf("  %3d  %s\n", p.Count, p.Key)
	}
	fmt.Printf("Avg duration:  %dms\n", s.AvgMs())
	e := s.Slowest
	fmt.Printf("Slowest:       %s %s %dms at %s\n", e.Method, e.Path, e.Duration, e.Time)
	return nil
}

// JSON prints the same numbers as indented JSON, for other programs.
type JSON struct{}

type jsonReport struct {
	Lines    int                  `json:"lines"`
	Skipped  int                  `json:"skipped"`
	Levels   map[string]int       `json:"levels"`
	TopPaths []stats.Pair[string] `json:"top_paths"`
	AvgMs    int                  `json:"avg_ms"`
	Slowest  logline.Entry        `json:"slowest"`
}

func (JSON) Print(s *stats.Stats, skipped int) error {
	data, err := json.MarshalIndent(jsonReport{
		Lines:    s.Lines,
		Skipped:  skipped,
		Levels:   s.Levels,
		TopPaths: stats.TopN(s.Paths, 3),
		AvgMs:    s.AvgMs(),
		Slowest:  s.Slowest,
	}, "", "  ")
	if err != nil {
		return err
	}
	fmt.Println(string(data))
	return nil
}
```

```go
// file: main.go
// Command logstat reads log files and prints a report.
package main

import (
	"context"
	"errors"
	"fmt"
	"os"
	"strings"
	"time"

	"logstat/logline"
	"logstat/report"
	"logstat/stats"
)

const (
	usage   = "usage: logstat [-json] FILE..."
	timeout = 2 * time.Second
)

type result struct {
	index int
	stats *stats.Stats
	errs  []error
}

func main() {
	os.Exit(run(os.Args[1:]))
}

// run does the work and returns the exit code.
func run(args []string) int {
	var rep report.Reporter = report.Text{}
	var files []string
	for _, arg := range args {
		switch {
		case arg == "-json" || arg == "--json":
			rep = report.JSON{}
		case strings.HasPrefix(arg, "-"):
			fmt.Fprintln(os.Stderr, usage)
			return 2
		default:
			files = append(files, arg)
		}
	}
	if len(files) == 0 {
		fmt.Fprintln(os.Stderr, usage)
		return 2
	}

	ctx, cancel := context.WithTimeout(context.Background(), timeout)
	defer cancel()

	ch := make(chan result, len(files))
	for i, name := range files {
		go func() {
			s, errs := analyze(ctx, name)
			ch <- result{index: i, stats: s, errs: errs}
		}()
	}
	results := make([]result, len(files))
	for range files {
		r := <-ch
		results[r.index] = r
	}

	total := stats.New()
	bad, failed, timedOut := 0, false, false
	for _, r := range results {
		total.Merge(r.stats)
		for _, err := range r.errs {
			var pe *logline.ParseError
			switch {
			case errors.As(err, &pe):
				fmt.Fprintln(os.Stderr, "warning:", pe)
				bad++
			case errors.Is(err, context.DeadlineExceeded):
				timedOut = true
			default:
				fmt.Fprintln(os.Stderr, "error:", err)
				failed = true
			}
		}
	}
	switch {
	case timedOut:
		fmt.Fprintln(os.Stderr, "error: timed out")
		return 1
	case failed:
		return 1
	case total.Lines == 0:
		fmt.Fprintln(os.Stderr, "error: no valid lines")
		return 1
	}
	if err := rep.Print(total, bad); err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		return 1
	}
	return 0
}

// analyze parses one file. Each bad line adds a *logline.ParseError to
// errs. An error that stops the whole file comes last.
func analyze(ctx context.Context, name string) (*stats.Stats, []error) {
	s := stats.New()
	data, err := os.ReadFile(name)
	if errors.Is(err, os.ErrNotExist) {
		return s, []error{fmt.Errorf("%s: file not found", name)}
	}
	if err != nil {
		return s, []error{err}
	}
	var errs []error
	for i, line := range strings.Split(string(data), "\n") {
		if err := ctx.Err(); err != nil {
			return s, append(errs, err)
		}
		if strings.TrimSpace(line) == "" {
			continue
		}
		e, err := logline.Parse(line)
		if err != nil {
			errs = append(errs, &logline.ParseError{File: name, Line: i + 1, Err: err})
			continue
		}
		s.Add(e)
	}
	return s, errs
}
```

## 🧾 Recap

- Small packages with one job each: `logline` parses, `stats` counts, `report` prints, and `main` connects them and decides the exit code.
- A custom error type with `Unwrap` keeps the cause and adds the place. `errors.As` finds it, and `errors.Is` finds sentinels like `context.DeadlineExceeded`.
- One goroutine per file and a buffered channel give the work back to `main`. Only `main` merges, so there is no shared data and no `Mutex`.
- Deterministic output needs a fixed order everywhere: results by index, map entries sorted, ties broken by key.
- An interface lets `main` choose the output format once and then just call `Print`.
- `main` calls `os.Exit(run(...))`, so deferred calls inside `run` still run.

## ⚠️ Common mistakes

**Printing results in the order they arrive.**

`for r := range ch` with a merge and a print inside works, but the warnings come out in a different order on each run. Store the results by index first, then go through them in order.

**Returning a nil `*ParseError` as an `error`.**

If `Parse` had the result type `*ParseError` and returned `nil` for a good line, storing it in an `error` would give a non-nil error: the typed-nil trap from [More about interfaces](advanced-interfaces). Return a plain `error`, and return `nil` itself when everything is fine.

**Sharing one `Stats` between the goroutines.**

Calling `total.Add(e)` from every goroutine looks simpler, but then several goroutines write the same maps at once: a data race, and Go may stop with `fatal error: concurrent map writes`. Give each goroutine its own `Stats` and merge in `main`, or protect the shared one with a `Mutex` ([Select and synchronization](select-and-sync)).

## 🏁 Stretch goals

If you have time, make `logstat` better. These extras have no solutions: you are ready to design them yourself.

- Add an option `-top N` that changes how many paths are shown. Check that `N` is a positive number, and print the usage otherwise.
- Count the status codes too, and show the top 3 with the same `TopN`: this time `K` is `int`.
- Add `-level WARN`, which counts only lines of that level or a more serious one. Use the order of `logline.Levels`.
