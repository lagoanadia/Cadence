"use server";

import Groq from "groq-sdk";
import { z } from "zod";
import { requireUserId } from "@/lib/session";

// When you type a food the app doesn't know yet, the AI estimates its calories
// so you don't have to look them up. It's untrusted input: we ask for a strict
// JSON shape and then validate the numbers again here.

const estimateSchema = z.object({
  kcalPer100g: z.number().describe("Realistic kcal per 100 g of this food as usually eaten (cooked if it is normally cooked)"),
  portionGrams: z.number().describe("A normal single portion in grams"),
});

export type Estimate = { status: "ok"; kcalPer100g: number; portionGrams: number } | { status: "error" };

export async function estimateFood(name: string): Promise<Estimate> {
  await requireUserId();
  const food = name.trim().slice(0, 80);
  if (food.length < 2 || !process.env.GROQ_API_KEY) return { status: "error" };
  try {
    const response = await new Groq().chat.completions.create({
      model: "openai/gpt-oss-120b",
      max_completion_tokens: 300,
      messages: [
        {
          role: "system",
          content:
            "You estimate nutrition for a food logging app. Give realistic, typical values (never lowball). The food name may be in Spanish or English. Reply with JSON only.",
        },
        { role: "user", content: food },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "food_estimate", strict: true, schema: z.toJSONSchema(estimateSchema, { target: "openai" }) },
      },
    });
    const parsed = estimateSchema.safeParse(JSON.parse(response.choices[0]?.message.content ?? "{}"));
    if (!parsed.success) return { status: "error" };
    const { kcalPer100g, portionGrams } = parsed.data;
    if (!(kcalPer100g >= 0 && kcalPer100g <= 900 && portionGrams >= 5 && portionGrams <= 2000)) return { status: "error" };
    return { status: "ok", kcalPer100g: Math.round(kcalPer100g), portionGrams: Math.round(portionGrams / 5) * 5 };
  } catch {
    return { status: "error" };
  }
}
