import { describe, expect, it } from "vitest";
import { sortRanking, withPositions } from "../src/modules/analyses/ranking.js";

describe("ranking", () => {
  it("ordena por pontuação, requisitos obrigatórios e experiência", () => {
    const ranked = sortRanking([
      { analysisId: "a", score: 80, mandatoryMatched: 1, estimatedYears: 8 },
      { analysisId: "b", score: 90, mandatoryMatched: 2, estimatedYears: 4 },
      { analysisId: "c", score: 80, mandatoryMatched: 3, estimatedYears: 2 },
      { analysisId: "d", score: 80, mandatoryMatched: 3, estimatedYears: 6 },
    ]);

    expect(ranked.map((item) => item.analysisId)).toEqual(["b", "d", "c", "a"]);
  });

  it("atribui posições após a ordenação", () => {
    const ranked = withPositions([
      { analysisId: "a", score: 10, mandatoryMatched: 0, estimatedYears: 1 },
      { analysisId: "b", score: 70, mandatoryMatched: 1, estimatedYears: 3 },
    ]);

    expect(ranked[0]?.position).toBe(1);
    expect(ranked[0]?.analysisId).toBe("b");
    expect(ranked[1]?.position).toBe(2);
  });
});
