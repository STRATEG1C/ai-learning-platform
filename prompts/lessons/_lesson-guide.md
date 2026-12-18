# Lesson writing guide (all courses)

These rules apply to every lesson in Engineer Journey. A course prompt (e.g. `course-01-batch-1.md`) tells you **which** lessons to write. This file tells you **how**.

Also read:
- `technical-spec.md`: §3 (content model, Markdown extensions, quiz format) and §4.6 (quizzes complete lessons)
- `course-outline.md`

---

## 1. The learner

- An adult who is **new to Python**. They may know a little about computers and the terminal, but assume no programming experience.
- They want to build **full-stack web apps** in the end. Keep the examples practical: data, text, files, small tools. Avoid math puzzles for their own sake.
- They read on a phone or a laptop, and they try the code on their own computer.

## 2. Quality comes first

**The most important rule:** each lesson must give a **complete, clear, understandable explanation** of its topic. A learner who reads it carefully should be able to use the concept on their own, without searching elsewhere.
- Explain **why**, not only **how**: why the feature exists, when to use it, and when not to.
- Build each concept up step by step: the simplest case first, then variations, then a realistic example that combines them.
- Anticipate questions a beginner would ask ("What happens if…?", "Why not just…?") and answer them in the text.
- If one outline lesson is too big to explain well, say so in the report and propose a split, instead of cutting the explanation short.
- Nothing in the app's tests, slugs or XP values limits the content. Write the best lesson; the app adapts (see §8).

## 3. Voice and style

- **Friendly, direct, second person** ("you"). Encouraging, never condescending. Don't use "simply", "just" or "obviously".
- **Short paragraphs** (1–3 sentences). One idea per paragraph.
- **Explain every new term** the first time it appears, in plain words. Then use it consistently.
- **Show, then explain:** a small example first, then what it does and why.
- **Plain English** at about B2 level, so translators and non-native readers can follow. Avoid idioms and jokes that don't translate.
- **No forward references** to topics from later lessons, unless you say so explicitly ("you'll learn how in [Functions](functions)"). A lesson may only use concepts from **earlier** lessons and its own.
- **Refer to another lesson by a link with its title, not by its number:** `as you saw in [Basic types](basic-types)`. The link target is the lesson's `slug` (same course) or `../course-id/slug` (another course); `npm run content:check` reports links to unknown lessons. Inside fenced blocks (quiz, check, flow, tabs, facts) links don't render: write the title in quotes there, like “Basic types”.

## 4. Python version and code

- **The minimum version is Python 3.13.** Say so in the setup lesson. Don't use features newer than 3.13.
- Every example follows **PEP 8**: 4-space indents, `snake_case`, double quotes for strings. Keep lines ≤ 79 characters, so code fits on phones without much scrolling.
- **Runnable programs:** most examples are complete, runnable snippets. If an example is a file the learner should save, start it with `# file: <name>.py`.
- **Output:**
  - Short outputs go in a comment on the same line: `print(len("hi"))  # 2`.
  - Longer outputs go in a separate fenced block with the language `text`, introduced with "Output:".
- **The REPL (`>>>`):** only in the lesson that introduces it, and in places where showing the interactive prompt really helps. The Copy button copies everything, so a `>>>` prompt makes copied code fail.
- **Errors:** show tracebacks in a `text` block, shortened to the last 2–4 lines, introduced with "You'll see an error like this:".
- **Shell commands** go in `bash` blocks. Show the macOS/Linux command first; when Windows differs, add the Windows variant on its own line and label it.
- **Type hints:** don't use them in Course 1. Lesson 2.05 (dataclasses) introduces annotations for dataclass fields only, and 2.11 (type hints) teaches them fully. From 2.11 on, use them in function signatures.

## 5. Lesson structure (exact headings, in this order)

