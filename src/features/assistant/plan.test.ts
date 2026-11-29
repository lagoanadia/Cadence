import { describe, expect, it } from "vitest";
import { describeAction, findByName, normalize, planSchema } from "./plan";

describe("normalize / findByName", () => {
  const foods = [{ name: "Pechuga de pollo" }, { name: "Arroz" }];

  it("ignores case and accents", () => {
    expect(normalize("  Plátano ")).toBe("platano");
  });

  it("matches exact names first, then partial ones", () => {
    expect(findByName(foods, "arroz")?.name).toBe("Arroz");
    expect(findByName(foods, "pollo")?.name).toBe("Pechuga de pollo");
    expect(findByName(foods, "salmón")).toBeNull();
    expect(findByName(foods, null)).toBeNull();
  });
});

describe("describeAction", () => {
  it("describes each kind of action", () => {
    expect(
      describeAction({ kind: "log_food", food: "chicken salad", grams: null, kcal: 420, slot: "LUNCH", date: "2026-11-28", planned: false }),
    ).toBe("Comida: chicken salad · 420 kcal");
    // Simple mode: no kcal in the label
    expect(
      describeAction({ kind: "log_food", food: "chicken salad", grams: null, kcal: 420, slot: "LUNCH", date: "2026-11-28", planned: false }, false),
    ).toBe("Comida: chicken salad");
    expect(describeAction({ kind: "log_weight", kg: 117.4 })).toBe("Peso: 117.4 kg");
    expect(describeAction({ kind: "log_move", activity: "walk", amount: 40, unit: "min", date: "2026-11-28" })).toBe("Movimiento: walk · 40 min");
    expect(describeAction({ kind: "add_shopping", item: "eggs", quantity: "12" })).toBe("Compra: eggs · 12");
  });
});

describe("planSchema", () => {
  it("rejects actions the app doesn't know", () => {
    expect(planSchema.safeParse({ reply: "ok", actions: [{ kind: "delete_everything" }] }).success).toBe(false);
  });
});
