---
title: Installing Go
summary: Install Go 1.26 or newer, check it in the terminal, run your first tiny program, and set up VS Code for Go.
---

## 🎯 Goal

Before you can write Go programs on your own computer, it needs the Go toolchain and a good editor. You set this up once, and you will use these tools in every lesson of this course.

In this lesson you will learn:

- open a terminal and run a command
- check whether Go is already installed, and which version
- install Go 1.26 or newer on your system
- run a tiny Go program to check that everything works
- install VS Code with its Go extension

This is the whole setup, step by step:

```flow
- icon: terminal
  title: Open a terminal
  text: Type commands as text
- icon: package
  title: Install Go
  text: Version 1.26 or newer
- icon: zap
  title: Run a program
  text: Check that Go works
- icon: laptop
  title: Set up VS Code
  text: With the Go extension
```

## 📖 Explanation

### What you are installing

In the last lesson you ran Go in the browser, on the Playground's servers. To build your own programs, you need Go on your computer.

As you learned, Go is a **compiled** language: the compiler turns your code into a program file. When people say "install Go", they mean the Go **toolchain**: the compiler, the standard library (a large set of ready-made packages), and the `go` command that runs all of it.

### Why the version matters

A Go version looks like `1.26.3`. The `1` has stayed the same since 2012. The middle number is the **release**: a new one comes out about every six months. The last number is a small bug-fix update.

```facts
- value: 1
  label: The same since Go 1.0 in 2012
  icon: shield
- value: 26
  label: The release, a new one every six months
  icon: calendar
- value: 3
  label: A small bug-fix update
  icon: wrench
```

This course uses **Go 1.26 or newer**. Go is careful about compatibility, so code from older lessons keeps working on newer versions.

### Opening a terminal

The **terminal** is a window where you type commands as text instead of clicking. A program that runs inside it is called a **shell**. You will use the terminal to check Go, create projects and run programs.

Open it like this, on your system:

```tabs
label: Open a terminal on
tabs:
  - title: macOS
    body: Press `Cmd + Space`, type `Terminal`, press `Enter`.
  - title: Windows
    body: Press the `Windows` key, type `Terminal` (or `PowerShell`), press `Enter`.
  - title: Linux
    body: Press `Ctrl + Alt + T`, or search for "Terminal" in your applications.
```

You will see a line that ends with a symbol such as `%`, `$` or `>`. This is the **prompt**: the shell is waiting for a command. Type a command, then press `Enter` to run it. Try this one:

```bash
echo Hello from the terminal
```

Output:

```text
Hello from the terminal
```

`echo` prints the words you give it. In this course, a line in a `bash` block is a command to type in the terminal. Don't type the prompt symbol, only the command itself.

### Checking for an existing Go

Your computer may already have Go. Type this and press `Enter`:

```bash
go version
```

If Go is installed, you will see its version and your system:

```text
go version go1.26.3 windows/amd64
```

If the version is `go1.26` or higher, you are ready, and you can skip to "Checking that Go can run a program". If it's lower, or you see a message like `command not found` (macOS/Linux) or `is not recognized` (Windows), install Go as described below.

```check
question: "`go version` prints `go version go1.24.2 linux/amd64`. What should you do?"
options: ["Nothing, you are ready", "Install Go 1.26 or newer", "Run `go --version` to be sure"]
answer: 1
explanation: "Go 1.24 is older than 1.26, the version this course needs. Install a newer Go as described below."
```

:::tip
The command is `go version`, with no dashes. Many other tools use `--version`, but `go --version` only prints an error.
:::

### Installing Go on Windows and macOS

The simplest way on both systems is the official installer.

1. Go to `go.dev/dl`. At the top, the page offers the latest version for your system.
2. Download the installer: the `.msi` file for Windows, or the `.pkg` file for macOS. On a Mac with an Apple chip (M1 or newer), pick the `arm64` one.
3. Run it and follow the steps. The installer adds Go to your **PATH**: the list of places where the shell looks for programs. That is how the shell finds the `go` command.

On macOS you can also use Homebrew, a popular package manager (a tool that installs programs from the terminal). If you already have it:

```bash
brew install go
```

Later, `brew upgrade go` updates Go to the newest version.

### Installing Go on Linux

