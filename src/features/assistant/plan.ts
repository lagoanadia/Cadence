import { z } from "zod";
import { MEAL_SLOTS, SLOT_LABELS } from "@/features/food/kcal";

// The assistant turns what you say ("I walked 40 minutes and had a chicken
// salad for lunch") into a PLAN: a list of small, typed actions.
// Nothing is saved until the user reviews the plan and confirms it.
//
// This schema is sent to the model as a "structured output": the API
// guarantees the answer is JSON matching it. Every field is required; "no
// value" is null (structured outputs work best without optional fields).

const dayKey = z.string().describe("Date as YYYY-MM-DD");

export const actionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("log_food"),
    food: z.string().describe("Simple food name in the user's language, e.g. 'chicken salad'. Use a known food name exactly if it matches."),
    grams: z.number().int().nullable().describe("Portion in grams if said or obvious, else null"),
    kcal: z.number().int().describe("Realistic estimated kcal for the whole portion (a normal home portion if not said)"),
    slot: z.enum(MEAL_SLOTS),
    date: dayKey,
    planned: z.boolean().describe("true if they're PLANNING to eat it later, false if they already ate it"),
  }),
  z.object({
    kind: z.literal("add_shopping"),
    item: z.string(),
    quantity: z.string().nullable().describe("e.g. '500 g', '2', or null"),
  }),
  z.object({
    kind: z.literal("log_weight"),
    kg: z.number().describe("Body weight in kg, e.g. 117.4"),
  }),
  z.object({
    kind: z.literal("log_move"),
    activity: z.string().describe("Short activity name, e.g. 'walk', 'weights', 'dance'"),
    amount: z.number().int().nullable().describe("How much, if said, else null"),
    unit: z.string().nullable().describe("min, steps, km, sets, reps… or null"),
    date: dayKey,
  }),
]);

export type AssistantAction = z.infer<typeof actionSchema>;

export const planSchema = z.object({
  reply: z.string().describe("One short, warm sentence to the user, in the user's language"),
  actions: z.array(actionSchema),
});

export type AssistantPlan = z.infer<typeof planSchema>;

/** What the model needs to know about this user to map words to real things. */
export type AssistantContext = {
  today: string; // YYYY-MM-DD
  weekday: string;
  hour: number; // user's local hour, to guess the meal
  foods: { name: string; kcalPer100g: number }[];
};

/** Case- and accent-insensitive comparison: "Pollo" matches "pollo". */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();
}

/** Finds the item whose name matches; also accepts partial matches. */
export function findByName<T extends { name: string }>(items: T[], name: string | null): T | null {
  if (!name) return null;
  const wanted = normalize(name);
  return (
    items.find((item) => normalize(item.name) === wanted) ??
    items.find((item) => normalize(item.name).includes(wanted) || wanted.includes(normalize(item.name))) ??
    null
  );
}

/** Short human description of an action, shown in the review list. In simple mode kcal are left out. */
export function describeAction(action: AssistantAction, showKcal = true): string {
  switch (action.kind) {
    case "log_food":
      return `${action.planned ? "Plan" : SLOT_LABELS[action.slot]}: ${action.food}${action.grams ? ` (${action.grams} g)` : ""}${showKcal ? ` · ${action.kcal} kcal` : ""}`;
    case "add_shopping":
      return `Compra: ${action.item}${action.quantity ? ` · ${action.quantity}` : ""}`;
    case "log_weight":
      return `Peso: ${action.kg.toFixed(1)} kg`;
    case "log_move":
      return `Movimiento: ${action.activity}${action.amount ? ` · ${action.amount}${action.unit ? ` ${action.unit}` : ""}` : ""}`;
  }
}
