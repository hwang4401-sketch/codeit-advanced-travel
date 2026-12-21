# Frontend migration plan (draft, 2026-12-21)

## Status and scope
This is a proposed implementation plan, not an approved team-wide architecture change. Existing `apps/web/server.js` and `apps/web/style.css` remain the working prototype until the new frontend passes parity checks. The local API and shared catalog contracts are not changed in this migration.

## Target stack to validate
- Next.js App Router + React + TypeScript
- Vanilla Extract for typed, build-time CSS
- TanStack Query only for interactive server-state requirements; prefer server-side fetching for initial content
- pnpm workspace if compatible with existing repository scripts and CI

Versions and package manager migration must be validated against actual project constraints and lockfiles before installation. No network dependency install, external API request, deployment, or cost is authorized by this document.

## Incremental gates
1. **Baseline**: record `npm test`, routes (`/welcome`, `/`, `/detail/:id`), current Git branch/status, and screenshots at desktop/mobile widths. Isolate unrelated untracked files.
2. **Scaffold**: create a separate `apps/frontend` candidate, with TypeScript, Next.js, Vanilla Extract configuration and a working local build. Keep `apps/web` intact. Confirm Node and pnpm versions, dependencies, and port strategy before any install.
3. **Design foundation**: implement shared layout, header, typography, tokens, keyboard focus and skip link using Vanilla Extract. Validate desktop and mobile.
4. **Landing parity**: implement independent landing sections and FAQ; verify navigation and accessible semantics.
5. **Catalog parity**: connect existing local API using documented response contracts; preserve event/place search, pagination, detail, loading/error/empty states.
6. **Cutover decision**: compare route behavior, tests, accessibility and build outputs. Switch default web command only after explicit review; remove old prototype only after approval.

## Git boundaries
Use a dedicated branch for the migration. Make reviewable commits at each verified gate; push/PR separately when authorized. Never include unrelated local documents, credentials, or teammate work. Do not merge into the official team repository without team review.

## Acceptance criteria
- Build and typecheck pass; `npm test` stays green.
- Landing, catalog, search, detail and navigation have parity tests.
- Keyboard and responsive checks pass on real browser.
- API failure and empty results are handled without misleading real-data claims.
- No API key, user data, or unapproved external call is introduced.

## MacBook verified checkpoint (2026-12-21)
- MacBook Air (arm64), Node v26.7.0 / npm 11.19.0. Git branch `feat/nori-mac-handoff`.
- Next frontend on port 3100; local API on port 4000. `npm ci`, typecheck, webpack build and `npm test` passed on Mac.
- `/explore` now reads `/catalog` with type, text, region and pagination; `/explore/[id]` reads `/catalog/:id`. Missing IDs return 404, API downtime shows a clear unavailable state. API responses and rendered pages were checked with HTTP requests.
- Data is synthetic, not public travel data. Maps, comments, booking and real images are not connected. Legacy web remains untouched.
- Meeting decision needed: confirm frontend stack and API ownership, real listing source, detail contract, design parity and review workflow. Do not merge or deploy based on this checkpoint alone.
- Next: browser-based responsive and keyboard inspection, visual card media and genuine data integration after API approval; verify errors and pagination with richer fixtures.
