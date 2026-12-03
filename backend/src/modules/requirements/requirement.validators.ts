import { z } from "zod";
import { requirementCategoryEnum, requirementInputSchema, requirementKindEnum } from "../jobs/job.validators.js";

export const createRequirementSchema = requirementInputSchema;
export const updateRequirementSchema = requirementInputSchema.partial();

export const requirementIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const jobIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const updateWeightsSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        weight: z.number().min(0).max(100),
      }),
    )
    .min(1),
});

export const requirementFiltersSchema = z.object({
  kind: requirementKindEnum.optional(),
  category: requirementCategoryEnum.optional(),
});

export const importModeSchema = z.object({
  mode: z.enum(["append", "replace"]).default("append"),
});
