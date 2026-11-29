import { describe, expect, it } from "vitest";
import { guessCategory, parseIngredients, readIngredients } from "./category";

describe("guessCategory", () => {
  it("groups by aisle in English and Spanish", () => {
    expect(guessCategory("Cherry tomatoes")).toBe("fresh");
    expect(guessCategory("Limón")).toBe("fresh");
    expect(guessCategory("quinoa")).toBe("pantry");
    expect(guessCategory("Garbanzos")).toBe("pantry");
    expect(guessCategory("feta")).toBe("dairy");
    expect(guessCategory("oat milk")).toBe("dairy");
    expect(guessCategory("dish soap")).toBe("other");
  });
});

describe("parseIngredients", () => {
  it("splits name and quantity per line", () => {
    expect(parseIngredients("quinoa 80 g\nchickpeas 1 can\n\nlemon")).toEqual([
      { name: "quinoa", quantity: "80 g" },
      { name: "chickpeas", quantity: "1 can" },
      { name: "lemon", quantity: null },
    ]);
  });
});

describe("readIngredients", () => {
  it("keeps only well-formed items", () => {
    expect(readIngredients([{ name: "feta", quantity: "50 g" }, { name: "" }, 3, { quantity: "1" }])).toEqual([
      { name: "feta", quantity: "50 g" },
    ]);
    expect(readIngredients(null)).toEqual([]);
  });
});
