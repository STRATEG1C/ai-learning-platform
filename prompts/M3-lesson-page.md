# M3: Lesson page

You are a senior frontend engineer continuing work on **Python Journey**. M1 (the app shell) and M2 (the content layer) are done and committed in `frontend/`.

> **The milestone order changed.** The lesson page used to be M6 and is now M3. Progress moved to M4, the list view to M5, and the map to M6. Older prompts and code comments may still say `TODO(M6)` for the lesson page. That work belongs to this milestone now.

## Before you start

1. Read `prompts/_rules.md` and follow it.
2. Read `technical-spec.md`. **This milestone covers §3.5, §3.6, §4.5 (except what needs progress), §7.1, §7.2, §7.4 and §7.5.** Also check §11 for the new milestone order.
3. Read `prompts/_backlog.md`: the items marked **M3** are part of this milestone.
4. Look at the existing code, especially `src/pages/LessonPage.tsx`, `src/pages/SectionPage.tsx`, `src/data/` (`quiz.ts`, `hooks.ts`), `src/components/`, `src/styles/tokens.css`, and the sample lessons in `content/sections/`.

## Goal of M3

Lessons look like a well-made, game-styled learning page instead of raw text:
- Markdown is rendered with good reading typography.
- Code blocks have syntax colors, filename labels and a copy button.
- Callouts are styled boxes, and solutions are collapsible.
- The quiz is **interactive**.
- There's a table of contents and Previous / Next navigation.

Section intros are rendered the same way.

**Not in M3** (progress comes in M4): the "Complete lesson" button, XP rewards, saving quiz results, locking Next. Leave clear `TODO(M4)` comments where they'll be added.

---

## 0. Carry-over from the M2 review

1. **New `content:check` warning:** when a quiz has 2 or more questions and every question has the same `answer` index, report `Quiz answers are all at position N; vary them`. Add a test to `contentCheck.test.ts`.
2. **Rebalance the sample quizzes.** Right now 15 of 18 answers are index 1. Reorder the **options** (and update `answer`) so the right answers are spread over positions 0, 1 and 2 in every lesson. Keep `01-setup/uk.md` in sync with its `en.md`: same option order, same `answer` values. `content:check` must still pass with **0 warnings**.

---

## 1. Dependencies

Add these, with exact pinned versions:
- `react-markdown`
- `remark-gfm`
- `remark-directive`
- `rehype-highlight`
- `unist-util-visit`
- `hast-util-to-string`

Nothing else. Use `highlight.js`'s CSS classes, but **don't** import any highlight.js theme CSS: the colors come from our tokens (§4).

