#!/usr/bin/env bash
# Creates epics (milestones + epic issues), stories (issues) and labels for the Ropesric Scrum plan.
# Needs: GitHub CLI (gh) logged in with write access. Run once: bash scripts/create-issues.sh
set -euo pipefail
REPO=${REPO:-Ropesric/ropesric.github.io}

gh label create type:epic --repo "$REPO" --color 5319e7 --description 'Epic = milestone' --force
gh label create type:story --repo "$REPO" --color 0e8a16 --description 'Story = shippable slice' --force
gh label create type:bug --repo "$REPO" --color d73a4a --description Bug --force
gh label create area:foundation --repo "$REPO" --color 0e8a16 --description '' --force
gh label create area:design-system --repo "$REPO" --color 1d76db --description '' --force
gh label create area:content --repo "$REPO" --color fbca04 --description '' --force
gh label create area:components --repo "$REPO" --color 0052cc --description '' --force
gh label create area:pages --repo "$REPO" --color 006b75 --description '' --force
gh label create area:motion --repo "$REPO" --color d93f0b --description '' --force
gh label create area:responsive --repo "$REPO" --color c5def5 --description '' --force
gh label create area:testing --repo "$REPO" --color b60205 --description '' --force
gh label create area:deploy --repo "$REPO" --color 000000 --description '' --force
gh label create area:city --repo "$REPO" --color 8a2be2 --description '' --force
gh label create p1 --repo "$REPO" --color e11d21 --description 'Must have for launch' --force
gh label create p2 --repo "$REPO" --color f9d0c4 --description 'Should have' --force
gh label create sprint:S1 --repo "$REPO" --color ededed --description '' --force
gh label create sprint:S2 --repo "$REPO" --color ededed --description '' --force
gh label create sprint:S3 --repo "$REPO" --color ededed --description '' --force
gh label create sprint:S4 --repo "$REPO" --color ededed --description '' --force
gh label create sprint:S5 --repo "$REPO" --color ededed --description '' --force
gh label create sprint:S6 --repo "$REPO" --color ededed --description '' --force
gh label create sprint:S7 --repo "$REPO" --color ededed --description '' --force
gh label create sprint:S8 --repo "$REPO" --color ededed --description '' --force
gh label create sprint:S9 --repo "$REPO" --color ededed --description '' --force
gh label create sprint:S10 --repo "$REPO" --color ededed --description '' --force
gh label create sprint:S11 --repo "$REPO" --color ededed --description '' --force
gh label create sprint:S12 --repo "$REPO" --color ededed --description '' --force
gh label create sprint:S13 --repo "$REPO" --color ededed --description '' --force
gh label create pts:1 --repo "$REPO" --color bfdadc --description '' --force
gh label create pts:2 --repo "$REPO" --color bfdadc --description '' --force
gh label create pts:3 --repo "$REPO" --color bfdadc --description '' --force
gh label create pts:5 --repo "$REPO" --color bfdadc --description '' --force
gh label create pts:8 --repo "$REPO" --color bfdadc --description '' --force
gh api repos/$REPO/milestones -f title='E0 Foundation' -f description='Repo, tooling, CI, Cloudflare deploy skeleton' >/dev/null 2>&1 || true
gh api repos/$REPO/milestones -f title='E1 Design system' -f description='Tokens, themes, fonts, base components' >/dev/null 2>&1 || true
gh api repos/$REPO/milestones -f title='E2 Content' -f description='All copy in YAML collections with schemas' >/dev/null 2>&1 || true
gh api repos/$REPO/milestones -f title='E3 Pages' -f description='Home, Services, How we work, Why built from components' >/dev/null 2>&1 || true
gh api repos/$REPO/milestones -f title='E4 Motion' -f description='Scroll-driven car, tunnel, sky ride, reveals, billboard' >/dev/null 2>&1 || true
gh api repos/$REPO/milestones -f title='E5 Responsive + QA' -f description='Phone/tablet/wide, night, a11y, perf, visual tests' >/dev/null 2>&1 || true
gh api repos/$REPO/milestones -f title='E6 Launch' -f description='DNS, analytics, email routing, go-live' >/dev/null 2>&1 || true
gh api repos/$REPO/milestones -f title='E7 City explorer' -f description='Cloud Quest-style quest game at /city (phase 2)' >/dev/null 2>&1 || true
gh issue create --repo "$REPO" --title '[Epic] E0 Foundation' --milestone 'E0 Foundation' --label type:epic --body '**Epic E0** — Repo, tooling, CI, Cloudflare deploy skeleton

### Stories
- [ ] E0-S01 Scaffold Astro 6 + TypeScript strict project (3 pts, S1)
- [ ] E0-S02 Lint + format: ESLint, Prettier, Stylelint (tokens-only rule) (2 pts, S1)
- [ ] E0-S03 Wrangler config for Cloudflare Workers static assets (2 pts, S1)
- [ ] E0-S04 GitHub Actions: PR pipeline + preview deploys (5 pts, S1)
- [ ] E0-S05 Bring the local three.js code + docs into the repo (3 pts, S1)

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title '[Epic] E1 Design system' --milestone 'E1 Design system' --label type:epic --body '**Epic E1** — Tokens, themes, fonts, base components

