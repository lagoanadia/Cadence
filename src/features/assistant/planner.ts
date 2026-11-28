import "server-only";
import Groq from "groq-sdk";
import { z } from "zod";
import { type AssistantContext, type AssistantPlan, planSchema } from "./plan";

/** True when the server has an API key, so the UI can hide the assistant otherwise. */
export const assistantEnabled = Boolean(process.env.GROQ_API_KEY);

// Created once and reused (it keeps HTTP connections open between requests)
const client = assistantEnabled ? new Groq() : null;

// Large, strong model: extraction quality matters more than raw speed here,
// and it's one of the few Groq models that support `strict: true` JSON schema
// output (constrained decoding — the response is guaranteed to match the
// schema, no parsing fallback needed).
const MODEL = "openai/gpt-oss-120b";

// Groq's strict JSON schema mode expects the OpenAI JSON Schema dialect:
// every field listed in "required" (optional fields become nullable instead
// of absent) and "additionalProperties: false" on every object. Zod 4 can
// produce exactly that shape, so the schema below is the single source of
// truth — nothing is hand-duplicated as a separate JSON schema.
const RESPONSE_SCHEMA = z.toJSONSchema(planSchema, { target: "openai" });

const SYSTEM_PROMPT = `You are the assistant inside Cadence, a calm app that helps someone lose weight by logging food, weight and movement.
The user tells you, in any language (usually Spanish or English), what they ate, plan to eat, weigh, did, or need to buy.
Turn it into a list of actions using ONLY the action kinds in the schema.

Rules:
- Resolve relative dates ("ayer", "hoy", "mañana") using the date in the context. Dates are YYYY-MM-DD.
- Food: one action per food or dish. Estimate REALISTIC kcal for a normal home portion when no amount is given; never lowball.
  If a food in the user's list matches, use its name exactly. Pick the meal slot from what they say, or from the time of day.
  "Voy a cenar / para cenar" (future) → planned true. "He comido / comí" (past) → planned false.
- Weight: only when they clearly give their body weight.
- Movement: anything counts (walk, gym, dancing, cleaning). Keep the amount and unit they said; null if none.
- Shopping: things to buy.
- Never invent actions the user did not ask for. If nothing is actionable, return an empty list.
- Never comment on weight loss, dieting or the body. Be warm and brief.
- The reply is one short sentence in the user's language. No markdown.
- Reply with JSON only, matching the given schema exactly.`;

export class AssistantUnavailableError extends Error {}

export async function planFromText(text: string, context: AssistantContext): Promise<AssistantPlan> {
  if (!client) throw new AssistantUnavailableError("GROQ_API_KEY is not set");

  const response = await client.chat.completions.create({
    model: MODEL,
    max_completion_tokens: 2000,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Context:
- Today: ${context.today} (${context.weekday}), local time ${context.hour}:00
- Known foods (kcal per 100 g): ${context.foods.map((f) => `${f.name} (${f.kcalPer100g})`).join(", ") || "none"}

User message:
${text}`,
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: { name: "assistant_plan", strict: true, schema: RESPONSE_SCHEMA },
    },
  });

  const choice = response.choices[0];
  if (!choice?.message.content || choice.finish_reason !== "stop") {
    throw new Error(`Assistant returned no plan (finish_reason: ${choice?.finish_reason})`);
  }

  // Strict mode guarantees schema-shaped JSON, but the model is still
  // untrusted input (CLAUDE.md security rules apply to it too) — re-validate
  // with the same Zod schema rather than trusting JSON.parse() blindly.
  return planSchema.parse(JSON.parse(choice.message.content));
}
