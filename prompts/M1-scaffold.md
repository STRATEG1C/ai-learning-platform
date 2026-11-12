# M1: Project scaffold

You are a senior frontend engineer. You are starting a new React + TypeScript app called **Python Journey**: a game-style app for a Python full-stack course.

## Before you start

Read these files in the repository root, in this order:
1. `prompts/_rules.md`: rules for all milestones. Follow them.
2. `technical-spec.md`: read all of it to understand the app. **This milestone covers §2, §5.1, §6.1, §6.3, §6.5, §7.1, §7.2 and §7.4–7.5.** Read those sections carefully.
3. `course-outline.md`: only to understand the context.

## Goal of M1

Set up a working, empty app shell: tooling, folder structure, design tokens, fonts, light/dark themes, i18n with two languages, and the router with `/:lang` routes. Each page is a placeholder. **There is no lesson content, map, list or progress logic in this milestone.**

---

## 1. Project setup

- Create the app in `frontend/` at the repository root with the Vite `react-ts` template.
- Use the current Node.js LTS. Add an `.nvmrc` with that major version, and `"engines"` in `package.json`.
- Pin **exact** versions for every dependency (no `^` or `~`). Use the latest stable versions.
- Create an empty `content/` folder at the repository root with a `.gitkeep` file (M2 fills it).
- Run `git init` in the repository root if it's not a git repository yet. Add a root `.gitignore` (Node, Vite, macOS, editors, `.env*` except `.env.example`). Don't commit.

### Dependencies for M1 only

Runtime: `react`, `react-dom`, `react-router`, `i18next`, `react-i18next`, `i18next-browser-languagedetector`, `zustand`, `lucide-react`, `@fontsource/fredoka`, `@fontsource-variable/inter`, `@fontsource/jetbrains-mono`.

Dev: `typescript`, `vite`, `@vitejs/plugin-react`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `eslint` (flat config) with `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint-plugin-jsx-a11y`, `prettier`, `eslint-config-prettier`.

Don't install the Markdown, YAML or zod packages yet (M2 and M6 add them).