### Stories
- [ ] E1-S01 Design tokens: tokens.css for day + night (3 pts, S2)
- [ ] E1-S02 Tailwind v4 @theme wired to tokens (2 pts, S2)
- [ ] E1-S03 Fonts: Jost, DM Sans, Yellowtail, IBM Plex Mono (self-hosted) (2 pts, S2)
- [ ] E1-S04 Theme boot + <theme-toggle> custom element (3 pts, S2)
- [ ] E1-S05 Base components: GlassCard, GlassButton, Pill, HandNote (3 pts, S2)
- [ ] E1-S06 SiteHeader + SiteFooter (responsive nav, footer columns) (5 pts, S2)

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title '[Epic] E2 Content' --milestone 'E2 Content' --label type:epic --body '**Epic E2** — All copy in YAML collections with schemas

### Stories
- [ ] E2-S01 Content collections + Zod schemas for all copy (5 pts, S3)
- [ ] E2-S02 Billboard notes: keep placeholders until real photos + quotes (1 pts, S3)

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title '[Epic] E3 Pages' --milestone 'E3 Pages' --label type:epic --body '**Epic E3** — Home, Services, How we work, Why built from components

### Stories
- [ ] E3-S01 Home page: hero, ride pass, 4 stops, motto + city gate (8 pts, S4)
- [ ] E3-S02 StopScene + ActionCard components (4 scenes, 4 demo cards) (8 pts, S3)
- [ ] E3-S03 Services page: sky ride with 4 service signs + end banner (8 pts, S4)
- [ ] E3-S04 How we work page: thread + funnel, 6 chapters, 16 steps (8 pts, S5)
- [ ] E3-S05 Why page: fit check, billboard, reasons, footer (8 pts, S5)
- [ ] E3-S06 404 page + SEO basics (titles, meta, OG images, sitemap, robots) (3 pts, S4)

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title '[Epic] E4 Motion' --milestone 'E4 Motion' --label type:epic --body '**Epic E4** — Scroll-driven car, tunnel, sky ride, reveals, billboard

### Stories
- [ ] E4-S01 Car path generator (shared by all breakpoints) (5 pts, S6)
- [ ] E4-S02 <drive-car>: scroll-synced drive, tunnel, side view, direction flip (8 pts, S6)
- [ ] E4-S03 Scroll reveals + idle loops (stops, chapters, cards) (3 pts, S7)
- [ ] E4-S04 Services parallax: clouds 0.7× / −0.3×, pin length per breakpoint (3 pts, S6)
- [ ] E4-S05 Billboard robot timing (wipe + paste with photo) (2 pts, S7)

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title '[Epic] E5 Responsive + QA' --milestone 'E5 Responsive + QA' --label type:epic --body '**Epic E5** — Phone/tablet/wide, night, a11y, perf, visual tests

### Stories
- [ ] E5-S01 Responsive layouts: phone ≤599, tablet 600–1023, wide ≥1680 (8 pts, S7)
- [ ] E5-S02 Night theme parity + contrast audit (3 pts, S8)
- [ ] E5-S03 Accessibility pass (3 pts, S8)
- [ ] E5-S04 Visual regression suite (baselines from the canvas) (5 pts, S8)
- [ ] E5-S05 Performance budgets + Lighthouse CI (3 pts, S8)
- [ ] E5-S06 Cross-browser + device QA (3 pts, S8)

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title '[Epic] E6 Launch' --milestone 'E6 Launch' --label type:epic --body '**Epic E6** — DNS, analytics, email routing, go-live

### Stories
- [ ] E6-S01 Go-live on ropesric.com (3 pts, S9)

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title '[Epic] E7 City explorer' --milestone 'E7 City explorer' --label type:epic --body '**Epic E7** — Cloud Quest-style quest game at /city (phase 2)

### Stories
- [ ] E7-S01 City explorer shell at /city (client-only island) + 2D fallback route (5 pts, S10)
- [ ] E7-S02 Gate Plaza, avatar, controls and follow camera (5 pts, S11)
- [ ] E7-S03 Quest engine (typed FSM) + YAML quest schema (5 pts, S10)
- [ ] E7-S04 Game HUD web components (5 pts, S11)
- [ ] E7-S05 Q1 ‘Get found’ end-to-end (Mira’s bakery, Main Street) (5 pts, S11)
- [ ] E7-S06 Q2–Q4 quests + city growth states (8 pts, S12)
- [ ] E7-S07 Car, map travel, collectibles, photo spots, audio (5 pts, S12)
- [ ] E7-S08 Asset pipeline: Blender → glTF → gltf-transform (Draco/Meshopt, KTX2) (3 pts, S10)
- [ ] E7-S09 Gate transition: Home gate → fly into the city (3 pts, S13)
- [ ] E7-S10 City performance tiers, accessibility pass, analytics (5 pts, S13)

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E0-S01 Scaffold Astro 6 + TypeScript strict project' --milestone 'E0 Foundation' --label type:story --label sprint:S1 --label pts:3 --label area:foundation --label p1 --body '**Story E0-S01** · Epic E0 · 3 pts · Sprint S1 · Owner agent `frontend-site-dev`

