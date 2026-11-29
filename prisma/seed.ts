// Demo account with fake data, for screenshots and trying the app.
// Run with: npx prisma db seed
// Safe to run many times: the demo users are deleted and created again.
// Dates are relative to "today", so the demo always looks alive.

import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "../src/lib/db";
import { addDays, dayKeyToDate, todayKey } from "../src/lib/dates";
import { guessCategory } from "../src/features/shopping/category";
import { newInviteCode } from "../src/lib/household";

const DEMO_ID = "demo-user"; // fixed id, so an open demo session survives a re-seed
const PARTNER_ID = "demo-partner";
const DEMO_EMAIL = "demo@cadence.app";
const DEMO_PASSWORD = "demo1234";

// A tiny seeded random generator ("mulberry32"): same numbers on every run,
// so the demo screenshots always look the same.
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = seededRandom(42);

async function main() {
  const today = todayKey("Europe/Madrid");
  const day = (offset: number): Date => dayKeyToDate(addDays(today, offset));

  // Cascade deletes remove the users' data; the household goes separately
  const old = await db.user.findMany({ where: { id: { in: [DEMO_ID, PARTNER_ID] } }, select: { householdId: true } });
  await db.user.deleteMany({ where: { id: { in: [DEMO_ID, PARTNER_ID] } } });
  const oldHouseholds = old.map((u) => u.householdId).filter((id): id is string => id !== null);
  await db.household.deleteMany({ where: { id: { in: oldHouseholds } } });

  const household = await db.household.create({ data: { inviteCode: newInviteCode() } });
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  await db.user.create({
    data: {
      id: DEMO_ID,
      name: "Nadia",
      email: DEMO_EMAIL,
      passwordHash,
      householdId: household.id,
      settings: { create: { kcalGoal: 1800, weightGoalTenths: 1100, avatar: { hairStyle: 1, glasses: 1, accessory: 1 } } },
    },
  });
  await db.user.create({
    data: {
      id: PARTNER_ID,
      name: "Alex",
      email: "alex@cadence.app",
      passwordHash,
      householdId: household.id,
      settings: { create: { kcalGoal: 2400, mealMode: "kcal", partnerKcal: true, avatar: { body: 1, hairStyle: 0, top: 3, bottomStyle: 1 } } },
    },
  });

  const foods = [
    { name: "Chicken breast", kcalPer100g: 165 },
    { name: "Rice", kcalPer100g: 130 },
    { name: "Oats", kcalPer100g: 389 },
    { name: "Banana", kcalPer100g: 89 },
    { name: "Greek yogurt", kcalPer100g: 97 },
    { name: "Salmon", kcalPer100g: 208 },
    { name: "Eggs", kcalPer100g: 143 },
    { name: "Apple", kcalPer100g: 52 },
  ];
  await db.food.createMany({ data: foods.map((food) => ({ ...food, householdId: household.id })) });
  const byName = new Map((await db.food.findMany({ where: { householdId: household.id } })).map((f) => [f.name, f]));

  const meal = (offset: number, slot: "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK", name: string, grams: number, eaten = true, createdById = DEMO_ID) => {
    const food = byName.get(name);
    return {
      householdId: household.id,
      userId: DEMO_ID,
      createdById,
      date: day(offset),
      slot,
      foodId: food?.id ?? null,
      name,
      grams,
      kcal: Math.round(((food?.kcalPer100g ?? 100) * grams) / 100),
      eaten,
      time: { BREAKFAST: "08:10", SNACK: "11:30", LUNCH: "14:45", DINNER: "20:30" }[slot],
    };
  };
  const meals = [];
  for (let offset = -6; offset < 0; offset++) {
    meals.push(meal(offset, "BREAKFAST", "Oats", 60), meal(offset, "LUNCH", "Chicken breast", 180), meal(offset, "LUNCH", "Rice", 150));
    meals.push(meal(offset, "DINNER", "Salmon", 150));
  }
  meals.push(meal(0, "BREAKFAST", "Eggs", 120), meal(0, "LUNCH", "Chicken breast", 200), meal(0, "LUNCH", "Rice", 180));
  meals.push(meal(0, "SNACK", "Apple", 180));
  // Dinner Alex is cooking tonight, with its ingredients so they can go to the shopping list
  meals.push({
    ...meal(0, "DINNER", "Salmon", 170, false, PARTNER_ID),
    name: "Salmon with quinoa",
    ingredients: [
      { name: "Salmon", quantity: "2" },
      { name: "Quinoa", quantity: "80 g" },
      { name: "Cherry tomatoes", quantity: "150 g" },
      { name: "Lemon", quantity: "1" },
      { name: "Feta", quantity: "50 g" },
    ],
  });
  await db.mealEntry.createMany({ data: meals });

  await db.shoppingItem.createMany({
    data: [
      { name: "Chicken breast", quantity: "500 g" },
      { name: "Salmon", quantity: "2" },
      { name: "Rice", quantity: "1 kg" },
      { name: "Spinach", quantity: "1 bag" },
      { name: "Greek yogurt", quantity: "4" },
      { name: "Oats", quantity: "1", done: true },
    ].map((item) => ({ ...item, category: guessCategory(item.name), householdId: household.id })),
  });

  // A gentle downward line over five weeks, with real-life wobble
  const weights = [];
  let tenths = 1200;
  for (let offset = -36; offset <= 0; offset += 3) {
    tenths = Math.max(1170, tenths - Math.round(random() * 6) + 2);
    weights.push({ userId: DEMO_ID, date: day(offset), kgTenths: offset === 0 ? 1174 : tenths });
  }
  await db.weightEntry.createMany({ data: weights });

  const moves = [];
  for (let offset = -27; offset <= 0; offset++) {
    if (random() < 0.45 || offset === 0) moves.push({ userId: DEMO_ID, date: day(offset), activity: "walk", amount: 20 + Math.round(random() * 4) * 10, unit: "min", time: "08:00" });
    if (random() < 0.15) moves.push({ userId: DEMO_ID, date: day(offset), activity: "weights", amount: 3, unit: "sets" });
  }
  // Something planned for tonight, so the "planned" stamp shows
  moves.push({ userId: DEMO_ID, date: day(0), activity: "yoga", amount: 20, unit: "min", time: "19:00", done: false });
  await db.moveEntry.createMany({ data: moves });

  console.log(`Demo ready: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .then(() => db.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await db.$disconnect();
    process.exit(1);
  });
