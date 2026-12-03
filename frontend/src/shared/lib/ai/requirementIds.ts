import type { JobRequirement } from "../../types";
import type { AnalysisResultPayload } from "./schema";

export function shortRequirementId(index: number) {
  return `R${index + 1}`;
}

export function withShortRequirementIds<T extends { id: string }>(requirements: T[]) {
  return requirements.map((item, index) => ({
    ...item,
    shortId: shortRequirementId(index),
  }));
}

export function remapAnalysisRequirementIds(
  payload: AnalysisResultPayload,
  requirements: Array<Pick<JobRequirement, "id" | "name"> & { shortId: string }>,
): AnalysisResultPayload {
  const byShort = new Map(requirements.map((item) => [item.shortId.toUpperCase(), item]));
  const byId = new Map(requirements.map((item) => [item.id, item]));
  const seen = new Set<string>();
  const remapped: AnalysisResultPayload["requirements"] = [];

  for (const evaluation of payload.requirements) {
    const token = evaluation.requirementId.trim();
    const match = byShort.get(token.toUpperCase()) ?? byId.get(token);
    if (!match || seen.has(match.id)) continue;
    seen.add(match.id);
    remapped.push({
      ...evaluation,
      requirementId: match.id,
      name: match.name,
    });
  }

  for (const requirement of requirements) {
    if (seen.has(requirement.id)) continue;
    remapped.push({
      requirementId: requirement.id,
      name: requirement.name,
      status: "NOT_EVALUABLE",
      evidence: null,
      evidenceSection: null,
      confidence: 0,
    });
  }

  return {
    ...payload,
    requirements: remapped,
  };
}
