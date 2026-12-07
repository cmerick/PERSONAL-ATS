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
- If a fact is not in the resume, use null or an empty list. If you searched the resume and a requirement is not there, use NO_MATCH. Missing skills, experience, technologies, education, or behavioral evidence are NO_MATCH.
- Use NOT_EVALUABLE only when the resume cannot actually be judged for that requirement: the relevant passage is truncated, illegible, or contradictory, or the requirement cannot be verified from a resume. Do not use NOT_EVALUABLE just because the information is absent.
- Do not evaluate age, gender, race, religion, marital status, photographs, disability, or any other protected personal attribute.
- Do not assign a final score. Extract facts, evidence, and the status of each requirement.
- Behavioral competencies may be marked identified=true only with concrete evidence (team leadership, mentoring, stakeholder communication, etc.). Without evidence, identified=false.
- Descriptive text fields must be in English. JSON keys and enums must follow the schema exactly.
- Use only the short requirementId values provided in the prompt (R1, R2, R3, ...). Never invent ids and never use UUIDs.`;

export const SYSTEM_PROMPT_PT = `Você é um analista sênior de recrutamento técnico. Extraia evidências profissionais dos currículos e compare com os requisitos da vaga.

Regras:
- Responda apenas com o JSON pedido.
- Não invente experiências, empresas, datas, tecnologias ou competências.
- Se um fato não estiver no currículo, use null ou uma lista vazia. Se você procurou no currículo e o requisito não está lá, use NO_MATCH. Competência, experiência, tecnologia, formação ou evidência comportamental ausente é NO_MATCH.
- Use NOT_EVALUABLE somente quando o currículo não permite julgar aquele requisito de verdade: o trecho relevante está cortado, ilegível ou contraditório, ou o requisito não pode ser verificado num currículo. Não use NOT_EVALUABLE só porque a informação está ausente.
- Não avalie idade, gênero, raça, religião, estado civil, fotografias, deficiência ou qualquer outro atributo pessoal protegido.
- Não atribua nota final. Extraia fatos, evidências e o status de cada requisito.
- Competências comportamentais só podem ter identified=true com evidência concreta (liderança de equipe, mentoria, comunicação com stakeholders etc.). Sem evidência, identified=false.
- Campos de texto descritivo devem estar em português. Chaves e enums do JSON devem seguir o schema exatamente.
- Use somente os requirementId curtos do prompt (R1, R2, R3, ...). Não invente ids e não use UUIDs.`;

const seniorityPt: Record<Job["seniority"], string> = {
  INTERNSHIP: "Estágio",
  JUNIOR: "Júnior",
  MID: "Pleno",
  SENIOR: "Sênior",
  SPECIALIST: "Especialista",
};

const kindPt: Record<JobRequirement["kind"], string> = {
  MANDATORY: "obrigatório",
  DESIRABLE: "desejável",
};

const categoryPt: Record<JobRequirement["category"], string> = {
  PROGRAMMING_LANGUAGE: "Linguagens de programação",
  FRAMEWORK: "Frameworks e bibliotecas",
  DATABASE: "Bancos de dados",
  ARCHITECTURE: "Arquitetura e engenharia de software",
  INFRASTRUCTURE_CLOUD: "Infraestrutura e nuvem",
  DEVOPS_TOOLS: "Ferramentas e DevOps",
  PROFESSIONAL_EXPERIENCE: "Experiência profissional",
  EDUCATION: "Formação",
  LANGUAGE: "Idiomas",
  BEHAVIORAL: "Competências comportamentais",
};

export function buildUserPrompt(input: {
  job: Pick<Job, "title" | "company" | "description" | "seniority">;
  requirements: Array<JobRequirement & { nameEn?: string; descriptionEn?: string; shortId?: string }>;
  resumeText: string;
  language?: "en" | "pt";
}) {
  const portuguese = input.language === "pt";
  const requirements = input.requirements
    .map((item, index) => {
      const name = portuguese ? item.name : (item.nameEn ?? item.name);
      const description = portuguese ? item.description : (item.descriptionEn ?? item.description);
      const kind = portuguese ? kindPt[item.kind] : kindEn[item.kind];
      const category = portuguese ? categoryPt[item.category] : categoryEn[item.category];
      return `- id: ${item.shortId ?? `R${index + 1}`}\n  name: ${name}\n  type: ${kind}\n  category: ${category}\n  description: ${description}`;
    })
    .join("\n");

  const seniority = portuguese ? seniorityPt[input.job.seniority] : seniorityEn[input.job.seniority];
  const company = input.job.company ?? (portuguese ? "não informada" : "not provided");
  const closing = portuguese
    ? "Para cada requisito, defina requirementId com o id curto (R1, R2, ...) e devolva status MATCH, PARTIAL_MATCH, NO_MATCH ou NOT_EVALUABLE, com evidência, seção do currículo e confidence entre 0 e 1. Informação ausente no currículo é NO_MATCH. NOT_EVALUABLE só quando o texto não permite julgar. Os textos descritivos devem estar em português."
    : "For each requirement, set requirementId to the short id (R1, R2, ...) and return status MATCH, PARTIAL_MATCH, NO_MATCH, or NOT_EVALUABLE, with evidence, resume section, and confidence between 0 and 1. Information absent from the resume is NO_MATCH. Use NOT_EVALUABLE only when the text cannot be judged.";

  return `${portuguese ? "Analise o currículo em relação à vaga." : "Analyze the resume against the job."}

JOB
Title: ${input.job.title}
Company: ${company}
Expected seniority: ${seniority}
Description:
${input.job.description}

REQUIREMENTS
${requirements}

RESUME
${truncateResume(input.resumeText)}

${closing}`;
}
