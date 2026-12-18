# Engineer Journey

A gamified full-stack Python program as a web app, made of several courses. Learners work through a world map of courses and lessons, take quizzes and boss levels, and earn XP and badges. The app is in English and Ukrainian.

## Folder layout

| Path                | What is there                                                          |
| ------------------- | ---------------------------------------------------------------------- |
| `content/`          | The courses and their lessons as Markdown, in English and Ukrainian    |
| `frontend/`         | The React + Vite app                                                   |
| `prompts/`          | Milestone prompts and shared rules used to build the app               |
| `technical-spec.md` | The technical specification                                            |
| `course-outline.md` | The course catalog: courses, lesson IDs, the lesson template           |

## Requirements

- Node.js, the version in `.nvmrc` (`nvm use` picks it up).
- Google Chrome, for the end-to-end tests (`npm run e2e`).

## Running

```bash
cd frontend
npm install
npm run dev     # development server with hot reload
npm start       # build, serve the built app and open the browser
```

### Don't open `dist/index.html` directly

Double-clicking the built `frontend/dist/index.html` (a `file://` address) can't work: the asset paths are absolute (`/assets/...`) and Chrome blocks JavaScript modules on `file://`. Serve it with `npm start` or `npm run preview` instead. If you do open the file, the page tells you this.

## npm scripts

Run them in `frontend/`.

| Script                  | What it does                                                           |
| ----------------------- | ---------------------------------------------------------------------- |
| `npm run dev`           | Starts the development server (usually http://localhost:5173)          |
| `npm start`             | Builds, serves the build and opens the browser                         |
| `npm run build`         | Type-checks and builds the app into `dist/`                            |
| `npm run preview`       | Serves an existing build (usually http://localhost:4173)               |
| `npm run lint`          | Runs ESLint                                                            |
| `npm run typecheck`     | Runs the TypeScript checks without building                            |
| `npm test`              | Runs the unit tests (Vitest) in watch mode; add `-- --run` to run once |
| `npm run content:check` | Validates all lessons in `content/`                                    |
| `npm run e2e`           | Builds the app and runs the Playwright tests in Chrome                 |
| `npm run format`        | Formats the code with Prettier                                         |

## Lessons

Lessons live in `content/courses/<course>/lessons/`, one folder per lesson, with `en.md` (and other languages) and `meta.json` (see `course-outline.md` for the template). `npm run content:check` validates them.
