import { describe, expect, it } from "vitest";
import { reconcileRequirementEvaluations } from "../src/modules/analyses/requirementReconciliation.js";

const jobRequirements = [
  { id: "uuid-react", name: "React" },
  { id: "uuid-node", name: "Node.js" },
];

describe("reconciliação de requisitos da IA", () => {
  it("descarta ids inventados e completa os que faltam como NOT_EVALUABLE", () => {
    const result = reconcileRequirementEvaluations(
      [
        {
          requirementId: "uuid-react",
          name: "React",
          status: "MATCH",
          evidence: "Uso em produção",
          evidenceSection: "Experience",
          confidence: 0.9,
        },
        {
          requirementId: "inventado",
          name: "TypeScript",
          status: "MATCH",
          evidence: "Citado no resumo",
          evidenceSection: "Summary",
          confidence: 0.5,
        },
      ],
      jobRequirements,
    );

    expect(result).toHaveLength(2);
    expect(result.map((item) => item.requirementId)).toEqual(["uuid-react", "uuid-node"]);
    expect(result[1]).toMatchObject({
      requirementId: "uuid-node",
      name: "Node.js",
      status: "NOT_EVALUABLE",
      confidence: 0,
    });
  });

  it("remove duplicatas do mesmo requisito", () => {
    const result = reconcileRequirementEvaluations(
      [
        {
          requirementId: "uuid-react",
          name: "React",
          status: "MATCH",
          evidence: "a",
          evidenceSection: "a",
          confidence: 0.9,
        },
        {
          requirementId: "uuid-react",
          name: "React",
          status: "NO_MATCH",
          evidence: "b",
          evidenceSection: "b",
          confidence: 0.1,
        },
      ],
      jobRequirements,
    );

    expect(result.filter((item) => item.requirementId === "uuid-react")).toHaveLength(1);
    expect(result.find((item) => item.requirementId === "uuid-react")?.status).toBe("MATCH");
  });
});
