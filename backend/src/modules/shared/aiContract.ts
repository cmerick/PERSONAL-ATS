import { z } from "zod";

export const senioritySchema = z.enum(["INTERNSHIP", "JUNIOR", "MID", "SENIOR", "SPECIALIST"]);
export const requirementMatchStatusSchema = z.enum(["MATCH", "PARTIAL_MATCH", "NO_MATCH", "NOT_EVALUABLE"]);
export const educationTypeSchema = z.enum([
  "UNDERGRADUATE",
  "GRADUATE",
  "SPECIALIZATION",
  "CERTIFICATION",
  "COURSE",
]);
export const overallCompatibilitySchema = z.enum(["HIGH", "GOOD", "MODERATE", "LOW"]);

export const professionalExperienceSchema = z.object({
  company: z.string(),
  title: z.string(),
  period: z.string().nullable(),
  durationMonths: z.number().nullable(),
  responsibilities: z.array(z.string()),
  technologies: z.array(z.string()),
  relevantToJob: z.boolean(),
});

export const educationItemSchema = z.object({
  type: educationTypeSchema,
  institution: z.string().nullable(),
  title: z.string(),
  year: z.string().nullable(),
});

export const behavioralItemSchema = z.object({
  competency: z.string(),
  identified: z.boolean(),
  evidence: z.string().nullable(),
});

export const requirementEvaluationSchema = z.object({
  requirementId: z.string(),
  name: z.string(),
  status: requirementMatchStatusSchema,
  evidence: z.string().nullable(),
  evidenceSection: z.string().nullable(),
  confidence: z.number().min(0).max(1),
});

export const technologiesSchema = z.object({
  languages: z.array(z.string()),
  frameworks: z.array(z.string()),
  databases: z.array(z.string()),
  tools: z.array(z.string()),
  cloud: z.array(z.string()),
  architectures: z.array(z.string()),
  methodologies: z.array(z.string()),
});

export const analysisResultSchema = z.object({
  candidate: z.object({
    name: z.string().nullable(),
    email: z.string().nullable(),
    phone: z.string().nullable(),
    city: z.string().nullable(),
    state: z.string().nullable(),
    professionalTitle: z.string().nullable(),
  }),
  experience: z.object({
    estimatedYears: z.number().nullable(),
    seniority: senioritySchema.nullable(),
    companies: z.array(professionalExperienceSchema),
  }),
  education: z.array(educationItemSchema),
  technologies: technologiesSchema,
  behavioral: z.array(behavioralItemSchema),
  requirements: z.array(requirementEvaluationSchema),
  strengths: z.array(z.string()),
  attentionPoints: z.array(z.string()),
  relevantExperiences: z.array(z.string()),
  summary: z.string(),
  overallCompatibility: overallCompatibilitySchema,
  humanReviewRecommended: z.boolean(),
  humanReviewReason: z.string().nullable(),
});

export type AnalysisResultPayload = z.infer<typeof analysisResultSchema>;
export type RequirementEvaluationPayload = z.infer<typeof requirementEvaluationSchema>;
