import { z } from "zod";
import { analysisResultSchema } from "../shared/aiContract.js";

export const analysisIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const jobIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const createAnalysesSchema = z.object({
  resumeIds: z.array(z.string().uuid()).optional(),
});

export const submitAnalysisResultSchema = z.object({
  payload: analysisResultSchema,
  modelName: z.string().min(1).max(80).default("gemini-nano"),
  modelVersion: z.string().min(1).max(80).optional().nullable(),
  durationMs: z.number().int().nonnegative().optional(),
});

export const updateEvaluationSchema = z.object({
  humanEvaluationStatus: z.enum(["PENDING", "IN_REVIEW", "APPROVED", "REJECTED", "TALENT_POOL"]),
});

export const rankingQuerySchema = z.object({
  seniority: z.enum(["INTERNSHIP", "JUNIOR", "MID", "SENIOR", "SPECIALIST"]).optional(),
  minScore: z.coerce.number().min(0).max(100).optional(),
  maxScore: z.coerce.number().min(0).max(100).optional(),
  mandatoryCoverage: z.enum(["all", "complete", "partial", "missing"]).optional(),
  search: z.string().trim().optional(),
  humanEvaluationStatus: z.enum(["PENDING", "IN_REVIEW", "APPROVED", "REJECTED", "TALENT_POOL"]).optional(),
});

export const comparisonQuerySchema = z.object({
  analysisIds: z.string().min(1),
});