Linux package managers often ship an older Go. The official archive from `go.dev/dl` is always current, so the Go team recommends it.

1. Download the `.tar.gz` file for Linux from `go.dev/dl` (for most computers, the `linux-amd64` one).
2. Remove any old Go in `/usr/local/go`, and unpack the new one there. Use the name of the file you downloaded:

```bash
sudo rm -rf /usr/local/go
sudo tar -C /usr/local -xzf go1.26.3.linux-amd64.tar.gz
```

3. Add Go to your PATH. Open the file `~/.profile` in a text editor and add this line at the end:

```bash
export PATH=$PATH:/usr/local/go/bin
```

Log out and in again (or run `source ~/.profile`), so the shell reads the new PATH.

:::warning
Don't unpack a new version on top of an old `/usr/local/go`. Files from both versions get mixed, and Go breaks in strange ways. Always remove the old folder first.
:::

### Checking the installation

Close your terminal and open a new one. A terminal that was open during the installation doesn't know about the new PATH yet. Then check the version again:

```bash
go version
```

You can also ask Go where it is installed, and where it keeps its own files:

```bash
go env GOROOT GOPATH
```

Output (on Windows, the paths look different):

```text
/usr/local/go
/home/anna/go
```

`GOROOT` is where Go itself lives. `GOPATH` is a folder in your home directory where Go stores downloaded packages and the tools you install. You don't need to create or change it.

```check
question: "Where does Go keep the packages you download?"
options: ["In `GOROOT`, next to Go itself", "In `GOPATH`, a `go` folder in your home directory", "In the `go.mod` file"]
answer: 1
explanation: "`GOROOT` holds Go itself. Downloaded packages and installed tools go to `GOPATH`."
```

### Checking that Go can run a program

Go has no interactive mode for trying single lines. Instead, you write a small program and run it. Every Go program lives in a **module**: a folder with a `go.mod` file that names the project.

These are the four steps, and each one is explained below:

```flow
- icon: terminal
  title: mkdir hello
  text: A folder for the program
- icon: package
  title: go mod init hello
  text: Makes the folder a module
- icon: code
  title: main.go
  text: The code of the program
- icon: zap
  title: go run .
  text: Compiles and runs it
```

Create a folder for the program, go into it, and create the module:

```bash
mkdir hello
cd hello
go mod init hello
```

Output:

```text
go: creating new go.mod: module hello
```

The new `go.mod` file has just two lines: the module name, and the Go version it was made with (`go 1.26.3` or similar).

Now create a file named `main.go` in the `hello` folder (for example in VS Code, see below), with this code:

```go
// file: main.go
package main

import "fmt"

func main() {
	fmt.Println("Hello from Go!")
}
```

Run it from the `hello` folder:

```bash
go run .
```

Output:

```text
Hello from Go!
```

The `.` means "the program in this folder". `go run` compiles your code and runs it straight away. You will learn what each line of the program means in the next lesson. For now, the message tells you that Go works.

```check
question: "Which file makes a folder a Go module?"
options: ["`main.go`", "`go.mod`", "`hello.go`"]
answer: 1
explanation: "`go mod init` creates `go.mod`, which names the module. `main.go` holds the code of the program."
```

### Installing VS Code

You can write Go in any text editor, but a code editor makes it much easier: it colours the code, points out mistakes, and formats your code for you. This course uses **Visual Studio Code** (VS Code), which is free and works on all systems.

1. Download it from `code.visualstudio.com` and install it.
2. Open VS Code and click the **Extensions** icon in the left bar (four small squares), or press `Ctrl + Shift + X` (macOS: `Cmd + Shift + X`).
3. Search for **Go**, and install the one published by the **Go Team at Google**.
4. Open a `.go` file. VS Code may offer to install extra Go tools, such as `gopls` (it powers the hints and error checks). Click **Install All**.

:::tip
Go has one official code style, and the `gofmt` tool applies it. The Go extension runs it every time you save, so your code always looks like everyone else's. It indents with tabs, not spaces.
:::

## 🛠 Try it

