# Cadence — learning guide

This guide explains how the weight-loss version of Cadence is built, so you can read the code and
change it yourself. (The old planner modules were removed; their story is in the git history.)

## 0. The big picture

```
src/app/(auth)/…      login / register (no tab bar)
src/app/(app)/…       private screens: home, food, food/add, food/shopping, weight, move, avatar, settings
src/features/<name>/  the code of each feature: queries (read), actions (write), components, pure logic + tests
src/components/ui/    shared pieces: Screen (the big glass card), Button, inputs, Avatar, SegmentedLinks
src/lib/              database, auth, session, dates, households
```

A request goes: **page (Server Component)** → reads with a **query** → renders → the user taps something →
a **Server Action** validates with Zod, checks ownership, writes, and calls `revalidatePath` so the page
re-renders with fresh data.

## 1. Data model (`prisma/schema.prisma`)

- **Household**: the people who share food. Everyone gets their own when they sign up. Your partner types
  your invite code in Settings to join yours. `Food`, `MealEntry` and `ShoppingItem` belong to a household.
- **Personal data** (`WeightEntry`, `MoveEntry`, avatar in `UserSettings`) belongs to a user only. Joining a
  household never shares it.
- **Food = one row per food** (`@@unique([householdId, name])`), with `kcalPer100g`. A meal stores its own
  `kcal`, so changing a food later doesn't rewrite your history.
- **Weight in tenths of a kilo** (117.4 kg → `1174`): integers have no rounding surprises.
- **Planned vs eaten**: a `MealEntry` with `eaten = false` is a plan (e.g. your boyfriend planning dinner for
  you). It only counts against your kcal once you tap the check.

Concept: **why a migration drops tables.** The migration `…_weight_loss_app` deletes the old planner tables.
Prisma generated it from the difference between the old and new schema. Always read the SQL before deploying.

## 2. Security, the three rules

1. The user id only comes from the session (`requireUserId()`), never from the form.
2. Food queries filter by `householdId` from `requireHouseholdId(userId)`; personal ones by `userId`.
   Updates use `updateMany({ where: { id, householdId } })` so a guessed id from another household matches nothing.
3. Everything from the browser AND from the AI is validated again on the server with Zod.

## 3. Pure logic with tests

Logic that doesn't need the database lives in its own file with a test next to it:

| File | What it does |
| --- | --- |
| `features/food/kcal.ts` | kcal of a portion, day totals, default meal for the time of day |
| `features/weight/weight.ts` | parse "117,4", format changes, build the chart's SVG path |
| `features/move/stats.ts` | days moved, today's headline, amount formatting |
| `features/progress/progress.ts` | streak, level, what the avatar says |
| `features/avatar/sprite.ts` | builds the pixel avatar from layers |

Run them with `npm test`. Because they don't touch the database, they're instant and need no mocks.

## 4. The pixel avatar

`sprite.ts` paints letters into a 16×18 grid: the head (`s` = skin), then clothes, then hair, then the face.
Instead of drawing outlines by hand, a final pass turns every empty cell next to a filled one into dark
green. `components/ui/avatar.tsx` turns the grid into SVG squares (`shape-rendering: crispEdges` keeps
them sharp at any size).

Try it: add a 4th hairstyle by adding rows to `HAIR.f` and raising `OPTION_COUNT`.

## 5. The voice assistant

1. Any mic button calls `openAssistant()`, which sends a browser event. `VoiceOverlay` (mounted once in the
   app layout) hears it and starts the browser's speech recognition **in the same click** (browsers only
   allow the microphone right after a user gesture).
2. The text goes to `planAssistantAction` → Groq with a JSON schema made from Zod (`plan.ts`), so the
   answer is always a list of known actions: `log_food`, `add_shopping`, `log_weight`, `log_move`.
3. You untick anything wrong and confirm. `executeAction` re-checks every number and saves.

To add an action: schema in `plan.ts` → `describeAction` → `executeAction` → a test.

## 6. Barcode and label

- **Barcode:** the photo is read on the phone with the `BarcodeDetector` API (Chrome on Android, not Safari
  yet, so the button only appears where it works). The code is looked up in Open Food Facts.
- **Label:** the photo is shrunk in the browser (`resize-image.ts`) and sent to a Groq vision model that
  returns the kcal per 100 g. The result is validated like any other input.

## 7. The design

Tokens and utilities are in `globals.css`: `glass-card` (the big frosted card), `tile`, `pill-dark`,
`accent-glow` (the only color, a soft glowing green) and `hero-number`. Every screen is one `<Screen>`:
one big card, one job.

React 19 detail: forms are submitted with `useActionForm` (onSubmit + startTransition) instead of
`<form action>`, because the latter clears the inputs, even when validation fails.