All Markdown code must load **only** on the lesson and section pages (they're already lazy routes). The main bundle must not grow by more than 2 KB gzipped. Report the main bundle size before and after.

---

## 2. Markdown renderer: `src/features/lesson/markdown/`

A single component that both pages use:

```tsx
<MarkdownContent body={string} lang={Locale | undefined} />
```

It renders an `<article>` with a `lang` attribute when the content is a fallback (English text on a `uk` page).

### 2.1 Pipeline
- **remark:** `remark-gfm`, `remark-directive`, then our own plugins (§2.2).
- **rehype:** `rehype-highlight`, configured like this:
  - `detect: false`
  - the `common` languages
  - aliases: `tsx` and `jsx` → `typescript` / `javascript`, `html` → `xml`, `sh` / `shell` / `zsh` → `bash`
  
  Then our heading-id plugin (§2.3).
- **Raw HTML is never rendered** (`skipHtml`). Add a test for it.
- Custom elements are mapped with the react-markdown `components` prop.

### 2.2 Remark plugins (one file each, pure, with tests)

**`remarkCallouts`**: converts container directives:

| Directive | Output | Look |
|---|---|---|
| `:::tip` | `<aside>` with `data-callout="tip"` | Lightbulb icon, translated title "Tip" |
| `:::warning` | `<aside>` with `data-callout="warning"` | AlertTriangle icon, "Watch out" |
| `:::note` | `<aside>` with `data-callout="note"` | Info icon, "Note" |
| `:::solution` | `<details>` with `data-callout="solution"` | collapsed, `<summary>` "Show solution" |
| any other name | its children, unwrapped | — |

- The titles come from i18n (`lesson.callout.tip` etc.), **not** from the plugin. The plugin only sets the element and the data attribute; the React components add the icon and the title.
- `aside`s get `aria-label` = the translated title.
- **Important:** `remark-directive` also parses **text** directives (`:name`) and **leaf** directives (`::name`) in normal prose. A sentence like "use the ratio:value form" would lose text. Convert every text and leaf directive back into its **original literal text**. Add tests with prose such as `Meet at 10:30`, `key:value` and `see::this`.

**`remarkCodeMeta`**: for each fenced code node:
- If the first line matches `^\s*(#|//|--)\s*file:\s*(\S+)\s*$`, remove that line and store the filename in `data-filename`.
- Store the language in `data-language`.
- Code blocks with the language `quiz` are left untouched (the `code` component handles them, §3).

### 2.3 Heading ids: `rehypeHeadingIds` + `slugify.ts`
- `createSlugger()` returns `slug(text)`:
  - lowercase
  - remove emoji and punctuation
  - keep Unicode letters and digits (`\p{L}\p{N}`), so Ukrainian headings produce Cyrillic slugs
  - spaces → `-`
  - duplicates get `-2`, `-3`
  
  Examples: `"🎯 Goal"` → `goal`; `"📖 Пояснення"` → `пояснення`; `"f-strings & format()"` → `f-strings-format`.
- The rehype plugin gives `id`s to `h2` and `h3` using `hast-util-to-string`.
- Headings get a small "#" anchor link that appears on hover and focus (`aria-label` "Link to this section", translated).

### 2.4 Element styling: `MarkdownContent.module.css`
A calm reading layout that still fits the game style:
- Text column max ~72ch, body size `--text-md` (≈17px), line height ~1.7.
- Headings in the heading font. `h2` gets a top margin and a soft divider.
- **Inline code** has a tinted background and the code font.
- **Links:**
  - underlined, in the accent color
  - external links (`http(s)://`) open in a new tab with `rel="noopener noreferrer"`, an external-link icon, and visually hidden "(opens in a new tab)" text
- **Lists:** comfortable spacing, and a numbered list style for `ol`.
- **Tables** (GFM): a header row style, zebra rows, wrapped in a container with `overflow-x: auto` so a wide table scrolls inside itself and **never** makes the page scroll horizontally.
- **Images:** `max-inline-size: 100%`, rounded, with `loading="lazy"`.
- **Blockquote:** a left border in the accent color (use logical properties).
- All headings have `scroll-margin-block-start`, so the header doesn't cover them when jumping to an anchor.

---

## 3. Code blocks: `CodeBlock`

Map react-markdown's `pre` / `code` so that:
- **Fenced block** → `CodeBlock` with:
  - A **top bar**: the filename (if any) or the language name (`Python`, `SQL`, `Bash`, ...; a small lookup table, falling back to the raw name), plus a **Copy** button.
  - Copy uses `navigator.clipboard.writeText` with the code text **without** the filename line. On success, the button shows a check icon and "Copied!" for 2 seconds. An `aria-live="polite"` region announces it. If the clipboard fails, show "Couldn't copy".
  - The code area scrolls horizontally inside the block (no wrapping, no page scroll), and is keyboard-focusable (`tabIndex={0}`) when it overflows.
- **Inline code** → a plain `<code>` with the inline style.
- **A ```` ```quiz ```` block** → `<Quiz source={...} />` (§5).

**Syntax colors:** define `--code-bg`, `--code-fg`, `--code-keyword`, `--code-string`, `--code-number`, `--code-comment`, `--code-function`, `--code-title`, `--code-built-in`, `--code-attr`, `--code-meta` in `tokens.css`, for **both** light and dark themes. Map the `.hljs-*` classes to them in one `codeTheme.css`. Comments must still meet 4.5:1 contrast on `--code-bg`.

---

## 4. Callout and solution components

- **Callout:**
  - a rounded box with a tinted background and a colored side border
  - the icon and title on top, then the content
  - colors from new tokens `--callout-<tip|warning|note>-bg` / `-border` / `-fg`, in both themes
- **Solution:**
  - a native `<details>` / `<summary>`, styled as a chunky button-like bar ("Show solution" / "Hide solution", with a chevron that rotates)
  - closed by default
  - the content can hold code blocks, which use the normal `CodeBlock`
  - animate the opening only when reduced motion is off

---

## 5. Interactive quiz: `src/features/lesson/quiz/`

### 5.1 Logic (pure, in `quizMachine.ts`)
Keep the state logic out of the component, so it's easy to test:

```ts
type QuizState = {
  attempt: number;                 // 1 for the first attempt
  order: number[][];               // shuffled option indexes per question, fixed for this attempt
  current: number;                 // question index
  selected: number | null;         // original option index the learner picked
  checked: boolean;                // feedback is showing
  answers: Array<number | null>;   // original index chosen per question
  finished: boolean;
};

createQuiz(questions: QuizQuestion[], random: () => number): QuizState
select(state, originalIndex): QuizState
check(state): QuizState
next(state): QuizState
retry(state, random): QuizState
score(state, questions): { correct: number; total: number }
stars(correct, total): 1 | 2 | 3    // 3 = all correct, 2 = ≥ 60%, otherwise 1
```

- Shuffle with Fisher–Yates using the `random` you pass in. Tests pass a seeded or fixed function.
- `order` is created **only** in `createQuiz` and `retry`, never during render.

### 5.2 Component
`<Quiz source={string} onFinish?={(result: { correct; total; attempt }) => void} />`
- Parse with `parseQuiz()` from M2, memoized. If parsing fails, show a translated "This quiz couldn't be loaded" callout. In development only, also show the error message.
- **One question at a time**, on a card:
  - **Progress:** "Question 2 of 3" and a row of small dots (done / current / upcoming).
  - **Question text** with inline Markdown (code, bold, italic) rendered by a small inline renderer that allows **only** those elements.
  - **Options:** a `fieldset` + `legend` (the question) with native radio inputs, styled as large chunky option cards. The whole card is clickable. Number keys 1–5 pick an option too (only when the quiz has focus).
  - **Check button:** disabled until an option is picked. After checking:
    - the picked card turns green ✓ or red ✗
    - the right card is always marked green
    - the radios become read-only
    - the explanation shows (if there is one)
    - an `aria-live` region says "Correct!" or "Not quite. The right answer is: …"
  - **Next** (or **See results** on the last question). Focus moves to the next question's legend.
- **Results card:**
  - "You got 2 of 3"
  - 1–3 stars (SVG, with a small pop animation unless reduced motion is on)
  - a short message that depends on the score
  - **Try again**, which reshuffles; the attempt number goes up
- Call `onFinish` once when each attempt finishes. The lesson page passes a callback that does nothing for now, with `// TODO(M4): save first-attempt score and award the quiz bonus`.
- The quiz card sits right under the `## ❓ Quiz` heading, with no extra wrapper text in between.

---

## 6. Lesson page layout

Replace the placeholder `LessonPage`:

```
┌─────────────────────────────────────────────────────────┐
│ Course › Python Basics › Strings & f-strings            │  breadcrumbs (nav, aria-label)
│ [1.03]  Strings & f-strings                             │  id badge + h1
│ Create, slice and format text…                          │  summary
│ ⏱ 35 min   ⭐ 50 XP   [Not translated yet…]             │  meta chips (+ fallback notice)
├──────────────────────────────────────┬──────────────────┤
│                                      │ On this page     │  TOC: desktop ≥ 1024px,
│   <MarkdownContent />                │  • Goal          │  sticky
│                                      │  • Explanation   │
│                                      │    – Indexes…    │
│                                      │  • Try it        │
├──────────────────────────────────────┴──────────────────┤
│ ← 1.02 Variables                    1.B Boss: To-do → │  prev / next cards
└─────────────────────────────────────────────────────────┘
```

- **Breadcrumbs:** Course (→ `/:lang`) › Section title (→ section page) › Lesson title (the current page, `aria-current="page"`).
- **ID badge:** boss levels show a castle or flag icon and a translated "Boss" label in the `--biome-<section biome>-accent` color. Normal lessons use the section's biome color too, so each section has its own tint.
- **Table of contents (`Toc`):**
  - Built from the rendered `h2` and `h3` **in the DOM** after render, so it always matches the real ids.
  - The active item is tracked with `IntersectionObserver`.
  - Clicking scrolls smoothly (instant with reduced motion) and updates the URL hash.
  - Below 1024px, it's a collapsible "On this page" `<details>` above the content.
- **Previous / Next:** follow the **course order** from `useCourse().lessons`, crossing section boundaries (so after 1.B comes 2.01). Each one is a card with the direction, ID and title. The first lesson has no Previous, and the last has no Next. Add `// TODO(M4): lock Next when the next lesson is locked`.
- **Scrolling:** when the lesson changes, scroll to the top. When the URL has a hash, scroll to that heading instead (after rendering).
- **Draft lessons:** show **nothing** about the draft status to learners. In development only, show a small "Draft" badge next to the ID.
- **Tab title:** `<lesson title> · Python Journey`.
- Remove the temporary `<pre>`. If `ContentPages.module.css` has styles nothing uses any more, remove them.

## 7. Section page

Replace the `<pre>` intro with `<MarkdownContent />`. Restyle the lesson list on that page as simple cards: ID badge, title, summary, duration, XP; boss levels look different. **Keep it simple:** this is not the M5 list view, so no collapsing, filters or progress.

---

## 8. i18n

Every new string goes into **both** `en` and `uk` `common.json`:
- callout titles
- solution show/hide
- copy / copied / copy failed
- quiz texts: question counter, check, next, see results, correct, not quite, the right answer is, results, try again, score messages, quiz load error
- TOC title
- previous / next
- breadcrumbs label
- boss label
- "opens in a new tab"
- heading anchor label

Use i18next interpolation and plurals where numbers appear.

---

## 9. Tests (minimum)

| Test file | Checks |
|---|---|
| `slugify.test.ts` | emoji removed; Cyrillic kept; punctuation; duplicates get `-2`; empty text |
| `remarkCallouts.test.ts` | each callout type; unknown directive is unwrapped; text and leaf directives become their original text (`10:30`, `key:value`, `see::this`) |
| `remarkCodeMeta.test.ts` | filename lines with `#`, `//`, `--` are extracted and removed; a normal first-line comment is kept; the language is stored |
| `MarkdownContent.test.tsx` | raw HTML is not rendered; a tip renders as `aside` with its translated name; a solution is collapsed and opens on click; a quiz block renders the quiz, not code; external links have `rel` and the hidden text; h2s get the expected ids |
| `CodeBlock.test.tsx` | the filename label is shown and removed from the code; Copy calls the clipboard with the right text and announces "Copied!"; a clipboard failure shows the error text |
| `quizMachine.test.ts` | the shuffle uses the given `random`; the order is fixed within an attempt and changes on retry; `select` → `check` → `next` flow; can't check without a selection; score; stars thresholds |
| `Quiz.test.tsx` | full run with a fixed `random`: pick, check, feedback, explanation, next, results; Try again; `onFinish` is called once per attempt; invalid YAML shows the error callout |
| `Toc.test.tsx` | lists h2/h3 from the content; clicking updates the hash (mock `IntersectionObserver` and `scrollIntoView`, which jsdom doesn't have) |
| `LessonPage.test.tsx` | breadcrumbs; Previous / Next across a section boundary; no Previous on the first lesson; the boss badge |
| `contentCheck.test.ts` | the new "same answer index" warning (§0) |

Use the M2 fixture repository. Add fixture lessons with callouts, code and a quiz where needed.

---

## 10. Done when

- [ ] `content:check`: 0 errors and **0 warnings**; quiz answers are spread out.
- [ ] `/en/python-basics/strings-and-f-strings` looks like a finished lesson page: styled text, colored code with a filename bar and a working Copy button, callouts, a collapsed solution, the TOC on desktop, and Previous / Next.
- [ ] The quiz is a card, one question at a time: it shuffles, gives feedback with explanations, shows results with stars, and Try again works.
- [ ] `/uk/python-basics/setup` renders in Ukrainian, with Cyrillic heading ids and working TOC links.
- [ ] Section intros render as Markdown.
- [ ] It looks right in **both themes** (code colors and callouts included), and at **375px** there's no horizontal page scroll (wide code and tables scroll inside themselves).
- [ ] Keyboard only: tab through links, Copy, the solution toggle, and every quiz control. Focus is always visible.
- [ ] Main bundle grew by ≤ 2 KB gzipped (report before and after); the Markdown libraries are in the lazy chunks.
- [ ] `lint`, `typecheck`, `test -- --run`, `build` and `content:check` all pass.

Finish with the report from `prompts/_rules.md`.
