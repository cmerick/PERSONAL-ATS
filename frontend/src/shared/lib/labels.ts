import type {
  AnalysisStatus,
  EmploymentType,
  HumanEvaluationStatus,
  JobStatus,
  RequirementCategory,
  RequirementKind,
  RequirementMatchStatus,
  ResumeProcessingStatus,
  Seniority,
  WorkModel,
} from "../types";

export const seniorityLabels: Record<Seniority, string> = {
  INTERNSHIP: "Estágio",
  JUNIOR: "Júnior",
  MID: "Pleno",
  SENIOR: "Sênior",
  SPECIALIST: "Especialista",
};

export const workModelLabels: Record<WorkModel, string> = {
  ONSITE: "Presencial",
  HYBRID: "Híbrido",
  REMOTE: "Remoto",
};

export const employmentTypeLabels: Record<EmploymentType, string> = {
  CLT: "CLT",
  PJ: "PJ",
  INTERNSHIP: "Estágio",
  FREELANCE: "Freelance",
  CONTRACT: "Contrato",
  TEMPORARY: "Temporário",
};

export const jobStatusLabels: Record<JobStatus, string> = {
  OPEN: "Aberta",
  PAUSED: "Pausada",
  CLOSED: "Encerrada",
};

export const requirementKindLabels: Record<RequirementKind, string> = {
  MANDATORY: "Obrigatório",
  DESIRABLE: "Desejável",
};

export const categoryLabels: Record<RequirementCategory, string> = {
  PROGRAMMING_LANGUAGE: "Linguagens de programação",
  FRAMEWORK: "Frameworks e bibliotecas",
  DATABASE: "Bancos de dados",
  ARCHITECTURE: "Arquitetura e engenharia",
  INFRASTRUCTURE_CLOUD: "Infraestrutura e Cloud",
  DEVOPS_TOOLS: "Ferramentas e DevOps",
  PROFESSIONAL_EXPERIENCE: "Experiência profissional",
  EDUCATION: "Formação acadêmica",
  LANGUAGE: "Idiomas",
  BEHAVIORAL: "Competências comportamentais",
};

export const matchStatusLabels: Record<RequirementMatchStatus, string> = {
  MATCH: "Atendido",
  PARTIAL_MATCH: "Parcial",
  NO_MATCH: "Não identificado",
  NOT_EVALUABLE: "Inconclusivo",
};

export const analysisStatusLabels: Record<AnalysisStatus, string> = {
  PENDING: "Pendente",
  RUNNING: "Em análise",
  COMPLETED: "Concluída",
  FAILED: "Falhou",
  CANCELLED: "Cancelada",
};

export const humanEvaluationLabels: Record<HumanEvaluationStatus, string> = {
  PENDING: "Pendente",
  IN_REVIEW: "Em análise",
  APPROVED: "Aprovado para próxima etapa",
  REJECTED: "Reprovado",
  TALENT_POOL: "Banco de talentos",
};

export const processingStatusLabels: Record<ResumeProcessingStatus, string> = {
  PENDING: "Pendente",
  EXTRACTED: "Texto extraído",
  NO_TEXT: "Texto insuficiente",
  NEEDS_OCR: "Necessita OCR",
  FAILED: "Falha na extração",
  DUPLICATE: "Duplicado",
};

export const bandLabels = {
  HIGH: "Alta aderência",
  GOOD: "Boa aderência",
  MODERATE: "Aderência moderada",
  LOW: "Baixa aderência",
} as const;

export const translatorReadinessLabels = {
  ready: "Tradutor pronto",
  pending: "Tradutor pendente",
  unavailable: "Tradutor indisponível",
} as const;

export const translatorReadinessHints = {
  ready: "Pacote local pt ↔ en aberto neste Chrome.",
  pending: "Precisa de um clique, uma vez, em Inteligência artificial para baixar o pacote.",
  unavailable: "Translator API indisponível neste navegador.",
} as const;
