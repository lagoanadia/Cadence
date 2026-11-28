@AGENTS.md

# Cadence — guide for Claude

Read this whole file before doing anything. It is the hand-off from the previous Claude session that
built the project. `docs/GUIDE.md` is the learning guide written for the user; keep it updated too.

## 1. The user and how to work with them

- **Nadia**, 20, first year of a Spanish *FP Superior DAM* (multiplatform app development). Building
  Cadence as a personal app and portfolio piece.
- **Language: reply in the language she writes in** (usually Spanish; sometimes English). The app UI,
  code, comments and commits are in **English**.
- **Reply style she asked for (Nov 2026): very short and structured.** ~80% of answers 1-2 sentences, no
  emojis, no filler. Same for design: no decorative headers/subtitles in the UI.
- **She wants to understand, not copy-paste.** After each piece of work: say what you built, how to test
  it, and explain the concepts worth learning, step by step, at her level. Only give a plain
  copy-paste answer if she explicitly asks for one.
- Original working agreement: build in phases, stop after each and explain. Later she asked to finish
  things autonomously while she was away. Default: for big changes, do the work, then explain clearly.
  Ask only when a decision is genuinely hers.
- **Be honest about what you verified.** Say clearly what was tested in a browser, what was only
  type-checked, and what couldn't be tested (e.g. real Claude API calls, Google/GitHub OAuth). Correct
  yourself openly if you said something wrong earlier.
- She uses Windows (Git Bash / MINGW64), no Docker. She deploys on Vercel.

## 2. Code conventions (hers — follow them)

- TypeScript strict, **no `any`** (use `unknown` + narrowing, or proper types).
- Component props: **`type Props = { propName: type }`** (one `Props` type per component; for helper
  components in the same file use `XxxProps`).
- Clean, typed, commented for a student: comments explain *why*, in plain English. Match the existing
  comment density.
- Pure logic goes in its own file with a unit test and **no DB imports**
  (e.g. `food/kcal.ts`, `weight/weight.ts`, `move/stats.ts`, `progress/progress.ts`, `avatar/sprite.ts`,
  `assistant/plan.ts`, `lib/dates.ts`). Don't mock the DB to test logic: extract it.

## 3. Stack (newer than your training data — read the docs first)