1. Open a terminal and run `echo Hello from the terminal`. Expected output: `Hello from the terminal`.
2. Check your Go version with `go version`. Expected output: a line like `go version go1.26.3 linux/amd64`, with a version of 1.26 or newer.
3. Run `go env GOPATH`. Expected output: one line with a folder named `go` in your home directory, like `/home/anna/go` or `C:\Users\Anna\go`.
4. Create the `hello` module and the `main.go` program from this lesson, and run it with `go run .`. Expected output: `Hello from Go!`
5. Change the message in `main.go` to `Hello, gopher!`, save, and run the program again. Expected output: `Hello, gopher!`

:::solution
```bash
# 1.
echo Hello from the terminal

# 2.
go version

# 3.
go env GOPATH

# 4.
mkdir hello
cd hello
go mod init hello
go run .
```

```go
// file: main.go
// 4. and 5.: the program after the change in exercise 5
package main

import "fmt"

func main() {
	fmt.Println("Hello, gopher!")
}
```
:::

## 🧾 Recap

- Go is a compiled language; the toolchain (compiler, standard library and the `go` command) turns your code into programs. This course needs Go 1.26 or newer.
- The terminal runs text commands. You type the command, not the prompt symbol.
- `go version` shows which Go you have, and `go env GOROOT GOPATH` shows where it lives.
- Install Go with the installer from `go.dev/dl` (Windows, macOS), with Homebrew, or from the official archive on Linux, after removing the old `/usr/local/go`.
- A Go program lives in a module: `go mod init <name>` creates `go.mod`, and `go run .` runs the program in the folder.
- VS Code with the Go extension by the Go Team at Google is your editor; it formats code with `gofmt` when you save.

## ⚠️ Common mistakes

**Running `go` in a terminal that was open before the installation.**

```text
'go' is not recognized as an internal or external command,
operable program or batch file.
```

The terminal still uses the old PATH, from before Go was installed. Close it and open a new one. If the error stays on Windows, sign out and in again; on Linux, check the `export PATH` line in `~/.profile`.

**Typing `go --version`.**

```text
flag provided but not defined: -version
```

The `go` command doesn't know this flag. Use `go version`, without dashes.

**Running `go run .` outside a module.**

```text
go: go.mod file not found in current directory or any parent directory; see 'go help modules'
```

Go looks for `go.mod` in the current folder. Check that you are inside the `hello` folder (`cd hello`), and that you ran `go mod init hello` there.

**Changing the first line of the program.**

```go
// file: main.go
package hello

import "fmt"

func main() {
	fmt.Println("Hello from Go!")
}
```

You'll see an error like this:

```text
package hello is not a main package
```

A program that you run must start with `package main`. The module name in `go.mod` can be anything, but the package of a program is always `main`.

## ❓ Quiz

```quiz
- question: "Which Go version does this course need?"
  options: ["Go 1.26 or newer", "Exactly Go 1.0", "Go 2.0 or newer"]
  answer: 0
  explanation: "The lessons use Go 1.26 or newer. Thanks to Go's compatibility promise, newer versions run the same code."
- question: "How do you check which Go version is installed?"
  options: ["`go --version`", "`go version`", "`go -v`", "`go run version`"]
  answer: 1
  explanation: "`go version` prints the version and your system. `go --version` gives the error `flag provided but not defined`."
- question: "You run `go run .` and see `go.mod file not found in current directory or any parent directory`. What is wrong?"
  options: ["Go is not installed", "The program has a typo in `fmt.Println`", "You are not in a module folder: run `go mod init` there first, or `cd` into the module", "You must use `go run main` instead"]
  answer: 2
  explanation: "A Go program lives in a module. Go looks for `go.mod` in the current folder and its parents, so you have to be inside the module."
- question: "Why does the Linux setup remove the old `/usr/local/go` before unpacking a new version?"
  options: ["To free disk space for the download", "Because `tar` can't write into existing folders", "Because the new version needs a different folder name", "Unpacking on top mixes files from both versions, which breaks Go"]
  answer: 3
  explanation: "The archive doesn't delete old files. Mixed files from two versions make Go fail in strange ways, so remove the old folder first."
- question: "What does `go run .` do?"
  options: ["It compiles the program in the current folder and runs it straight away", "It installs Go in the current folder", "It creates a new `go.mod` file", "It formats the code in the current folder"]
  answer: 0
  explanation: "`go run` compiles your code and runs it at once. The `.` means the program in the current folder."
```