### Configuration
- `tsconfig`: `strict: true`, `noUncheckedIndexedAccess: true`, path alias `@/*` → `src/*`. Set up the same alias in `vite.config.ts`.
- `vite.config.ts`: set `server.fs.allow` to include the repository root (`..`), so M2 can read `../content`. Add a Vitest `test` block: `environment: 'jsdom'`, `setupFiles` that imports `@testing-library/jest-dom/vitest`, `css.modules` enabled.
- Prettier: `singleQuote: true`, `semi: true`, `printWidth: 100`, `trailingComma: 'all'`.
- `package.json` scripts:

  | Script | Command |
  |---|---|
  | `dev` | `vite` |
  | `build` | `tsc -b && vite build` |
  | `preview` | `vite preview` |
  | `lint` | `eslint .` |
  | `typecheck` | `tsc -b --noEmit` (or the equivalent that works with the template's project references) |
  | `test` | `vitest` |
  | `format` | `prettier --write .` |

### Folder structure

Create the folders from spec §5.1 under `frontend/src/`. Put an `index.ts` file only where there is real code. Don't create empty placeholder files for later milestones.

---

## 2. Settings store (minimal)

The settings page comes in M3, but the theme and language need to be saved now.

`src/features/settings/settingsStore.ts`, using zustand + `persist`:

```ts
type ThemeSetting = 'system' | 'light' | 'dark';
type ViewSetting = 'map' | 'list';

interface SettingsState {
  theme: ThemeSetting;           // default 'system'
  locale: Locale | null;         // null = not chosen yet
  preferredView: ViewSetting;    // default 'map' (used in M4)
  setTheme(theme: ThemeSetting): void;
  setLocale(locale: Locale): void;
  setPreferredView(view: ViewSetting): void;
}
```

- localStorage key: `pj-settings`. Include a `version: 1` for future migrations.
- Wrap storage access so the app still works when localStorage throws (private mode). Fall back to in-memory storage.

---

## 3. Themes and design tokens

### `src/styles/tokens.css`
Define every token from spec §7.2 as custom properties on `:root` (the light theme):
- **Colors:** `--color-bg` (warm parchment), `--color-surface`, `--color-surface-raised`, `--color-border`, `--color-text`, `--color-text-muted`, `--color-accent` (Python-blue family), `--color-accent-contrast` (text on the accent), `--color-success`, `--color-warning`, `--color-danger`, `--color-locked`, `--color-route`, `--color-route-done`, `--color-focus`.
- **Biomes:** for each of `meadow`, `mines`, `forge`, `village`, `sky`, `castle`, define `--biome-<name>-bg`, `--biome-<name>-fg` and `--biome-<name>-accent`, following the moods in spec §7.3.
- **Typography:** `--font-heading` (Fredoka), `--font-body` (Inter Variable), `--font-code` (JetBrains Mono), and a type scale `--text-xs` … `--text-3xl`.
- **Spacing:** `--space-1` … `--space-12` on a 4px base.
- **Radius:** `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-full`.
- **Shadows:** `--shadow-sm`, `--shadow-md`, and `--shadow-chunky` (a solid bottom "3D button" shadow).
- **Motion:** `--duration-fast`, `--duration-normal`, `--ease-bounce`. Under `@media (prefers-reduced-motion: reduce)`, set the durations to `0ms`.

Dark theme: redefine the color and biome tokens in **both** places:

```css
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) { /* dark values */ }
}
:root[data-theme='dark'] { /* same dark values */ }
```

Body text must meet WCAG AA contrast (4.5:1) on `--color-bg` and `--color-surface`, in both themes. Choose the values with that in mind.

### `src/styles/global.css`
A light reset, `body` using `--color-bg` / `--color-text` / `--font-body`, headings using `--font-heading`, `code` using `--font-code`, a global `:focus-visible` outline using `--color-focus`, and `color-scheme: light dark`.

### Applying the theme
- `useApplyTheme()` sets `document.documentElement.dataset.theme` to `'light'` / `'dark'`, or removes the attribute for `'system'`.
- **No flash of the wrong theme:** add a tiny inline script to `index.html` that reads `pj-settings` from localStorage and sets `data-theme` before React loads. Wrap it in try/catch.

---

## 4. Internationalization

- `src/i18n/locales.ts`:
  ```ts
  export const SUPPORTED_LOCALES = ['en', 'uk'] as const;
  export type Locale = (typeof SUPPORTED_LOCALES)[number];
  export const DEFAULT_LOCALE: Locale = 'en';
  export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', uk: 'Українська' };
  export function isLocale(value: unknown): value is Locale { ... }
  ```
- `src/i18n/resolveLocale.ts`: a **pure** function using the order from spec §6.3:
  ```ts
  resolveLocale(input: { urlLang?: string; saved?: Locale | null; browser?: readonly string[] }): Locale
  ```
  Browser values like `uk-UA` match `uk`.
- `src/i18n/index.ts`: initialize i18next with `react-i18next`, namespace `common`, `fallbackLng: 'en'`, `escapeValue: false`. Bundle both JSON files statically (they're small). Use the language detector only to read `navigator.languages`. The URL and the settings store decide the language.
- `src/locales/en/common.json` and `src/locales/uk/common.json` contain every string used in M1: app name, navigation, page titles and placeholders, theme names, language-switcher label, 404 text, skip link, etc. Use hierarchical keys (`nav.profile`, `theme.dark`, `notFound.title`, ...). Write proper Ukrainian translations.
- `<html lang>` and `document.title` update when the language or page changes (`"<Page> · Python Journey"`, translated).

---

## 5. Routing

Use `createBrowserRouter` from `react-router`, with routes from spec §4.1:

| Path | Component | M1 content |
|---|---|---|
| `/` | `RootRedirect` | Redirects (replace) to `/<resolved locale>` |
| `/:lang` | `LocaleLayout` → `CourseHomePage` | Placeholder |
| `/:lang/profile` | `ProfilePage` | Placeholder |
| `/:lang/settings` | `SettingsPage` | Placeholder |
| `/:lang/:sectionId` | `SectionPage` | Placeholder showing the `sectionId` |
| `/:lang/:sectionId/:lessonSlug` | `LessonPage` | Placeholder showing both params |
| `*` (and unmatched under `/:lang`) | `NotFoundPage` | Game-style 404 with a link home |

`LocaleLayout`:
- If `:lang` isn't supported, redirect (replace) to the same path with the first segment set to `en`, keeping the query string.
- Otherwise: call `i18n.changeLanguage(lang)` when it differs, save it with `setLocale`, and set `<html lang>`.
- Renders the **app shell**: a skip link ("Skip to content"), `<header>`, `<main id="main">` containing `<Outlet />`, and a small `<footer>`.

Make sure static segments (`profile`, `settings`) take priority over `:sectionId`. Add a test for this.

Every page component is lazy-loaded (`lazy` route property, or `React.lazy` + `Suspense` with a small themed loading indicator).

---

## 6. App shell and shared components

**Header:**
- Logo: an inline SVG mark (a simple path or compass motif) + the text "Python Journey" in the heading font. Links to `/:lang`.
- Navigation: links to Profile and Settings (`NavLink` with an active style).
- Language switcher: a native `<select>` with a visible or visually hidden label, listing `LOCALE_NAMES`. Changing it navigates to the same path with the new `:lang`.
- Theme switcher: a `SegmentedControl` with System / Light / Dark (icons from `lucide-react` + accessible labels).
- On narrow screens (< 640px), the header still fits with no horizontal scroll. Wrapping onto two rows is fine.

Shared components in `src/components/`, each with its own CSS Module:
- **`Button`**: variants `primary` | `secondary` | `ghost`, sizes `sm` | `md` | `lg`. "Chunky" game style: `--shadow-chunky` at rest, moves down 2px and loses the shadow while `:active`. Supports `disabled`. Forwards the ref and native props.
- **`SegmentedControl<T extends string>`**: a radio group (`role="radiogroup"`, arrow-key navigation, `aria-checked`), with options `{ value: T; label: string; icon?: ReactNode }`. It will be reused for the Map/List toggle in M4.
- **`VisuallyHidden`**: for labels that only screen readers need.
- **`Panel`**: a rounded surface card, used by the placeholder pages.

**Placeholder pages:** each one shows its translated title in a `Panel`, plus one line such as "Coming soon: the world map" (translated), so you can see the styling. `CourseHomePage` also shows a small **token preview**: buttons in every variant, and six swatches for the biome colors. This makes the themes easy to check by eye. Put it behind `import.meta.env.DEV`, so it isn't shown in production builds.

---

## 7. Tests (minimum)

| Test file | Checks |
|---|---|
| `resolveLocale.test.ts` | URL wins; then the saved locale; then the browser (including `uk-UA` → `uk`); unsupported values fall back to `en`; empty input gives `en` |
| `routing.test.tsx` | `/` redirects to a locale; `/xx/settings` → `/en/settings`; `/uk/profile` renders the profile page (not the section page); an unknown nested path renders the 404 page |
| `LanguageSwitcher.test.tsx` | Selecting Українська changes the URL to `/uk/...` and shows Ukrainian text |
| `ThemeSwitcher.test.tsx` | Choosing Dark sets `data-theme="dark"` on `<html>`; System removes the attribute; the choice is saved in the store |
| `SegmentedControl.test.tsx` | Arrow keys move the selection; it calls `onChange`; the roles and checked states are correct |

Use `createMemoryRouter` in routing tests. Write a small `renderWithProviders()` test helper in `src/test/` (router + i18n).

---

## 8. Done when

- [ ] `npm run dev` in `frontend/` opens the app. `/` redirects to `/en` (or `/uk` if the browser prefers Ukrainian).
- [ ] All routes from §5 render their placeholder; unknown paths show the 404 page.
- [ ] Switching the language updates the URL, all text, `<html lang>` and the tab title. It's remembered after a reload.
- [ ] Switching the theme works without a flash on reload. System follows the OS setting.
- [ ] The app works with the keyboard only: skip link, header controls, focus is always visible.
- [ ] At 375px width there's no horizontal scroll.
- [ ] No user-facing text is hard-coded, and no raw colors appear in component CSS.
- [ ] `lint`, `typecheck`, `test -- --run` and `build` all pass.

Finish with the report described in `prompts/_rules.md`.
