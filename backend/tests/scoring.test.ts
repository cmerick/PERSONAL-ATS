import { describe, expect, it } from "vitest";
import { classifyAdherenceBand, computeAdherenceScore } from "../src/modules/analyses/scoring.js";

const requirements = [
  { id: "react", name: "React", kind: "MANDATORY" as const, weight: 40 },
  { id: "node", name: "Node.js", kind: "MANDATORY" as const, weight: 30 },
  { id: "aws", name: "AWS", kind: "DESIRABLE" as const, weight: 20 },
  { id: "lead", name: "Liderança", kind: "DESIRABLE" as const, weight: 10 },
];

describe("computeAdherenceScore", () => {
  it("atribui 100% do peso para MATCH e 50% para PARTIAL_MATCH", () => {
    const result = computeAdherenceScore({
      requirements,
      evaluations: [
        { requirementId: "react", status: "MATCH", confidence: 0.9 },
        { requirementId: "node", status: "PARTIAL_MATCH", confidence: 0.7 },
        { requirementId: "aws", status: "NO_MATCH", confidence: 0.8 },
        { requirementId: "lead", status: "MATCH", confidence: 0.6 },
      ],
      expectedSeniority: "SENIOR",
      estimatedSeniority: "SENIOR",
    });

    expect(result.breakdown.baseScore).toBe(65);
    expect(result.breakdown.mandatoryMultiplier).toBe(1);
    expect(result.score).toBe(68);
  });

  it("conta NOT_EVALUABLE com 25% do peso", () => {
    const withGap = computeAdherenceScore({
      requirements,
      evaluations: [
        { requirementId: "react", status: "MATCH", confidence: 1 },
        { requirementId: "node", status: "MATCH", confidence: 1 },
        { requirementId: "aws", status: "NOT_EVALUABLE", confidence: 0 },
        { requirementId: "lead", status: "NOT_EVALUABLE", confidence: 0 },
      ],
      expectedSeniority: "SENIOR",
      estimatedSeniority: null,
    });

    const asNoMatch = computeAdherenceScore({
      requirements,
      evaluations: [
        { requirementId: "react", status: "MATCH", confidence: 1 },
        { requirementId: "node", status: "MATCH", confidence: 1 },
        { requirementId: "aws", status: "NO_MATCH", confidence: 1 },
        { requirementId: "lead", status: "NO_MATCH", confidence: 1 },
      ],
      expectedSeniority: "SENIOR",
      estimatedSeniority: null,
    });

    expect(withGap.breakdown.baseScore).toBe(77.5);
    expect(asNoMatch.breakdown.baseScore).toBe(70);
    expect(withGap.score).toBeGreaterThan(asNoMatch.score);
    expect(withGap.breakdown.items.find((item) => item.requirementId === "aws")?.factor).toBe(0.25);
    expect(withGap.breakdown.items.every((item) => item.includedInScore)).toBe(true);
  });

  it("aplica multiplicador quando requisitos obrigatórios não são identificados", () => {
    const result = computeAdherenceScore({
      requirements,
      evaluations: [
        { requirementId: "react", status: "NO_MATCH", confidence: 0.8 },
        { requirementId: "node", status: "NO_MATCH", confidence: 0.8 },
        { requirementId: "aws", status: "MATCH", confidence: 0.9 },
        { requirementId: "lead", status: "MATCH", confidence: 0.7 },
      ],
      expectedSeniority: "SENIOR",
      estimatedSeniority: "JUNIOR",
    });

    expect(result.breakdown.mandatoryMultiplier).toBe(0.92);
    expect(result.breakdown.mandatory.missing).toBe(2);
    expect(result.score).toBeLessThan(30);
  });

  it("classifica faixas de aderência", () => {
    expect(classifyAdherenceBand(80)).toBe("HIGH");
    expect(classifyAdherenceBand(60)).toBe("GOOD");
    expect(classifyAdherenceBand(40)).toBe("MODERATE");
    expect(classifyAdherenceBand(39)).toBe("LOW");
  });
});
