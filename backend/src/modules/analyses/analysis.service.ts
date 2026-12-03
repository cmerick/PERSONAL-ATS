import type { HumanEvaluationStatus, Prisma } from "@prisma/client";
import { ConflictError, NotFoundError, ValidationError } from "../shared/errors/AppError.js";
import { analysisResultSchema, type AnalysisResultPayload } from "../shared/aiContract.js";
import { jobService } from "../jobs/job.service.js";
import { resumeService } from "../resumes/resume.service.js";
import { candidateService } from "../candidates/candidate.service.js";
import { prisma } from "../shared/prisma.js";
import { CRITERIA_VERSION } from "./weightNormalization.js";
import { computeAdherenceScore } from "./scoring.js";
import { withPositions } from "./ranking.js";
import { analysisRepository } from "./analysis.repository.js";
import { reconcileRequirementEvaluations } from "./requirementReconciliation.js";

function mapEvaluations(payload: AnalysisResultPayload, scored: ReturnType<typeof computeAdherenceScore>) {
  const pointsByRequirement = new Map(scored.breakdown.items.map((item) => [item.requirementId, item]));

  return payload.requirements.map((evaluation) => ({
    requirementId: evaluation.requirementId,
    status: evaluation.status,
    evidence: evaluation.evidence,
    evidenceSection: evaluation.evidenceSection,
    confidence: evaluation.confidence,
    assignedScore: pointsByRequirement.get(evaluation.requirementId)?.points ?? 0,
  }));
}

