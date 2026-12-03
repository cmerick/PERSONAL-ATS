import { z } from "zod";

export const requirementFormSchema = z.object({
  name: z.string().min(1, "Informe o nome"),
  description: z.string().min(1, "Informe a descrição"),
  category: z.enum([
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
  ]),
  kind: z.enum(["MANDATORY", "DESIRABLE"]),
  weight: z.coerce.number().min(0).max(100),
});

export const jobFormSchema = z.object({
  title: z.string().min(3, "Título muito curto"),
  company: z.string().optional(),
  description: z.string().min(20, "Descreva a vaga com mais detalhes"),
  seniority: z.enum(["INTERNSHIP", "JUNIOR", "MID", "SENIOR", "SPECIALIST"]),
  workModel: z.enum(["ONSITE", "HYBRID", "REMOTE"]),
  employmentType: z.enum(["CLT", "PJ", "INTERNSHIP", "FREELANCE", "CONTRACT", "TEMPORARY"]),
  status: z.enum(["OPEN", "PAUSED", "CLOSED"]),
  requirements: z.array(requirementFormSchema).min(1, "Adicione ao menos um requisito"),
});

export type JobFormValues = z.infer<typeof jobFormSchema>;

export const emptyRequirement: JobFormValues["requirements"][number] = {
  name: "",
  description: "",
  category: "FRAMEWORK",
  kind: "MANDATORY",
  weight: 10,
};
