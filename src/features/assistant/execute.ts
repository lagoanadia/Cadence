import "server-only";
import { kcalForPortion } from "@/features/food/kcal";
import { guessCategory } from "@/features/shopping/category";
import { db } from "@/lib/db";
import { dayKeyToDate, isDayKey } from "@/lib/dates";
import { type AssistantAction, describeAction, findByName } from "./plan";

export type ActionResult = { label: string; ok: boolean; error?: string };

/**
 * Saves ONE confirmed action for this user. Everything coming from the model is
 * treated as untrusted input: dates and numbers are re-checked here, and names
 * are only matched against rows that belong to this user's household.
 */
export async function executeAction(
  userId: string,
  householdId: string,
  action: AssistantAction,
  today: string,
): Promise<ActionResult> {
  const label = describeAction(action);
  const fail = (error: string): ActionResult => ({ label, ok: false, error });
  const validDay = (day: string) => (isDayKey(day) ? day : today);

  switch (action.kind) {
    case "log_food": {
      const name = action.food.trim().slice(0, 80);
      if (!name) return fail("Falta el nombre");
      const grams = action.grams && action.grams > 0 && action.grams <= 5000 ? action.grams : null;
      // A known food wins over the model's estimate: same food, same numbers
      const foods = await db.food.findMany({ where: { householdId }, select: { id: true, name: true, kcalPer100g: true } });
      const known = findByName(foods, name);
      const kcal = known && grams ? kcalForPortion(known.kcalPer100g, grams) : Math.round(action.kcal);
      if (!(kcal >= 0 && kcal <= 5000)) return fail("Kcal poco realistas");
      await db.mealEntry.create({
        data: {
          householdId,
          userId,
          createdById: userId,
          date: dayKeyToDate(validDay(action.date)),
          slot: action.slot,
          foodId: known?.id ?? null,
          name: known?.name ?? name,
          grams,
          kcal,
          eaten: !action.planned,
        },
      });
      break;
    }
    case "add_shopping": {
      const item = action.item.trim().slice(0, 60);
      if (!item) return fail("Producto vacío");
      await db.shoppingItem.create({
        data: { householdId, name: item, quantity: action.quantity?.trim().slice(0, 20) || null, category: guessCategory(item) },
      });
      break;
    }
    case "log_weight": {
      const kgTenths = Math.round(action.kg * 10);
      if (!(kgTenths >= 200 && kgTenths <= 4000)) return fail("Peso no válido");
      const date = dayKeyToDate(today);
      await db.weightEntry.upsert({
        where: { userId_date: { userId, date } },
        create: { userId, date, kgTenths },
        update: { kgTenths },
      });
      break;
    }
    case "log_move": {
      const activity = action.activity.trim().toLowerCase().slice(0, 40);
      if (!activity) return fail("Falta la actividad");
      const amount = action.amount && action.amount > 0 && action.amount <= 100_000 ? Math.round(action.amount) : null;
      await db.moveEntry.create({
        data: {
          userId,
          date: dayKeyToDate(validDay(action.date)),
          activity,
          amount,
          unit: amount ? (action.unit?.trim().toLowerCase().slice(0, 12) ?? null) : null,
        },
      });
      break;
    }
  }
  return { label, ok: true };
}
