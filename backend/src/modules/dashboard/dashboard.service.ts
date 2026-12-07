import { prisma } from "../shared/prisma.js";
import { jobService } from "../jobs/job.service.js";
import { analysisService } from "../analyses/analysis.service.js";
import { classifyAdherenceBand } from "../analyses/scoring.js";
import { ValidationError } from "../shared/errors/AppError.js";
import type { RequirementCategory, Seniority } from "@prisma/client";
import { keepLatest } from "../analyses/latestPerResume.js";

const SENIORITY_KEYS: Seniority[] = ["INTERNSHIP", "JUNIOR", "MID", "SENIOR", "SPECIALIST"];

export const dashboardService = {
  async overview() {
    const [jobs, resumes, analyses, completed] = await Promise.all([
      prisma.job.count(),
      prisma.resume.count(),
      prisma.resumeAnalysis.count(),
      prisma.resumeAnalysis.findMany({
        where: { status: "COMPLETED", score: { not: null } },
        select: { score: true, jobId: true, resumeId: true, createdAt: true },
      }),
    ]);

    const openJobs = await prisma.job.count({ where: { status: "OPEN" } });
    const latestCompleted = keepLatest(
      completed,
      (item) => `${item.jobId}:${item.resumeId}`,
      (item) => item.createdAt,
    );
    const scores = latestCompleted.map((item) => item.score as number);
    const averageScore = scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null;
    const recentJobs = await prisma.job.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: {
        _count: { select: { resumes: true, analyses: true } },
      },
    });

    return {
      jobs,
      openJobs,
      resumes,
      analyses,
      completedAnalyses: latestCompleted.length,
      averageScore: averageScore === null ? null : Math.round(averageScore * 10) / 10,
      highAdherence: scores.filter((score) => score >= 80).length,
      recentJobs,
    };
  },

  async jobDashboard(jobId: string) {
    const job = await jobService.getById(jobId);
    const [resumeCount, analyses] = await Promise.all([
      prisma.resume.count({ where: { jobId } }),
      prisma.resumeAnalysis.findMany({
        where: { jobId },
        include: {
          candidate: true,
          evaluations: { include: { requirement: true } },
        },
      }),
    ]);

    const currentAnalyses = keepLatest(analyses, (item) => item.resumeId, (item) => item.createdAt);
    const completed = currentAnalyses.filter((item) => item.status === "COMPLETED" && item.score !== null);
    const pending = currentAnalyses.filter((item) => item.status === "PENDING" || item.status === "RUNNING").length;
    const scores = completed.map((item) => item.score as number);
    const averageScore = scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null;
    const maxScore = scores.length ? Math.max(...scores) : null;

    const bands = {
      HIGH: completed.filter((item) => classifyAdherenceBand(item.score as number) === "HIGH").length,
      GOOD: completed.filter((item) => classifyAdherenceBand(item.score as number) === "GOOD").length,
      MODERATE: completed.filter((item) => classifyAdherenceBand(item.score as number) === "MODERATE").length,
      LOW: completed.filter((item) => classifyAdherenceBand(item.score as number) === "LOW").length,
    };

    const ranking = completed
      .map((item) => ({
        analysisId: item.id,
        name: item.candidate?.name ?? "Candidato sem nome",
        score: item.score as number,
      }))
      .sort((a, b) => b.score - a.score);

    const requirementComparison = job.requirements.map((requirement) => {
      const evaluations = completed.flatMap((analysis) =>
        analysis.evaluations.filter((item) => item.requirementId === requirement.id),
      );
      const total = evaluations.length || 1;
      const matched = evaluations.filter((item) => item.status === "MATCH").length;
      const partial = evaluations.filter((item) => item.status === "PARTIAL_MATCH").length;
      return {
        id: requirement.id,
        name: requirement.name,
        kind: requirement.kind,
        category: requirement.category,
        matchPercent: Math.round((matched / total) * 100),
        partialPercent: Math.round((partial / total) * 100),
      };
    });

    const seniorityDistribution = Object.fromEntries(
      SENIORITY_KEYS.map((key) => [key, completed.filter((item) => item.estimatedSeniority === key).length]),
    );

    return {
      job: {
        id: job.id,
        title: job.title,
        company: job.company,
        seniority: job.seniority,
        status: job.status,
      },
      totals: {
        imported: resumeCount,
        analyzed: completed.length,
        pending,
        averageScore: averageScore === null ? null : Math.round(averageScore * 10) / 10,
        maxScore,
        highAdherence: bands.HIGH,
      },
      ranking,
      bands,
      requirementComparison,
      seniorityDistribution,
    };
  },

  async comparison(jobId: string, analysisIds: string[]) {
    await jobService.getById(jobId);
    const uniqueIds = [...new Set(analysisIds)];
    if (uniqueIds.length < 2) {
      throw new ValidationError("Selecione ao menos dois candidatos");
    }

    const analyses = await prisma.resumeAnalysis.findMany({
      where: { jobId, id: { in: uniqueIds }, status: "COMPLETED" },
      include: {
        candidate: true,
        evaluations: { include: { requirement: true } },
      },
    });

    const job = await jobService.getById(jobId);
    const categories = [...new Set(job.requirements.map((item) => item.category))];

    const candidates = analyses.map((analysis) => {
      const radarNormalized = categories.map((category: RequirementCategory) => {
        const items = analysis.evaluations.filter((item) => item.requirement.category === category);
        if (!items.length) return { category, value: 0 };
        const factors: number[] = items.map((item) => {
          if (item.status === "MATCH") return 100;
          if (item.status === "PARTIAL_MATCH") return 50;
          return 0;
        });
        const value = factors.reduce((sum, item) => sum + item, 0) / factors.length;
        return { category, value: Math.round(value * 10) / 10 };
      });

      return {
        analysisId: analysis.id,
        candidateId: analysis.candidateId,
        name: analysis.candidate?.name ?? "Candidato sem nome",
        professionalTitle: analysis.candidate?.professionalTitle ?? null,
        score: analysis.score,
        estimatedSeniority: analysis.estimatedSeniority,
        estimatedYears: analysis.estimatedYears,
        strengths: (analysis.strengths as string[] | null) ?? [],
        attentionPoints: (analysis.attentionPoints as string[] | null) ?? [],
        evaluations: analysis.evaluations.map((item) => ({
          requirementId: item.requirementId,
          name: item.requirement.name,
          kind: item.requirement.kind,
          category: item.requirement.category,
          status: item.status,
          assignedScore: item.assignedScore,
          evidence: item.evidence,
        })),
        radar: radarNormalized,
      };
    });

    return {
      requirements: job.requirements,
      candidates,
    };
  },
};
