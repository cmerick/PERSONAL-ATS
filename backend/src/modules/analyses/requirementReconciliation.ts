import type { RequirementEvaluationPayload } from "../shared/aiContract.js";

export function reconcileRequirementEvaluations(
  evaluations: RequirementEvaluationPayload[],
  jobRequirements: Array<{ id: string; name: string }>,
): RequirementEvaluationPayload[] {
  const validIds = new Set(jobRequirements.map((item) => item.id));
  const seen = new Set<string>();
  const kept: RequirementEvaluationPayload[] = [];

  for (const evaluation of evaluations) {
    if (!validIds.has(evaluation.requirementId) || seen.has(evaluation.requirementId)) {
      continue;
    }
    seen.add(evaluation.requirementId);
    kept.push(evaluation);
  }

  const missing = jobRequirements
    .filter((item) => !seen.has(item.id))
    .map((requirement) => ({
      requirementId: requirement.id,
      name: requirement.name,
      status: "NOT_EVALUABLE" as const,
      evidence: null,
      evidenceSection: null,
      confidence: 0,
    }));

  return [...kept, ...missing];
}