| # | Part | Heading |
|---|---|---|
| 1 | Title | frontmatter `title` (the app shows it as the page title) |
| 2 | Goal | `## 🎯 Goal` |
| 3 | Explanation | `## 📖 Explanation` |
| 4 | Try it | `## 🛠 Try it` |
| 5 | Recap | `## 🧾 Recap` |
| 6 | Common mistakes | `## ⚠️ Common mistakes` |
| 7 | Quiz | `## ❓ Quiz` |

### 5.1 Title

- Set in the frontmatter, together with a one-sentence `summary` (≤ 200 characters, shown in lists and tooltips).
- Short and concrete: name the topic, not a slogan. ≤ 80 characters.
  - Good: `Lists`, `Reading and writing files`, `Virtual environments and pip`
  - Avoid: `Let's dive into the magical world of lists!`

### 5.2 🎯 Goal

A short preview, so the learner knows what is coming and why it matters.

- **1–2 sentences** of motivation: what problem this topic solves, and where you meet it in real programs.
- Then **"In this lesson you will learn:"** followed by **3–5 bullets**. Each bullet starts with a verb and names one skill.

```markdown
## 🎯 Goal

Almost every program works with groups of things: users, products, lines
of a file. A list lets you keep them together in one variable, in order.

In this lesson you will learn:

- create lists and read items by their position
- add, change and remove items
- take a part of a list with slicing
- find out whether a list contains a value
```

### 5.3 📖 Explanation

The main part of the lesson. It must cover **everything the outline lists for this topic**, so a learner can use the concept on their own after reading it.

**Structure**
- Split it into `###` subsections, one idea each (usually 4–7).
- Order: the simplest case first, then variations, then a **realistic example** that combines the lesson's ideas (the last subsection).

**Each subsection**
- **Show, then explain:** a short code example, then what it does in plain words. Explain line by line when it isn't obvious.
- Say **why** and **when**: why the feature exists, when to use it, and when something else fits better.
- Answer the questions a beginner would ask: "What happens if…?", "Why not just…?"
- Show the output: short output in a comment (`print(len(items))  # 3`), longer output in a `text` block after "Output:".

**Language**
- Plain, friendly English, second person ("you"). Short paragraphs (1–3 sentences).
- Explain every new term the first time it appears.
- Use only concepts from earlier lessons and this one.

**Callouts** (2–5 per lesson, only where they help):
- `:::tip`: a better or shorter way to do something
- `:::warning`: a trap that causes bugs
- `:::note`: background or a side detail

**Lesson blocks** (optional; spec §3.6 lists every field). Use them where they make an idea easier to see, not as decoration. A good lesson has 2–4 of them plus 1–3 quick checks:
- ````timeline`: dates and events (a history, versions)
- ````facts`: 2–6 key figures
- ````flow`: steps a thing goes through (code → compiler → program)
- ````tabs`: the same idea for different cases (Go compared with Python, Java, …)
- ````check`: one quick question in 📖 Explanation, right after the idea it tests. It isn't scored and doesn't count toward the 5 quiz questions; don't repeat a quiz question

Quote YAML text that starts with a backtick or contains `: `. `npm run content:check` reports invalid blocks.

```markdown
## 📖 Explanation

### Creating a list

​```python
fruits = ["apple", "banana", "cherry"]
print(fruits)  # ['apple', 'banana', 'cherry']
​```

A list is written in square brackets, with items separated by commas.
The order is kept: the items stay where you put them.

### Reading items by index
...

### Putting it together
...
```

### 5.4 🛠 Try it

Practice, so the learner uses every main idea of the lesson at least once.

- **3–5 exercises** in a numbered list, from easy to harder.
- Each says **what to do** and the **expected output**, so the learner can check the result without the solution.
- Use only what the lesson explained.
- After the list, one `:::solution` block with complete code for every exercise, labelled with comments `# 1.`, `# 2.`, …

