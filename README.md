# Cadence

A mobile-first app to lose weight calmly: log food, weight and movement, mostly by talking to it.
Food planning and the shopping list are shared with your partner; weight and movement stay private.
A pixel avatar levels up as you keep logging.

**Stack:** Next.js 16 (App Router) · TypeScript · Prisma 7 + PostgreSQL · Auth.js v5 · Tailwind CSS 4 · Groq (AI) · PWA

Want to understand the code? Read [`docs/GUIDE.md`](docs/GUIDE.md).

## Screens

| Screen | What it does |
| --- | --- |
| Home | Your avatar, streak and a big mic: say "I walked 40 min and had a salad" and confirm |
| Food → Meals | kcal left today, a day strip, your meals (planned ones count once you tap "ate it") |
| Food → Add | One version per food: kcal per 100 g × grams, or a total. Barcode (Android) or label photo |
| Food → Shopping | Shared list, tick things off at the shop |
| Weight | Just the number, the change since you started and a line |
| Move | Anything counts: pick or type an activity, optionally a number and a unit |
| Avatar | Female/male, 3 skin tones, faces, hairs and outfits |
| Settings | Daily kcal goal (you choose it), timezone, invite code to share food |

## Run it locally

```bash
npm install
cp .env.example .env      # fill DATABASE_URL and AUTH_SECRET (npx auth secret)
npm run db:migrate
npm run db:seed           # demo@cadence.app / demo1234 (partner: alex@cadence.app)
npm run dev
```

`GROQ_API_KEY` enables the voice assistant and label reading. Without it the rest of the app works.

## Checks

```bash
npm run lint && npm run typecheck && npm test && npm run build
```
