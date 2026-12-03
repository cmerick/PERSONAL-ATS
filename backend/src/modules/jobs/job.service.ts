import { prisma } from "../shared/prisma.js";
import { NotFoundError } from "../shared/errors/AppError.js";
import { normalizeWeights } from "../analyses/weightNormalization.js";
import { jobRepository } from "./job.repository.js";
import type { createJobSchema, updateJobSchema } from "./job.validators.js";
import type { z } from "zod";

type CreateJobInput = z.infer<typeof createJobSchema>;
type UpdateJobInput = z.infer<typeof updateJobSchema>;

function withNormalizedRequirements<T extends { id: string; weight: number }>(requirements: T[]) {
  const weights = normalizeWeights(requirements);
  return requirements.map((item) => ({
    ...item,
    normalizedWeight: weights[item.id] ?? 0,
  }));
}

export const jobService = {
  async list(filters: { status?: CreateJobInput["status"]; search?: string }) {
    const jobs = await jobRepository.list({
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.search
        ? {
            OR: [
              { title: { contains: filters.search, mode: "insensitive" } },
              { company: { contains: filters.search, mode: "insensitive" } },
            ],
          }
        : {}),
    });

    return jobs.map((job) => {
      const scores = job.analyses.map((item) => item.score).filter((score): score is number => score !== null);
      const averageScore = scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null;
      const rest = {
        id: job.id,
        title: job.title,
        company: job.company,
        description: job.description,
        seniority: job.seniority,
        workModel: job.workModel,
        employmentType: job.employmentType,
        status: job.status,
        createdAt: job.createdAt,
        updatedAt: job.updatedAt,
        _count: job._count,
      };
      return {
        ...rest,
        averageScore: averageScore === null ? null : Math.round(averageScore * 10) / 10,
        completedAnalyses: scores.length,
      };
    });
  },

  async getById(id: string) {
    const job = await jobRepository.findById(id);
    if (!job) {
      throw new NotFoundError("Vaga não encontrada");
    }

    return {
      ...job,
      requirements: withNormalizedRequirements(job.requirements),
    };
  },

  async create(input: CreateJobInput) {
    return jobRepository.create({
      title: input.title,
      company: input.company ?? null,
      description: input.description,
      seniority: input.seniority,
      workModel: input.workModel,
      employmentType: input.employmentType,
      status: input.status ?? "OPEN",
      requirements: {
        create: input.requirements.map((requirement, index) => ({
          ...requirement,
          sortOrder: index,
        })),
      },
    });
  },

  async update(id: string, input: UpdateJobInput) {
    await this.getById(id);

    if (input.requirements) {
      await prisma.$transaction(async (tx) => {
        await tx.jobRequirement.deleteMany({ where: { jobId: id } });
        await tx.job.update({
          where: { id },
          data: {
            title: input.title,
            company: input.company,
            description: input.description,
            seniority: input.seniority,
            workModel: input.workModel,
            employmentType: input.employmentType,
            status: input.status,
            requirements: {
              create: input.requirements!.map((requirement, index) => ({
                ...requirement,
                sortOrder: index,
              })),
            },
          },
        });
      });

      return this.getById(id);
    }

    return jobRepository.update(id, {
      title: input.title,
      company: input.company,
      description: input.description,
      seniority: input.seniority,
      workModel: input.workModel,
      employmentType: input.employmentType,
      status: input.status,
    });
  },

  async delete(id: string) {
    const job = await this.getById(id);
    const resumes = await prisma.resume.findMany({
      where: { jobId: id },
      select: { storagePath: true },
    });

    await jobRepository.delete(id);
    return { job, storagePaths: resumes.map((item) => item.storagePath) };
  },
};
