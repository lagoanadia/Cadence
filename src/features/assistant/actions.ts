"use server";

import Groq from "groq-sdk";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { listFoods } from "@/features/food/queries";
import { formatDay } from "@/lib/dates";
import { requireHouseholdId, userToday } from "@/lib/ownership";
import { getUserSettings, requireUserId } from "@/lib/session";
import { type ActionResult, executeAction } from "./execute";
import { actionSchema, type AssistantAction, describeAction } from "./plan";
import { AssistantUnavailableError, planFromText } from "./planner";

export type ProposedAction = { action: AssistantAction; label: string };

export type PlanResult =
  | { status: "ok"; reply: string; proposals: ProposedAction[] }
  | { status: "error"; message: string };

const MAX_INPUT = 2000;

/** The user's current hour (0-23) in their timezone, to guess breakfast/lunch/dinner. */
function localHour(timeZone: string): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(new Date()));
}

/** Step 1: understand the text and PROPOSE actions. Nothing is saved here. */
export async function planAssistantAction(text: string): Promise<PlanResult> {
  const userId = await requireUserId();
  const input = text.trim().slice(0, MAX_INPUT);
  if (!input) return { status: "error", message: "Primero cuéntame qué has hecho." };

  const [today, settings, householdId] = await Promise.all([userToday(userId), getUserSettings(userId), requireHouseholdId(userId)]);
  const foods = await listFoods(householdId);

  try {
    const plan = await planFromText(input, {
      today,
      weekday: formatDay(today, { weekday: "long" }),
      hour: localHour(settings.timezone),
      foods: foods.slice(0, 200),
    });
    return {
      status: "ok",
      reply: plan.reply,
      proposals: plan.actions.map((action) => ({ action, label: describeAction(action, settings.mealMode === "kcal") })),
    };
  } catch (error) {
    // Typed SDK errors, most specific first — never string-match messages
    if (error instanceof AssistantUnavailableError) {
      return { status: "error", message: "The assistant isn't set up yet (missing API key)." };
    }
    if (error instanceof Groq.RateLimitError) {
      return { status: "error", message: "Demasiadas peticiones ahora mismo. Prueba en un minuto." };
    }
    if (error instanceof Groq.APIError) {
      return { status: "error", message: "El asistente tiene problemas. Inténtalo de nuevo." };
    }
    throw error;
  }
}

/** Step 2: save only the actions the user confirmed. Re-validated: never trust the browser. */
export async function applyAssistantAction(actions: unknown): Promise<ActionResult[]> {
  const userId = await requireUserId();
  const parsed = z.array(actionSchema).max(20).safeParse(actions);
  if (!parsed.success) return [{ label: "Plan", ok: false, error: "Plan no válido" }];

  const [today, householdId] = await Promise.all([userToday(userId), requireHouseholdId(userId)]);
  const results: ActionResult[] = [];
  // One by one, so one failing action doesn't block the rest
  for (const action of parsed.data) {
    results.push(await executeAction(userId, householdId, action, today));
  }
  revalidatePath("/", "layout");
  return results;
}