| Tool | Version | Gotchas |
|---|---|---|
| Next.js | 16.3 (App Router, Turbopack) | **Read `node_modules/next/dist/docs/` before Next work** (see AGENTS.md). `params`/`searchParams` are Promises; use `PageProps<"/route">`, `LayoutProps`, `RouteContext` (run `npx next typegen` after adding routes). `middleware` is now `proxy` (we don't use one). `revalidateTag` needs 2 args; we use `revalidatePath("/", "layout")`. Server Action body limit raised to 4 MB in `next.config.ts`. |
| React | 19.2 | A `<form action={fn}>` **resets its inputs** after the action. We submit via `onSubmit` + `startTransition` instead: use `useActionForm` (`src/lib/use-action-form.ts`). |
| Prisma | **7.10** | Generator `prisma-client` → output `src/generated/prisma` (git-ignored; import from `@/generated/prisma/client` or `/enums`). Config in `prisma.config.ts`. **Driver adapter required** (`@prisma/adapter-pg`, see `src/lib/db.ts`). `migrate dev` does NOT run generate: run `npx prisma generate` after schema changes. **Always read generated migration SQL** (a rename was once generated as drop+add; it was hand-edited to `RENAME COLUMN`). |
| Auth.js | next-auth 5 beta | JWT sessions (required by Credentials). Providers: Credentials (bcrypt), Google and GitHub (enabled only if their env vars exist). `AUTH_TRUST_HOST=true` is needed outside Vercel. No automatic account linking by email, on purpose (security: emails aren't verified). |
| Tailwind | 4 | Tokens + custom `@utility` classes in `src/app/globals.css`. |
| Zod | 4 | `z.email()`, `{ error: "…" }`. |
| Groq SDK | `groq-sdk` | Used by the assistant (structured outputs via `response_format: json_schema`, `strict: true`). |
| Others | Vitest, lucide-react, @vercel/blob 2 (private blobs) | |

## 4. Commands

```bash
npm run dev | build | lint | typecheck | test
npm run db:migrate   # prisma migrate dev (then: npx prisma generate)
npm run db:seed      # recreates demo user (fixed id "demo-user") — demo@cadence.app / demo1234
npx next typegen     # after adding/renaming routes
```

Before every push run **lint + typecheck + test + build**, and drive the real UI in a browser for UI
changes (see §9).

## 5. Architecture

Nov 2026: Cadence was rewritten from a general planner into a **weight-loss app** (her request: "wipe Cadence,
keep the assistant and login"). Old modules (agenda, money, chores, areas, reading, health) were deleted;
migration `…_weight_loss_app` drops their tables.

```
src/app/(auth)/…          login/register (glass card, no tab bar)
src/app/(app)/…           home, food, food/add, food/shopping, weight, move, avatar, settings
src/features/food/        kcal.ts (pure), queries, actions (meals + shopping), scan.ts (barcode/label), components/
src/features/weight|move/ pure stats + queries + small client forms
src/features/tracking/    actions for weight, move, avatar, settings, joining a household
src/features/progress/    streak/level/avatar message (pure) + getProgress query
src/features/avatar/      sprite.ts (pixel avatar builder, pure) + editor
src/features/assistant/   voice overlay, planner (Groq), plan schema, execute
src/components/ui/        Screen/TwoTone, Avatar, Button, field inputs, SegmentedLinks
src/lib/                  db, auth, session, ownership (requireHouseholdId/userToday), household, dates, form helpers
```

### Security rules (non-negotiable)
- The user id comes **only** from the session: `requireUserId()`. Never from form data.
- **Food data** (Food, MealEntry, ShoppingItem) is filtered by `householdId` from `requireHouseholdId(userId)`;
  meals shown are also filtered by `userId` (each person sees their own meals). **Personal data** (WeightEntry,
  MoveEntry, avatar/settings) by `userId` only — joining a household must never share it.
- Mutations use `updateMany/deleteMany({ where: { id, householdId | userId } })`. Planning for a partner checks
  that the target user is in the same household.
- Validate all input with Zod on the server. Anything from the AI model is untrusted input too.

### Data model essentials (`prisma/schema.prisma`)
- **Household** with `inviteCode` (e.g. `K7QF-2MXA`); users get one at sign-up (`setupNewUser`) or lazily
  (`requireHouseholdId`) for older accounts. Joining moves your own meals to the new household.
- **Food = one row per food per household** (`@@unique([householdId, name])`, `kcalPer100g`). MealEntry stores
  its own `kcal` (history doesn't change if the food is edited). `eaten=false` = planned; only eaten counts.
- **Weight = `kgTenths` Int**, one per user per day (upsert). Parse with `parseKg` (accepts "117,4").
- **MoveEntry**: free `activity`, optional `amount` + `unit` (anything counts).
- **Calendar days = `@db.Date`**, handled as `DayKey` strings (`lib/dates.ts`). "Today" in the user's timezone.
- kcal goal is **set by her**, never suggested by the app (her decision). Default 1800.

### Hard-won pitfalls
- **Hydration:** format dates on the server. Browser-only feature checks (BarcodeDetector) use
  `useSyncExternalStore(…, () => false)` so the server render matches.
- Global element CSS (`input { font-size }`) must be inside `@layer base`, otherwise it beats Tailwind utilities.
- Voice: the mic must start inside the click handler; `openAssistant()` dispatches a window event the overlay
  handles synchronously.
- When restarting `next start` in the sandbox, make sure the OLD server process is dead (find it in /proc by
  cmdline `next-server`): a stale server serving a new build gives 500s on chunks.

## 6. Design system: frosted glass on white, green as the accent

Her references (Nov 2026): visionOS frosted panels, translucent moss-green glass cards with white text.
- Background: near-white with a faint green glow (she asked "whiter, green as an accent"). Dark text (`--ink`).
- Each screen = **one big frosted card** (`<Screen>`, utility `glass-card`) with FIXED height above the tab bar;
  long lists scroll inside it. One job per screen.
- Size scale (she said elements were "too big or too small, no room to breathe"): hero numbers 76px, labels
  under them 15px soft, rows 16px with py-4, buttons/inputs 48px, card padding px-6. Keep to this scale.
- Utilities: `glass-card`, `tile`, `pill-dark`, `accent-glow` (green #5fbf4a fill, white text: main buttons,
  selected day, progress), `accent-soft` (active tab), `hero-number`, `pixelated`, `no-scrollbar`.
- Move: each activity has its own **shade of green** (`move/colors.ts`, hashed by name); no preset activities,
  only her own. Calendar icon opens `/move/calendar`, the monthly recap.
- **Only green.** She rejected peach/orange/pink accents and "too much color". No dark-mode variant (the design
  is a single look; `color-scheme: dark` only so native controls are light-on-dark).
- No pixel art anywhere now (she rejected pixel icons/dot fonts; later replaced the pixel avatar too). Icons =
  lucide line icons. Font = Inter.
- Avatar (Nov 2026, her reference: a soft 3D "clay toy" character): SVG figure with radial-gradient shading
  (`components/ui/avatar.tsx`), options in `features/avatar/figure.ts` (body, 5 skins, 5 hair styles incl. curly,
  5 hair colors, eyes, glasses, top/bottom/shoes colors, bottom style, bag). Stored as JSON in
  `UserSettings.avatar` (the old `avatarBody/Skin/Face/Hair/Clothes` columns are unused leftovers).
- Tone: calm, encouraging, never guilt, **never comment on the body/dieting** (assistant prompt enforces it).
- Mockups she approved along the way are in `mockups/` (HTML + PNG); the real app supersedes them.

## 7. Features with non-obvious behavior

- **Voice assistant** (`features/assistant/`): mic (tab bar centre or Home) → `VoiceOverlay` → speech recognition
  fills text → `planAssistantAction` (Groq `openai/gpt-oss-120b`, strict JSON schema from `planSchema`) →
  re-validated → user unticks → `applyAssistantAction` → `executeAction`. Actions: `log_food` (uses a known food's
  kcal/100g when it matches and grams are given, otherwise the model's realistic estimate), `add_shopping`,
  `log_weight`, `log_move`. To add one: `plan.ts` → `describeAction` → `executeAction` → test.
- **Scan** (`food/scan.ts`): barcode decoded on-device with `BarcodeDetector` (Android Chrome only; button hidden
  elsewhere) → Open Food Facts API. Label photo → resized in browser → Groq vision
  `meta-llama/llama-4-scout-17b-16e-instruct` (json_object) → validated.
- Home: avatar message, level (+1 per 5 logged days) and streak from `progress.ts`; tap avatar → editor.
- Demo seed: `demo@cadence.app` (Nadia) + partner `alex@cadence.app` (same password, same household) with a
  planned dinner by Alex today.

## 8. Deployment and environment

- **Live:** https://cadence-organized-life.vercel.app — Vercel project `cadence`
  (`prj_Z0hDpALII2cTqYDTUQe6lcIBlCcC`, team scope `nadia-655a`, Hobby). The old
  `cadence-amber-iota.vercel.app` now 307-redirects here at the Vercel domain level (still verified on
  the project, just no longer primary) — no app code depends on the domain, Auth.js reads it from the
  request (`AUTH_TRUST_HOST=true`), so renaming it needed no code change, only new OAuth redirect URIs
  (see below). Linked to GitHub
  `lagoanadia/Cadence`; **every push to `claude/lucid-brahmagupta-cwb3ps` (the only and production branch)
  deploys to production.** Functions region `fra1` (same as the DB).
- Vercel runs `npm run vercel-build`: `prisma generate && prisma migrate deploy && (seed if SEED_DEMO=true)
  && next build`. So **migrations apply automatically on deploy**; keep them backward-compatible
  (additive) and review the SQL.
- Env vars on Vercel: `DATABASE_URL` (Prisma Postgres, Frankfurt), `AUTH_SECRET`, `AUTH_TRUST_HOST`,
  `SEED_DEMO=true` (demo account is reset on every deploy; real users untouched), `BLOB_READ_WRITE_TOKEN`
  (private store `cadence-receipts`), `AUTH_GOOGLE_ID/SECRET`, `AUTH_GITHUB_ID/SECRET` (production only),
  and `GROQ_API_KEY` (the AI assistant's key — set on Vercel directly, not something end users configure).
  Never print or commit secrets. The
  production DB was created with `npx create-db` and had to be *claimed* by the user. If the site loses
  its data, ask whether she claimed it.
- OAuth callback URLs must be registered in the Google Cloud Console and the GitHub OAuth App settings
  (not something Claude can do — no console access for either). After the domain rename, both need the
  new callback added: `https://cadence-organized-life.vercel.app/api/auth/callback/google` and
  `.../github`, plus `https://cadence-organized-life.vercel.app` as an authorized JavaScript origin for
  Google. Leaving the old `cadence-amber-iota.vercel.app` ones registered too is harmless. Google was
  verified to accept the client; GitHub could not be verified from the sandbox (github.com blocked).
- Vercel MCP works **without** `teamId` (passing the team id gives 403). Build logs and protected
  deployment URLs are not readable through it; check the public alias with curl instead.
- Local dev for her (Windows, no Docker): clone into a folder outside OneDrive, `npm install`,
  `npx create-db` for a separate dev database, fill `.env` from `.env.example`, `db:migrate`, `db:seed`, `dev`.

## 9. Verifying your work (how the previous session did it)

- In a Claude Code cloud sandbox: `service postgresql start` (local DB `cadence`/`cadence`, see `.env`),
  `npm run build`, then start `next start` with a pidfile (`kill $(cat pidfile)`; never `pkill -f next`,
  it kills your own shell). Use `LOCAL_UPLOADS=true` and a real `GROQ_API_KEY` to render and test the
  assistant (a real call is cheap and fast enough to actually run from the sandbox, unlike before).
- Playwright is not a project dependency: install it in a scratch directory and launch the preinstalled
  Chromium (`/opt/pw-browsers/chromium-*/chrome-linux/chrome`) at 390×844, in both color schemes. Previous
  e2e flows covered: login/wrong password, toggles persisting after reload, quick add, edit, move to today,
  views, recurring and routine forms (validation keeps input), 404 on invalid dates, settings, register,
  **no data leaks between users**, expense with photo (+ receipt 401/404 for others), budget, categories,
  chores done/undo, pages/finish book, workouts, metrics + chart hover, private mode, contextual "+".
  Reseed (`npm run db:seed`) before each run.
- The sandbox cannot reach Postgres on port 5432 outside, nor github.com login pages. It CAN reach the
  Groq API with a key. Its HTTPS proxy breaks Chromium against external sites, so verify production with
  curl.

## 10. Git

- The weight-loss rewrite was developed on `claude/lucid-franklin-qyc5jw` (not yet merged into production as
  of Nov 2026). Production deploys from **`claude/lucid-brahmagupta-cwb3ps`** — merging the rewrite there runs the
  migration that DROPS the old planner tables on the live DB (ask her first).
- Develop on the branch the session is told to use and push there (`git push -u origin <branch>`). No PR
  unless she asks. Commit messages: imperative summary + bullet body, ending with the attribution lines
  the harness provides. Never put a model name in commits or code.

## 11. Ideas she may ask for next (not started)

Weekly meal planner view (plan several days at once), auto-add planned meal ingredients to shopping, avatar
unlocks per level, push reminders, live barcode scanning on iPhone (needs a JS decoder library), Spanish UI.
