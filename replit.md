# CharacterVerse

A premium AI Character & Roleplay platform where users create, discover, and have immersive conversations with AI characters powered by Google Gemini.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/character-chat run dev` — run the frontend (port 23907)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `GEMINI_API_KEY` — Google Gemini API key for AI character responses

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui, wouter routing, next-themes
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- AI: Google Gemini 2.5 Flash via @google/genai
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/` — DB schema: characters, conversations, messages, memories
- `artifacts/api-server/src/routes/` — Express route handlers (characters, conversations, messages, memories)
- `artifacts/api-server/src/lib/gemini.ts` — Gemini AI client, streaming, memory extraction
- `artifacts/character-chat/src/` — React frontend

## Architecture decisions

- OpenAPI-first: all types generated from spec, never hand-written
- Gemini streaming via SSE (Server-Sent Events) — frontend uses raw fetch + ReadableStream, not React Query, for chat
- Memory extraction runs async every 10 messages using Gemini to summarize key facts
- Characters track `interactionCount` for featured/trending sorting
- Conversations auto-create with the character's greeting message as first assistant message
- DiceBear avatars used as fallback when no avatarUrl is set

## Product

- **Discovery**: Browse/search characters by name, category, tags, favorites
- **Character Creation**: Name, description, personality, scenario, backstory, example dialogues, tags, relationship status
- **Character Profiles**: Full lore display with stats and actions
- **Chat Interface**: Immersive streaming chat with body language (*actions*) and thoughts [brackets]
- **Memory System**: Auto-extracted memories stored and injected into future conversations
- **Favorites**: Toggle and filter favorite characters
- **Dark Mode**: Default dark theme with toggle

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After adding new schema files to `lib/db/src/schema/`, run `pnpm run typecheck:libs` before checking artifact packages — stale lib declarations cause TS2305 errors
- SSE endpoints (sendMessage, regenerateMessage) cannot use generated React Query hooks — use raw fetch
- Gemini role mapping: DB stores "assistant", Gemini SDK expects "model" — mapped in gemini.ts
- `pnpm add` in this version does not support `--no-frozen-lockfile` flag

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
