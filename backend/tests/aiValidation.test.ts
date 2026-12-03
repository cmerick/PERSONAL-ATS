import { describe, expect, it } from "vitest";
import { analysisResultSchema } from "../src/modules/shared/aiContract.js";

const validPayload = {
  candidate: {
    name: "João da Silva",
    email: "joao@email.com",
    phone: "11988887777",
    city: "São Paulo",
    state: "SP",
    professionalTitle: "Desenvolvedor Fullstack",
  },
  experience: {
    estimatedYears: 6,
    seniority: "SENIOR",
    companies: [
      {
        company: "Empresa X",
        title: "Desenvolvedor",
        period: "2019-2024",
        durationMonths: 60,
        responsibilities: ["Desenvolvimento de APIs"],
        technologies: ["Node.js", "React"],
        relevantToJob: true,
      },
    ],
  },
  education: [
    {
      type: "UNDERGRADUATE",
      institution: "USP",
      title: "Ciência da Computação",
      year: "2018",
    },
  ],
  technologies: {
    languages: ["TypeScript"],
    frameworks: ["React"],
    databases: ["PostgreSQL"],
    tools: ["Git"],
    cloud: ["AWS"],
    architectures: ["REST"],
    methodologies: ["Scrum"],
  },
  behavioral: [
    {
      competency: "Liderança",
      identified: false,
      evidence: null,
    },
  ],
  requirements: [
    {
      requirementId: "req-1",
      name: "React",
      status: "MATCH",
      evidence: "Uso profissional em projetos corporativos",
      evidenceSection: "Experiência",
      confidence: 0.95,
    },
  ],
  strengths: ["Experiência fullstack"],
  attentionPoints: ["Poucas evidências de AWS"],
  relevantExperiences: ["Projetos corporativos com React"],
  summary: "Profissional com experiência relevante.",
  overallCompatibility: "GOOD",
  humanReviewRecommended: true,
  humanReviewReason: "Validar experiência em cloud",
};

describe("validação da resposta da IA", () => {
  it("aceita um contrato completo e válido", () => {
    const parsed = analysisResultSchema.parse(validPayload);
    expect(parsed.candidate.name).toBe("João da Silva");
    expect(parsed.requirements[0]?.status).toBe("MATCH");
  });

  it("rejeita status de requisito inválido", () => {
    const result = analysisResultSchema.safeParse({
      ...validPayload,
      requirements: [{ ...validPayload.requirements[0], status: "YES" }],
    });

    expect(result.success).toBe(false);
  });

  it("rejeita confiança fora da faixa 0-1", () => {
    const result = analysisResultSchema.safeParse({
      ...validPayload,
      requirements: [{ ...validPayload.requirements[0], confidence: 1.4 }],
    });

    expect(result.success).toBe(false);
  });
});
