import type { RequirementKind, RequirementMatchStatus, Seniority } from "@prisma/client";
import { CRITERIA_VERSION, normalizeWeights } from "./weightNormalization.js";

export const MATCH_FACTORS: Record<Exclude<RequirementMatchStatus, "NOT_EVALUABLE">, number> = {
  MATCH: 1,
  PARTIAL_MATCH: 0.5,
  NO_MATCH: 0,
};

const SENIORITY_ORDER: Seniority[] = ["INTERNSHIP", "JUNIOR", "MID", "SENIOR", "SPECIALIST"];

export interface ScoringRequirement {
  id: string;
  name: string;
  kind: RequirementKind;
  weight: number;
}

export interface ScoringEvaluation {
  requirementId: string;
  status: RequirementMatchStatus;
  confidence: number;
}

export interface ScoreBreakdownItem {
  requirementId: string;
  name: string;
  kind: RequirementKind;
  originalWeight: number;
  normalizedWeight: number;
  scoringWeight: number;
  status: RequirementMatchStatus;
  factor: number | null;
  points: number;
  includedInScore: boolean;
}

export interface ScoreBreakdown {
  criteriaVersion: string;
  baseScore: number;
  mandatoryMultiplier: number;
  seniorityAdjustment: number;
  finalScore: number;
  mandatory: {
    total: number;
    matched: number;
    partial: number;
    missing: number;
    inconclusive: number;
    coverage: number | null;
  };
  desirable: {
    total: number;
    matched: number;
    partial: number;
    missing: number;
    inconclusive: number;
  };
  seniority: {
    expected: Seniority;
    estimated: Seniority | null;
    delta: number | null;
    adjustment: number;
  };
  items: ScoreBreakdownItem[];
  justification: string[];
}

export interface ScoreResult {
  score: number;
  breakdown: ScoreBreakdown;
}

function seniorityIndex(value: Seniority): number {
  return SENIORITY_ORDER.indexOf(value);
}

function seniorityAdjustment(expected: Seniority, estimated: Seniority | null): number {
  if (!estimated) {
    return 0;
  }

  const delta = seniorityIndex(estimated) - seniorityIndex(expected);

  if (delta === 0) return 3;
  if (delta === 1) return 1;
  if (delta >= 2) return 0;
  if (delta === -1) return -2;
  return -5;
}

function countByKind(
  requirements: ScoringRequirement[],
  evaluations: Map<string, ScoringEvaluation>,
  kind: RequirementKind,
) {
  const subset = requirements.filter((item) => item.kind === kind);
  let matched = 0;
  let partial = 0;
  let missing = 0;
  let inconclusive = 0;

  for (const requirement of subset) {
    const evaluation = evaluations.get(requirement.id);
    if (!evaluation || evaluation.status === "NOT_EVALUABLE") {
      inconclusive += 1;
      continue;
    }
    if (evaluation.status === "MATCH") matched += 1;
    else if (evaluation.status === "PARTIAL_MATCH") partial += 1;
    else missing += 1;
  }

  return { total: subset.length, matched, partial, missing, inconclusive };
}