Create the new site with `npm create cloudflare@latest -- ropesric --framework=astro` (or `pnpm create astro`), static output, Node 22, pnpm. Folder layout per spec §3.

### Acceptance criteria
- [ ] `pnpm dev`, `pnpm build`, `pnpm preview` work
- [ ] `tsconfig` strict, path aliases `@components`, `@content`, `@styles`
- [ ] README explains scripts and folder layout

### Tests
- [ ] CI job `build` passes on a clean checkout

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E0-S01-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E0-S02 Lint + format: ESLint, Prettier, Stylelint (tokens-only rule)' --milestone 'E0 Foundation' --label type:story --label sprint:S1 --label pts:2 --label area:foundation --label p1 --body '**Story E0-S02** · Epic E0 · 2 pts · Sprint S1 · Owner agent `devops`

Add ESLint (astro + ts), Prettier, Stylelint. Custom stylelint rule: no raw hex/rgb colours outside `src/styles/tokens.css`.

### Acceptance criteria
- [ ] `pnpm lint` checks .astro/.ts/.css
- [ ] A raw `#B52D4B` in a component CSS file fails lint

### Tests
- [ ] Lint runs in CI and blocks merge

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E0-S02-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E0-S03 Wrangler config for Cloudflare Workers static assets' --milestone 'E0 Foundation' --label type:story --label sprint:S1 --label pts:2 --label area:deploy --label p1 --body '**Story E0-S03** · Epic E0 · 2 pts · Sprint S1 · Owner agent `devops`

Add `wrangler.jsonc` with `assets.directory = ./dist`, compatibility_date today, observability on. Document `wrangler deploy`.

### Acceptance criteria
- [ ] `pnpm build && wrangler deploy --dry-run` succeeds
- [ ] No secrets committed; README lists required env vars

### Tests
- [ ] CI dry-run step passes

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E0-S03-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E0-S04 GitHub Actions: PR pipeline + preview deploys' --milestone 'E0 Foundation' --label type:story --label sprint:S1 --label pts:5 --label area:deploy --label area:testing --label p1 --body '**Story E0-S04** · Epic E0 · 5 pts · Sprint S1 · Owner agent `devops`

Workflow: install → typecheck → lint → build → unit → Playwright (e2e/visual/a11y) → Lighthouse CI → `wrangler versions upload` preview, URL commented on PR. Main branch: same + `wrangler deploy`.