export const analysisService = {
  async list(jobId: string) {
    await jobService.getById(jobId);
    return analysisRepository.listByJob(jobId);
  },

  async getById(id: string) {
    const analysis = await analysisRepository.findById(id);
    if (!analysis) {
      throw new NotFoundError("Análise não encontrada");
    }
    const { resume, ...rest } = analysis;
    return {
      ...rest,
      resume: resume
        ? {
            id: resume.id,
            originalFileName: resume.originalFileName,
            processingStatus: resume.processingStatus,
            pageCount: resume.pageCount,
            importedAt: resume.importedAt,
            hasExtractedText: Boolean(resume.extractedText),
          }
        : null,
    };
  },

  async createForJob(jobId: string, resumeIds?: string[]) {
    const job = await jobService.getById(jobId);
    const resumes = await prisma.resume.findMany({
      where: {
        jobId,
        ...(resumeIds?.length ? { id: { in: resumeIds } } : {}),
      },
    });

    if (resumeIds?.length && resumes.length !== resumeIds.length) {
      throw new ValidationError("Um ou mais currículos não pertencem a esta vaga");
    }

    const created = [];

    for (const resume of resumes) {
      try {
        resumeService.assertAnalyzable(resume);
      } catch (error) {
        created.push({
          resumeId: resume.id,
          skipped: true,
          reason: error instanceof Error ? error.message : "Currículo não analisável",
        });
        continue;
      }

      const latest = await analysisRepository.findLatestByResume(jobId, resume.id);
      if (latest && (latest.status === "PENDING" || latest.status === "RUNNING")) {
        created.push({ resumeId: resume.id, skipped: false, analysis: latest });
        continue;
      }

      const analysis = await analysisRepository.create({
        status: "PENDING",
        criteriaVersion: CRITERIA_VERSION,
        job: { connect: { id: jobId } },
        resume: { connect: { id: resume.id } },
        ...(resume.candidateId ? { candidate: { connect: { id: resume.candidateId } } } : {}),
      });

      await analysisRepository.addLog({
        step: "created",
        level: "INFO",
        message: `Análise criada para a vaga ${job.title}`,
        analysis: { connect: { id: analysis.id } },
      });

      created.push({ resumeId: resume.id, skipped: false, analysis });
    }

    return created;
  },

  async markRunning(id: string) {
    const analysis = await analysisRepository.findById(id);
    if (!analysis) {
      throw new NotFoundError("Análise não encontrada");
    }
    if (analysis.status === "COMPLETED") {
      throw new ConflictError("Análise já concluída");
    }

    return analysisRepository.update(id, {
      status: "RUNNING",
      startedAt: analysis.startedAt ?? new Date(),
    });
  },

  async cancel(id: string) {
    const analysis = await analysisRepository.findById(id);
    if (!analysis) {
      throw new NotFoundError("Análise não encontrada");
    }
    if (analysis.status === "COMPLETED") {
      throw new ConflictError("Não é possível cancelar uma análise concluída");
    }

    await analysisRepository.addLog({
      step: "cancelled",
      level: "WARN",
      message: "Análise cancelada pelo usuário",
      analysis: { connect: { id } },
    });

    return analysisRepository.update(id, { status: "CANCELLED" });
  },

  async submitResult(
    id: string,
    input: {
      payload: AnalysisResultPayload;
      modelName: string;
      modelVersion?: string | null;
      durationMs?: number;
    },
  ) {
    const analysis = await analysisRepository.findById(id);
    if (!analysis) {
      throw new NotFoundError("Análise não encontrada");
    }

    const payload = analysisResultSchema.parse(input.payload);
    const jobRequirements = analysis.job.requirements;
    const completeEvaluations = reconcileRequirementEvaluations(payload.requirements, jobRequirements);

    const payloadWithComplete: AnalysisResultPayload = {
      ...payload,
      requirements: completeEvaluations,
    };

    const scored = computeAdherenceScore({
      requirements: jobRequirements,
      evaluations: completeEvaluations,
      expectedSeniority: analysis.job.seniority,
      estimatedSeniority: payload.experience.seniority,
    });

    if (analysis.candidateId) {
      await candidateService.mergeFromAnalysis(analysis.candidateId, payload.candidate);
    } else if (payload.candidate.email || payload.candidate.phone || payload.candidate.name) {
      const candidate = await candidateService.findOrCreate(payload.candidate);
      await prisma.resume.update({
        where: { id: analysis.resumeId },
        data: { candidateId: candidate.id },
      });
      await analysisRepository.update(id, { candidate: { connect: { id: candidate.id } } });
    }

    await analysisRepository.replaceEvaluations(id, mapEvaluations(payloadWithComplete, scored));

    await analysisRepository.addLog({
      step: "scored",
      level: "INFO",
      message: `Pontuação ${scored.score} calculada pelo motor determinístico`,
      durationMs: input.durationMs ?? null,
      analysis: { connect: { id } },
    });

    return analysisRepository.update(id, {
      status: "COMPLETED",
      score: scored.score,
      scoreBreakdown: scored.breakdown as unknown as Prisma.InputJsonValue,
      aiPayload: payloadWithComplete as unknown as Prisma.InputJsonValue,
      summary: payload.summary,
      estimatedSeniority: payload.experience.seniority,
      estimatedYears: payload.experience.estimatedYears,
      strengths: payload.strengths as unknown as Prisma.InputJsonValue,
      attentionPoints: payload.attentionPoints as unknown as Prisma.InputJsonValue,
      technologies: payload.technologies as unknown as Prisma.InputJsonValue,
      education: payload.education as unknown as Prisma.InputJsonValue,
      relevantExperiences: payload.relevantExperiences as unknown as Prisma.InputJsonValue,
      overallCompatibility: payload.overallCompatibility,
      humanReviewRecommended: payload.humanReviewRecommended,
      humanReviewReason: payload.humanReviewReason,
      modelName: input.modelName,
      modelVersion: input.modelVersion ?? null,
      criteriaVersion: CRITERIA_VERSION,
      completedAt: new Date(),
    });
  },

  async fail(id: string, message: string) {
    await analysisRepository.addLog({
      step: "failed",
      level: "ERROR",
      message,
      analysis: { connect: { id } },
    });

    return analysisRepository.update(id, { status: "FAILED" });
  },

  async reprocess(id: string) {
    const analysis = await analysisRepository.findById(id);
    if (!analysis) {
      throw new NotFoundError("Análise não encontrada");
    }

    resumeService.assertAnalyzable(analysis.resume);

    await analysisRepository.addLog({
      step: "reprocess",
      level: "INFO",
      message: "Análise marcada para reprocessamento",
      analysis: { connect: { id } },
    });

    return analysisRepository.update(id, {
      status: "PENDING",
      startedAt: null,
      completedAt: null,
    });
  },

  async updateHumanEvaluation(id: string, humanEvaluationStatus: HumanEvaluationStatus) {
    const analysis = await analysisRepository.findById(id);
    if (!analysis) {
      throw new NotFoundError("Análise não encontrada");
    }

    return analysisRepository.update(id, { humanEvaluationStatus });
  },

  async recalculateJobScores(jobId: string) {
    const job = await jobService.getById(jobId);
    const analyses = await analysisRepository.listCompletedWithEvaluations(jobId);

    for (const analysis of analyses) {
      const evaluations = analysis.evaluations.map((item) => ({
        requirementId: item.requirementId,
        status: item.status,
        confidence: item.confidence,
      }));

      const scored = computeAdherenceScore({
        requirements: job.requirements,
        evaluations,
        expectedSeniority: job.seniority,
        estimatedSeniority: analysis.estimatedSeniority,
      });

      await analysisRepository.replaceEvaluations(
        analysis.id,
        analysis.evaluations.map((item) => ({
          requirementId: item.requirementId,
          status: item.status,
          evidence: item.evidence,
          evidenceSection: item.evidenceSection,
          confidence: item.confidence,
          assignedScore: scored.breakdown.items.find((entry) => entry.requirementId === item.requirementId)?.points ?? 0,
        })),
      );

      await analysisRepository.update(analysis.id, {
        score: scored.score,
        scoreBreakdown: scored.breakdown as unknown as Prisma.InputJsonValue,
        criteriaVersion: CRITERIA_VERSION,
      });
    }

    return this.ranking(jobId, {});
  },

  async ranking(
    jobId: string,
    filters: {
      seniority?: string;
      minScore?: number;
      maxScore?: number;
      mandatoryCoverage?: "all" | "complete" | "partial" | "missing";
      search?: string;
      humanEvaluationStatus?: HumanEvaluationStatus;
    },
  ) {
    await jobService.getById(jobId);
    const analyses = await analysisRepository.listByJob(jobId);
    const completed = analyses.filter((item) => item.status === "COMPLETED" && item.score !== null);

    const mapped = completed.map((analysis) => {
      const breakdown = analysis.scoreBreakdown as {
        mandatory?: { matched: number; partial: number; missing: number; total: number };
      } | null;
      const mandatoryMatched = breakdown?.mandatory?.matched ?? 0;
      const mandatoryTotal = breakdown?.mandatory?.total ?? 0;

      return {
        analysisId: analysis.id,
        resumeId: analysis.resumeId,
        candidateId: analysis.candidateId,
        name: analysis.candidate?.name ?? analysis.resume.originalFileName,
        professionalTitle: analysis.candidate?.professionalTitle ?? null,
        estimatedSeniority: analysis.estimatedSeniority,
        estimatedYears: analysis.estimatedYears,
        score: analysis.score,
        mandatoryMatched,
        mandatoryTotal,
        strengths: (analysis.strengths as string[] | null) ?? [],
        attentionPoints: (analysis.attentionPoints as string[] | null) ?? [],
        status: analysis.status,
        humanEvaluationStatus: analysis.humanEvaluationStatus,
        humanReviewRecommended: analysis.humanReviewRecommended,
        overallCompatibility: analysis.overallCompatibility,
      };
    });

    let filtered = mapped;
    if (filters.seniority) {
      filtered = filtered.filter((item) => item.estimatedSeniority === filters.seniority);
    }
    if (filters.minScore !== undefined) {
      filtered = filtered.filter((item) => (item.score ?? 0) >= filters.minScore!);
    }
    if (filters.maxScore !== undefined) {
      filtered = filtered.filter((item) => (item.score ?? 0) <= filters.maxScore!);
    }
    if (filters.humanEvaluationStatus) {
      filtered = filtered.filter((item) => item.humanEvaluationStatus === filters.humanEvaluationStatus);
    }
    if (filters.search) {
      const term = filters.search.toLowerCase();
      filtered = filtered.filter((item) => item.name.toLowerCase().includes(term));
    }
    if (filters.mandatoryCoverage && filters.mandatoryCoverage !== "all") {
      filtered = filtered.filter((item) => {
        if (item.mandatoryTotal === 0) return false;
        if (filters.mandatoryCoverage === "complete") return item.mandatoryMatched === item.mandatoryTotal;
        if (filters.mandatoryCoverage === "partial") return item.mandatoryMatched > 0 && item.mandatoryMatched < item.mandatoryTotal;
        return item.mandatoryMatched === 0;
      });
    }

    return withPositions(filtered);
  },
};
