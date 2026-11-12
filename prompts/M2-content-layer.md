# M2: Content layer

You are a senior frontend engineer continuing work on **Python Journey**. M1 (the app shell) is done and committed in `frontend/`.

## Before you start

1. Read `prompts/_rules.md` and follow it. Note that `npm run content:check` is now one of the required finishing commands.
2. Read `technical-spec.md`. **This milestone covers §3 (all of it), §5.2, §5.3, §6.2 and §8.** Read those sections carefully. §4.1 explains how the routes use the data.
3. Read `course-outline.md`: the lesson IDs and the lesson template.
4. Look at the existing code in `frontend/src/` (especially `app/`, `i18n/`, `pages/`, `test/`) so you follow the same style.

## Goal of M2

Lessons can be loaded from the `content/` folder as typed, validated data, in the active language with English as the fallback. A `content:check` command catches broken content. There is sample content for two sections.

**Not in M2:** rendering Markdown (M6), map and list views (M4, M5), progress (M3). Pages stay simple placeholders, but they show real data.

---

## 1. Dependencies

Add these, with exact pinned versions:
- runtime: `zod` (v4), `yaml`
- dev: `tsx`

Nothing else.

## 2. Vite setup

### 2.1 `@content` alias
In `vite.config.ts`, add the alias `@content` → `<repo root>/content`. The `import.meta.glob` patterns use it, so they don't depend on the file's location.

### 2.2 Frontmatter plugin: `frontend/vite/frontmatterPlugin.ts`
A Vite plugin that handles the import query `?frontmatter` on `.md` files:
- In `load(id)`: if the id ends with `.md?frontmatter`, read the file from disk, parse it with `parseFrontmatter()` (§3.2), and return `export default <JSON of the frontmatter object>`.
- Call `this.addWatchFile(path)`, so editing a lesson's title in `npm run dev` updates the app.
- If parsing fails, throw an error that includes the file path.

Register it in `vite.config.ts`. Vitest uses the same config, so it also works in tests.

Make sure `tsconfig.node.json` (or the matching config) includes `vite/` and `scripts/`, so lint and typecheck cover them.

---

## 3. Shared, environment-neutral modules (`src/data/`)

These files are used by the browser app, the Vite plugin **and** the Node check script. Rules for them:
- **Relative imports only** (no `@/` alias), and no `import.meta`, DOM, `node:*` or Vite APIs.
- Pure functions, with unit tests.

### 3.1 `schemas.ts` (zod)
Use `.strict()` objects, so unknown fields (like typos) are rejected.

| Schema | Rules |
|---|---|
| `sectionMetaSchema` | spec §3.2: `id` kebab-case; `number` int ≥ 1; `biome` enum; `mapHeight` int 400–5000 |
| `lessonMetaSchema` | spec §3.3: `id` matches `/^\d+\.(\d{2}\|B)$/`; `slug` kebab-case; `order` int 1–99; `type` enum; `xp` int (30–80 for lessons, 150–300 for bosses, checked with `.superRefine`); `durationMin` int 5–180; `map` optional `{x: 0–1000, y: ≥ 0}`; `status` optional enum, default `ready` |
| `frontmatterSchema` | `title` (1–80 chars), `summary` (1–200 chars) |
| `quizSchema` | array of 1–10 questions: `question` (non-empty), `options` (2–5 non-empty strings), `answer` (int, must be a valid index into `options`; check with `.superRefine`), `explanation` (optional) |

Export the inferred types (`SectionMetaFile`, `LessonMetaFile`, `Frontmatter`, `QuizQuestion`).

Cross-file rules (folder prefix vs. `order`, id vs. section number) are **not** in the schemas. They belong to the content check (§5).

### 3.2 `frontmatter.ts`
```ts
parseFrontmatter(source: string): { data: unknown; body: string }
```
- The frontmatter must be the very first thing in the file: `---` on line 1, then YAML, then a closing `---` line.
- Handles `\n` and `\r\n` line endings, and a BOM.
- If there's no frontmatter, throw a `FrontmatterError`. If the YAML is invalid, also throw `FrontmatterError`, with the YAML parser's message.
- `body` is everything after the closing `---`, with the leading blank lines removed.
- It does **not** validate. The caller validates `data` with `frontmatterSchema`.

