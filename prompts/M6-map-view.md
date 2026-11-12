# M6: The world map

You are a senior frontend engineer continuing work on **Python Journey**. M1–M5 are done and committed in `frontend/`: the app shell, the content layer, the lesson page with the quiz, progress / XP / settings, and the course home page with the list view. Right now the map view is a placeholder (`src/features/map/MapView.tsx`). This milestone replaces it with the real map.

## Before you start

1. Read `prompts/_rules.md` and follow it.
2. Read `technical-spec.md`. **This milestone covers §4.3 (all of it), §7.3 and §7.4.** §4.3 was rewritten recently: the map has **two layers** (an SVG art layer + an HTML interactive layer), uses a **pixel projection**, and treats **mouse and touch devices differently**. Also re-read §4.6 (statuses, current lesson, XP) and §6.5.
   - **Nothing is locked.** Every node opens its lesson.
3. Read `prompts/_backlog.md`. No rows are planned for M6, but don't undo anything listed there as fixed.
4. Look at the existing code you'll reuse:
   - `src/features/map/MapView.tsx` (the placeholder to replace) and `src/pages/CourseHomePage.tsx`
   - `src/features/lesson/biomeIcons.ts`, `biomeStyle.ts`, `motion.ts`
   - `src/features/progress/hooks.ts` (`useLessonStatuses`, `useLessonProgress`, `useCurrentLesson`, `useSectionProgress`), `StatusIcon`
   - `src/features/list/` (how `ListView` scrolls to the current row; how `LessonRow` builds its accessible name; reuse the same text)
   - `src/lib/useMediaQuery.ts`, `src/lib/breakpoints.ts`
   - `src/styles/tokens.css` (biome tokens, `--color-route`, `--color-route-done`, `--color-muted-node`)
   - the sample content's `section.json` (`mapHeight`) and `meta.json` (`map`) files

## Goal of M6

The default view of the course home is a **game-style world map**:
- Each section is a biome region with its own art.
- Lessons are nodes on a winding route: solid where completed, dashed ahead.
- Every node shows its status.
- A "You are here" marker shows where the learner is.
- Tooltips (mouse) or lesson cards (touch) show the details.
- It works and looks good from 320px phones to wide desktops, in both themes, with the keyboard and with a screen reader.

**No new dependencies.** Everything is hand-made SVG + React + CSS.

---

## 0. Content check update (do this first)

Spec §4.3.4 adds a **warning** to `content:check`:
- `map.y < 160`
- `map.y > mapHeight − 80`
- `map.x` outside 80–920

Add it with tests. Then fix the sample `meta.json` files that trigger it, by moving those nodes inside the allowed area. `content:check` must end with **0 warnings**.

---

## 1. Pure geometry: `src/features/map/geometry/`

Everything here is pure TypeScript (no React, no DOM), with unit tests. Each concern gets its own file.

