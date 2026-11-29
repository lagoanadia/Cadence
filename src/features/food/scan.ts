"use server";

import Groq from "groq-sdk";
import { z } from "zod";
import { requireUserId } from "@/lib/session";

// Two ways to get "kcal per 100 g" without typing:
// 1. A barcode → looked up in Open Food Facts (free, open database).
// 2. A photo of the nutrition label → read by a vision model (Groq).
// Both return the same shape, and both are untrusted: we validate everything.

export type ScanResult =
  | { status: "ok"; name: string; kcalPer100g: number }
  | { status: "error"; message: string };

const offSchema = z.object({
  status: z.number(),
  product: z
    .object({
      product_name: z.string().optional(),
      nutriments: z.object({ "energy-kcal_100g": z.coerce.number().optional() }).optional(),
    })
    .optional(),
});

export async function lookupBarcode(code: string): Promise<ScanResult> {
  await requireUserId();
  if (!/^\d{6,14}$/.test(code)) return { status: "error", message: "Eso no parece un código de barras." };
  try {
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,nutriments`,
      { headers: { "User-Agent": "Cadence/1.0 (personal app)" }, signal: AbortSignal.timeout(8000) },
    );
    const parsed = offSchema.safeParse(await response.json());
    const kcal = parsed.success ? parsed.data.product?.nutriments?.["energy-kcal_100g"] : undefined;
    if (!parsed.success || parsed.data.status !== 1 || kcal === undefined || !(kcal >= 0 && kcal <= 900)) {
      return { status: "error", message: "Producto no encontrado. Prueba con una foto de la etiqueta." };
    }
    return { status: "ok", name: parsed.data.product?.product_name?.slice(0, 80) || "Comida escaneada", kcalPer100g: Math.round(kcal) };
  } catch {
    return { status: "error", message: "No se pudo conectar con la base de datos. Inténtalo de nuevo." };
  }
}

const labelSchema = z.object({
  name: z.string().max(80),
  kcalPer100g: z.number().min(0).max(900).nullable(),
});

const VISION_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";
const MAX_IMAGE_BYTES = 3_500_000; // Groq accepts base64 images up to 4 MB

export async function readLabel(formData: FormData): Promise<ScanResult> {
  await requireUserId();
  if (!process.env.GROQ_API_KEY) return { status: "error", message: "Label reading isn't set up (missing API key)." };
  const photo = formData.get("photo");
  if (!(photo instanceof File) || !photo.type.startsWith("image/")) return { status: "error", message: "Añade una foto de la etiqueta." };
  if (photo.size > MAX_IMAGE_BYTES) return { status: "error", message: "La foto es demasiado grande." };

  const base64 = Buffer.from(await photo.arrayBuffer()).toString("base64");
  try {
    const response = await new Groq().chat.completions.create({
      model: VISION_MODEL,
      max_completion_tokens: 200,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: 'This is a food nutrition label. Reply with JSON only: {"name": short product name or "" if unknown, "kcalPer100g": energy in kcal per 100 g or 100 ml as a number, or null if you cannot read it}. If only kJ is shown, divide by 4.184.',
            },
            { type: "image_url", image_url: { url: `data:${photo.type};base64,${base64}` } },
          ],
        },
      ],
    });
    const parsed = labelSchema.safeParse(JSON.parse(response.choices[0]?.message.content ?? "{}"));
    if (!parsed.success || parsed.data.kcalPer100g === null) {
      return { status: "error", message: "No he podido leer las kcal. Prueba con una foto más nítida." };
    }
    return { status: "ok", name: parsed.data.name || "Comida de la etiqueta", kcalPer100g: Math.round(parsed.data.kcalPer100g) };
  } catch {
    return { status: "error", message: "No se pudo leer la etiqueta. Inténtalo de nuevo." };
  }
}