### 3.3 `quiz.ts`
```ts
extractQuizBlocks(body: string): Array<{ line: number; source: string }>
parseQuiz(source: string): QuizQuestion[]   // YAML → validated with quizSchema; throws on error
```
A quiz block is a fenced block that opens with a line that is exactly ```` ```quiz ```` and closes with ```` ``` ````. `line` is the 1-based line number of the opening fence in the body.

### 3.4 `markdownScan.ts` (used by the content check)
A small line-based scanner that tracks whether it's inside a fenced code block (triple backticks), so headings and directives inside code are ignored. It returns:
- the `##` headings (text + line),
- container directive names (`:::name` at the start of a line),
- code fences opened without a language (line numbers).

### 3.5 `paths.ts`
Parses content file paths into their parts, so everything else stays independent of how the keys look:
```ts
parseContentPath(path: string):
  | { kind: 'sectionMeta'; sectionDir: string }
  | { kind: 'sectionLocale'; sectionDir: string; locale: string }
  | { kind: 'lessonMeta'; sectionDir: string; lessonDir: string }
  | { kind: 'lessonLocale'; sectionDir: string; lessonDir: string; locale: string }
  | null
```
Match on the part from `sections/` onwards (`sections/<dir>/section.json`, `sections/<dir>/<locale>.md`, `sections/<dir>/lessons/<dir>/meta.json`, `sections/<dir>/lessons/<dir>/<locale>.md`), and ignore everything before it. `import.meta.glob` keys and real file-system paths look different, and this must work for both. Strip any `?query` suffix.

Also add `folderOrder(dir: string): number | null`, which reads the two-digit prefix (`03-strings` → 3).

---

## 4. Domain types and repository

### 4.1 `src/domain/types.ts`
The types from spec §5.2: `Biome`, `LessonId`, `LessonStatus`, `Section`, `LessonMeta`, `LessonContent`, plus `CourseData = { sections: Section[]; lessons: LessonMeta[] }`. Add `status: 'draft' | 'ready'` to `LessonMeta`.

### 4.2 `src/data/contentRepository.ts`
- The `ContentRepository` interface from spec §5.3 (it has four methods).
- `ContentNotFoundError`, and `ContentValidationError` (with `path: string` and a readable message).

### 4.3 `src/data/localContentRepository.ts`
Build it so the logic can be tested **without** `import.meta.glob`:

```ts
interface ContentSources {
  sectionMeta: Record<string, unknown>;                  // eager JSON
  lessonMeta: Record<string, unknown>;                   // eager JSON
  frontmatter: Record<string, unknown>;                  // eager, from ?frontmatter (all locales, sections + lessons)
  bodies: Record<string, () => Promise<string>>;         // lazy, from ?raw (all locales, sections + lessons)
}

export function createLocalContentRepository(sources: ContentSources): ContentRepository;
```

`src/data/contentSources.ts` is the **only** file that calls `import.meta.glob` (with the `@content/...` patterns, `import: 'default'`). It exports the real `ContentSources`.

Behavior:
- Validate every file with its schema the first time it's used. On failure, throw `ContentValidationError` with the path. For `getCourse`, validate everything on the first call, then cache the validated data in the repository (the locale only changes which frontmatter is picked).
- Ignore files whose locale isn't in `SUPPORTED_LOCALES` (the content check reports them).
- **Order:** sections by `number`; lessons by section, then `order`. `Section.lessonIds` is in that order. `getCourse().lessons` is the flat course order (later milestones depend on this).
- **Fallback** works per file: use `<locale>` if that file exists, otherwise `en` with `isFallback: true`.
- `getLesson` / `getSectionIntro`: an unknown `sectionId` or `slug` → `ContentNotFoundError`. The returned `body` comes **without** frontmatter (use `parseFrontmatter`).
- `getCoverage`: for each supported locale, the percentage (rounded down) of section + lesson `.md` files that exist in that locale, out of the number of English files. English is always 100.

### 4.4 React integration (`src/data/`)
- `ContentRepositoryContext`, with a provider added to `AppProviders` using the real repository. Tests can pass a fixture repository.
- Hooks that **suspend** with React 19 `use()`:
  - `useCourse(): CourseData`
  - `useSectionIntro(sectionId)`
  - `useLesson(sectionId, slug)`
  - `useCoverage()`