### Acceptance criteria
- [ ] Every PR gets a preview URL comment
- [ ] Main deploys automatically only when all checks pass
- [ ] Secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` read from repo secrets

### Tests
- [ ] Open a test PR: all jobs green, preview reachable

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E0-S04-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E0-S05 Bring the local three.js code + docs into the repo' --milestone 'E0 Foundation' --label type:story --label sprint:S1 --label pts:3 --label area:city --label area:foundation --label p2 --body '**Story E0-S05** · Epic E0 · 3 pts · Sprint S1 · Owner agent `frontend-city-dev`

Push the local `ropesric.github.io` work (TS + Vite + three.js + Rapier + gsap; docs PROJECT-PLAN, TASKS, UX-RULES, CAMPUS-EXPLORER-STORY, CLAUDE.md) into `src/city/` and `docs/` of the new repo. Keep history if possible (subtree).

### Acceptance criteria
- [ ] `docs/` contains story, plan, UX rules
- [ ] `src/city` builds without errors (not yet routed)

### Tests
- [ ] `pnpm typecheck` passes with city code included

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E0-S05-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E1-S01 Design tokens: tokens.css for day + night' --milestone 'E1 Design system' --label type:story --label sprint:S2 --label pts:3 --label area:design-system --label p1 --body '**Story E1-S01** · Epic E1 · 3 pts · Sprint S2 · Owner agent `frontend-site-dev`

Encode Set 2 palette, type scale, radii, shadows, glass, glow into CSS custom properties; `[data-theme=night]` overrides (spec §4).

### Acceptance criteria
- [ ] All colours used anywhere resolve to a token
- [ ] Night tokens meet WCAG AA (4.5:1 body, 3:1 large/icons)

### Tests
- [ ] Unit test parses tokens.css and checks AA contrast for each text/background pair
- [ ] Visual snapshot of a token swatch page in both themes

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E1-S01-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E1-S02 Tailwind v4 @theme wired to tokens' --milestone 'E1 Design system' --label type:story --label sprint:S2 --label pts:2 --label area:design-system --label p2 --body '**Story E1-S02** · Epic E1 · 2 pts · Sprint S2 · Owner agent `frontend-site-dev`

`tailwind.css` imports Tailwind v4 and maps `@theme` to the CSS variables so utilities and components share one source.

### Acceptance criteria
- [ ] Changing `--accent` in tokens.css changes buttons site-wide
- [ ] No duplicate colour values in Tailwind config

### Tests
- [ ] Build + visual snapshot of buttons after token change

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E1-S02-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E1-S03 Fonts: Jost, DM Sans, Yellowtail, IBM Plex Mono (self-hosted)' --milestone 'E1 Design system' --label type:story --label sprint:S2 --label pts:2 --label area:design-system --label p1 --body '**Story E1-S03** · Epic E1 · 2 pts · Sprint S2 · Owner agent `frontend-site-dev`

Self-host WOFF2 subsets in `public/fonts`, `font-display: swap`, preload the hero fonts. Check licences (all OFL).

### Acceptance criteria
- [ ] No requests to third-party font CDNs
- [ ] CLS < 0.05 on Home

### Tests
- [ ] Lighthouse CLS assertion
- [ ] Playwright: computed font-family of h1 is Jost

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E1-S03-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E1-S04 Theme boot + <theme-toggle> custom element' --milestone 'E1 Design system' --label type:story --label sprint:S2 --label pts:3 --label area:design-system --label area:components --label p1 --body '**Story E1-S04** · Epic E1 · 3 pts · Sprint S2 · Owner agent `frontend-site-dev`

Inline head script sets `data-theme` from localStorage → prefers-color-scheme before paint. `<theme-toggle>` button flips and saves. Night button colours per design.

### Acceptance criteria
- [ ] No flash of wrong theme on reload
- [ ] Toggle is a real button with aria-pressed and label

### Tests
- [ ] e2e: toggle → reload → theme persists
- [ ] axe: no violations on toggle

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E1-S04-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E1-S05 Base components: GlassCard, GlassButton, Pill, HandNote' --milestone 'E1 Design system' --label type:story --label sprint:S2 --label pts:3 --label area:components --label p1 --body '**Story E1-S05** · Epic E1 · 3 pts · Sprint S2 · Owner agent `frontend-site-dev`

Reusable primitives matching the glass and pill styles on the canvas. Props only, tokens only.

### Acceptance criteria
- [ ] Each primitive renders from props with no hard-coded text
- [ ] Hover/focus states visible

### Tests
- [ ] Component tests render each with sample props
- [ ] Visual snapshots day + night

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E1-S05-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E1-S06 SiteHeader + SiteFooter (responsive nav, footer columns)' --milestone 'E1 Design system' --label type:story --label sprint:S2 --label pts:5 --label area:components --label p1 --body '**Story E1-S06** · Epic E1 · 5 pts · Sprint S2 · Owner agent `frontend-site-dev`

Header: logo, nav, theme toggle, Email us. Phone: logo + theme + Email us. Footer: email CTA band + three link columns (as on Why page) used on all pages.

### Acceptance criteria
- [ ] Nav links active state per page
- [ ] Email us is a mailto link everywhere

### Tests
- [ ] e2e: every nav link resolves (no 404)
- [ ] Visual: header at 390/834/1440/1920

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E1-S06-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E2-S01 Content collections + Zod schemas for all copy' --milestone 'E2 Content' --label type:story --label sprint:S3 --label pts:5 --label area:content --label p1 --body '**Story E2-S01** · Epic E2 · 5 pts · Sprint S3 · Owner agent `backend-dev`

Create `site.yaml`, `home.yaml`, `services.yaml`, `process.yaml`, `why.yaml` and schemas in `content.config.ts`. Components never contain copy.

### Acceptance criteria
- [ ] Missing/empty required field fails `pnpm build` with a clear message
- [ ] Copy matches the approved canvas text

### Tests
- [ ] Unit test: schema rejects a sample with a missing headline
- [ ] Grep test: no English sentences inside src/components (allow aria labels from props)

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E2-S01-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E2-S02 Billboard notes: keep placeholders until real photos + quotes' --milestone 'E2 Content' --label type:story --label sprint:S3 --label pts:1 --label area:content --label p2 --body '**Story E2-S02** · Epic E2 · 1 pts · Sprint S3 · Owner agent `backend-dev`

Billboard content in `why.yaml` with `photo`, `quote`, `name`, `role`. Ship with [placeholders]; never invent testimonials.

### Acceptance criteria
- [ ] Placeholder notes visibly marked as placeholders
- [ ] Swapping in a real note needs only YAML + an image

### Tests
- [ ] Schema requires either `placeholder: true` or a real photo path

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E2-S02-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E3-S01 Home page: hero, ride pass, 4 stops, motto + city gate' --milestone 'E3 Pages' --label type:story --label sprint:S4 --label pts:8 --label area:pages --label p1 --body '**Story E3-S01** · Epic E3 · 8 pts · Sprint S4 · Owner agent `frontend-site-dev`

Compose Home from HeroMove, RidePass, DriveRoad, StopScene×4, ActionCard×4, CityGate, SiteFooter. Hand-drawn arrow under “move.” is SVG.

### Acceptance criteria
- [ ] Matches Set 2 desktop board in layout and copy
- [ ] All text from home.yaml

### Tests
- [ ] Visual regression vs canvas export at 1440 day/night
- [ ] e2e: ‘Take the drive’ scrolls to the journey; gate link works

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E3-S01-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E3-S02 StopScene + ActionCard components (4 scenes, 4 demo cards)' --milestone 'E3 Pages' --label type:story --label sprint:S3 --label pts:8 --label area:components --label area:pages --label p1 --body '**Story E3-S02** · Epic E3 · 8 pts · Sprint S3 · Owner agent `frontend-site-dev`

Original flat Googie scenes as inline SVG components; demo cards (enquiries count, order ready, website chat, team handbook) animate in a loop.

### Acceptance criteria
- [ ] Scenes are SVG, aria-hidden, with a text alternative in the stop copy
- [ ] Cards loop subtly and stop with reduced motion

### Tests
- [ ] Component render tests
- [ ] Reduced-motion snapshot shows final card state

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E3-S02-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E3-S03 Services page: sky ride with 4 service signs + end banner' --milestone 'E3 Pages' --label type:story --label sprint:S4 --label pts:8 --label area:pages --label area:components --label p1 --body '**Story E3-S03** · Epic E3 · 8 pts · Sprint S4 · Owner agent `frontend-site-dev`

SkyRide component: pinned scene, horizontal track, signs with glass cards, annotations, finish flag, end-of-ride banner with Email us.

### Acceptance criteria
- [ ] Last card fully visible at the end on every breakpoint
- [ ] Single continuous background (no seam between sections)

### Tests
- [ ] Visual at start/middle/end scroll positions × 4 widths × 2 themes
- [ ] e2e: ‘Explore …’ links resolve

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E3-S03-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E3-S04 How we work page: thread + funnel, 6 chapters, 16 steps' --milestone 'E3 Pages' --label type:story --label sprint:S5 --label pts:8 --label area:pages --label area:components --label p1 --body '**Story E3-S04** · Epic E3 · 8 pts · Sprint S5 · Owner agent `frontend-site-dev`

ThreadFunnel SVG, ChapterNav anchors, ProcessStep with AI line + Human line, ghost chapter numbers, closing “Customers happy.” panel.

### Acceptance criteria
- [ ] Every step shows AI and Human lines
- [ ] Anchors #ch-1…6 scroll with offset under the header

### Tests
- [ ] e2e: each chapter pill scrolls to its chapter
- [ ] Visual per chapter at 390/834/1440

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E3-S04-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E3-S05 Why page: fit check, billboard, reasons, footer' --milestone 'E3 Pages' --label type:story --label sprint:S5 --label pts:8 --label area:pages --label area:components --label p1 --body '**Story E3-S05** · Epic E3 · 8 pts · Sprint S5 · Owner agent `frontend-site-dev`

<fit-check> (3 yes/not-yet, progress meter, friendly result + Email us), <bill-board> robot swap with photo circles, ReasonTiles.

### Acceptance criteria
- [ ] Fit check works with keyboard only
- [ ] Billboard pauses on hover/focus and respects reduced motion

### Tests
- [ ] Unit: fit-check result for all 8 answer combinations
- [ ] e2e keyboard walk through the fit check

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E3-S05-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E3-S06 404 page + SEO basics (titles, meta, OG images, sitemap, robots)' --milestone 'E3 Pages' --label type:story --label sprint:S4 --label pts:3 --label area:pages --label p2 --body '**Story E3-S06** · Epic E3 · 3 pts · Sprint S4 · Owner agent `frontend-site-dev`

Per-page titles/descriptions from content, OG image per page, sitemap via @astrojs/sitemap, robots.txt, canonical URLs.

### Acceptance criteria
- [ ] Every page has unique title + description
- [ ] 404 page styled and links home

### Tests
- [ ] html-validate passes
- [ ] Playwright: unknown URL returns 404 page

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E3-S06-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E4-S01 Car path generator (shared by all breakpoints)' --milestone 'E4 Motion' --label type:story --label sprint:S6 --label pts:5 --label area:motion --label p1 --body '**Story E4-S01** · Epic E4 · 5 pts · Sprint S6 · Owner agent `frontend-site-dev`

`path.ts` builds road + keyframes from one definition: start, 4 stops, tunnel entry, hidden underground segment, side exit, parking spot. Port the prototype generator (carlib.py) to TS.

### Acceptance criteria
- [ ] Same output as prototype for desktop
- [ ] Supports phone/tablet configs from the canvas

### Tests
- [ ] Unit: sampled car positions stay ≤1.5px from road centreline
- [ ] Unit: car is hidden underground and parks inside the bay

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E4-S01-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E4-S02 <drive-car>: scroll-synced drive, tunnel, side view, direction flip' --milestone 'E4 Motion' --label type:story --label sprint:S6 --label pts:8 --label area:motion --label area:components --label p1 --body '**Story E4-S02** · Epic E4 · 8 pts · Sprint S6 · Owner agent `frontend-site-dev`

CSS scroll-driven animation (`animation-range: cover calc(240px + 50vh) …`) keeps the car at viewport centre; top view down the road, side view after the tunnel; flips to face the scroll direction (top: rotate 180°, side: mirror).

### Acceptance criteria
- [ ] Car speed matches content scroll (no running ahead)
- [ ] Exit from tunnel is slow and tied to scroll
- [ ] Reduced motion: car parked at STOP

### Tests
- [ ] Playwright motion test: positions at 10 scroll points
- [ ] Direction test: scroll up → data-dir=up and car faces up/left

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E4-S02-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E4-S03 Scroll reveals + idle loops (stops, chapters, cards)' --milestone 'E4 Motion' --label type:story --label sprint:S7 --label pts:3 --label area:motion --label p2 --body '**Story E4-S03** · Epic E4 · 3 pts · Sprint S7 · Owner agent `frontend-site-dev`

View-timeline reveals for scenes/text; idle loops (sign blink, robot wave, telescope turn). GSAP ScrollTrigger fallback when `animation-timeline` unsupported.

### Acceptance criteria
- [ ] Content readable with JS off and in browsers without scroll timelines
- [ ] No layout shift from reveals

### Tests
- [ ] Firefox/WebKit e2e smoke (fallback path)
- [ ] CLS assertion in Lighthouse

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E4-S03-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E4-S04 Services parallax: clouds 0.7× / −0.3×, pin length per breakpoint' --milestone 'E4 Motion' --label type:story --label sprint:S6 --label pts:3 --label area:motion --label p1 --body '**Story E4-S04** · Epic E4 · 3 pts · Sprint S6 · Owner agent `frontend-site-dev`

Track translate and pin height computed per band so the final view shows the last sign; clouds and stars in sync with the ride.

### Acceptance criteria
- [ ] Ride ends exactly at the finish flag on 390/834/1440/1920

### Tests
- [ ] Visual end-state snapshot per width

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E4-S04-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E4-S05 Billboard robot timing (wipe + paste with photo)' --milestone 'E4 Motion' --label type:story --label sprint:S7 --label pts:2 --label area:motion --label p2 --body '**Story E4-S05** · Epic E4 · 2 pts · Sprint S7 · Owner agent `frontend-site-dev`

40s cycle, 4 notes, robot wipes old note and pastes the next with its photo; path length scales with billboard width.

### Acceptance criteria
- [ ] Text and photo change together
- [ ] Never shows two notes overlapping

### Tests
- [ ] Unit: timing table
- [ ] Visual at 4 frames

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E4-S05-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E5-S01 Responsive layouts: phone ≤599, tablet 600–1023, wide ≥1680' --milestone 'E5 Responsive + QA' --label type:story --label sprint:S7 --label pts:8 --label area:responsive --label p1 --body '**Story E5-S01** · Epic E5 · 8 pts · Sprint S7 · Owner agent `frontend-site-dev`

Implement the Set 2 — Responsive boards: phone stacks, road on the left edge, street strip under the city; tablet 760px lane; wide centred.

### Acceptance criteria
- [ ] No horizontal scroll at any width 320–2560
- [ ] Nothing overlaps the road or content (spec §6)

### Tests
- [ ] Visual regression at 390/834/1440/1920 × day/night
- [ ] Playwright: scrollWidth == clientWidth at 320, 390, 834, 1024, 1440, 1920, 2560

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E5-S01-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E5-S02 Night theme parity + contrast audit' --milestone 'E5 Responsive + QA' --label type:story --label sprint:S8 --label pts:3 --label area:responsive --label area:design-system --label p1 --body '**Story E5-S02** · Epic E5 · 3 pts · Sprint S8 · Owner agent `frontend-site-dev`

Every component has night styles from tokens (not attribute hacks): robot eyes cyan on dark visor, tunnel mouths dark, STOP text white, taglines bright.

### Acceptance criteria
- [ ] AA contrast for all text and meaningful icons in night

### Tests
- [ ] axe color-contrast rule in both themes
- [ ] Visual night snapshots

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E5-S02-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E5-S03 Accessibility pass' --milestone 'E5 Responsive + QA' --label type:story --label sprint:S8 --label pts:3 --label area:testing --label p1 --body '**Story E5-S03** · Epic E5 · 3 pts · Sprint S8 · Owner agent `qa-tester`

Keyboard order, focus rings, landmarks, alt text strategy (decor aria-hidden), reduced motion everywhere, link purpose clear.

### Acceptance criteria
- [ ] Zero serious/critical axe issues on all pages, both themes

### Tests
- [ ] @axe-core/playwright on every page × theme
- [ ] Manual screen-reader checklist in docs/qa.md

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E5-S03-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E5-S04 Visual regression suite (baselines from the canvas)' --milestone 'E5 Responsive + QA' --label type:story --label sprint:S8 --label pts:5 --label area:testing --label p1 --body '**Story E5-S04** · Epic E5 · 5 pts · Sprint S8 · Owner agent `qa-tester`

Playwright screenshot tests for each page at 390/834/1440/1920 × day/night and key scroll states; baselines exported from the canvas, then from the first approved build.

### Acceptance criteria
- [ ] Suite runs in CI with stable results (animations paused)

### Tests
- [ ] `pnpm test:visual` green; diff images uploaded as CI artifacts on failure

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E5-S04-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E5-S05 Performance budgets + Lighthouse CI' --milestone 'E5 Responsive + QA' --label type:story --label sprint:S8 --label pts:3 --label area:testing --label p1 --body '**Story E5-S05** · Epic E5 · 3 pts · Sprint S8 · Owner agent `qa-tester`

Budgets: perf ≥90 mobile / ≥95 desktop, LCP <2.5s, CLS <0.05, JS ≤40 KB gzip on marketing pages; SVG optimised (svgo); images AVIF/WebP.

### Acceptance criteria
- [ ] Budgets enforced in CI

### Tests
- [ ] lighthouserc assertions fail the build when exceeded

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E5-S05-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E5-S06 Cross-browser + device QA' --milestone 'E5 Responsive + QA' --label type:story --label sprint:S8 --label pts:3 --label area:testing --label p2 --body '**Story E5-S06** · Epic E5 · 3 pts · Sprint S8 · Owner agent `qa-tester`

Chrome, Safari (iOS + macOS), Firefox, Edge; real iPhone + Android; scroll-timeline fallback verified.

### Acceptance criteria
- [ ] Checklist in docs/qa.md completed and signed off

### Tests
- [ ] Playwright projects: chromium, webkit, firefox

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E5-S06-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E6-S01 Go-live on ropesric.com' --milestone 'E6 Launch' --label type:story --label sprint:S9 --label pts:3 --label area:deploy --label p1 --body '**Story E6-S01** · Epic E6 · 3 pts · Sprint S9 · Owner agent `devops`

Custom domain on the Worker, www → apex redirect, HTTPS, Cloudflare Web Analytics (cookieless), Email Routing for hello@ropesric.com; retire GitHub Pages.

### Acceptance criteria
- [ ] ropesric.com serves the Astro build
- [ ] hello@ropesric.com delivers to the founder’s inbox

### Tests
- [ ] Post-deploy smoke test (Playwright against production URL)
- [ ] Send a test email

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E6-S01-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E7-S01 City explorer shell at /city (client-only island) + 2D fallback route' --milestone 'E7 City explorer' --label type:story --label sprint:S10 --label pts:5 --label area:city --label p2 --body '**Story E7-S01** · Epic E7 · 5 pts · Sprint S10 · Owner agent `frontend-city-dev`

Astro page mounts `src/city/main.ts`; capability check → WebGPURenderer (WebGL2 fallback) → world → UI. Branded loader (gate doors + bulb counter). 2D illustrated city when no WebGL2 / reduced motion / Low quality. See game design doc §8–9.

### Acceptance criteria
- [ ] /city loads with no console errors
- [ ] Marketing pages’ bundles contain no three.js
- [ ] 2D fallback reachable and shows the same districts

### Tests
- [ ] Playwright WebGL smoke test
- [ ] Playwright with WebGL disabled lands on 2D city
- [ ] Bundle check in CI

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E7-S01-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E7-S02 Gate Plaza, avatar, controls and follow camera' --milestone 'E7 City explorer' --label type:story --label sprint:S11 --label pts:5 --label area:city --label p2 --body '**Story E7-S02** · Epic E7 · 5 pts · Sprint S11 · Owner agent `frontend-city-dev`

Rapier kinematic character controller (capsule), third-person follow camera with wall avoidance, inputs: keyboard, click-to-walk, touch stick, gamepad unified into actions. Pip greets and explains controls.

### Acceptance criteria
- [ ] Walk, interact, open menu on every input type
- [ ] Camera never clips inside walls

### Tests
- [ ] Unit: input mapping table
- [ ] Playwright: keyboard walk to Pip and open dialog

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E7-S02-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E7-S03 Quest engine (typed FSM) + YAML quest schema' --milestone 'E7 City explorer' --label type:story --label sprint:S10 --label pts:5 --label area:city --label area:content --label p2 --body '**Story E7-S03** · Epic E7 · 5 pts · Sprint S10 · Owner agent `frontend-city-dev`

Plain-TS finite-state machine: dialog → build → rule → result → reward steps. Quests/NPCs/UI copy in `src/content/city/` with Zod schemas. Save `{questsDone, choices, badges, sparks, lastPosition, settings}` to localStorage `ropesric.city.v1`; ‘Start fresh’ clears.

### Acceptance criteria
- [ ] A new quest can be added with YAML only
- [ ] Broken quest YAML fails the build

### Tests
- [ ] Vitest: scripted run completes every quest
- [ ] Vitest: save → reload → resume; reset clears

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E7-S03-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E7-S04 Game HUD web components' --milestone 'E7 City explorer' --label type:story --label sprint:S11 --label pts:5 --label area:city --label area:components --label p2 --body '**Story E7-S04** · Epic E7 · 5 pts · Sprint S11 · Owner agent `frontend-city-dev`

`<quest-log>`, `<city-map>` (click-to-travel), `<dialog-panel>` (2-line dialog, skippable typewriter), `<build-panel>` (choice cards with AI does / Human decides), `<email-cta>` (always visible), `<settings-panel>` (quality, sound, reduce motion, text size, controls help).

### Acceptance criteria
- [ ] All panels keyboard + screen-reader usable
- [ ] Same tokens as the site, AA in day/night

### Tests
- [ ] axe on each panel open
- [ ] Visual snapshots of panels day/night

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E7-S04-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E7-S05 Q1 ‘Get found’ end-to-end (Mira’s bakery, Main Street)' --milestone 'E7 City explorer' --label type:story --label sprint:S11 --label pts:5 --label area:city --label p2 --body '**Story E7-S05** · Epic E7 · 5 pts · Sprint S11 · Owner agent `frontend-city-dev`

Problem → pick 2 of Menu/Hours & map/Order link/Story → palette → phone preview → billboard lights, customers walk in → Open Sign badge + street lamps.

### Acceptance criteria
- [ ] Playable in ≤120s, skippable
- [ ] District flips to ‘thriving’ state

### Tests
- [ ] Playwright: complete Q1 via keyboard
- [ ] Analytics events fire: quest_start/quest_done

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E7-S05-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E7-S06 Q2–Q4 quests + city growth states' --milestone 'E7 City explorer' --label type:story --label sprint:S12 --label pts:8 --label area:city --label p2 --body '**Story E7-S06** · Epic E7 · 8 pts · Sprint S12 · Owner agent `frontend-city-dev`

Q2 ‘One tap away’ (Theo, Market Square), Q3 ‘Never miss a customer’ (Jun, Signal Heights, human handover rule), Q4 ‘Answers in seconds’ (Asha, Library Hill, cited answer + privacy check). Each badge upgrades its district (lights, NPC traffic, animated signs).

### Acceptance criteria
- [ ] Every quest shows the AI does / Human decides split
- [ ] All four badges → finale + Email us panel with pre-filled subject

### Tests
- [ ] Vitest scripted runs
- [ ] Playwright: finale opens mailto with subject

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E7-S06-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E7-S07 Car, map travel, collectibles, photo spots, audio' --milestone 'E7 City explorer' --label type:story --label sprint:S12 --label pts:5 --label area:city --label p2 --body '**Story E7-S07** · Epic E7 · 5 pts · Sprint S12 · Owner agent `frontend-city-dev`

Rapier raycast vehicle (F to enter/exit), 12 hidden sparks, 4 photo viewpoints with downloadable postcard, WebAudio ambience per district (off until pressed), honk easter egg.

### Acceptance criteria
- [ ] Car handles on keyboard + touch
- [ ] Audio never autoplays

### Tests
- [ ] Unit: spark counter persistence
- [ ] Playwright: map travel to each district

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E7-S07-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E7-S08 Asset pipeline: Blender → glTF → gltf-transform (Draco/Meshopt, KTX2)' --milestone 'E7 City explorer' --label type:story --label sprint:S10 --label pts:3 --label area:city --label p2 --body '**Story E7-S08** · Epic E7 · 3 pts · Sprint S10 · Owner agent `frontend-city-dev`

Script `pnpm assets`; Blender empties named for colliders, spawns, NPC waypoints, quest triggers; per-district streaming (Gate Plaza first).

### Acceptance criteria
- [ ] First load ≤6 MB, intro playable at 2 MB

### Tests
- [ ] CI asset size check

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E7-S08-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E7-S09 Gate transition: Home gate → fly into the city' --milestone 'E7 City explorer' --label type:story --label sprint:S13 --label pts:3 --label area:city --label area:motion --label p2 --body '**Story E7-S09** · Epic E7 · 3 pts · Sprint S13 · Owner agent `frontend-city-dev`

Tap the gate: doors slide open, light pours out, camera dollies through, /city opens on Gate Plaza with a matching shot. Reduced motion: simple fade.

### Acceptance criteria
- [ ] Transition under 1.5s

### Tests
- [ ] e2e: click gate → /city ready

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E7-S09-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
gh issue create --repo "$REPO" --title 'E7-S10 City performance tiers, accessibility pass, analytics' --milestone 'E7 City explorer' --label type:story --label sprint:S13 --label pts:5 --label area:city --label area:testing --label p2 --body '**Story E7-S10** · Epic E7 · 5 pts · Sprint S13 · Owner agent `frontend-city-dev`

Auto/High/Low presets (instancing, baked light, shadows on High only), ≤150 draw calls, subtitles for sound cues, no flashing >3 Hz, cookieless events (city_enter, quest_*, all_badges, email_click).

### Acceptance criteria
- [ ] ≥60fps desktop, ≥30fps mid-range phone
- [ ] Zero serious axe issues on HUD

### Tests
- [ ] fps sampler trend in CI
- [ ] axe on HUD states

### Tasks
_Added by `product-owner` at sprint planning; one commit per task (`E7-S10-T<n>`)._

---
Specs: `docs/BUILD-SPEC.md`, `docs/CITY-GAME-DESIGN.md`, `docs/SCRUM-PLAN.md` · Designs: `design/boards/` (snapshot of the Claude Design canvas).
'
