import type { Prisma } from "@prisma/client";
import { prisma } from "../shared/prisma.js";

export const jobRepository = {
  list(where: Prisma.JobWhereInput) {
    return prisma.job.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            resumes: true,
            analyses: true,
            requirements: true,
          },
        },
        analyses: {
          where: { status: "COMPLETED", score: { not: null } },
          select: { score: true },
        },
      },
    });
  },

  findById(id: string) {
    return prisma.job.findUnique({
      where: { id },
      include: {
        requirements: { orderBy: [{ kind: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }] },
        _count: {
          select: {
            resumes: true,
            analyses: true,
          },
        },
      },
    });
  },

  create(data: Prisma.JobCreateInput) {
    return prisma.job.create({
      data,
      include: { requirements: { orderBy: { sortOrder: "asc" } } },
    });
  },

  update(id: string, data: Prisma.JobUpdateInput) {
    return prisma.job.update({
      where: { id },
      data,
      include: { requirements: { orderBy: { sortOrder: "asc" } } },
    });
  },

  delete(id: string) {
    return prisma.job.delete({ where: { id } });
  },
};
