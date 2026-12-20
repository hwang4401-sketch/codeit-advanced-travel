# 10X individual MVP parity review — 2026-12-21

Source: https://github.com/Arden-Sol/temp-project (main) — inspected README, docs/overview.md, docs/architecture.md, docs/tasks/2 and 10, API and web package manifests, TourAPI client. Reference only; **no code copied**. A repository containing code does not prove all features work or are deployed.

| Layer | Kim Ha-gyeong reference | Our current verified basis | Gap |
| --- | --- | --- | --- |
| Tooling | pnpm 12, Turbo 2, TypeScript 7, lint/Prettier/Vitest | npm workspaces, Node 22 tests | High |
| Web | Next.js 16 App Router, React 19, vanilla-extract, GraphQL codegen | HTML/CSS Node server | High |
| API | NestJS 12, Apollo GraphQL, Zod | node:http JSON endpoints | High |
| DB | PostgreSQL 17, Prisma 8 RC and migrations | SQLite prototype, raw TourAPI staging | High |
| Infra | Docker, Pulumi, AWS ECS/CloudFront/RDS design, Vercel | local-only | High |
| Data | KorService2 collection, translation code | explicit-call bounded TourAPI client/staging, no live key | High |
| UX | event/place listing, content detail, auth/comments components | listing/detail search and design prototype | High |

## Team contract corrections (latest reference 2026-12-19)
- No separate landing and no cross-category search. Home = Events. Places is its own tab.
- Event list hides ended/private/untranslated; detail of ended events still exists. 17-region and overlapping date filters.
- Google Maps external link only; embedded map is phase two. Comments likes and content view counts are in phase one.
- Korean TourAPI is the sole source; Google Cloud NMT translation chosen. No paid translation without separate approval.
- Production choices belong to the team. This individual repo must not silently redefine framework, DB schema, GraphQL, auth, or deploy contracts.

## Recommended gate
API key application/approval → small verified TourAPI sample and rights review → PostgreSQL/GraphQL contract and independently implemented Next/Nest frontend/backend → full flow tests → team code review. Never transplant a teammate's implementation without attribution and consent.
