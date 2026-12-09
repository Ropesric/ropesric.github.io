# Ropesric

Source for ropesric.com. A studio site for websites, apps, AI agents and LLM solutions.

The site is moving from a hand-written HTML site to Astro 7 (static output). Both exist in this repo for now.

## Prerequisites

- Node 22. The version is in `.nvmrc`. Run `nvm use` to pick it up.
- pnpm. Install dependencies with `pnpm install`.

## Scripts

Run these with `pnpm <script>`.

| Script         | What it does                                                 |
| -------------- | ------------------------------------------------------------ |
| `dev`          | Start the Astro dev server.                                  |
| `build`        | Build the Astro site (static output) into `dist/`.           |
| `preview`      | Serve the built Astro site locally.                          |
| `typecheck`    | Run `astro check` and `tsc --noEmit`.                        |
| `lint`         | Run ESLint.                                                  |
| `test`         | Run the Vitest unit tests once.                              |
| `format`       | Format all files with Prettier.                              |
| `format:check` | Check formatting without changing files.                     |
| `dev:legacy`   | Start the Vite dev server for the legacy site and city.      |
| `build:legacy` | Build the legacy site (typecheck, Tailwind CSS, Vite, copy). |
| `build:css`    | Build the legacy Tailwind CSS once.                          |
| `watch:css`    | Rebuild the legacy Tailwind CSS on change.                   |

## Folder layout

Astro site:

- `src/pages/` - routes: `/`, `/services`, `/how-we-work`, `/why`, `/city`.
- `src/layouts/` - page layouts (`BaseLayout.astro`).
- `src/components/` - one folder per component.
- `src/content/` - site copy and content.
- `src/styles/` - global CSS.
- `public/` - static files copied as they are.

Path aliases: `@components`, `@content`, `@styles` (see `tsconfig.json`).

Legacy site (still at the repo root):

- `*.html`, `styles.css`, `css/`, `js/`, `assets/` - the old pages and their files.
- `vite.config.mts` and `tailwind.config.js` - build config for the legacy site.

Legacy three.js city code lives in `src/` (`src/main.ts`, `src/core/`, `src/scenes/`, `src/world/` and others). Story E0-S05 moves it to `src/city/`.

Tests:

- `tests/` - Playwright end-to-end tests (`tests/e2e/`). Config is in `playwright.config.ts`.
- Vitest unit tests sit next to the code, as `*.test.ts` files.

Other:

- `docs/` - project docs and plans.
- `design/` - approved designs.
- `scripts/` - helper scripts.

## Deploy

`.github/workflows/deploy.yml` still targets GitHub Pages and uses npm. A later story updates it for the pnpm build and Cloudflare.

## Deploy (Cloudflare)

Config is in `wrangler.jsonc` (static assets from `dist/`, no Worker script).

- `pnpm deploy:dry` builds and runs `wrangler deploy --dry-run` (no login needed).
- `pnpm deploy` runs `wrangler deploy`. Production deploys run in CI on `master` only.

Required variables (names only; set them as CI repo secrets or in your local shell, never commit values):

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
