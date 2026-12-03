import { z } from "zod";

export const seniorityEnum = z.enum(["INTERNSHIP", "JUNIOR", "MID", "SENIOR", "SPECIALIST"]);
export const workModelEnum = z.enum(["ONSITE", "HYBRID", "REMOTE"]);
export const employmentTypeEnum = z.enum(["CLT", "PJ", "INTERNSHIP", "FREELANCE", "CONTRACT", "TEMPORARY"]);
export const jobStatusEnum = z.enum(["OPEN", "PAUSED", "CLOSED"]);
export const requirementKindEnum = z.enum(["MANDATORY", "DESIRABLE"]);
export const requirementCategoryEnum = z.enum([
  "PROGRAMMING_LANGUAGE",
  "FRAMEWORK",
  "DATABASE",
  "ARCHITECTURE",
  "INFRASTRUCTURE_CLOUD",
  "DEVOPS_TOOLS",
  "PROFESSIONAL_EXPERIENCE",
  "EDUCATION",
  "LANGUAGE",
  "BEHAVIORAL",
]);

export const requirementInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(2000),
  category: requirementCategoryEnum,
  kind: requirementKindEnum,
  weight: z.number().min(0).max(100),
});

export const createJobSchema = z.object({
  title: z.string().trim().min(3).max(160),
  company: z.string().trim().max(160).optional().nullable(),
  description: z.string().trim().min(20).max(20000),
  seniority: seniorityEnum,
  workModel: workModelEnum,
  employmentType: employmentTypeEnum,
  status: jobStatusEnum.optional(),
  requirements: z.array(requirementInputSchema).min(1, "Informe ao menos um requisito"),
});

export const updateJobSchema = createJobSchema.partial().extend({
  requirements: z.array(requirementInputSchema).optional(),
});

export const idParamSchema = z.object({
  id: z.string().uuid(),
});

export const jobListQuerySchema = z.object({
  status: jobStatusEnum.optional(),
  search: z.string().trim().optional(),
});