### 1.1 `layout.ts`
```ts
interface MapPoint { x: number; y: number }   // map units; y is absolute (sections stacked)

computeLayout(sections: Section[], lessons: LessonMeta[]): {
  positions: Map<LessonId, MapPoint>;
  regions: Array<{ sectionId: string; top: number; height: number }>;  // map units
  totalHeight: number;
}
```
- Sections are stacked in order; `regions[i].top` is the sum of the heights of the previous sections.
- Lessons **with** `map`: use it, clamped to x 80–920 and y 160 to `mapHeight − 80` (relative to their section), then offset by the region's `top`.
- Lessons **without** `map`: use the zigzag from §4.3.4.
  - **x** alternates 250 / 750, starting with whichever side is farther from the previous lesson's x (so the route snakes).
  - Add a deterministic variation of ±60 from a small hash of the lesson ID (write a tiny `hashString` function; don't use `Math.random`).
  - **y** is spread evenly between 160 and `mapHeight − 80`, over **all** lessons of the section in order. Lessons with a fixed `map` keep their place in that order.
- An empty section still gets its region.

### 1.2 `projection.ts`
```ts
createProjection(containerWidth: number): {
  sx: number; sy: number;                         // sy = max(sx, 0.55)
  project(p: MapPoint): { px: number; py: number };
  height(totalHeightUnits: number): number;       // pixel height of the whole map
}
```

### 1.3 `route.ts`
```ts
routeSegments(points: Array<{ px: number; py: number }>, tension = 0.5): string[]
```
- Catmull-Rom → cubic Bézier.
- Returns **one SVG path `d` string per pair** of consecutive points (`n − 1` segments), so each segment can be styled on its own.
- Each segment starts and ends exactly at its two points.
- For the first and last segments, use the endpoints themselves as the missing neighbours.

### 1.4 `decorations.ts`
```ts
interface Decoration { kind: string; px: number; py: number; scale: number; flip: boolean }
placeDecorations(opts: {
  biome: Biome; regionPx: { top: number; height: number; width: number };
  avoid: Array<{ px: number; py: number }>;   // node centers + points sampled along the route
  seed: string;                               // the section ID
  density: number;                            // decorations per 100 000 px²; pick a sensible default per biome
}): Decoration[]
```
- A small seeded PRNG (e.g. mulberry32 over `hashString(seed)`), so the same input always gives the same output.
- Rejection sampling: no decoration within 70px of any `avoid` point or another decoration, and none in the banner area (the top 140 units of the region, projected).
- Decoration `kind`s per biome come from §2.2.
- Cap the count per region (e.g. 40), so large regions don't get heavy.

### 1.5 `sampleRoute.ts`
A helper that samples points every ~40px along the route segments (an approximation of each cubic Bézier is fine), for `avoid`.

---

## 2. Art layer (SVG, `aria-hidden="true"`, `focusable="false"`)

One `<svg>` sized to the container width × the projected height (`width` and `height` in px, no `viewBox` scaling, since the geometry is already in px).

### 2.1 Regions
For each region:
- a background shape filled with `var(--biome-<name>-bg)`
- the **top edge is a soft wave** (a path with 3–4 gentle curves, seeded by the section ID), drawn over the region above it, so biomes blend instead of meeting at a hard line
- the first region has a straight top

### 2.2 Biome decorations
Each `kind` is a small React component drawing simple shapes in the biome's `fg`/`accent` tokens, at **reduced opacity** (≈ 0.35–0.6), so they never compete with nodes. Design them as a friendly, flat, slightly rounded illustration style, using a few paths and circles each:

| Biome | Kinds (at least 3 each) |
|---|---|
| `meadow` | tree, bush, flower cluster, grass tuft |
| `mines` | crystal, rock, mine cart, lantern |
| `forge` | mountain, anvil, smoke puff, ember |
| `village` | house, fence, well, tree |
| `sky` | cloud, floating island, star |
| `castle` | tower, banner flag, wall segment |

Put them in `src/features/map/art/` (one file per biome is fine). Only `meadow` and `mines` are used by the sample content, but implement all six; later sections will need them. The decorations must look right in **both themes** (they use tokens, so check by eye).

### 2.3 Route
- One path per segment from `routeSegments`.
- **Segment style:**
  - a segment **between two completed lessons** is a solid line in `--color-route-done`, 6px
  - every other segment is **dashed** in `--color-route`, 5px, `stroke-dasharray` like `2 14` with `stroke-linecap: round`, which gives a dotted trail look
- Under every segment, draw a wider, faint "path bed" stroke (the biome `bg` darkened a little through a token, or `--color-route` at low opacity), so the trail reads as a path on the ground.
- **The segment leading into the current lesson** gets a slow dash animation (`stroke-dashoffset`, ~1.5s loop). It's off with `prefers-reduced-motion`.

---

## 3. Interactive layer (HTML over the SVG)

A positioned container with the same size as the SVG. Everything is absolutely positioned with `inset-inline-start` / `inset-block-start` in px from the projection, and translated by −50% / −50% to center on its point.

### 3.1 Structure (semantics from §4.3.1)
```html
<section aria-labelledby="map-title" class="map">
  <h2 id="map-title" class="visually-hidden">Course map</h2>
  <ol class="sections">
    <li>                                     <!-- one per section -->
      <div class="banner">… <h3>Python Basics</h3> … 3 / 4 … <a>Open section page</a></div>
      <ol class="nodes"> <li>…node…</li> … </ol>
    </li>
  </ol>
</section>
```

### 3.2 Section banner
- Positioned at the top of its region: centered, within the reserved 140 units.
- A rounded "signboard" card with:
  - a number badge in the biome accent
  - the biome icon (`BIOME_ICONS`)
  - the title (`h3`)
  - a small `ProgressBar` with "3 / 4"
  - a text link "Open section page"
- At most ~420px wide, and narrower on phones (the summary isn't shown).

### 3.3 Lesson node (`MapNode`)
**Size:** 52px for lessons, 68px for bosses; at least 44px on phones. A chunky circular button style, with the same "pressed" feel as `Button`: a bottom shadow, moving down on `:active`.

| Status | Look |
|---|---|
| `new` | surface background, biome-accent border (3px), lesson order number in the heading font |
| `in-progress` | the number, and a **progress ring** around the node showing the latest score (`conic-gradient` in the biome accent over `--color-muted-node`; fraction = correct / total) |
| `completed` | filled with the biome accent, a white check icon, and a small star badge at the top right |
| boss (any status) | larger, with a castle icon instead of the number; the same status treatments |

**Current lesson** (exactly one, or none when everything is done):
- a **pulsing halo** ring (animated scale + opacity; static ring with reduced motion)
- a **"You are here" marker** above the node: a small map-pin shape in `--color-accent` with a star, gently bobbing (static with reduced motion), plus a small pill label "You are here" under the pin (translated)

**Node label:** a small caption under every node (the lesson ID, e.g. "1.03"). Not the title, which goes in the tooltip or card, so the map stays clean.

### 3.4 Mouse vs touch (`useMediaQuery('(hover: hover)')`)
**Mouse / keyboard devices:**
- The node is an `<a href>` to the lesson, with the accessible name built the same way as `LessonRow`'s (reuse or extract that function, don't duplicate the wording).
- **Tooltip card** on hover **and** on keyboard focus:
  - title, summary (2-line clamp), duration, XP (`33 / 50 XP` etc.) and the status
  - linked with `aria-describedby`
  - It goes **above** the node, flips **below** when there isn't room above in the viewport, and is shifted horizontally to stay inside the map container. Write this placement as a pure function (`placeTooltip(nodeRect, tooltipSize, containerRect, viewport)`) and test it.
  - It hides on mouse leave, on blur and on Escape.
  - Only one tooltip shows at a time.

**Touch devices:**
- The node is a `<button aria-expanded aria-controls>` (no navigation on tap).
- Tapping opens a **lesson card** (the same content as the tooltip, plus an "Open lesson" primary link; for a boss, "Open boss level"), placed with the same function.
- It closes on outside tap, on Escape, or when another node is tapped. Focus moves to the "Open lesson" link when it opens, and back to the node when it closes with Escape.

### 3.5 Scrolling
- When the map is shown (first load or after switching from the list), scroll the current node into view **only if it's outside the viewport**: centered, smooth unless reduced motion is set. Never move focus.
- **Floating "You are here" button:**
  - fixed near the bottom of the viewport (inline-end side; above the bottom safe area on phones)
  - shown only while the current node is out of view (`IntersectionObserver` on the node)
  - shows an arrow pointing up or down, depending on where the node is
  - clicking scrolls to the node and moves focus to it
  - not shown when there's no current lesson

### 3.6 Resizing
- Measure the container width with a `ResizeObserver` (a small `useElementWidth` hook in `src/lib/`).
- Recompute the projection, the route and the decorations when the width changes. Memoize them by width and progress, so hovering a node doesn't recompute anything.
- Before the first measurement, render nothing in the map area except a skeleton of the right height (avoid a layout jump).

---

## 4. Course home integration
- Replace the placeholder `MapView`. Remove the placeholder text and "Show list" button, and their i18n keys.
- Map is still the default view. Switching views keeps working as in M5.
- **Dark theme:** every color comes from tokens. Add tokens if needed (e.g. `--map-path-bed`, `--map-node-shadow`, `--map-halo`) for both themes.

---

## 5. i18n
Every new string goes into **both** `en` and `uk` `common.json`:
- course map title
- You are here
- Open lesson / Open boss level
- the floating button label ("Back to your lesson")
- tooltip labels (duration, XP, status)
- Open section page

Reuse the existing keys where they exist (status texts, XP formats, Boss).

---

## 6. Tests (minimum)

| Test file | Checks |
|---|---|
| `layout.test.ts` | stacked region tops and `totalHeight`; fixed positions kept and clamped; zigzag alternates sides and stays within the bounds; deterministic (same input → same output); y spread evenly inside 160 … mapHeight − 80; empty section |
| `projection.test.ts` | `sx` / `sy` at 1000, 640 and 320 px; `sy` never below 0.55; `height()` |
| `route.test.ts` | `n − 1` segments; each starts and ends at its points; 2 points → 1 segment; 1 or 0 points → no segments |
| `decorations.test.ts` | deterministic for a seed; no decoration within 70px of an avoid point or another decoration; none in the banner area; count cap |
| `placeTooltip.test.ts` | above by default; flips below near the top; stays inside the container horizontally on both edges |
| `MapView.test.tsx` | renders one banner per section and one node per lesson, in course order (DOM order); exactly one current marker; the node accessible name matches `LessonRow`'s; node links point to the lesson (mouse mode); the tooltip appears on focus and hides on Escape; touch mode (mock `(hover: none)`): a node is a button, a tap opens the card with "Open lesson", outside tap closes it; the floating button appears when the current node is out of view (mock `IntersectionObserver`) |
| `contentCheck.test.ts` | the new map position warnings |

Mock `ResizeObserver`, `IntersectionObserver` and `matchMedia` in `src/test/setup.ts` (extend what's there). Give the mock container a fixed width in tests.

---

## 7. Visual check (required, include it in your report)

Run your own dev server on another port (e.g. `npm run dev -- --port 5288 --strictPort`). Don't touch the user's server on port 5173, and stop yours when you're done.

Then drive headless Chrome through the DevTools protocol:
- launch with `--headless=new --hide-scrollbars`
- `Emulation.setDeviceMetricsOverride({ width, height: 900, deviceScaleFactor: 1, mobile: false })` (**`mobile: false`**, because `mobile: true` hides horizontal overflow)
- seed progress with:
  ```js
  localStorage.setItem('pj-progress', JSON.stringify({state:{progress:{version:1,quiz:{'1.01':{correct:3,total:3,at:'2026-11-12T10:00:00Z'},'1.02':{correct:3,total:3,at:'2026-11-12T10:00:00Z'},'1.03':{correct:2,total:3,at:'2026-11-12T10:00:00Z'}},bosses:{}}},version:1}))
  ```
  then reload `/en?view=map`

Check:
1. `document.documentElement.scrollWidth` equals the viewport at **320, 375, 768 and 1280px**, with and without progress. Report the table.
2. Take full-page screenshots at 375 and 1280px in **light and dark** (use `Emulation.setEmulatedMedia` with `prefers-color-scheme`), and **look at them**. Fix anything that looks wrong:
   - overlapping nodes or labels
   - decorations on top of the route or nodes
   - a banner covering a node
   - a tooltip cut off
   - low-contrast text
3. Measure the node sizes at 320px. Lesson nodes must be ≥ 44px.

Describe what the screenshots showed. Keep helper scripts out of the repository (use a temp directory).

---

## 8. Done when

- [ ] `/en` shows the map by default: biome regions with wavy edges and decorations, section banners, and nodes on a winding route that's solid where completed and dashed ahead.
- [ ] The node statuses look as in §3.3. The current lesson has the halo and the "You are here" pin.
- [ ] Mouse: hover or focus shows the tooltip, and a click opens the lesson. Touch: a tap opens the card, and "Open lesson" opens it.
- [ ] The map scrolls to the current node only when needed. The floating button appears and works when the node is out of view.
- [ ] No horizontal scroll at 320 / 375 / 768 / 1280px. Lesson nodes are ≥ 44px at 320px.
- [ ] It looks right in light and dark themes, and all motion stops with reduced motion.
- [ ] Keyboard: Tab goes through banners' links and nodes in course order, and focus is always visible.
- [ ] `content:check` has 0 errors and 0 warnings.
- [ ] `lint`, `typecheck`, `test -- --run`, `build` and `content:check` all pass. Report the main bundle size. It should grow only a little, since map code belongs to the home page chunk.

Finish with the report from `prompts/_rules.md`, plus the visual check from §7.
