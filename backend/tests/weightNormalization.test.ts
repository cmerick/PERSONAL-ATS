import { describe, expect, it } from "vitest";
import { normalizeWeights, sumWeights, weightsNeedNormalization } from "../src/modules/analyses/weightNormalization.js";

describe("normalizeWeights", () => {
  it("normaliza pesos para somar 100", () => {
    const result = normalizeWeights([
      { id: "a", weight: 2 },
      { id: "b", weight: 2 },
      { id: "c", weight: 6 },
    ]);

    expect(result.a).toBe(20);
    expect(result.b).toBe(20);
    expect(result.c).toBe(60);
    expect(sumWeights(Object.entries(result).map(([id, weight]) => ({ id, weight })))).toBe(100);
  });

  it("distribui igualmente quando todos os pesos são zero", () => {
    const result = normalizeWeights([
      { id: "a", weight: 0 },
      { id: "b", weight: 0 },
    ]);

    expect(result.a).toBe(50);
    expect(result.b).toBe(50);
  });

  it("ignora pesos negativos", () => {
    const result = normalizeWeights([
      { id: "a", weight: -10 },
      { id: "b", weight: 10 },
    ]);

    expect(result.a).toBe(0);
    expect(result.b).toBe(100);
  });

  it("detecta quando a soma não está normalizada", () => {
    expect(weightsNeedNormalization([{ id: "a", weight: 40 }, { id: "b", weight: 40 }])).toBe(true);
    expect(weightsNeedNormalization([{ id: "a", weight: 40 }, { id: "b", weight: 60 }])).toBe(false);
  });
});