- The locale comes from the current `:lang` (use the existing i18n or the params, whichever M1 code already uses).
- **Important:** never create a new promise during render. Cache the promises per repository instance and per key (`course:uk`, `lesson:python-basics/setup:uk`, ...) in a `WeakMap<ContentRepository, Map<string, Promise<...>>>`. Write a short test showing that rendering twice doesn't call the repository twice.

### 4.5 Errors and loading in the routes
- Wrap the page routes under `/:lang` in a **pathless layout route** with an `errorElement`, so errors show **inside** the app shell (the header stays visible).
- The error element shows `NotFoundPage` for `ContentNotFoundError`. For anything else, it shows a translated "Something went wrong" panel with the error message (in development only) and a "Back to the course" link.
- Put a `<Suspense>` with the existing `Loader` around the page outlet.

---

## 5. Content check: `npm run content:check`

### 5.1 Structure
- `src/data/contentCheck.ts`: a **pure** function:
  ```ts
  checkContent(files: Map<string, string>, supportedLocales: readonly string[]): CheckResult
  // files: path (relative to content/, e.g. "sections/01-python-basics/section.json") → file text
  interface CheckResult {
    errors: Issue[]; warnings: Issue[];
    coverage: Record<string, { files: number; total: number }>;
    drafts: string[];   // lesson ids with status "draft"
  }
  interface Issue { path: string; line?: number; message: string }
  ```
- `frontend/scripts/check-content.ts`: a thin CLI. It reads every file under `<repo root>/content` (resolved from `import.meta.dirname`), calls `checkContent`, and prints:
  1. errors (in red), then warnings (in yellow), each as `path:line  message`. Use plain ANSI codes and no extra dependencies, with no colors when `NO_COLOR` is set or the output isn't a TTY.
  2. a coverage table per locale
  3. the list of drafts
  4. a final line with the totals
  
  It exits with code 1 if there are errors.
- `package.json` script: `"content:check": "tsx scripts/check-content.ts"`.

### 5.2 Rules
Implement all errors and warnings in spec §8, including these cross-file errors:
- the section folder prefix ≠ `number`, or the lesson folder prefix ≠ `order`
- the lesson `id` ≠ `<section number>.<order padded to 2>` (or `<n>.B` for bosses)
- `type: "boss"` ⇔ `order: 99`: one without the other is an error
- more than one boss in a section
- duplicate section `number`s within the course
- `map.y` > the section's `mapHeight`
- a locale file whose frontmatter is invalid (any locale, not only `en`)
- a quiz block in a translated file that has a different number of questions, or different `answer` values, than the English one

Plus these warnings:
- `section.json` with no lessons
- a file that the scanner doesn't recognize (anything other than the four path kinds, `.gitkeep` and `README.md`)

### 5.3 Tests
`contentCheck.test.ts` with in-memory fixtures. Write a small fixture builder (e.g. `makeCourse({ ...overrides })`) so each test changes only one thing. Cover **every** error rule at least once, plus each warning, and the coverage and draft output.

---

## 6. Sample content

Create this in `<repo root>/content/sections/` using the **real** IDs and slugs from `course-outline.md`. Every lesson `meta.json` has `"status": "draft"`.

| Folder | ID | Notes |
|---|---|---|
| `01-python-basics/` | section 1 | `biome: meadow`, `mapHeight: 1400`. Has `en.md` **and** `uk.md`. |
| `…/lessons/01-setup/` | 1.01 | has `en.md` **and** `uk.md` (to test the fallback); has `map` |
| `…/lessons/02-variables/` | 1.02 | has `map` |
| `…/lessons/03-strings/` | 1.03 | **no `map`** (to test the automatic layout later) |
| `…/lessons/99-boss-cli-todo/` | 1.B | `type: boss` |
| `02-mysql-basics/` | section 2 | `biome: mines`, `mapHeight: 1200`. `en.md` only. |
| `…/lessons/01-intro-and-docker/` | 2.01 | |
| `…/lessons/02-tables-and-types/` | 2.02 | |
| `…/lessons/03-crud/` | 2.03 | |
| `…/lessons/99-boss-schema-design/` | 2.B | `type: boss` |

