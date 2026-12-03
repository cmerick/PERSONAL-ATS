import { describe, expect, it } from "vitest";
import { remapAnalysisRequirementIds, withShortRequirementIds } from "./requirementIds";
import { analysisResponseJsonSchema } from "./schema";
import type { AnalysisResultPayload } from "./schema";

const requirements = withShortRequirementIds([
  { id: "uuid-react", name: "React" },
  { id: "uuid-node", name: "Node.js" },
]);

function payload(requirementIds: string[]): AnalysisResultPayload {
  return {
    candidate: {
      name: "Ana",
      email: null,
      phone: null,
      city: null,
      state: null,
      professionalTitle: null,
    },
    experience: { estimatedYears: 4, seniority: "MID", companies: [] },
    education: [],
    technologies: {
      languages: [],
      frameworks: [],
      databases: [],
      tools: [],
      cloud: [],
      architectures: [],
      methodologies: [],
    },
    behavioral: [],
    requirements: requirementIds.map((requirementId) => ({
      requirementId,
      name: "x",
      status: "MATCH",
      evidence: "evidence",
      evidenceSection: "Experience",
      confidence: 0.8,
    })),
    strengths: [],
    attentionPoints: [],
    relevantExperiences: [],
    summary: "ok",
    overallCompatibility: "GOOD",
    humanReviewRecommended: false,
    humanReviewReason: null,
  };
}

describe("ids curtos de requisito", () => {
  it("gera R1, R2 na ordem da vaga", () => {
    expect(requirements.map((item) => item.shortId)).toEqual(["R1", "R2"]);
  });

  it("converte R1/R2 de volta para os UUIDs e descarta ids inventados", () => {
    const remapped = remapAnalysisRequirementIds(payload(["R1", "inventado", "R2"]), requirements);
    expect(remapped.requirements.map((item) => item.requirementId)).toEqual(["uuid-react", "uuid-node"]);
    expect(remapped.requirements[0]?.name).toBe("React");
  });

  it("completa requisito ausente como NOT_EVALUABLE", () => {
    const remapped = remapAnalysisRequirementIds(payload(["R1"]), requirements);
    expect(remapped.requirements).toHaveLength(2);
    expect(remapped.requirements[1]).toMatchObject({
      requirementId: "uuid-node",
      status: "NOT_EVALUABLE",
      confidence: 0,
    });
  });

  it("restringe o JSON Schema da Prompt API aos ids curtos", () => {
    const schema = analysisResponseJsonSchema(["R1", "R2"]) as {
      properties: { requirements: { items: { properties: { requirementId: { enum?: string[] } } } } };
    };
    expect(schema.properties.requirements.items.properties.requirementId.enum).toEqual(["R1", "R2"]);
  });
});
