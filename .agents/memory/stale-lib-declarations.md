---
name: Stale lib declarations after schema changes
description: After adding new files to lib/db/src/schema/, run typecheck:libs before checking artifact packages to avoid TS2305 errors
---

**Rule:** After adding new schema files to `lib/db/src/schema/` (or any `lib/*` package), run `pnpm run typecheck:libs` before running artifact-level typechecks.

**Why:** TypeScript composite libs emit declarations. Leaf artifacts import from the built declarations. If you add new exports (e.g. `charactersTable`) without rebuilding, the stale `.tsbuildinfo` causes TS2305 "Module has no exported member" errors in artifact packages — even though the source file exists.

**How to apply:** Any time you write new files to `lib/db/src/schema/` or `lib/*`, immediately run `pnpm run typecheck:libs` before running `pnpm --filter @workspace/<artifact> run typecheck`.