**Lesson bodies** are short (about 60–120 lines each) but **real and correct**: proper explanations and working code, not lorem ipsum. Each one uses the six headings from spec §3.5. Together, the sample lessons **must** use every content feature at least once:
- `:::tip`, `:::warning`, `:::note`, and `:::solution` containing a code block
- a quiz block with 3 questions (in every regular lesson; bosses have a task description and acceptance checklist instead of a quiz)
- code blocks in `python`, `bash` and `sql`, and at least one with a `# file: main.py`-style first line
- `uk.md` for 1.01: a full Ukrainian translation, including the quiz, with the same `answer` values

Section `en.md` files: frontmatter + a 2–4 paragraph intro saying what the learner will be able to do after the section.

`content:check` must report **no errors** for this content. Warnings are fine only if they're intentional, and the report should explain each one.

---

## 7. Using the data in the pages (temporary, simple)

Keep the existing placeholder look, but:
- **`SectionPage`**: shows the section title and summary, a "Not translated yet, showing English" notice when `isFallback`, and the intro body as **plain preformatted text** for now (M6 renders Markdown). Below that, a simple `<ol>` of the section's lessons that link to their lesson pages.
- **`LessonPage`**: shows the lesson ID, title, summary, duration, XP, the fallback notice, and the body as plain preformatted text.
- Unknown section or lesson → the 404 page, inside the shell.
- **`CourseHomePage`**: under `import.meta.env.DEV`, add a **"Content inspector"** panel below the token preview that lists every section with its lessons (ID, title, `draft` badge, fallback badge), linking to each page.
- **Language switcher:** show the coverage for non-English locales, e.g. `Українська (25%)`. Use `useCoverage()`, inside a Suspense boundary that doesn't block the header from rendering.

Every new string goes into **both** `en` and `uk` `common.json`.

---

## 8. Tests (minimum)

| Test file | Checks |
|---|---|
| `frontmatter.test.ts` | valid; CRLF; BOM; missing frontmatter; invalid YAML; body has no leading blank lines |
| `schemas.test.ts` | a valid example of each schema; an unknown field is rejected; XP range by type; quiz `answer` out of range |
| `quiz.test.ts` | finds blocks and their line numbers; ignores ```` ```python ````; invalid YAML throws |
| `markdownScan.test.ts` | headings and directives inside code fences are ignored; fences without a language are found |
| `paths.test.ts` | all four kinds; glob-style keys and absolute file-system paths; a `?raw` suffix; unrelated paths → `null` |
| `localContentRepository.test.ts` | ordering; per-file fallback + `isFallback`; unsupported locale files ignored; `ContentNotFoundError`; `ContentValidationError` includes the path; coverage numbers; `status` default |
| `contentCheck.test.ts` | see §5.3 |
| `hooks.test.tsx` | no repeated repository calls on re-render; switching locale loads the new locale |
| `pages.test.tsx` | `/uk/python-basics/setup` shows the Ukrainian title, with no fallback notice; `/uk/python-basics/variables` shows the English title **with** the fallback notice; `/en/python-basics/nope` shows the 404 page inside the shell |

Repository and page tests use a **fixture repository** or fixture `ContentSources`, not the real `content/` folder, so editing lessons later never breaks tests.

---

## 9. Done when

- [ ] `npm run content:check` passes, and prints the coverage table (uk ≈ 20%) and 8 drafts.
- [ ] Breaking a file on purpose (e.g. setting the quiz `answer: 7` in `1.02`) makes `content:check` fail with the right path and line. Undo it afterwards.
- [ ] In `npm run dev`: the content inspector lists both sections. The lesson pages show their data. `/uk/python-basics/setup` is in Ukrainian; other `uk` lessons show the fallback notice.
- [ ] Changing a lesson title in `en.md` while `npm run dev` is running updates the page without restarting.
- [ ] `npm run build`: lesson bodies are in **separate chunks**, not in the main bundle. Check the build output and include the chunk list in your report.
- [ ] `lint`, `typecheck`, `test -- --run`, `build` and `content:check` all pass.

Finish with the report from `prompts/_rules.md`.
