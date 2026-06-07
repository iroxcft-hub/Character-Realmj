---
name: pnpm add flag incompatibility
description: pnpm add does not support --no-frozen-lockfile; omit the flag
---

**Rule:** Do not use `--no-frozen-lockfile` with `pnpm add`. The flag is not supported by this version of pnpm for the `add` subcommand.

**Why:** Running `pnpm add --no-frozen-lockfile` throws "Unknown option: 'frozen-lockfile'". Use plain `pnpm add --filter @workspace/<pkg> <dep>` instead.

**How to apply:** `pnpm add --filter @workspace/api-server @google/genai` — no extra flags needed.