```markdown
## 🛠 Try it

1. Create a list `colors` with three colors and print the first one.
   Expected output: `red`
2. Add `"green"` to the end of `colors` and print the list.
   Expected output: `['red', 'blue', 'yellow', 'green']`
3. Print the last two colors using slicing.
   Expected output: `['yellow', 'green']`

:::solution
​```python
# 1.
colors = ["red", "blue", "yellow"]
print(colors[0])

# 2.
colors.append("green")
print(colors)

# 3.
print(colors[-2:])
​```
:::
```

### 5.5 🧾 Recap

A brief repeat of what the lesson covered, so the learner can check what they remember.

- **4–6 bullets**, one per main idea, in the same order as the Explanation.
- Each bullet is one sentence and may include a tiny code fragment.
- Use the same words as the lesson. Add nothing new.

```markdown
## 🧾 Recap

- A list stores items in order: `["a", "b", "c"]`.
- Indexes start at `0`; `items[-1]` is the last item.
- `append()` adds to the end, `remove()` deletes by value, `pop()` by index.
- Slicing `items[1:3]` returns a new list with part of the items.
- `in` checks whether a value is in the list: `"a" in items`.
```

### 5.6 ⚠️ Common mistakes

The mistakes beginners really make with this topic, and how to fix them.

- **3–5 mistakes.** For each one:
  1. a bold one-line name of the mistake
  2. the wrong code, and the error message or wrong output it gives
  3. the fixed code and one sentence on why it works
- Show error messages shortened to the last 2–4 lines, in a `text` block.

```markdown
## ⚠️ Common mistakes

**Using an index that doesn't exist.**

​```python
fruits = ["apple", "banana"]
print(fruits[2])
​```

You'll see an error like this:

​```text
IndexError: list index out of range
​```

A list of 2 items has the indexes `0` and `1`. Use `fruits[-1]` to get
the last item, or check `len(fruits)` first.
```

### 5.7 ❓ Quiz

See §6.

### 5.8 Full skeleton

```markdown
---
title: Lists
summary: Store several values in order in one variable, and add, change, remove and slice them.
---

## 🎯 Goal

<1–2 sentences of motivation>

In this lesson you will learn:

- <skill>
- <skill>
- <skill>

## 📖 Explanation

### <Simplest case>
### <Variation>
### <Variation>
### Putting it together

## 🛠 Try it

1. <exercise> Expected output: <...>
2. <exercise> Expected output: <...>
3. <exercise> Expected output: <...>

:::solution
<code for every exercise>
:::

## 🧾 Recap

- <key idea>
- <key idea>
- <key idea>
- <key idea>

## ⚠️ Common mistakes

**<Mistake 1>**
**<Mistake 2>**
**<Mistake 3>**

## ❓ Quiz

​```quiz
<5 questions>
​```
```

### Boss levels

Boss levels use the same headings **except ❓ Quiz**, which is left out (a boss has no quiz). Instead:
- the **Explanation** describes the program to build, with a sample terminal session (a `text` block) and a requirements checklist (`- [ ]` items)
- **Try it** is the build itself, split into 4–7 steps, each with a hint and its own `:::solution`
- it ends with "Stretch goals" (2–3 optional extras, no solutions)

## 6. Quiz rules

Exactly **5 questions**, in one `quiz` block.

- Cover the **whole lesson**, not only the first subsections.
- Test understanding, not memory of trivia:
  - "What does this code print?"
  - "Which line fixes the error?"
  - "Why does X happen?"
- **3–4 options** per question. All plausible, similar in length. No "all of the above", "none of the above" or joke answers.
- Vary the position of the right answer (`answer` is 0-based). Don't use the same position for every question.
- Every question has an `explanation` (1–2 sentences) that says **why** the right answer is right.
- Ask only about what the lesson explained: every quiz must be passable from the lesson alone.
- `content:check` warns if every question uses the same `answer` position.
- Inline code in questions and options uses backticks. Quote YAML strings that contain `:` or start with a special character, or `content:check` will fail.

````markdown
## ❓ Quiz

