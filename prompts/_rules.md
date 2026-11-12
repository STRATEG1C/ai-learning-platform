# Shared rules for every milestone

These rules apply to every milestone prompt (M1–M7). Read them before you start.

## Sources of truth
- `technical-spec.md` is the specification. When this file and the milestone prompt disagree, the **milestone prompt** wins. When the milestone prompt doesn't say something, the **spec** wins.
- `course-outline.md` is the course structure (sections, lesson IDs, lesson template).
- If something is missing or contradictory in all of them, **stop and ask** instead of inventing behavior.

## Scope
- Do only what the milestone asks. Don't start features from later milestones, even partly. Leaving a clear `// TODO(M5): ...` comment is fine.
- Don't add dependencies that the spec or the prompt doesn't list. If you think one is needed, ask first.
- Don't change `technical-spec.md` or `course-outline.md`. If you find a problem in them, report it in your final summary.

## Code
- TypeScript `strict`. No `any`, no `@ts-ignore`, no non-null `!` without a one-line comment explaining why it's safe.
- Function components and hooks only. Named exports (only route modules may use default exports when needed for lazy loading).
- Import with the `@/` alias for anything under `src/`.
- No user-facing string is hard-coded in components. That includes `aria-label`, `title`, `alt` and placeholder text. Use `t('...')`.
- Styling uses CSS Modules (`Component.module.css`) and the design tokens from `src/styles/tokens.css`. No colors, font sizes or spacing values written directly in component CSS: use `var(--...)`.
- Use CSS logical properties (`margin-inline`, `padding-block`, `inset-inline-start`, ...).
- Pure logic (anything without React) goes into `src/domain/` or a `*.ts` file next to the feature, and gets unit tests.
- Keep components small. A file over ~200 lines is a sign it should be split.

## Accessibility
- Every interactive element works with the keyboard and has a visible focus style (`:focus-visible`).
- Use semantic HTML first (`button`, `a`, `nav`, `main`, `ol`). Use ARIA only when there is no semantic element.
- Respect `prefers-reduced-motion`.

## Tests
- Vitest + React Testing Library. Query by role and accessible name (`getByRole('button', { name: ... })`), not by class or test id, unless there is no other way.
- Each milestone lists the minimum tests. Add more if logic needs them.

## Finishing a milestone
Run these in `frontend/` and make sure they all pass:

```bash
npm run lint
npm run typecheck
npm test -- --run
npm run build
npm run content:check   # from M2 on
npm run e2e             # from M7 on (needs Google Chrome installed)
```

Then reply with:
1. **Summary** of what you built (short bullet list).
2. **Files**: new and changed files, grouped by folder.
3. **How to check it**: the exact steps to see the result in the browser.
4. **Command results**: the output summary of the commands above.
5. **Deviations and questions**: anything you did differently from the spec, and why, plus problems you found in the spec.

Don't commit. The user reviews first.
