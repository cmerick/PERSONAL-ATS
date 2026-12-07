import type { Prisma } from "@prisma/client";
import { prisma } from "../shared/prisma.js";

export const analysisRepository = {
  listByJob(jobId: string) {
    return prisma.resumeAnalysis.findMany({
      where: { jobId },
      orderBy: [{ score: "desc" }, { createdAt: "desc" }],
      include: {
        candidate: true,
        resume: {
          select: {
            id: true,
            originalFileName: true,
            processingStatus: true,
            importedAt: true,
          },
        },
        evaluations: true,
        logs: { orderBy: { createdAt: "asc" } },
      },
    });
  },

  findById(id: string) {
    return prisma.resumeAnalysis.findUnique({
      where: { id },
      include: {
        candidate: true,
        resume: true,
        job: {
          include: { requirements: true },
        },
        evaluations: {
          include: { requirement: true },
        },
        logs: { orderBy: { createdAt: "asc" } },
      },
    });
  },

  findLatestByResume(jobId: string, resumeId: string) {
    return prisma.resumeAnalysis.findFirst({
      where: { jobId, resumeId },
      orderBy: { createdAt: "desc" },
    });
  },

  deleteByResume(jobId: string, resumeId: string, exceptId?: string) {
    return prisma.resumeAnalysis.deleteMany({
      where: {
        jobId,
        resumeId,
        ...(exceptId ? { id: { not: exceptId } } : {}),
      },
    });
  },

  replaceForResume(input: {
    jobId: string;
    resumeId: string;
    candidateId: string | null;
    criteriaVersion: string;
    message: string;
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.resumeAnalysis.deleteMany({
        where: { jobId: input.jobId, resumeId: input.resumeId },
      });

      const analysis = await tx.resumeAnalysis.create({
        data: {
          status: "PENDING",
          criteriaVersion: input.criteriaVersion,
          job: { connect: { id: input.jobId } },
          resume: { connect: { id: input.resumeId } },
          ...(input.candidateId ? { candidate: { connect: { id: input.candidateId } } } : {}),
        },
        include: {
          candidate: true,
          resume: true,
        },
      });

      await tx.analysisLog.create({
        data: {
          step: "created",
          level: "INFO",
          message: input.message,
          analysis: { connect: { id: analysis.id } },
        },
      });

      return analysis;
    });
  },

  createMany(data: Prisma.ResumeAnalysisCreateManyInput[]) {
    return prisma.resumeAnalysis.createMany({ data, skipDuplicates: false });
  },

  create(data: Prisma.ResumeAnalysisCreateInput) {
    return prisma.resumeAnalysis.create({
      data,
      include: {
        candidate: true,
        resume: true,
      },
    });
  },

  update(id: string, data: Prisma.ResumeAnalysisUpdateInput) {
    return prisma.resumeAnalysis.update({
      where: { id },
      data,
      include: {
        candidate: true,
        evaluations: true,
      },
    });
  },

  addLog(data: Prisma.AnalysisLogCreateInput) {
    return prisma.analysisLog.create({ data });
  },

  replaceEvaluations(
    analysisId: string,
    evaluations: Array<{
      requirementId: string;
      status: Prisma.RequirementEvaluationCreateInput["status"];
      evidence: string | null;
      evidenceSection: string | null;
      confidence: number;
      assignedScore: number;
    }>,
  ) {
    return prisma.$transaction([
      prisma.requirementEvaluation.deleteMany({ where: { analysisId } }),
      prisma.requirementEvaluation.createMany({
        data: evaluations.map((item) => ({
          analysisId,
          ...item,
        })),
      }),
    ]);
  },

  listCompletedWithEvaluations(jobId: string) {
    return prisma.resumeAnalysis.findMany({
      where: { jobId, status: "COMPLETED" },
      include: {
        evaluations: true,
        candidate: true,
        resume: {
          select: {
            id: true,
            originalFileName: true,
          },
        },
      },
    });
  },
};
