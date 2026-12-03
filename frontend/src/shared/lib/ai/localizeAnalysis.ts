import type { JobRequirement } from "../../types";
import type { ChromeTranslatorBridge } from "./translator";
import type { AnalysisResultPayload } from "./schema";

export async function localizeAnalysisResult(
  payload: AnalysisResultPayload,
  translator: ChromeTranslatorBridge,
  requirements: JobRequirement[],
  signal?: AbortSignal,
): Promise<AnalysisResultPayload> {
  const names = new Map(requirements.map((item) => [item.id, item.name]));
  const options = { signal };

  const companies = [];
  for (const company of payload.experience.companies) {
    companies.push({
      ...company,
      title: await translator.toPortuguese(company.title, options),
      period: await translator.toPortugueseNullable(company.period, options),
      responsibilities: await translator.toPortugueseList(company.responsibilities, options),
    });
  }

  const education = [];
  for (const item of payload.education) {
    education.push({
      ...item,
      title: await translator.toPortuguese(item.title, options),
      institution: await translator.toPortugueseNullable(item.institution, options),
    });
  }

  const behavioral = [];
  for (const item of payload.behavioral) {
    behavioral.push({
      ...item,
      competency: await translator.toPortuguese(item.competency, options),
      evidence: await translator.toPortugueseNullable(item.evidence, options),
    });
  }

  const requirementResults = [];
  for (const item of payload.requirements) {
    requirementResults.push({
      ...item,
      name: names.get(item.requirementId) ?? item.name,
      evidence: await translator.toPortugueseNullable(item.evidence, options),
      evidenceSection: await translator.toPortugueseNullable(item.evidenceSection, options),
    });
  }

  return {
    ...payload,
    candidate: {
      ...payload.candidate,
      professionalTitle: await translator.toPortugueseNullable(payload.candidate.professionalTitle, options),
      city: await translator.toPortugueseNullable(payload.candidate.city, options),
    },
    experience: {
      ...payload.experience,
      companies,
    },
    education,
    behavioral,
    requirements: requirementResults,
    strengths: await translator.toPortugueseList(payload.strengths, options),
    attentionPoints: await translator.toPortugueseList(payload.attentionPoints, options),
    relevantExperiences: await translator.toPortugueseList(payload.relevantExperiences, options),
    summary: await translator.toPortuguese(payload.summary, options),
    humanReviewReason: await translator.toPortugueseNullable(payload.humanReviewReason, options),
  };
}