```quiz
- question: "What does `print(["a", "b", "c"][1])` print?"
  options: ["a", "b", "c"]
  answer: 1
  explanation: "Indexes start at 0, so index 1 is the second item, `b`."
- question: ...
```
````

## 7. Files

For each lesson folder `content/courses/<NN-course>/lessons/<NN-slug>/`:

**`meta.json`:**
```json
{
  "id": "1.04",
  "slug": "numbers-and-operators",
  "order": 4,
  "type": "lesson",
  "xp": 50,
  "durationMin": 35,
  "status": "draft"
}
```
- `slug`: kebab-case, short and descriptive. It becomes the URL, so **never change an existing slug**.
- `xp`:
  - regular lessons: 30–80 (easy intro lessons 30–40, typical 45–60, dense lessons 65–80)
  - boss levels: 150–300
- `durationMin`: a realistic estimate for reading + trying everything (thorough lessons often take 40–60 minutes; that's fine).
- `status`: always `"draft"`. The owner changes it to `"ready"` after reviewing.
- **No `map` field.** The map lays the nodes out automatically.

**`en.md`:** frontmatter with `title` (≤ 80 chars) and `summary` (one sentence, ≤ 200 chars; it appears in tooltips and lists), then the body.

The course's own `en.md` (the intro) has frontmatter too, plus 2–4 short paragraphs: what the learner will be able to do after the course, and how the boss level ties it together.

**`course.json` `mapHeight`:** `220 + (number of lessons including the boss − 1) × 150 + 160`, rounded up to a multiple of 100.

## 8. Verify everything (required)

Before you finish, **all of these** must be true. Report each one.

1. **Every Python code block runs**, and its shown output is exactly right. Write a small script **outside the repository** (in a temp directory) that:
   - extracts every ```` ```python ```` block from every lesson you wrote
   - runs each block with `python3` (this machine has Python 3.14) in its own temporary directory, with a timeout
   - compares the output with the `# …` comments or the following `text` "Output:" block, where present
   
   Blocks that are **meant** to fail must be followed by an error `text` block. The script should expect a non-zero exit for those.
   
   Blocks that need input (`input()`), files, or network should be fed or skipped explicitly. List the skipped ones and say why.
   
   Report: how many blocks were run, passed, skipped (with reasons), and failed. Fix every failure.
2. **Every quiz answer is correct.** For "what does this print" questions, run the code.
3. **`npm run content:check`** in `frontend/`: 0 errors, 0 warnings.
4. **`npm test -- --run`** and **`npm run e2e`** in `frontend/` pass. Unit tests use their own fixtures, so content doesn't affect them. Some e2e tests mention specific lessons (slugs, XP values, quiz text). If your content changes break them, **update those e2e expectations to match the new content** (see §9). Never weaken what a test checks.
5. **Look at 2–3 of the lessons in the app** (`npm run dev` on another port, e.g. 5288; don't touch the owner's server on 5173), and check that the callouts, solutions, code blocks and quiz render correctly. Stop your server afterwards.

## 9. What not to do

- Don't change anything in `frontend/`, **except** e2e test expectations that refer to specific lesson content (paths/slugs, XP numbers, titles, quiz text) in `frontend/e2e/`. Update those when the content changes. Keep each test's purpose and strength; only change the lesson-specific values.
- Don't change the spec, the outline or other prompts. If a lesson needs an app feature that doesn't exist, mention it in the report.
- Don't add raw HTML, images, or links to random websites. Links to the official Python docs (`docs.python.org`) are fine when they help, at most 2 per lesson.
- Don't commit.
- Don't write translations (`uk.md`). Translations are a separate step later.

## 10. Report

Finish with:
1. **Lessons written:** a table with id, title, slug, xp, durationMin, number of quiz questions, and the answer positions used.
2. **Verification results** (§8, all five).
3. **Notes:** topics you had to cut or move, places where the outline's split felt wrong, and anything the owner should decide.
