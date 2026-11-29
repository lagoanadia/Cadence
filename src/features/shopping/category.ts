// The shopping list is grouped by aisle (fresh, pantry, dairy) so it's quick to
// use in the shop. The category is guessed from the item's name with a small
// keyword list (English + Spanish); anything unknown goes to "other".

export const CATEGORIES = ["fresh", "pantry", "dairy", "other"] as const;
export type Category = (typeof CATEGORIES)[number];

const KEYWORDS: Record<Exclude<Category, "other">, string[]> = {
  fresh: [
    "tomato", "cucumber", "lemon", "lime", "apple", "banana", "berr", "lettuce", "spinach", "onion", "garlic",
    "pepper", "carrot", "potato", "avocado", "orange", "pear", "grape", "herb", "parsley", "basil", "chicken",
    "salmon", "fish", "beef", "turkey", "meat", "egg", "tomate", "pepino", "limon", "manzana", "platano",
    "lechuga", "espinaca", "cebolla", "ajo", "zanahoria", "patata", "aguacate", "naranja", "pera", "pollo",
    "salmon", "pescado", "carne", "pavo", "huevo", "fruta", "verdura",
  ],
  pantry: [
    "rice", "quinoa", "oat", "pasta", "bread", "flour", "chickpea", "lentil", "bean", "oil", "vinegar", "salt",
    "sugar", "spice", "tuna", "can", "nut", "almond", "honey", "coffee", "tea", "cereal", "arroz", "avena",
    "pan", "harina", "garbanzo", "lenteja", "alubia", "aceite", "vinagre", "sal", "azucar", "atun", "nuez",
    "almendra", "miel", "cafe",
  ],
  dairy: [
    "milk", "yogurt", "yoghurt", "cheese", "feta", "butter", "cream", "kefir", "skyr", "leche", "yogur",
    "queso", "mantequilla", "nata",
  ],
};

/** Lower case and no accents, so "Limón" matches "limon". */
function plain(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function guessCategory(name: string): Category {
  const words = plain(name);
  // Dairy first: "oat milk" is milk, not oats
  for (const category of ["dairy", "fresh", "pantry"] as const) {
    if (KEYWORDS[category].some((keyword) => words.includes(keyword))) return category;
  }
  return "other";
}

export type Ingredient = { name: string; quantity: string | null };

/**
 * One ingredient per line: "quinoa 80 g", "chickpeas 1 can", "lemon".
 * The quantity is whatever starts with a number at the end of the line.
 */
export function parseIngredients(text: string): Ingredient[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 30)
    .map((line) => {
      const match = line.match(/^(.*?)\s+(\d[\d.,/]*\s*[\p{L}]*)$/u);
      const name = (match ? match[1] : line).slice(0, 60);
      return { name, quantity: match ? match[2].slice(0, 20) : null };
    });
}

/** Turns the stored JSON back into ingredients, dropping anything malformed (it came from a form or the AI). */
export function readIngredients(value: unknown): Ingredient[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (typeof item !== "object" || item === null) return [];
    const { name, quantity } = item as Record<string, unknown>;
    if (typeof name !== "string" || !name.trim()) return [];
    return [{ name: name.slice(0, 60), quantity: typeof quantity === "string" ? quantity.slice(0, 20) : null }];
  });
}
