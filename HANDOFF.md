# Handoff - Flashcards MVP

Date: 2026-05-01

## Current status
MVP is functional end to end.
- Next.js 16.2.4 (App Router, Turbopack), React 19, Tailwind v4, TS.
- Docker + Postgres 16 via docker compose. Dev server runs in container with bind mount, hot reload works.
- Prisma v7 with `@prisma/adapter-pg` + `pg.Pool`. Client output at `src/generated/prisma`.
- Schema migrated, seed data imported (200 Learn German cards).
- Build green: `npx tsc --noEmit` and `npx next build` both pass.

## How to run
1. Start Docker:
   docker compose up -d
2. Migrate (only if schema changed):
   docker compose exec app npx prisma migrate dev --name init
3. Import seed data (only on fresh DB):
   docker compose exec app npm run db:import -- --file data/learn-german.csv
4. Open: http://localhost:3000

## Implemented
- Auth: signup/login/logout. Server actions in `src/app/actions/auth.ts`. scrypt hash in `src/lib/password.ts`. 30 day session cookie in `src/lib/session.ts` with `getSessionUser` and `requireUser`.
- Header: `src/app/ui/site-header.tsx`. Shows logged-in nav (Dashboard, Play, Stats, Logout) or signed-out nav (Login, Sign up).
- Home: `src/app/page.tsx`. CTA links to `/dashboard` if signed in, else `/login`.
- Dashboard: `src/app/dashboard/page.tsx`. Deck + mode picker, deck cards with quick start link.
- Play: `src/app/play/page.tsx` + `src/app/play/play-client.tsx`. Loads card from queue, submit answer, shows result, rates difficulty 1..5.
- Stats: `src/app/stats/page.tsx`. Accuracy, daily streak (5+ cards/day), last 7 logged days, top 5 weak categories.
- API:
  - `GET /api/queue?deck=<slug>&mode=<type-slug|all>` — due cards first, then new cards.
  - `POST /api/answer` — body `{ cardId, answer, attemptNumber, allowedTries }`. Returns `{ result, done, attemptNumber, allowedTries, correctAnswer }`. Logs `CardAttempt`. Close match grants +2 tries.
  - `POST /api/complete` — body `{ cardId, difficulty, wasCorrect }`. Upserts `UserCard` (interval scaling, streaks) and `DailyActivity`.
- Answer matching: `src/lib/answer.ts`. Normalizes case/punct/diacritics, sharp s -> ss. Close = levenshtein within 20% length.

## Known gotchas
- Port 3000 conflict if local dev server runs alongside docker. Stop one.
- Prisma v7 needs adapter (already wired). If client missing, run `npm run postinstall`.
- CSV fields with commas must be quoted. Umlaut fallback alt answers added on import.
- `useActionState` action signature must accept `AuthState | void` for the state arg, not `AuthState`. TS will complain otherwise.

## Key files
- Schema: `prisma/schema.prisma`
- Prisma config: `prisma.config.ts`
- DB client: `src/lib/db.ts`
- Session/auth: `src/lib/session.ts`, `src/lib/password.ts`, `src/app/actions/auth.ts`
- Answer logic: `src/lib/answer.ts`
- API routes: `src/app/api/{queue,answer,complete}/route.ts`
- Pages: `src/app/{page,dashboard,play,stats}/...`, `src/app/(auth)/{login,signup}/...`
- Header: `src/app/ui/site-header.tsx`
- Import script: `scripts/import-csv.ts`
- Seed data: `data/learn-german.csv`
- Docker: `Dockerfile`, `docker-compose.yml`

## Next changes requested
1. Input text contrast.
   - All inputs (deck select, mode select, answer field on play; email/password on auth) render light grey on white. Set input text to slate-900 / black.
   - Dashboard title and welcome line are dark text on a (apparently) dark surface. Verify against current bg and bump contrast.
   - Touch points: `src/app/play/play-client.tsx`, `src/app/dashboard/page.tsx`, `src/app/(auth)/login/login-form.tsx`, `src/app/(auth)/signup/signup-form.tsx`. Likely add `text-slate-900` and `placeholder:text-slate-400` to the input/select classes; consider a single shared class.
2. Card color feedback on result.
   - Right now `play-client.tsx` only shows a result string. Need the card surface (or a clear banner) to flash green on correct, yellow on close, red on wrong. State already exists (`result`); wire it to a className on the card container.
3. Skip card option.
   - Add a Skip button on the play card.
   - On skip: reveal the correct answer, force difficulty = 5, but DO NOT upsert `UserCard` (so the card stays unseen and surfaces again as new).
   - Suggested API change: `POST /api/complete` accepts `{ skipped: true }` and short-circuits the `userCard.upsert`. Still log `DailyActivity` + a `CardAttempt` with `WRONG` so stats reflect it (decide with user).
   - UI: button next to Submit, only enabled before any attempts (or always — confirm).

## MVP roadmap remaining (post fixes above)
- Polish: empty states, mobile layout, focus rings.
- Optional: per-deck stats, category drill-down, export.

## Notes
- AGENTS.md rule: read `node_modules/next/dist/docs/` before changing app code. Next 16 has a few breaking changes vs training data (route handler signatures, async `cookies()`, async `searchParams`).
- User wants caveman-mode terse output and no em dashes.
