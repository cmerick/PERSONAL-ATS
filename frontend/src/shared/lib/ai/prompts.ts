import type { Job, JobRequirement } from "../../types";

const MAX_RESUME_CHARS = 14000;

const seniorityEn: Record<Job["seniority"], string> = {
  INTERNSHIP: "Intern",
  JUNIOR: "Junior",
  MID: "Mid-level",
  SENIOR: "Senior",
  SPECIALIST: "Specialist",
};

const kindEn: Record<JobRequirement["kind"], string> = {
  MANDATORY: "mandatory",
  DESIRABLE: "desirable",
};

const categoryEn: Record<JobRequirement["category"], string> = {
  PROGRAMMING_LANGUAGE: "Programming languages",
  FRAMEWORK: "Frameworks and libraries",
  DATABASE: "Databases",
  ARCHITECTURE: "Software architecture and engineering",
  INFRASTRUCTURE_CLOUD: "Infrastructure and cloud",
  DEVOPS_TOOLS: "Tools and DevOps",
  PROFESSIONAL_EXPERIENCE: "Professional experience",
  EDUCATION: "Education",
  LANGUAGE: "Spoken languages",
  BEHAVIORAL: "Behavioral competencies",
};

export function truncateResume(text: string) {
  if (text.length <= MAX_RESUME_CHARS) {
    return text;
  }
  return `${text.slice(0, MAX_RESUME_CHARS)}\n\n[Resume text truncated to fit the model context window.]`;
}

export const SYSTEM_PROMPT = `You are a senior technical recruiting analyst. Extract professional evidence from resumes and compare it with a job's requirements.

Hard rules:
- Reply only with the requested JSON.
- Do not invent experiences, companies, dates, technologies, or competencies.
- If the information is not in the resume, use null, an empty list, or status NOT_EVALUABLE.
- Absence of a technology in the resume is NOT proof that the candidate lacks it. Use NO_MATCH only when the requirement was searched and there is no evidence; prefer NOT_EVALUABLE if the document is too generic or incomplete.
- Do not evaluate age, gender, race, religion, marital status, photographs, disability, or any other protected personal attribute.
- Do not assign a final score. Extract facts, evidence, and the status of each requirement.
- Behavioral competencies may be marked identified=true only with concrete evidence (team leadership, mentoring, stakeholder communication, etc.). Without evidence, identified=false.
- Descriptive text fields must be in English. JSON keys and enums must follow the schema exactly.
- Use only the short requirementId values provided in the prompt (R1, R2, R3, ...). Never invent ids and never use UUIDs.`;

export function buildUserPrompt(input: {
  job: Pick<Job, "title" | "company" | "description" | "seniority">;
  requirements: Array<JobRequirement & { nameEn?: string; descriptionEn?: string; shortId?: string }>;
  resumeText: string;
}) {
  const requirements = input.requirements
    .map(
      (item, index) =>
        `- id: ${item.shortId ?? `R${index + 1}`}\n  name: ${item.nameEn ?? item.name}\n  type: ${kindEn[item.kind]}\n  category: ${categoryEn[item.category]}\n  description: ${item.descriptionEn ?? item.description}`,
    )
    .join("\n");

  return `Analyze the resume against the job.

JOB
Title: ${input.job.title}
Company: ${input.job.company ?? "not provided"}
Expected seniority: ${seniorityEn[input.job.seniority]}
Description:
${input.job.description}

REQUIREMENTS
${requirements}

RESUME
${truncateResume(input.resumeText)}

For each requirement, set requirementId to the short id (R1, R2, ...) and return status MATCH, PARTIAL_MATCH, NO_MATCH, or NOT_EVALUABLE, with evidence, resume section, and confidence between 0 and 1.`;
}
