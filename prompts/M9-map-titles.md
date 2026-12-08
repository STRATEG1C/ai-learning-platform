# M9: Lesson titles under the map nodes

Read `prompts/_rules.md` first and follow it. This is a focused change to the map view. Don't change anything else.

## What changes

Under each node on the map there is a small caption with the lesson id ("1.03"). The owner wants the **lesson title** there instead, so the map shows what each lesson is about without hovering or tapping.

The spec has been updated: see the new **Caption** rule in `technical-spec.md` §4.3.3. That rule replaces the M6 decision "the lesson ID, not the title".

**What stays the same:**
- The number inside the circle ("03"), the check icon, the boss castle and the star
- The tooltip and the touch card
- The accessible names of the nodes
- The "you are here" marker, the route and the layout positions

## Requirements

### 1. The caption shows the title

- In `src/features/map/MapNode.tsx`, the caption shows `lesson.title` instead of `lesson.id`. The title is already in the content locale, with the English fallback.
- The caption stays `aria-hidden="true"`. The node's accessible name already starts with "Lesson 1.03: Strings & f-strings…", so it contains the visible title (WCAG 2.5.3). Don't announce the title twice.
- Keep the current pill look (surface background, small shadow, heading font, `--text-xs`). Lower the weight from 800 to 700, so longer text stays readable.

### 2. Long titles

Titles are up to about 50 characters long (for example "Iterators, generators, decorators, context managers").
- The caption has a **maximum width**: about 160px on wide screens and about 120px on phones (`max-width: 639px`, as in the existing CSS). Use design tokens or a local custom property, not magic numbers scattered through the rules.
- It wraps to **at most two lines**, and anything longer ends with "…" (`line-clamp: 2`, with the `-webkit-` prefix for current browsers).
- Center the text, and use `text-wrap: balance`, so two-line captions look even.
- With two lines, a pill shape looks odd. Use a rounded rectangle (`--radius-md` or the nearest token) and keep the padding.

### 3. Captions never leave the map

Nodes can sit as close as x = 80 (of 1000) to the edge. On a 375px phone, that is about 30px from the screen edge, so a centered 120px caption would be cut off.
- Write a **pure function**, for example `captionOffset(px, captionWidth, mapWidth, margin)`, in `src/features/map/geometry/`. It returns how far to shift the caption sideways so that it stays at least `margin` (8px) inside the map. Shift it as little as needed, and not at all when it already fits.
- Add **unit tests**: a centered node, a node near the left edge, a node near the right edge, and a caption wider than the map (the caption is clamped to the left margin).
- `MapNode` applies the shift. Measuring the rendered caption is fine (one `ResizeObserver` or a layout effect per node is acceptable), but it must not cause visible jumping on first paint. If you use the maximum width as a safe estimate instead of measuring, say so in the report.
- The existing e2e overflow test (`e2e/overflow.spec.ts`) must still pass at phone width.

### 4. No overlaps

Check the map at **375px, 768px and 1280px** wide, in light and dark themes, for all three sections. Compare the auto-layout sections with MySQL, which has hand-placed `map` positions. Captions must not overlap:
- another node
- another caption
- a section banner

The route may pass under a caption; the caption's background covers it. If an overlap happens with the current layout:
- **Auto layout** (the zigzag): prefer a small change to the layout spacing, and add a unit test for it.
- **Hand-placed lessons** (`map` in `meta.json`): report the lesson and the overlap, and suggest new coordinates. Don't change content files.

The tooltip and the touch card may cover captions; that's expected.

### 5. Tests

- `src/features/map/MapView.test.tsx`: replace "shows the lesson id under each node, not the title" with a test that the map shows each lesson's title, and no longer shows the id caption.
- Check that a lesson with no translation shows the English title in a non-English locale (fixture content has an example, or add one).
- Update any e2e assertion that looks for the id caption on the map.

## Checking it

Run the full command list from `_rules.md`.

In the browser (`npm run dev`), open the map:
1. Every node has its title under it. Long titles wrap to two lines and end with "…" when they are longer.
2. Hover a node with a long title: the tooltip shows the full title.
3. At 375px wide, nodes near the edges have their captions shifted inward, not cut off. There is no horizontal scrolling.
4. Switch to Ukrainian: the captions show English titles (there are no translations yet), and nothing breaks.
5. "You are here", the halo and the progress ring still look right on the current node.

In the report, include screenshots or a short description of the map at the three widths. List any overlaps you found and how you resolved them.