export function computeAdherenceScore(input: {
  requirements: ScoringRequirement[];
  evaluations: ScoringEvaluation[];
  expectedSeniority: Seniority;
  estimatedSeniority: Seniority | null;
}): ScoreResult {
  const evaluations = new Map(input.evaluations.map((item) => [item.requirementId, item]));
  const normalized = normalizeWeights(input.requirements);

  const evaluable = input.requirements.filter((requirement) => {
    const evaluation = evaluations.get(requirement.id);
    return evaluation && evaluation.status !== "NOT_EVALUABLE";
  });

  const scoringWeights = normalizeWeights(
    evaluable.map((requirement) => ({
      id: requirement.id,
      weight: normalized[requirement.id] ?? 0,
    })),
  );

  const items: ScoreBreakdownItem[] = input.requirements.map((requirement) => {
    const evaluation = evaluations.get(requirement.id);
    const status = evaluation?.status ?? "NOT_EVALUABLE";
    const included = status !== "NOT_EVALUABLE";
    const factor = included ? MATCH_FACTORS[status] : null;
    const scoringWeight = included ? (scoringWeights[requirement.id] ?? 0) : 0;
    const points = factor === null ? 0 : factor * scoringWeight;

    return {
      requirementId: requirement.id,
      name: requirement.name,
      kind: requirement.kind,
      originalWeight: requirement.weight,
      normalizedWeight: normalized[requirement.id] ?? 0,
      scoringWeight,
      status,
      factor,
      points,
      includedInScore: included,
    };
  });

  const baseScore = items.reduce((sum, item) => sum + item.points, 0);

  const mandatory = countByKind(input.requirements, evaluations, "MANDATORY");
  const desirable = countByKind(input.requirements, evaluations, "DESIRABLE");
  const evaluableMandatory = mandatory.total - mandatory.inconclusive;
  const mandatoryCoverage = evaluableMandatory > 0 ? mandatory.matched / evaluableMandatory : null;

  let mandatoryMultiplier = 1;
  if (evaluableMandatory > 0 && mandatory.missing > 0) {
    mandatoryMultiplier = Math.max(0.7, 1 - 0.08 * (mandatory.missing / evaluableMandatory));
  }

  const seniorityAdj = seniorityAdjustment(input.expectedSeniority, input.estimatedSeniority);
  const finalScore = clamp(round1(baseScore * mandatoryMultiplier + seniorityAdj), 0, 100);

  const justification: string[] = [];
  justification.push(
    `Pontuação-base ${round1(baseScore)} calculada com pesos normalizados para 100%, redistribuindo requisitos inconclusivos (NOT_EVALUABLE).`,
  );

  if (mandatory.inconclusive + desirable.inconclusive > 0) {
    justification.push(
      `${mandatory.inconclusive + desirable.inconclusive} requisito(s) inconclusivo(s) foram excluídos do denominador para não tratar ausência de evidência como incompatibilidade.`,
    );
  }

  if (mandatoryMultiplier < 1) {
    justification.push(
      `Multiplicador de ${mandatoryMultiplier.toFixed(2)} aplicado porque ${mandatory.missing} requisito(s) obrigatório(s) avaliável(is) não foi(ram) identificado(s).`,
    );
  }

  if (input.estimatedSeniority) {
    justification.push(
      `Ajuste de senioridade ${seniorityAdj >= 0 ? "+" : ""}${seniorityAdj} (esperado ${input.expectedSeniority}, estimado ${input.estimatedSeniority}).`,
    );
  } else {
    justification.push("Senioridade não estimada: nenhum ajuste aplicado.");
  }

  justification.push("Atributos pessoais protegidos não entram no cálculo.");

  return {
    score: finalScore,
    breakdown: {
      criteriaVersion: CRITERIA_VERSION,
      baseScore: round1(baseScore),
      mandatoryMultiplier,
      seniorityAdjustment: seniorityAdj,
      finalScore,
      mandatory: {
        ...mandatory,
        coverage: mandatoryCoverage === null ? null : round2(mandatoryCoverage),
      },
      desirable,
      seniority: {
        expected: input.expectedSeniority,
        estimated: input.estimatedSeniority,
        delta:
          input.estimatedSeniority === null
            ? null
            : seniorityIndex(input.estimatedSeniority) - seniorityIndex(input.expectedSeniority),
        adjustment: seniorityAdj,
      },
      items,
      justification,
    },
  };
}

export function classifyAdherenceBand(score: number): "HIGH" | "GOOD" | "MODERATE" | "LOW" {
  if (score >= 80) return "HIGH";
  if (score >= 60) return "GOOD";
  if (score >= 40) return "MODERATE";
  return "LOW";
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

function round2(value: number) {
  return Math.round(value * 100) / 100;
}
